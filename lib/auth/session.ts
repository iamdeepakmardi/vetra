import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const SECRET_KEY = new TextEncoder().encode(
  process.env.SESSION_SECRET ||
    "vetra-agency-super-secure-secret-key-32-chars-min",
);

import { SESSION_COOKIE_NAME, ADMIN_SESSION_COOKIE_NAME } from "./constants";
export { SESSION_COOKIE_NAME, ADMIN_SESSION_COOKIE_NAME };

export type SessionPayload = {
  userId: string;
  email: string;
  name: string;
  role: "super_admin" | "client_admin" | "client_member";
  orgId: string;
  impersonatedBy?: string;
};

export type AdminSessionPayload = {
  userId: string;
  email: string;
  name: string;
  role: "super_admin";
};

export async function signSessionToken(
  payload: Record<string, unknown>,
  expiresIn = "7d",
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(SECRET_KEY);
}

export async function verifySessionToken<T>(token: string): Promise<T | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY);
    return payload as T;
  } catch {
    return null;
  }
}

/**
 * Gets the current client workspace session from cookies.
 */
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken<SessionPayload>(token);
}

/**
 * Gets the Super Admin session from cookies.
 */
export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = await verifySessionToken<AdminSessionPayload>(token);
  if (!payload || payload.role !== "super_admin") return null;
  return payload;
}

/**
 * Sets the client workspace session cookie.
 */
export async function setClientSession(payload: SessionPayload) {
  const token = await signSessionToken(payload, "7d");
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
}

/**
 * Sets the Super Admin session cookie.
 */
export async function setAdminSession(payload: AdminSessionPayload) {
  const token = await signSessionToken(payload, "7d");
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
}

/**
 * Clears client session.
 */
export async function clearClientSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

/**
 * Clears admin session.
 */
export async function clearAdminSession() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE_NAME);
}
