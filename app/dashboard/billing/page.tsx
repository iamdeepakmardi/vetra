import { requireOrg } from "@/lib/tenant";
import { readClient } from "@/lib/sanity/client";
import {
  DirectUpiBilling,
  type PaymentHistoryItem,
} from "@/components/billing/direct-upi-billing";
import { PageHeader } from "@/components/shell/panels";

export default async function BillingPage() {
  const { orgId, org, isExpired } = await requireOrg();

  const payments = await readClient.fetch<PaymentHistoryItem[]>(
    `*[_type == "paymentRecord" && orgId == $orgId] | order(submittedAt desc)[0...20]{
      _id,
      amount,
      currency,
      utrNumber,
      status,
      billingMonths,
      submittedAt
    }`,
    { orgId },
  );

  const daysLeft = org?.validUntil
    ? Math.ceil(
        (new Date(org.validUntil).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
      )
    : null;

  return (
    <div className="flex flex-col gap-6 pb-6">
      <PageHeader
        title="Subscription & Direct Billing"
        description="Renew your workspace subscription directly via UPI or Bank Transfer."
      />

      <DirectUpiBilling
        orgName={org?.name || "Agency Workspace"}
        plan={org?.plan || "Pro Desk"}
        validUntil={org?.validUntil || null}
        daysLeft={daysLeft}
        isExpired={isExpired}
        payments={payments}
      />
    </div>
  );
}
