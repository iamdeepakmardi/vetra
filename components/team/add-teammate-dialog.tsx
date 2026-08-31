"use client";

import { useState, useTransition } from "react";
import { createTeamMember } from "@/lib/actions/team";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { UserPlus, Loader2 } from "lucide-react";

export function AddTeammateDialog({ isAtLimit }: { isAtLimit: boolean }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      const res = await createTeamMember(formData);
      if ("error" in res) {
        setError(res.error);
      } else {
        setOpen(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button disabled={isAtLimit} size="sm" className="gap-1.5" />}
      >
        <UserPlus className="size-3.5" /> Add Teammate
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Recruiter to Agency</DialogTitle>
          <DialogDescription>
            Create login credentials for a recruiter on your team.
          </DialogDescription>
        </DialogHeader>

        <form action={handleSubmit} className="space-y-4 py-2">
          {error ? (
            <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive text-xs rounded-md">
              {error}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-xs">
              Recruiter Name
            </Label>
            <Input id="name" name="name" required placeholder="Alex Kumar" />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-xs">
              Email Address
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              placeholder="alex@agency.com"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-xs">
              Initial Password
            </Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              placeholder="••••••••••••"
            />
          </div>

          <Button type="submit" disabled={isPending} className="w-full">
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin mr-2" />
                Adding Teammate...
              </>
            ) : (
              "Create Teammate Account"
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
