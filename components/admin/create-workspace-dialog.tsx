"use client";

import { useState, useTransition } from "react";
import { createClientOrganization } from "@/lib/actions/admin-orgs";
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
import { Plus, Copy, Check, Sparkles, Loader2 } from "lucide-react";

export function CreateWorkspaceDialog() {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [createdInfo, setCreatedInfo] = useState<{
    orgId: string;
    email: string;
    password?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const [generatedPassword, setGeneratedPassword] = useState(
    () => Math.random().toString(36).slice(-8) + "!Ag1",
  );

  const handleGeneratePassword = () => {
    const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$";
    let pass = "";
    for (let i = 0; i < 10; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setGeneratedPassword(pass);
  };

  const handleSubmit = (formData: FormData) => {
    setError(null);
    const passwordUsed = String(formData.get("password") || generatedPassword);
    startTransition(async () => {
      const res = await createClientOrganization(formData);
      if ("error" in res) {
        setError(res.error);
      } else {
        setCreatedInfo({
          orgId: res.orgId,
          email: res.email,
          password: passwordUsed,
        });
      }
    });
  };

  const copyCredentials = () => {
    if (!createdInfo) return;
    const clientUrl =
      typeof window !== "undefined"
        ? window.location.origin
            .replace(/^http:\/\/admin\./, "http://")
            .replace(/^https:\/\/admin\./, "https://")
        : "";
    const text = `🎉 Your Vetra CRM Workspace is Ready!\n\nPortal: ${clientUrl}/sign-in\nEmail: ${createdInfo.email}\nPassword: ${createdInfo.password}\n\nPlease login and bookmark your dashboard!`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            size="sm"
            className="bg-[#131120] text-white hover:bg-[#201d33] dark:bg-white dark:text-black font-medium text-xs gap-1.5 h-8"
          />
        }
      >
        <Plus className="size-3.5" /> Provision Client Workspace
      </DialogTrigger>

      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold tracking-tight">
            {createdInfo
              ? "Workspace Created Successfully!"
              : "Provision Client Agency Workspace"}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground text-xs">
            {createdInfo
              ? "Share these login credentials directly with the client."
              : "Create the workspace, assign initial admin credentials, and configure feature flags."}
          </DialogDescription>
        </DialogHeader>

        {createdInfo ? (
          <div className="space-y-4 py-3">
            <div className="p-4 bg-muted/50 border rounded-lg space-y-2.5">
              <p className="text-[11px] font-semibold text-[#9F8BEF] uppercase font-mono tracking-wider">
                Client Credentials Ready to Share
              </p>
              <div className="space-y-1.5 text-xs font-mono bg-card p-3 rounded border text-foreground">
                <p>
                  <span className="text-muted-foreground">Login URL:</span>{" "}
                  {typeof window !== "undefined"
                    ? window.location.origin
                        .replace(/^http:\/\/admin\./, "http://")
                        .replace(/^https:\/\/admin\./, "https://")
                    : ""}
                  /sign-in
                </p>
                <p>
                  <span className="text-muted-foreground">Email:</span>{" "}
                  {createdInfo.email}
                </p>
                <p>
                  <span className="text-muted-foreground">Password:</span>{" "}
                  {createdInfo.password}
                </p>
              </div>
            </div>

            <Button
              onClick={copyCredentials}
              className="w-full bg-[#131120] text-white hover:bg-[#201d33] dark:bg-white dark:text-black font-medium text-xs h-9 gap-2"
            >
              {copied ? (
                <Check className="size-3.5" />
              ) : (
                <Copy className="size-3.5" />
              )}
              {copied
                ? "Copied to Clipboard!"
                : "Copy Welcome Message & Credentials"}
            </Button>

            <Button
              variant="outline"
              onClick={() => {
                setCreatedInfo(null);
                setOpen(false);
              }}
              className="w-full text-xs h-8"
            >
              Close
            </Button>
          </div>
        ) : (
          <form action={handleSubmit} className="space-y-4 py-2">
            {error ? (
              <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-xs font-medium">
                {error}
              </div>
            ) : null}

            {/* Org Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-medium">
                  Client Agency Name *
                </Label>
                <Input
                  name="name"
                  required
                  placeholder="Apex Search Partners"
                  className="text-xs h-8"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium">Subscription Plan</Label>
                <select
                  name="plan"
                  defaultValue="pro"
                  className="w-full h-8 px-2.5 rounded-md border bg-card text-foreground text-xs"
                >
                  <option value="starter">Starter Desk (1 Job, 25 CVs)</option>
                  <option value="pro">Pro Desk (Full CRM + AI Agent)</option>
                  <option value="scale">Scale Agency (Unlimited Team)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-medium">
                  Subscription Duration
                </Label>
                <select
                  name="validMonths"
                  defaultValue="12"
                  className="w-full h-8 px-2.5 rounded-md border bg-card text-foreground text-xs"
                >
                  <option value="1">1 Month</option>
                  <option value="3">3 Months (Quarterly)</option>
                  <option value="6">6 Months</option>
                  <option value="12">12 Months (1 Year)</option>
                  <option value="24">24 Months (2 Years)</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium">Max Storage (MB)</Label>
                <Input
                  name="maxStorageMb"
                  type="number"
                  defaultValue={2000}
                  className="text-xs h-8 font-mono"
                />
              </div>
            </div>

            {/* Client Admin User */}
            <div className="pt-2 border-t space-y-3">
              <p className="text-xs font-semibold text-foreground">
                Initial Client Admin Account
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Full Name *</Label>
                  <Input
                    name="adminName"
                    required
                    placeholder="Rohit Sharma"
                    className="text-xs h-8"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-medium">Login Email *</Label>
                  <Input
                    name="adminEmail"
                    type="email"
                    required
                    placeholder="recruiter@apexsearch.com"
                    className="text-xs h-8"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium">
                    Initial Password
                  </Label>
                  <button
                    type="button"
                    onClick={handleGeneratePassword}
                    className="text-[11px] text-[#9F8BEF] hover:underline flex items-center gap-1 font-mono"
                  >
                    <Sparkles className="size-2.5" /> Re-generate
                  </button>
                </div>
                <Input
                  name="password"
                  value={generatedPassword}
                  onChange={(e) => setGeneratedPassword(e.target.value)}
                  className="text-xs h-8 font-mono"
                />
              </div>
            </div>

            {/* Granular Feature Flags */}
            <div className="pt-2 border-t space-y-2">
              <p className="text-xs font-semibold text-foreground">
                Feature Entitlements
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <label className="flex items-center gap-2 p-2 rounded-lg border bg-muted/30 cursor-pointer hover:bg-muted/50">
                  <input
                    type="checkbox"
                    name="ai_agent"
                    defaultChecked
                    className="rounded border-input text-foreground"
                  />
                  <span>AI Talent Agent</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded-lg border bg-muted/30 cursor-pointer hover:bg-muted/50">
                  <input
                    type="checkbox"
                    name="unlimited_jobs"
                    defaultChecked
                    className="rounded border-input text-foreground"
                  />
                  <span>Unlimited Jobs</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded-lg border bg-muted/30 cursor-pointer hover:bg-muted/50">
                  <input
                    type="checkbox"
                    name="unlimited_candidates"
                    defaultChecked
                    className="rounded border-input text-foreground"
                  />
                  <span>Unlimited Talent</span>
                </label>
              </div>
            </div>

            <div className="pt-3 flex items-center justify-end gap-2">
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
                className="bg-[#131120] text-white hover:bg-[#201d33] dark:bg-white dark:text-black font-medium text-xs h-8 gap-1.5"
              >
                {isPending ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />{" "}
                    Provisioning...
                  </>
                ) : (
                  "Create Workspace & Account"
                )}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
