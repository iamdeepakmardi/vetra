"use server";

import { revalidatePath } from "next/cache";
import { writeClient, readClient } from "@/lib/sanity/client";
import { getAdminSession } from "@/lib/auth/session";
import { requireOrg, clearOrgCache, orgDocId } from "@/lib/tenant";

export async function approvePayment(
  paymentId: string,
): Promise<{ ok: true } | { error: string }> {
  const admin = await getAdminSession();
  if (!admin) return { error: "Unauthorized" };

  const payment = await readClient.fetch<{
    _id: string;
    orgId: string;
    billingMonths?: number;
    amount: number;
  } | null>(`*[_type == "paymentRecord" && _id == $paymentId][0]`, {
    paymentId,
  });

  if (!payment) return { error: "Payment record not found" };

  const orgDoc = orgDocId(payment.orgId);
  const currentOrg = await readClient.fetch<{
    validUntil?: string | null;
  } | null>(
    `*[_type == "organization" && (_id == $orgDoc || slug == $orgId)][0]{ validUntil }`,
    { orgDoc, orgId: payment.orgId },
  );

  const months = payment.billingMonths || 1;
  const baseDate =
    currentOrg?.validUntil &&
    new Date(currentOrg.validUntil).getTime() > Date.now()
      ? new Date(currentOrg.validUntil)
      : new Date();

  baseDate.setMonth(baseDate.getMonth() + months);

  // 1. Mark payment approved
  await writeClient
    .patch(paymentId)
    .set({
      status: "approved",
      verifiedAt: new Date().toISOString(),
    })
    .commit();

  // 2. Extend organization subscription
  await writeClient
    .patch(orgDoc)
    .set({
      subscriptionStatus: "active",
      validUntil: baseDate.toISOString(),
      syncedAt: new Date().toISOString(),
    })
    .commit();

  clearOrgCache(payment.orgId);
  revalidatePath("/admin/payments");
  revalidatePath("/payments");
  revalidatePath("/admin/organizations");
  revalidatePath("/organizations");
  revalidatePath("/dashboard/billing");
  revalidatePath("/admin", "layout");

  return { ok: true };
}

export async function rejectPayment(
  paymentId: string,
  reason?: string,
): Promise<{ ok: true } | { error: string }> {
  const admin = await getAdminSession();
  if (!admin) return { error: "Unauthorized" };

  await writeClient
    .patch(paymentId)
    .set({
      status: "rejected",
      notes: reason || "Rejected by agency admin",
      verifiedAt: new Date().toISOString(),
    })
    .commit();

  revalidatePath("/admin/payments");
  revalidatePath("/payments");
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function recordManualPayment(formData: FormData) {
  const admin = await getAdminSession();
  if (!admin) throw new Error("Unauthorized");

  const orgId = String(formData.get("orgId") ?? "").trim();
  const amount = Number(formData.get("amount") ?? 0);
  const utrNumber = String(formData.get("utrNumber") ?? "").trim();
  const paymentMethod = String(formData.get("paymentMethod") ?? "upi");
  const billingMonths = Number(formData.get("billingMonths") ?? 1);
  const notes = String(formData.get("notes") ?? "");

  const payment = await writeClient.create({
    _type: "paymentRecord",
    orgId,
    amount,
    currency: "INR",
    paymentMethod,
    utrNumber,
    status: "approved",
    billingMonths,
    notes: notes || "Manually recorded by Super Admin",
    submittedBy: admin.email,
    submittedAt: new Date().toISOString(),
    verifiedAt: new Date().toISOString(),
  });

  await approvePayment(payment._id);
  revalidatePath("/admin/payments");
  revalidatePath("/payments");
  revalidatePath("/admin", "layout");
}

/**
 * Client submission of UPI reference number (UTR)
 */
export async function submitClientPayment(
  formData: FormData,
): Promise<{ ok: true } | { error: string }> {
  const { orgId } = await requireOrg();
  const utrNumber = String(formData.get("utrNumber") ?? "").trim();
  const amount = Number(formData.get("amount") ?? 0);
  const billingMonths = Number(formData.get("billingMonths") ?? 1);
  const submittedBy = String(formData.get("submittedBy") ?? "").trim();

  if (!utrNumber || utrNumber.length < 6) {
    return {
      error: "Please enter a valid 12-digit UPI reference / UTR number.",
    };
  }
  if (!amount || amount <= 0) {
    return { error: "Please specify the payment amount." };
  }

  await writeClient.create({
    _type: "paymentRecord",
    orgId,
    amount,
    currency: "INR",
    paymentMethod: "upi",
    utrNumber,
    status: "pending",
    billingMonths,
    submittedBy,
    submittedAt: new Date().toISOString(),
  });

  revalidatePath("/dashboard/billing");
  return { ok: true };
}
