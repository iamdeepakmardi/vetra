"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { writeClient, readClient } from "@/lib/sanity/client";
import { getAdminSession, signSessionToken } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { clearOrgCache, orgDocId } from "@/lib/tenant";

function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export type CreateOrgResult =
  | { ok: true; orgId: string; email: string }
  | { error: string };

export async function createClientOrganization(
  formData: FormData,
): Promise<CreateOrgResult> {
  const adminSession = await getAdminSession();
  if (!adminSession) {
    return { error: "Unauthorized. Super Admin access required." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();
  const adminName = String(formData.get("adminName") ?? "").trim();
  const adminEmail = String(formData.get("adminEmail") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const plan = String(formData.get("plan") ?? "pro");
  const validMonths = Number(
    formData.get("validMonths") || formData.get("durationMonths") || 1,
  );

  const aiAgent =
    formData.get("ai_agent") === "on" || formData.get("flag_ai_agent") === "on";
  const unlimitedJobs =
    formData.get("unlimited_jobs") === "on" ||
    formData.get("flag_unlimited_jobs") === "on";
  const unlimitedCandidates =
    formData.get("unlimited_candidates") === "on" ||
    formData.get("flag_unlimited_candidates") === "on";
  const maxJobs = Number(formData.get("maxJobs") || 10);
  const maxCandidates = Number(formData.get("maxCandidates") || 100);
  const maxSeats = Number(formData.get("maxSeats") || 5);
  const maxStorageMb = Number(formData.get("maxStorageMb") || 1000);

  if (!name) return { error: "Organization name is required." };
  if (!adminEmail || !adminEmail.includes("@")) {
    return { error: "Valid admin email is required." };
  }
  if (!password || password.length < 6) {
    return { error: "Password must be at least 6 characters." };
  }

  const slug = sanitizeSlug(rawSlug || name);
  const orgId = `org_${slug}`;
  const docId = orgDocId(orgId);

  // Check if org already exists
  const existingOrg = await readClient.fetch<string | null>(
    `*[_type == "organization" && (_id == $docId || slug == $slug || clerkOrgId == $orgId)][0]._id`,
    { docId, slug, orgId },
  );
  if (existingOrg) {
    return { error: "An organization with this name/slug already exists." };
  }

  // Check if user email already exists
  const existingUser = await readClient.fetch<string | null>(
    `*[_type == "user" && email == $adminEmail][0]._id`,
    { adminEmail },
  );
  if (existingUser) {
    return { error: "A user with this email already exists." };
  }

  const validUntil = new Date();
  validUntil.setMonth(validUntil.getMonth() + Math.max(1, validMonths));

  const passwordHash = await hashPassword(password);

  // 1. Create Organization in Sanity
  await writeClient.createOrReplace({
    _id: docId,
    _type: "organization",
    name,
    slug,
    clerkOrgId: orgId,
    plan,
    subscriptionStatus: "active",
    validUntil: validUntil.toISOString(),
    featureFlags: {
      ai_agent: aiAgent,
      unlimited_jobs: unlimitedJobs,
      unlimited_candidates: unlimitedCandidates,
    },
    quotas: {
      maxJobs: unlimitedJobs ? undefined : maxJobs,
      maxCandidates: unlimitedCandidates ? undefined : maxCandidates,
      maxSeats,
      maxStorageMb,
    },
    createdAt: new Date().toISOString(),
    syncedAt: new Date().toISOString(),
  });

  // 2. Create Initial Client Admin User in Sanity
  await writeClient.create({
    _type: "user",
    email: adminEmail,
    name: adminName || `${name} Admin`,
    passwordHash,
    role: "client_admin",
    orgId,
    organization: { _type: "reference", _ref: docId },
    isActive: true,
    createdAt: new Date().toISOString(),
  });

  clearOrgCache(orgId);
  revalidatePath("/admin/organizations");
  revalidatePath("/organizations");
  revalidatePath("/admin", "layout");

  return { ok: true, orgId, email: adminEmail };
}

export async function updateOrganizationSettings(
  formData: FormData,
): Promise<{ ok: true } | { error: string }> {
  const adminSession = await getAdminSession();
  if (!adminSession) {
    return { error: "Unauthorized. Super Admin access required." };
  }

  const orgId = String(formData.get("orgId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const plan = String(formData.get("plan") ?? "pro");
  const subscriptionStatus = String(formData.get("subscriptionStatus") ?? "active");
  const validUntilInput = String(formData.get("validUntil") ?? "");

  const aiAgent =
    formData.get("ai_agent") === "on" || formData.get("flag_ai_agent") === "on";
  const unlimitedJobs =
    formData.get("unlimited_jobs") === "on" ||
    formData.get("flag_unlimited_jobs") === "on";
  const unlimitedCandidates =
    formData.get("unlimited_candidates") === "on" ||
    formData.get("flag_unlimited_candidates") === "on";
  const maxJobs = Number(formData.get("maxJobs") || 10);
  const maxCandidates = Number(formData.get("maxCandidates") || 100);
  const maxSeats = Number(formData.get("maxSeats") || 5);
  const maxStorageMb = Number(formData.get("maxStorageMb") || 1000);
  const notes = String(formData.get("notes") ?? "");

  const docId = orgDocId(orgId);

  await writeClient
    .patch(docId)
    .set({
      name,
      plan,
      subscriptionStatus,
      ...(validUntilInput ? { validUntil: new Date(validUntilInput).toISOString() } : {}),
      featureFlags: {
        ai_agent: aiAgent,
        unlimited_jobs: unlimitedJobs,
        unlimited_candidates: unlimitedCandidates,
      },
      quotas: {
        maxJobs: unlimitedJobs ? undefined : maxJobs,
        maxCandidates: unlimitedCandidates ? undefined : maxCandidates,
        maxSeats,
        maxStorageMb,
      },
      notes,
      syncedAt: new Date().toISOString(),
    })
    .commit();

  clearOrgCache(orgId);
  revalidatePath(`/admin/organizations/${orgId}`);
  revalidatePath(`/organizations/${orgId}`);
  revalidatePath("/admin/organizations");
  revalidatePath("/organizations");
  revalidatePath("/admin", "layout");

  return { ok: true };
}

export async function resetClientPassword(
  userId: string,
  newPassword: string,
): Promise<{ ok: true } | { error: string }> {
  const adminSession = await getAdminSession();
  if (!adminSession) return { error: "Unauthorized" };
  if (!newPassword || newPassword.length < 6) {
    return { error: "Password must be at least 6 characters." };
  }

  const hash = await hashPassword(newPassword);
  await writeClient.patch(userId).set({ passwordHash: hash }).commit();
  return { ok: true };
}

/**
 * Super Admin Impersonation:
 * Allows the agency admin to switch context into the client workspace to test or assist them.
 * Passes a signed short-lived transfer token across origins so the client domain can set the session.
 */
export async function impersonateWorkspace(orgId: string) {
  const admin = await getAdminSession();
  if (!admin) redirect("/login");

  const token = await signSessionToken(
    {
      userId: admin.userId,
      email: admin.email,
      name: `${admin.name} (Admin Impersonation)`,
      role: "super_admin",
      orgId,
      impersonatedBy: admin.email,
    },
    "5m",
  );

  const headerList = await headers();
  const host =
    headerList.get("x-forwarded-host") ||
    headerList.get("host") ||
    "localhost:3000";
  const proto =
    headerList.get("x-forwarded-proto") ||
    (host.includes("localhost") ? "http" : "https");
  const mainHost = host.replace(/^admin[.-]/, "");
  const clientOrigin = `${proto}://${mainHost}`;

  redirect(`${clientOrigin}/api/auth/impersonate?token=${token}`);
}
