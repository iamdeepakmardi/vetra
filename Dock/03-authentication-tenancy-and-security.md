# Chapter 3: Authentication, Tenancy & Security

## 1. Overview & Core Security Principles

Security in Vetra is architected to guarantee strict multi-tenant isolation, tamper-proof session tokens, and zero possibility of cross-agency data leakage. In recruitment and staffing SaaS, ensuring that Agency A cannot view or infer the candidates, CVs, clients, or offer terms of Agency B is a mission-critical requirement.

Vetra enforces security across four defensive layers:

1. **Edge-Safe JWT Session Tokens**: Cryptographically signed tokens powered by `jose` and secured via `HttpOnly`, `SameSite=Lax`, encrypted cookies.
2. **Subdomain-Aware Reverse Proxy Routing**: Next.js Edge `middleware.ts` routes incoming traffic based on subdomains (`admin.*` vs root domain), handling automatic route rewrites, redirects, and clean path enforcement.
3. **The `requireOrg` & `assertOwned` Tenant Boundary**: Strict server-side verification ensuring that every mutation and query is pinned to the session's verified `orgId`.
4. **Isolated MCP AI Gateway Scoping**: Dynamic per-request GROQ filter injection preventing the AI copilot from accessing any data outside the agency's boundary.

---

## 2. Token & Session Management (`lib/auth/`)

Session management is implemented in pure TypeScript using the edge-compatible [`jose`](https://github.com/panva/jose) library and `bcryptjs`. This avoids native C++ binaries, enabling Vetra to run seamlessly on Cloudflare Workers, Vercel Edge, or Node.js.

### 2.1 Cookie Architecture & Constants (`lib/auth/constants.ts`)

Vetra uses two separate cookie jars to isolate recruiter workspace sessions from super administrative sessions:

```typescript
export const SESSION_COOKIE_NAME = "vetra_session"; // Agency Recruiter Workspace
export const ADMIN_SESSION_COOKIE_NAME = "vetra_admin_session"; // Super Admin Console
```

### 2.2 Token Payloads & Signing (`lib/auth/session.ts`)

Each token contains minimal, essential metadata:

```typescript
export type SessionPayload = {
  userId: string;
  email: string;
  name: string;
  role: "super_admin" | "client_admin" | "client_member";
  orgId: string;
  impersonatedBy?: string; // Set when a Super Admin impersonates an agency
};

export type AdminSessionPayload = {
  userId: string;
  email: string;
  name: string;
  role: "super_admin";
};
```

#### Token Signing & Verification:

- **Algorithm**: `HS256` HMAC with SHA-256 using `process.env.SESSION_SECRET`.
- **Default Lifespan**: 7 days for standard user and admin sessions; 5 minutes for workspace impersonation transfer tokens.
- **Cookie Security Flags**:
  - `httpOnly: true`: Prevents client-side XSS access via JavaScript `document.cookie`.
  - `secure: process.env.NODE_ENV === "production"`: Enforces HTTPS transmission.
  - `sameSite: "lax"`: Mitigates Cross-Site Request Forgery (CSRF).
  - `path: "/"`: Universally available across app routes.

---

## 3. Subdomain Routing & Middleware Engine (`middleware.ts`)

Next.js `middleware.ts` handles reverse-proxying and routing before requests reach React Server Components or Server Actions.

```
                                  Incoming Request
                                          |
                        +-----------------+-----------------+
                        |                                   |
                        v                                   v
             Admin Subdomain Detected             Main / Client Domain
             (e.g. admin.localhost:3000          (e.g. localhost:3000
             or admin.yourdomain.com)            or yourdomain.com)
                        |                                   |
           +------------+------------+                      +------------+------------+
           |                         |                      |                         |
     Visits /admin             Visits Clean Path       Visits /admin             Visits /dashboard
           |                   (/organizations, /login)     |                         |
           v                         |                      v                         v
     Strip "/admin"                  v                Verify Admin Cookie        Verify Client Cookie
     Redirect to Clean Path    Rewrite internally     If not authed ->           If not authed ->
                               to /admin/* handlers   Redirect to /admin/login   Redirect to /sign-in
```

### 3.1 Admin Subdomain Mechanics (`admin.*`)

When an agency admin accesses `admin.vetracrm.com` or `admin.localhost:3000`:

1. **Zero `/admin` in the URL**: Clean URLs are enforced (`/login`, `/organizations`, `/payments`).
2. **Auto-Stripping**: If an admin navigates to `/admin/payments`, the middleware issues a `307 Redirect` to `/payments`.
3. **Internal Rewrite**: The middleware internally rewrites `/organizations` to the Next.js App Router handler at `/admin/organizations`.
4. **Client Isolation**: If an admin visits `/dashboard` on the admin subdomain, the middleware immediately redirects them back to the main domain origin.

### 3.2 Main Domain Mechanics

1. **Public Routes**: `/`, `/sign-in`, `/studio`, `/api/auth`, and `/api/webhooks` pass through without redirection.
2. **Dashboard Protection**: Any visit to `/dashboard/*` without a valid `vetra_session` cookie triggers a redirect to `/sign-in?redirect=<pathname>`.
3. **Auto-Redirect on Sign-In**: If an authenticated client visits `/sign-in`, they are forwarded directly to `/dashboard`.

---

## 4. The Multi-Tenant Boundary: `requireOrg` & `assertOwned` (`lib/tenant.ts`)

The central multi-tenancy rule in Vetra:

> **The `orgId` ALWAYS comes from the verified server-side session — never from client-provided query parameters, form fields, or request bodies.**

### 4.1 `requireOrg()`: Guarding Server Actions & Pages

Every Server Action and authenticated page calls `requireOrg()` at the very start:

```typescript
export async function requireOrg() {
  const session = await getSession();

  if (!session?.userId || !session.orgId) {
    redirect("/sign-in");
  }

  assertValidOrgId(session.orgId);

  const org = await getCachedOrg(session.orgId);

  // Check subscription validity
  const isExpired =
    org?.subscriptionStatus === "expired" ||
    (Boolean(org?.validUntil) &&
      new Date(org!.validUntil!).getTime() < Date.now());

  const has = ({ feature, plan, role: checkRole }: HasParams): boolean => {
    if (session.role === "super_admin") return true;
    if (checkRole) return session.role === checkRole;

    if (feature) {
      if (org?.featureFlags) {
        return Boolean(
          org.featureFlags[feature as keyof typeof org.featureFlags] ?? false,
        );
      }
      const planName = org?.plan || "pro";
      return (
        planName === "pro" || planName === "scale" || planName === "enterprise"
      );
    }

    if (plan) {
      return (org?.plan || "pro") === plan;
    }

    return true;
  };

  return {
    userId: session.userId,
    orgId: session.orgId,
    role: session.role,
    has,
    org,
    isExpired,
  };
}
```

#### In-Memory Org Metadata Cache:

To avoid hammering the Sanity Content Lake on every single server request, org metadata is cached in an in-memory `Map` with a 60-second TTL:

```typescript
const orgCache = new Map<
  string,
  { data: OrgMetadata | null; fetchedAt: number }
>();
const CACHE_TTL_MS = 60 * 1000;
```

Whenever an administrator updates subscription terms or feature flags via `admin-orgs.ts`, `clearOrgCache(orgId)` is called to immediately invalidate the cache.

### 4.2 `assertOwned()`: Write-Side Boundary

Sanity document mutations (`patch`, `delete`) target document `_id` values directly. Because Sanity mutation commands do not take a WHERE filter, a malicious user could attempt to patch a candidate `_id` belonging to another agency.

`assertOwned` acts as the critical gatekeeper before any mutation:

```typescript
export async function assertOwned(id: string, orgId: string): Promise<string> {
  assertValidOrgId(orgId);
  const hit = await readClient.fetch<string | null>(
    `*[_id == $id && orgId == $orgId][0]._id`,
    { id, orgId },
  );
  if (!hit) throw new Error("Not found in this organization");
  return hit;
}
```

If a document does not match both the `_id` and the session's `orgId`, execution terminates immediately with an error.

---

## 5. Super Admin Workspace Impersonation Protocol

Vetra provides a secure workspace impersonation mechanism enabling Super Admins to log into an agency's workspace to debug problems, inspect pipeline states, or provide white-glove onboarding.

```
Super Admin Dashboard (/organizations/[id])
       |
       | Admin clicks "Login / Impersonate Workspace"
       v
1. impersonateWorkspace(orgId) Server Action generates short-lived transfer token (5m TTL)
   Token Payload: { userId, email, role: "super_admin", orgId: targetOrgId, impersonatedBy: adminEmail }
       |
       | Redirect across origins with transfer token
       v
2. GET /api/auth/impersonate?token=<JWT> (Main Domain)
       |
       | Verifies token signature & super_admin role
       | Calls setClientSession(payload) -> Sets "vetra_session" cookie
       v
3. Redirect to /dashboard
   Recruiter dashboard renders with an orange "Admin Impersonation" banner in the user nav.
```
