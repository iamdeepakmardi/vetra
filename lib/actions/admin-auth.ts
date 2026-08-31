"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { readClient } from "@/lib/sanity/client";
import { verifyPassword } from "@/lib/auth/password";
import { setAdminSession, clearAdminSession } from "@/lib/auth/session";

export type AdminLoginResult = { error?: string; success?: boolean };

export async function adminLogin(
  formData: FormData,
): Promise<AdminLoginResult> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Please provide both email and password." };
  }

  // Look up user with role === "super_admin"
  const user = await readClient.fetch<{
    _id: string;
    email: string;
    name: string;
    passwordHash: string;
    role: string;
    isActive?: boolean;
  } | null>(
    `*[_type == "user" && email == $email && role == "super_admin"][0]`,
    { email },
  );

  if (!user || user.isActive === false) {
    return { error: "Invalid admin credentials or account inactive." };
  }

  const isValid = await verifyPassword(password, user.passwordHash);
  if (!isValid) {
    return { error: "Invalid admin credentials." };
  }

  await setAdminSession({
    userId: user._id,
    email: user.email,
    name: user.name,
    role: "super_admin",
  });

  return { success: true };
}

export async function adminLogout() {
  await clearAdminSession();
  const headerList = await headers();
  const host = headerList.get("host") || "";
  const isAdminSubdomain =
    host.startsWith("admin.") || host.startsWith("admin-");
  redirect(isAdminSubdomain ? "/login" : "/admin/login");
}
