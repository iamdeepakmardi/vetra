"use client";

import { useState, useTransition } from "react";
import { submitClientPayment } from "@/lib/actions/admin-payments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  QrCode,
  Copy,
  Check,
  Send,
  Loader2,
  AlertCircle,
  Building,
  CreditCard,
  Calendar,
} from "lucide-react";

export type PaymentHistoryItem = {
  _id: string;
  amount: number;
  currency: string;
  utrNumber?: string;
  status: "pending" | "approved" | "rejected";
  billingMonths?: number;
  submittedAt?: string;
};

export function DirectUpiBilling({
  orgName,
  plan,
  validUntil,
  isExpired,
  payments,
}: {
  orgName: string;
  plan: string;
  validUntil: string | null;
  isExpired: boolean;
  payments: PaymentHistoryItem[];
}) {
  const [copiedVpa, setCopiedVpa] = useState(false);
  const [copiedIfsc, setCopiedIfsc] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Agency Payment Details (configurable)
  const upiId = "agency@okhdfcbank";
  const bankDetails = {
    accountName: "Vetra Technologies Agency Pvt Ltd",
    accountNumber: "50200084920194",
    ifsc: "HDFC0000240",
    bank: "HDFC Bank",
  };

  const copy = (text: string, type: "vpa" | "ifsc" | "account") => {
    navigator.clipboard.writeText(text);
    if (type === "vpa") {
      setCopiedVpa(true);
      setTimeout(() => setCopiedVpa(false), 2000);
    } else if (type === "ifsc") {
      setCopiedIfsc(true);
      setTimeout(() => setCopiedIfsc(false), 2000);
    } else {
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 2000);
    }
  };

  const handleSubmit = (formData: FormData) => {
    setError(null);
    setSubmittedSuccess(false);
    startTransition(async () => {
      const res = await submitClientPayment(formData);
      if ("error" in res) {
        setError(res.error);
      } else {
        setSubmittedSuccess(true);
      }
    });
  };

  const daysLeft = validUntil
    ? Math.ceil(
        (new Date(validUntil).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
      )
    : null;

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Current Subscription Status Banner */}
      <div className="rounded-xl border bg-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Current Plan
            </span>
            <Badge
              variant="outline"
              className="uppercase font-mono text-[10px]"
            >
              {plan}
            </Badge>
          </div>
          <h2 className="text-xl font-bold font-display tracking-tight mt-1">
            {orgName}
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
            <Calendar className="size-3.5" />
            {validUntil ? (
              <>
                Valid until{" "}
                <span className="font-semibold text-foreground">
                  {new Date(validUntil).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
                {daysLeft !== null && (
                  <span
                    className={
                      daysLeft <= 5
                        ? "text-rose-500 font-semibold"
                        : "text-emerald-600 dark:text-emerald-400"
                    }
                  >
                    ({daysLeft > 0 ? `${daysLeft} days remaining` : "Expired"})
                  </span>
                )}
              </>
            ) : (
              "Perpetual / Agency Managed"
            )}
          </p>
        </div>

        <div>
          {isExpired ? (
            <Badge className="bg-rose-500/20 text-rose-500 border-rose-500/30 text-xs py-1 px-3">
              Subscription Expired
            </Badge>
          ) : (
            <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs py-1 px-3">
              Active Subscription
            </Badge>
          )}
        </div>
      </div>

      {/* Payment Options Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* UPI & Bank Details Card */}
        <div className="rounded-xl border bg-card p-6 space-y-5">
          <div>
            <h3 className="font-semibold text-base flex items-center gap-2">
              <QrCode className="size-4 text-primary" /> Agency Direct Payment
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Pay directly via any UPI App (GPay, PhonePe, Paytm) or NEFT/IMPS
              bank transfer.
            </p>
          </div>

          {/* UPI ID Box */}
          <div className="p-4 rounded-lg bg-muted/60 border space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Official Agency UPI ID
              </span>
              <button
                type="button"
                onClick={() => copy(upiId, "vpa")}
                className="text-xs text-primary hover:underline flex items-center gap-1 font-medium"
              >
                {copiedVpa ? (
                  <Check className="size-3 text-emerald-500" />
                ) : (
                  <Copy className="size-3" />
                )}
                {copiedVpa ? "Copied" : "Copy VPA"}
              </button>
            </div>
            <p className="font-mono text-sm font-bold text-foreground select-all">
              {upiId}
            </p>
          </div>

          {/* Bank Transfer Details */}
          <div className="space-y-2 text-xs border-t pt-4">
            <p className="font-semibold flex items-center gap-1.5 text-muted-foreground uppercase tracking-wider text-[11px]">
              <Building className="size-3.5" /> Bank Transfer (NEFT / IMPS)
            </p>

            <div className="space-y-2 font-mono text-[12px] bg-muted/30 p-3 rounded border">
              <div className="flex flex-wrap justify-between gap-1">
                <span className="text-muted-foreground">Account Name:</span>
                <span className="font-medium text-foreground">
                  {bankDetails.accountName}
                </span>
              </div>
              <div className="flex flex-wrap justify-between items-center gap-1">
                <span className="text-muted-foreground">Account Number:</span>
                <button
                  type="button"
                  onClick={() => copy(bankDetails.accountNumber, "account")}
                  className="font-semibold text-foreground hover:underline flex items-center gap-1 break-all"
                >
                  {bankDetails.accountNumber}
                  {copiedAccount ? (
                    <Check className="size-2.5 text-emerald-500 shrink-0" />
                  ) : (
                    <Copy className="size-2.5 opacity-60 shrink-0" />
                  )}
                </button>
              </div>
              <div className="flex flex-wrap justify-between items-center gap-1">
                <span className="text-muted-foreground">IFSC Code:</span>
                <button
                  type="button"
                  onClick={() => copy(bankDetails.ifsc, "ifsc")}
                  className="font-semibold text-foreground hover:underline flex items-center gap-1 break-all"
                >
                  {bankDetails.ifsc}
                  {copiedIfsc ? (
                    <Check className="size-2.5 text-emerald-500 shrink-0" />
                  ) : (
                    <Copy className="size-2.5 opacity-60 shrink-0" />
                  )}
                </button>
              </div>
              <div className="flex flex-wrap justify-between gap-1">
                <span className="text-muted-foreground">Bank:</span>
                <span className="font-medium text-foreground">
                  {bankDetails.bank}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Submit UTR Form */}
        <div className="rounded-xl border bg-card p-6 space-y-4">
          <div>
            <h3 className="font-semibold text-base flex items-center gap-2">
              <Send className="size-4 text-primary" /> Submit UPI Reference
              (UTR)
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Once paid, enter your 12-digit transaction number for verification
              and renewal.
            </p>
          </div>

          {submittedSuccess ? (
            <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs space-y-1 text-center">
              <p className="font-semibold">UTR Submitted Successfully!</p>
              <p className="text-[11px] opacity-80">
                Our agency team will verify the transaction and update your
                workspace within a few hours.
              </p>
            </div>
          ) : null}

          {error ? (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs">
              {error}
            </div>
          ) : null}

          <form action={handleSubmit} className="space-y-3.5 text-xs">
            <div className="space-y-1">
              <Label className="text-xs">12-Digit UPI Ref / UTR Number *</Label>
              <Input
                name="utrNumber"
                required
                placeholder="e.g. 423985102948"
                className="font-mono text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Amount Paid (INR) *</Label>
                <Input
                  type="number"
                  name="amount"
                  required
                  defaultValue="4999"
                  className="font-mono text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Subscription Period</Label>
                <select
                  name="billingMonths"
                  defaultValue="1"
                  className="w-full h-9 rounded-md bg-background border px-2 text-xs"
                >
                  <option value="1">1 Month</option>
                  <option value="3">3 Months</option>
                  <option value="6">6 Months</option>
                  <option value="12">1 Year</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Sender Name / Phone Number</Label>
              <Input
                name="submittedBy"
                placeholder="e.g. Rohit / +91 98765 43210"
                className="text-xs"
              />
            </div>

            <Button
              type="submit"
              disabled={isPending}
              className="w-full mt-2 gap-2 text-xs"
            >
              {isPending ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" /> Submitting...
                </>
              ) : (
                <>
                  <Send className="size-3.5" /> Submit UTR for Instant
                  Verification
                </>
              )}
            </Button>
          </form>
        </div>
      </div>

      {/* Payment Submissions Ledger */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="px-5 py-3 border-b flex items-center justify-between">
          <h3 className="text-sm font-semibold">
            Payment History & Submissions
          </h3>
          <span className="text-xs text-muted-foreground font-mono">
            {payments.length} entries
          </span>
        </div>

        {payments.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            No previous payments submitted.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 text-muted-foreground uppercase font-mono text-[10px] border-b">
                <tr>
                  <th className="py-2.5 px-4">UTR Number</th>
                  <th className="py-2.5 px-4">Amount</th>
                  <th className="py-2.5 px-4">Duration</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {payments.map((p) => (
                  <tr key={p._id} className="hover:bg-muted/30">
                    <td className="py-3 px-4 font-mono font-medium">
                      {p.utrNumber || "Direct"}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold">
                      ₹{p.amount?.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4">
                      {p.billingMonths || 1} Month(s)
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        className={
                          p.status === "approved"
                            ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px]"
                            : p.status === "rejected"
                              ? "bg-rose-500/20 text-rose-500 border-rose-500/30 text-[10px]"
                              : "bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px]"
                        }
                      >
                        {p.status === "approved"
                          ? "Approved"
                          : p.status === "rejected"
                            ? "Rejected"
                            : "Pending Verification"}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground font-mono text-[11px]">
                      {p.submittedAt
                        ? new Date(p.submittedAt).toLocaleDateString()
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
