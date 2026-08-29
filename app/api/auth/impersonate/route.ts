import { NextResponse, type NextRequest } from "next/server";
import {
  verifySessionToken,
  setClientSession,
  type SessionPayload,
} from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) {
    return NextResponse.redirect(new URL("/sign-in", req.url));
  }

  const payload = await verifySessionToken<SessionPayload>(token);
  if (!payload || payload.role !== "super_admin") {
    return NextResponse.redirect(new URL("/sign-in", req.url));
  }

  await setClientSession(payload);
  const redirectUrl = new URL("/dashboard", req.url);
  return NextResponse.redirect(redirectUrl);
}
