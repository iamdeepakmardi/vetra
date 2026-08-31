import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_SESSION_COOKIE_NAME,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/constants";

function getAdminOrigin(req: NextRequest): string {
  const host =
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    "localhost:3000";
  const proto =
    req.headers.get("x-forwarded-proto") ||
    (host.includes("localhost") ? "http" : "https");
  if (host.startsWith("admin.") || host.startsWith("admin-")) {
    return `${proto}://${host}`;
  }
  return `${proto}://admin.${host}`;
}

function getClientOrigin(req: NextRequest): string {
  const host =
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    "localhost:3000";
  const proto =
    req.headers.get("x-forwarded-proto") ||
    (host.includes("localhost") ? "http" : "https");
  const mainHost = host.replace(/^admin[.-]/, "");
  return `${proto}://${mainHost}`;
}

export default async function middleware(req: NextRequest) {
  const url = req.nextUrl.clone();
  const host =
    req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  const { pathname } = url;

  // Subdomain detection: supports admin.localhost:3000, admin.yourdomain.com, or admin-*.workers.dev
  const isAdminSubdomain =
    host.startsWith("admin.") || host.startsWith("admin-");

  const adminToken = req.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  const clientToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const adminOrigin = getAdminOrigin(req);

  // ===================================================
  // 1. ADMIN SUBDOMAIN (e.g. admin.yourdomain.com / admin.localhost:3000)
  // Clean URLs ONLY: /login, /organizations, /payments
  // Zero /admin in browser address bar!
  // ===================================================
  if (isAdminSubdomain) {
    // If anyone visits client workspace /dashboard on admin subdomain, redirect to client origin
    if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
      const clientOrigin = getClientOrigin(req);
      return NextResponse.redirect(new URL(pathname, clientOrigin));
    }

    // If anyone visits /admin or /admin/* on the admin subdomain, strip the /admin prefix immediately
    if (pathname === "/admin") {
      return NextResponse.redirect(new URL("/organizations", adminOrigin));
    }
    if (pathname.startsWith("/admin/")) {
      const cleanPath = pathname.replace(/^\/admin/, "") || "/organizations";
      return NextResponse.redirect(new URL(cleanPath, adminOrigin));
    }

    // Root path / -> redirect to /organizations (or /login)
    if (pathname === "/") {
      const target = adminToken ? "/organizations" : "/login";
      return NextResponse.redirect(new URL(target, adminOrigin));
    }

    // Public admin routes
    const isPublicAdmin =
      pathname === "/login" ||
      pathname.startsWith("/api/auth") ||
      pathname.startsWith("/_next") ||
      pathname.includes(".");

    // If not authenticated and trying to access protected admin page -> redirect to /login
    if (!adminToken && !isPublicAdmin) {
      return NextResponse.redirect(new URL("/login", adminOrigin));
    }

    // If already authenticated and visits /login -> redirect to /organizations
    if (adminToken && pathname === "/login") {
      return NextResponse.redirect(new URL("/organizations", adminOrigin));
    }

    // Internally rewrite clean paths to /admin/* App Router handlers
    url.pathname = `/admin${pathname}`;
    return NextResponse.rewrite(url);
  }

  // ===================================================
  // 2. MAIN DOMAIN (e.g. yourdomain.com / localhost:3000)
  // Support /admin directly while protecting with adminToken
  // ===================================================
  if (pathname === "/admin") {
    return NextResponse.redirect(new URL("/admin/organizations", req.url));
  }

  if (pathname.startsWith("/admin/")) {
    if (pathname === "/admin/login") {
      if (adminToken) {
        return NextResponse.redirect(new URL("/admin/organizations", req.url));
      }
      return NextResponse.next();
    }

    // Protect all /admin/* routes
    if (!adminToken) {
      return NextResponse.redirect(new URL("/admin/login", req.url));
    }

    return NextResponse.next();
  }

  // Redirect admin clean paths to /admin/* if accessed on main domain
  if (pathname === "/organizations" || pathname.startsWith("/organizations/")) {
    return NextResponse.redirect(new URL(`/admin${pathname}`, req.url));
  }
  if (pathname === "/payments" || pathname.startsWith("/payments/")) {
    return NextResponse.redirect(new URL(`/admin${pathname}`, req.url));
  }
  if (pathname === "/login") {
    return NextResponse.redirect(new URL("/admin/login", req.url));
  }

  // Public client routes
  const isPublicRoute =
    pathname === "/" ||
    pathname.startsWith("/sign-in") ||
    pathname.startsWith("/studio") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/webhooks");

  // Protect client workspace
  if (!clientToken && !isPublicRoute) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const clientOrigin = getClientOrigin(req);
    const signInUrl = new URL("/sign-in", clientOrigin);
    signInUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(signInUrl);
  }

  // If already logged in as client and visits /sign-in, redirect to /dashboard
  if (clientToken && pathname.startsWith("/sign-in")) {
    const clientOrigin = getClientOrigin(req);
    return NextResponse.redirect(new URL("/dashboard", clientOrigin));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Skip static assets
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
