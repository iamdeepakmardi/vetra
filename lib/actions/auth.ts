"use server";

import { redirect } from "next/navigation";
import { readClient } from "@/lib/sanity/client";
import { verifyPassword } from "@/lib/auth/password";
import { setClientSession, clearClientSession } from "@/lib/auth/session";

export type ClientLoginResult = { error?: string };

export async function clientLogin(
  formData: FormData,
): Promise<ClientLoginResult> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Please enter your email and password." };
  }

  const user = await readClient.fetch<{
    _id: string;
    email: string;
    name: string;
    passwordHash: string;
    role: "super_admin" | "client_admin" | "client_member";
    orgId: string;
    isActive?: boolean;
  } | null>(`*[_type == "user" && email == $email][0]`, { email });

  if (!user || user.isActive === false) {
    return { error: "Invalid credentials or workspace account disabled." };
  }

  const isValid = await verifyPassword(password, user.passwordHash);
  if (!isValid) {
    return { error: "Invalid credentials." };
  }

  if (!user.orgId && user.role !== "super_admin") {
    return {
      error: "Your account is not assigned to an active agency workspace.",
    };
  }

  await setClientSession({
    userId: user._id,
    email: user.email,
    name: user.name,
    role: user.role,
    orgId: user.orgId || "org_superadmin",
  });

  redirect("/dashboard");
}

export async function clientLogout() {
  await clearClientSession();
  redirect("/sign-in");
}
