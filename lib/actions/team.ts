"use server";

import { revalidatePath } from "next/cache";
import { requireOrg, orgDocId } from "@/lib/tenant";
import { readClient, writeClient } from "@/lib/sanity/client";
import { hashPassword } from "@/lib/auth/password";

export async function createTeamMember(
  formData: FormData,
): Promise<{ ok: true } | { error: string }> {
  const { orgId, org } = await requireOrg();

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!name) return { error: "Name is required" };
  if (!email || !email.includes("@"))
    return { error: "Valid email is required" };
  if (!password || password.length < 6)
    return { error: "Password must be at least 6 characters" };

  // Check seat count
  const maxSeats = org?.quotas?.maxSeats || 5;
  const currentCount = await readClient.fetch<number>(
    `count(*[_type == "user" && orgId == $orgId])`,
    { orgId },
  );

  if (currentCount >= maxSeats) {
    return {
      error: `Seat limit reached (${currentCount}/${maxSeats}). Contact your agency administrator to increase seats.`,
    };
  }

  // Check if email already exists
  const existing = await readClient.fetch<string | null>(
    `*[_type == "user" && email == $email][0]._id`,
    { email },
  );
  if (existing) {
    return { error: "A user with this email address already exists." };
  }

  const passwordHash = await hashPassword(password);
  const docId = orgDocId(orgId);

  await writeClient.create({
    _type: "user",
    email,
    name,
    passwordHash,
    role: "client_member",
    orgId,
    organization: { _type: "reference", _ref: docId },
    isActive: true,
    createdAt: new Date().toISOString(),
  });

  revalidatePath("/dashboard/org");
  return { ok: true };
}
