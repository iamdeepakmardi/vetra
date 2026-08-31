"use client";

import { useState, useTransition } from "react";
import { adminLogin } from "@/lib/actions/admin-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Shield, KeyRound, Mail, ArrowRight, Loader2 } from "lucide-react";

export default function AdminLoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      const res = await adminLogin(formData);
      if (res?.error) {
        setError(res.error);
      } else if (res?.success) {
        const isDirectAdmin = window.location.pathname.startsWith("/admin");
        window.location.href = isDirectAdmin
          ? "/admin/organizations"
          : "/organizations";
      }
    });
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-xl relative">
        <div className="mb-6 space-y-1.5 text-center">
          <div className="mx-auto mb-3 flex size-10 items-center justify-center rounded-xl bg-[#9F8BEF]/10 border border-[#9F8BEF]/30 text-[#9F8BEF]">
            <Shield className="size-5" />
          </div>
          <div className="inline-block px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-muted text-muted-foreground">
            Agency Control Plane
          </div>
          <h1 className="font-display text-xl font-bold tracking-tight text-foreground">
            Super Admin Sign-in
          </h1>
          <p className="text-muted-foreground text-xs">
            Manage client workspaces, feature flags, and UPI reconciliations.
          </p>
        </div>

        {error ? (
          <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-center text-xs text-destructive font-medium">
            {error}
          </div>
        ) : null}

        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="admin-email" className="text-xs font-medium">
              Admin Email
            </Label>
            <div className="relative">
              <Mail className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
              <Input
                id="admin-email"
                name="email"
                type="email"
                required
                defaultValue="admin@agency.com"
                placeholder="admin@agency.com"
                className="pl-8 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-password" className="text-xs font-medium">
              Master Password
            </Label>
            <div className="relative">
              <KeyRound className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
              <Input
                id="admin-password"
                name="password"
                type="password"
                required
                defaultValue="AdminPassword123!"
                placeholder="••••••••••••"
                className="pl-8 text-sm font-mono"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={isPending}
            className="w-full bg-[#131120] text-white hover:bg-[#201d33] dark:bg-white dark:text-black font-medium text-xs h-9 mt-2"
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 size-3.5 animate-spin" />
                Authenticating...
              </>
            ) : (
              <>
                Enter Agency Admin
                <ArrowRight className="ml-auto size-3.5" />
              </>
            )}
          </Button>
        </form>

        <div className="mt-6 border-t pt-4 text-center text-[11px] text-muted-foreground">
          Protected agency infrastructure. Restricted access only.
        </div>
      </div>
    </div>
  );
}
