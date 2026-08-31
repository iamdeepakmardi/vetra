"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Trash2, AlertTriangle } from "lucide-react";
import { deleteCompany } from "@/lib/actions/companies";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";

export function DeleteCompanyDialog({
  companyId,
  companyName,
  jobsCount,
}: {
  companyId: string;
  companyName: string;
  jobsCount: number;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const hasLinkedJobs = jobsCount > 0;

  function handleDelete() {
    setError(null);
    startTransition(async () => {
      const res = await deleteCompany(companyId);
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setOpen(false);
      router.push("/dashboard/companies");
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="text-destructive hover:bg-destructive/10 text-xs h-8 gap-1.5"
          />
        }
      >
        <Trash2 className="size-3.5" /> Delete
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete client company</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete {companyName}? This action cannot be
            undone.
          </DialogDescription>
        </DialogHeader>

        <div className="py-3 space-y-3">
          {hasLinkedJobs ? (
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="size-4 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Cannot delete company with active jobs
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  This company has {jobsCount} job role(s) linked to it. You
                  must reassign or remove those jobs before deleting this
                  client.
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Deleting this company will remove it from the client ledger and
              command search.
            </p>
          )}

          {error && (
            <p className="text-xs text-destructive font-medium" role="alert">
              {error}
            </p>
          )}
        </div>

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
            disabled={hasLinkedJobs || isPending}
            onClick={handleDelete}
            className="text-xs h-8 gap-1.5"
          >
            {isPending ? <Spinner className="size-3.5" /> : null}
            {isPending ? "Deleting…" : "Delete Company"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
