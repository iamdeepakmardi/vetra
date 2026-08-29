import { readClient } from "@/lib/sanity/client";
import { getAdminSession } from "@/lib/auth/session";
import {
  approvePayment,
  rejectPayment,
  recordManualPayment,
} from "@/lib/actions/admin-payments";
import { PageHeader } from "@/components/shell/panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CheckCircle2,
  XCircle,
  Clock,
  CreditCard,
  Building2,
  Plus,
} from "lucide-react";

type PaymentRecordRow = {
  _id: string;
  orgId: string;
  amount: number;
  currency?: string;
  paymentMethod?: string;
  utrNumber?: string;
  status: "pending" | "approved" | "rejected";
  billingMonths?: number;
  submittedBy?: string;
  notes?: string;
  submittedAt?: string;
  verifiedAt?: string;
  orgName?: string;
};

type OrgOption = {
  _id: string;
  name: string;
  clerkOrgId?: string;
  slug?: string;
};

export default async function AdminPaymentsPage() {
  await getAdminSession();

  const [payments, orgs] = await Promise.all([
    readClient.fetch<PaymentRecordRow[]>(
      `*[_type == "paymentRecord"] | order(submittedAt desc)[0...100]{
        _id,
        orgId,
        amount,
        currency,
        paymentMethod,
        utrNumber,
        status,
        billingMonths,
        submittedBy,
        notes,
        submittedAt,
        verifiedAt,
        "orgName": *[_type == "organization" && (_id == "org." + ^.orgId || clerkOrgId == ^.orgId || slug == ^.orgId)][0].name
      }`,
    ),
    readClient.fetch<OrgOption[]>(
      `*[_type == "organization"] | order(name asc){
        _id,
        name,
        clerkOrgId,
        slug
      }`,
    ),
  ]);

  const pendingPayments = payments.filter((p) => p.status === "pending");
  const approvedPayments = payments.filter((p) => p.status === "approved");
  const totalRevenue = approvedPayments.reduce((acc, p) => acc + (p.amount || 0), 0);

  async function handleApprove(id: string) {
    "use server";
    await approvePayment(id);
  }

  async function handleReject(id: string) {
    "use server";
    await rejectPayment(id, "Rejected by agency admin");
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Direct UPI & Bank Payments"
        description="Review client-submitted 12-digit UTR numbers, approve subscriptions, and record manual payments."
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Clock className="size-3.5 text-amber-500" /> Pending Approvals
          </p>
          <p className="text-2xl font-bold mt-1 font-mono">
            {pendingPayments.length}
          </p>
          <span className="text-[11px] text-amber-600 dark:text-amber-400">
            awaiting bank statement check
          </span>
        </div>

        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <CheckCircle2 className="size-3.5 text-emerald-500" /> Approved Subscriptions
          </p>
          <p className="text-2xl font-bold mt-1 font-mono">
            {approvedPayments.length}
          </p>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
            active verified payments
          </span>
        </div>

        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <CreditCard className="size-3.5 text-[#9F8BEF]" /> Direct Bank Inflow
          </p>
          <p className="text-2xl font-bold mt-1 font-mono">
            ₹{totalRevenue.toLocaleString("en-IN")}
          </p>
          <span className="text-[11px] text-[#9F8BEF]">reconciled revenue</span>
        </div>
      </div>

      {/* Pending UTR Approvals */}
      <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
        <div className="px-5 py-3 border-b flex items-center justify-between">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Clock className="size-4 text-amber-500" /> Pending UTR Submissions
          </h2>
          <span className="text-xs text-amber-600 dark:text-amber-400 font-mono font-medium">
            {pendingPayments.length} pending
          </span>
        </div>

        {pendingPayments.length === 0 ? (
          <div className="text-center py-10 text-muted-foreground text-xs">
            No pending payments. All client submissions are verified!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 text-muted-foreground uppercase font-mono tracking-wider border-b text-[10px]">
                <tr>
                  <th className="py-3 px-4">Workspace</th>
                  <th className="py-3 px-4">Submitted By</th>
                  <th className="py-3 px-4">12-Digit UTR Number</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Submitted At</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y text-foreground/90">
                {pendingPayments.map((p) => (
                  <tr key={p._id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-foreground">
                      {p.orgName || p.orgId}
                    </td>
                    <td className="py-3.5 px-4 text-muted-foreground">{p.submittedBy || "Client"}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-[#9F8BEF] text-xs">
                      {p.utrNumber || "N/A"}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-foreground">
                      ₹{p.amount?.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3.5 px-4">{p.billingMonths || 1} Month(s)</td>
                    <td className="py-3.5 px-4 text-muted-foreground">
                      {p.submittedAt ? new Date(p.submittedAt).toLocaleString() : "Just now"}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <form action={handleApprove.bind(null, p._id)}>
                          <Button
                            type="submit"
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium h-7 text-xs gap-1"
                          >
                            <CheckCircle2 className="size-3" /> Approve (+{p.billingMonths || 1}m)
                          </Button>
                        </form>
                        <form action={handleReject.bind(null, p._id)}>
                          <Button
                            type="submit"
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:bg-destructive/10 h-7 text-xs"
                          >
                            <XCircle className="size-3" /> Reject
                          </Button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Manual Offline Payment */}
      <div className="rounded-xl border bg-card p-5">
        <h2 className="text-sm font-semibold flex items-center gap-2 border-b pb-3 mb-4">
          <Plus className="size-4 text-[#9F8BEF]" /> Record Manual / Cash / Bank Wire Payment
        </h2>

        <form
          action={async (formData: FormData) => {
            "use server";
            await recordManualPayment(formData);
          }}
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs"
        >
          <div className="space-y-1">
            <Label className="text-xs font-medium">Select Workspace *</Label>
            <select
              name="orgId"
              required
              className="w-full h-8 px-2.5 rounded-md border bg-card text-foreground text-xs"
            >
              <option value="">Select client...</option>
              {orgs.map((o) => {
                const val = o.clerkOrgId || o._id.replace("org.", "");
                return (
                  <option key={o._id} value={val}>
                    {o.name} ({val})
                  </option>
                );
              })}
            </select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-medium">Amount (₹ INR) *</Label>
            <Input
              type="number"
              name="amount"
              required
              placeholder="4999"
              className="h-8 text-xs font-mono"
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-medium">Extend Months *</Label>
            <select
              name="billingMonths"
              defaultValue="1"
              className="w-full h-8 px-2.5 rounded-md border bg-card text-foreground text-xs"
            >
              <option value="1">1 Month</option>
              <option value="3">3 Months</option>
              <option value="6">6 Months</option>
              <option value="12">12 Months (1 Year)</option>
            </select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-medium">Bank Reference / UTR</Label>
            <Input
              name="utrNumber"
              placeholder="Manual wire # or cash"
              className="h-8 text-xs font-mono"
            />
          </div>

          <div className="sm:col-span-2 md:col-span-3 space-y-1">
            <Label className="text-xs font-medium">Payment Notes</Label>
            <Input
              name="notes"
              placeholder="e.g. Paid via direct NEFT to ICICI account..."
              className="h-8 text-xs"
            />
          </div>

          <div className="flex items-end">
            <Button
              type="submit"
              size="sm"
              className="w-full bg-[#131120] text-white hover:bg-[#201d33] dark:bg-white dark:text-black font-medium text-xs h-8 gap-1"
            >
              <Plus className="size-3.5" /> Record & Extend
            </Button>
          </div>
        </form>
      </div>

      {/* Historical Ledger */}
      <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
        <div className="px-5 py-3 border-b flex items-center justify-between">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <CreditCard className="size-4 text-muted-foreground" /> Payment History Ledger
          </h2>
          <span className="text-xs font-mono text-muted-foreground">
            {payments.length} entries
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/50 text-muted-foreground uppercase font-mono tracking-wider border-b text-[10px]">
              <tr>
                <th className="py-3 px-4">Workspace</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4">Reference / UTR</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y text-foreground/90">
              {payments.map((p) => (
                <tr key={p._id} className="hover:bg-muted/30 transition-colors">
                  <td className="py-3 px-4 font-semibold text-foreground">
                    {p.orgName || p.orgId}
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold text-foreground">
                    ₹{p.amount?.toLocaleString("en-IN")}
                  </td>
                  <td className="py-3 px-4 uppercase text-[11px] font-mono text-muted-foreground">
                    {p.paymentMethod || "UPI"}
                  </td>
                  <td className="py-3 px-4 font-mono text-muted-foreground">
                    {p.utrNumber || "N/A"}
                  </td>
                  <td className="py-3 px-4">
                    {p.status === "approved" ? (
                      <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] px-1.5 py-0">
                        Approved
                      </Badge>
                    ) : p.status === "rejected" ? (
                      <Badge className="bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20 text-[10px] px-1.5 py-0">
                        Rejected
                      </Badge>
                    ) : (
                      <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[10px] px-1.5 py-0">
                        Pending
                      </Badge>
                    )}
                  </td>
                  <td className="py-3 px-4 text-muted-foreground">
                    {p.submittedAt ? new Date(p.submittedAt).toLocaleDateString() : "N/A"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
