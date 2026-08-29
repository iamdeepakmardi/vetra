"use client";

import { useState, useTransition } from "react";
import { clientLogin } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowRight, Loader2, Lock, Mail } from "lucide-react";

export function ClientSignInForm() {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      const res = await clientLogin(formData);
      if (res?.error) {
        setError(res.error);
      }
    });
  };

  return (
    <div className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-xl">
      <div className="mb-5 space-y-1 text-center">
        <h2 className="font-display text-xl font-bold tracking-tight">
          Welcome back
        </h2>
        <p className="text-muted-foreground text-xs">
          Enter your agency workspace credentials
        </p>
      </div>

      {error ? (
        <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-center text-xs text-rose-500">
          {error}
        </div>
      ) : null}

      <form action={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-xs font-medium">
            Email Address
          </Label>
          <div className="relative">
            <Mail className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
            <Input
              id="email"
              name="email"
              type="email"
              required
              placeholder="recruiter@agency.com"
              className="pl-8 text-sm"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-xs font-medium">
              Password
            </Label>
          </div>
          <div className="relative">
            <Lock className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
            <Input
              id="password"
              name="password"
              type="password"
              required
              placeholder="••••••••••••"
              className="pl-8 text-sm"
            />
          </div>
        </div>

        <Button
          type="submit"
          disabled={isPending}
          className="w-full bg-[#131120] text-white hover:bg-[#201d33] dark:bg-white dark:text-black font-medium text-xs h-9"
        >
          {isPending ? (
            <>
              <Loader2 className="mr-2 size-3.5 animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign In to Desk
              <ArrowRight className="ml-auto size-3.5" />
            </>
          )}
        </Button>
      </form>

      <div className="mt-6 border-t pt-4 text-center text-xs text-muted-foreground">
        Need an account? Contact your agency administrator or Super Admin.
      </div>
    </div>
  );
}
