"use client";

import * as React from "react";
import { Pencil, Trash2 } from "lucide-react";
import { updateInterview, deleteInterview } from "@/lib/actions/interviews";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const OUTCOME_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "pass", label: "Pass" },
  { value: "fail", label: "Fail" },
] as const;

export function EditInterviewDialog({
  interviewId,
  candidateId,
  initialRoundName,
  initialScheduledAt,
  initialInterviewer,
  initialFeedbackText,
  initialOutcome,
}: {
  interviewId: string;
  candidateId: string;
  initialRoundName: string;
  initialScheduledAt?: string | null;
  initialInterviewer?: string | null;
  initialFeedbackText?: string | null;
  initialOutcome?: string | null;
}) {
  const [open, setOpen] = React.useState(false);
  const [outcome, setOutcome] = React.useState<string>(
    initialOutcome ?? "pending",
  );
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const [isDeleting, setIsDeleting] = React.useState(false);

  const formattedScheduledAt = initialScheduledAt
    ? new Date(initialScheduledAt).toISOString().slice(0, 16)
    : "";

  function handleUpdate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const scheduledAtRaw = String(data.get("scheduledAt") ?? "");
    const scheduledAtDate = scheduledAtRaw ? new Date(scheduledAtRaw) : null;
    const scheduledAt =
      scheduledAtDate && !Number.isNaN(scheduledAtDate.getTime())
        ? scheduledAtDate.toISOString()
        : "";

    startTransition(async () => {
      const res = await updateInterview({
        interviewId,
        candidateId,
        roundName: String(data.get("roundName") ?? ""),
        scheduledAt,
        interviewer: String(data.get("interviewer") ?? ""),
        feedbackText: String(data.get("feedbackText") ?? ""),
        outcome,
      });

      if ("error" in res) {
        setError(res.error);
        return;
      }

      setError(null);
      setOpen(false);
    });
  }

  function handleDelete() {
    if (!confirm("Are you sure you want to delete this interview debrief?"))
      return;
    setIsDeleting(true);
    startTransition(async () => {
      const res = await deleteInterview(interviewId, candidateId);
      setIsDeleting(false);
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
            size="icon"
            variant="ghost"
            className="text-muted-foreground hover:text-foreground size-6"
            title="Edit interview"
          />
        }
      >
        <Pencil className="size-3" />
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit interview debrief</DialogTitle>
          <DialogDescription>
            Update notes, outcome, or scheduling details for this round.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleUpdate} className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="edit-round">Round Name</Label>
            <Input
              id="edit-round"
              name="roundName"
              defaultValue={initialRoundName}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="edit-scheduled">Scheduled at</Label>
              <Input
                id="edit-scheduled"
                name="scheduledAt"
                type="datetime-local"
                defaultValue={formattedScheduledAt}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-interviewer">Interviewer</Label>
              <Input
                id="edit-interviewer"
                name="interviewer"
                defaultValue={initialInterviewer ?? ""}
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="edit-outcome">Outcome</Label>
            <Select
              value={outcome}
              onValueChange={(val) => setOutcome(val ?? "pending")}
              items={OUTCOME_OPTIONS.map((o) => ({ ...o }))}
            >
              <SelectTrigger id="edit-outcome" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {OUTCOME_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="edit-feedback">Debrief & Feedback</Label>
            <Textarea
              id="edit-feedback"
              name="feedbackText"
              defaultValue={initialFeedbackText ?? ""}
              className="min-h-28 text-sm"
              placeholder="Interviewer notes and candidate answers..."
            />
          </div>

          {error && (
            <p className="text-destructive text-xs" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between pt-2 border-t">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleDelete}
              disabled={isPending || isDeleting}
              className="text-destructive hover:bg-destructive/10 text-xs h-8 gap-1.5"
            >
              <Trash2 className="size-3.5" />
              {isDeleting ? "Deleting…" : "Delete debrief"}
            </Button>

            <div className="flex items-center gap-2">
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
                size="sm"
                disabled={isPending}
                className="text-xs h-8"
              >
                {isPending ? <Spinner className="size-3.5 mr-1" /> : null}
                {isPending ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
