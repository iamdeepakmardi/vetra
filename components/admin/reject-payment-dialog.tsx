"use client";

import * as React from "react";
import { XCircle } from "lucide-react";
import { rejectPayment } from "@/lib/actions/admin-payments";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";

const PRESET_REASONS = [
  "UTR reference number not found in agency bank account.",
  "Amount received does not match the requested subscription duration.",
  "Duplicate UTR reference submission.",
  "Payment was reversed or declined by the issuing bank.",
];

export function RejectPaymentDialog({
  paymentId,
  utrNumber,
  amount,
  orgName,
}: {
  paymentId: string;
  utrNumber?: string | null;
  amount: number;
  orgName?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [reason, setReason] = React.useState(PRESET_REASONS[0]);
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleReject(e: React.FormEvent) {
    e.preventDefault();
    if (!reason.trim()) {
      setError("Please specify a rejection reason.");
      return;
    }

    setError(null);
    startTransition(async () => {
      const res = await rejectPayment(paymentId, reason.trim());
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive hover:bg-destructive/10 h-7 text-xs"
          />
        }
      >
        <XCircle className="size-3" /> Reject
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reject Payment Submission</DialogTitle>
          <DialogDescription>
            Decline UTR #{utrNumber || "N/A"} (₹{amount.toLocaleString("en-IN")}
            ) for {orgName}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleReject} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">
              Select Standard Reason
            </Label>
            <div className="space-y-1.5">
              {PRESET_REASONS.map((preset) => (
                <label
                  key={preset}
                  className="flex items-start gap-2 p-2 rounded border bg-muted/30 hover:bg-muted/50 cursor-pointer text-xs"
                >
                  <input
                    type="radio"
                    name="preset-reason"
                    checked={reason === preset}
                    onChange={() => setReason(preset)}
                    className="mt-0.5"
                  />
                  <span>{preset}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="custom-reason" className="text-xs font-medium">
              Notes for Audit Log / Client Record
            </Label>
            <Textarea
              id="custom-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="text-xs min-h-16"
              required
            />
          </div>

          {error && (
            <p className="text-xs text-destructive font-medium" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOpen(false)}
              className="text-xs h-8"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              size="sm"
              disabled={isPending}
              className="text-xs h-8 gap-1.5"
            >
              {isPending ? <Spinner className="size-3.5" /> : null}
              {isPending ? "Rejecting…" : "Confirm Rejection"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
