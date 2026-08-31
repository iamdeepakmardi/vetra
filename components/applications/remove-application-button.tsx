"use client";

import * as React from "react";
import { X, Trash2 } from "lucide-react";
import { deleteApplication } from "@/lib/actions/applications";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function RemoveApplicationButton({
  applicationId,
  candidateName,
  jobTitle,
  variant = "icon",
}: {
  applicationId: string;
  candidateName?: string | null;
  jobTitle?: string | null;
  variant?: "icon" | "button";
}) {
  const [open, setOpen] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleDelete(e: React.MouseEvent) {
    e.stopPropagation();
    setError(null);
    startTransition(async () => {
      const res = await deleteApplication(applicationId);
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
          variant === "icon" ? (
            <Button
              size="icon"
              variant="ghost"
              className="text-muted-foreground hover:text-destructive size-6 shrink-0 relative z-10"
              title="Remove from job pipeline"
              onClick={(e: React.MouseEvent) => e.stopPropagation()}
            />
          ) : (
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive hover:bg-destructive/10 text-xs h-7 gap-1"
              onClick={(e: React.MouseEvent) => e.stopPropagation()}
            />
          )
        }
      >
        {variant === "icon" ? (
          <X className="size-3.5" />
        ) : (
          <>
            <Trash2 className="size-3" /> Remove
          </>
        )}
      </DialogTrigger>
      <DialogContent
        className="sm:max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle>Remove from job pipeline</DialogTitle>
          <DialogDescription>
            {candidateName && jobTitle
              ? `Remove ${candidateName} from ${jobTitle}?`
              : "Remove this candidate application from the job pipeline?"}
          </DialogDescription>
        </DialogHeader>

        <p className="text-xs text-muted-foreground py-2">
          This will unlink the candidate from this job and remove any attached
          interview debriefs. The candidate profile itself will not be deleted.
        </p>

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
            type="button"
            variant="destructive"
            size="sm"
            disabled={isPending}
            onClick={handleDelete}
            className="text-xs h-8 gap-1.5"
          >
            {isPending ? <Spinner className="size-3.5" /> : null}
            {isPending ? "Removing…" : "Remove Application"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
