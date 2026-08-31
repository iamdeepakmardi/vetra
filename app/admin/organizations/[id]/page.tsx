import Link from "next/link";
import { notFound } from "next/navigation";
import { readClient } from "@/lib/sanity/client";
import { getAdminSession } from "@/lib/auth/session";
import {
  updateOrganizationSettings,
  impersonateWorkspace,
  resetClientPassword,
} from "@/lib/actions/admin-orgs";
import { DetailHero } from "@/components/shell/panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Building2,
  Users,
  LogIn,
  KeyRound,
  HardDrive,
  Sparkles,
} from "lucide-react";

type OrgDetail = {
  _id: string;
  name: string;
  slug?: string;
  plan?: string;
  subscriptionStatus?: "active" | "expired" | "suspended" | "trial";
  validUntil?: string | null;
  featureFlags?: {
    ai_agent?: boolean;
    unlimited_jobs?: boolean;
    unlimited_candidates?: boolean;
  };
  quotas?: {
    maxJobs?: number;
    maxCandidates?: number;
    maxSeats?: number;
    maxStorageMb?: number;
  };
  notes?: string;
  createdAt?: string;
};

type ClientUser = {
  _id: string;
  name: string;
  email: string;
  role: string;
  isActive?: boolean;
  createdAt?: string;
};

export default async function AdminOrgDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await getAdminSession();
  const resolvedParams = await params;
  const orgId = resolvedParams.id;

  const [org, users] = await Promise.all([
    readClient.fetch<OrgDetail | null>(
      `*[_type == "organization" && (_id == $docId || slug == $orgId)][0]{
        _id,
        name,
        slug,
        plan,
        subscriptionStatus,
        validUntil,
        featureFlags,
        quotas,
        notes,
        createdAt
      }`,
      { orgId, docId: `org.${orgId}` },
    ),
    readClient.fetch<ClientUser[]>(
      `*[_type == "user" && orgId == $orgId] | order(createdAt asc){
        _id,
        name,
        email,
        role,
        isActive,
        createdAt
      }`,
      { orgId },
    ),
  ]);

  if (!org) {
    notFound();
  }

  const formattedValidUntil = org.validUntil
    ? new Date(org.validUntil).toISOString().split("T")[0]
    : "";

  async function handleUpdate(formData: FormData) {
    "use server";
    await updateOrganizationSettings(formData);
  }

  const isExpired =
    org.subscriptionStatus === "expired" ||
    (org.validUntil && new Date(org.validUntil).getTime() < Date.now());

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Detail Hero */}
      <DetailHero
        backHref="/organizations"
        backLabel="Back to All Workspaces"
        avatar={
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border bg-muted text-foreground">
            <Building2 className="size-6 text-[#9F8BEF]" />
          </div>
        }
        title={org.name}
        titleBadge={
          <Badge
            variant="outline"
            className="uppercase font-mono text-[10px] px-2 py-0.5"
          >
            {org.plan || "pro"}
          </Badge>
        }
        subtitle={`Workspace ID: ${orgId}`}
        meta={
          <div className="flex items-center gap-2">
            {isExpired ? (
              <Badge className="bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20 text-xs">
                Status: Expired
              </Badge>
            ) : (
              <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-xs">
                Status: {org.subscriptionStatus || "active"}
              </Badge>
            )}
            <span className="text-xs font-mono text-muted-foreground">
              {users.length} recruiter accounts
            </span>
          </div>
        }
        actions={
          <form action={impersonateWorkspace.bind(null, orgId)}>
            <Button
              type="submit"
              size="sm"
              className="bg-[#131120] text-white hover:bg-[#201d33] dark:bg-white dark:text-black font-medium h-8 text-xs gap-1.5"
            >
              <LogIn className="size-3.5" /> Login to Client Dashboard
            </Button>
          </form>
        }
      />

      {/* Configuration Form */}
      <form action={handleUpdate} className="space-y-6">
        <input type="hidden" name="orgId" value={orgId} />

        {/* Core Workspace Settings */}
        <div className="bg-card border rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold flex items-center gap-2 border-b pb-3">
            <Building2 className="size-4 text-[#9F8BEF]" /> Core Subscription &
            Status
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Workspace Name</Label>
              <Input
                name="name"
                defaultValue={org.name}
                className="text-xs h-8"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Subscription Plan</Label>
              <select
                name="plan"
                defaultValue={org.plan || "pro"}
                className="w-full h-8 px-2.5 rounded-md border bg-card text-foreground text-xs"
              >
                <option value="starter">Starter Desk</option>
                <option value="pro">Pro Desk (Full CRM + AI)</option>
                <option value="scale">Scale Agency</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Status</Label>
              <select
                name="subscriptionStatus"
                defaultValue={org.subscriptionStatus || "active"}
                className="w-full h-8 px-2.5 rounded-md border bg-card text-foreground text-xs"
              >
                <option value="active">Active (Full Access)</option>
                <option value="expired">Expired (Redirects to Billing)</option>
                <option value="suspended">Suspended (Locked)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">
                Valid Until (Expiry Date)
              </Label>
              <Input
                type="date"
                name="validUntil"
                defaultValue={formattedValidUntil}
                className="text-xs h-8"
              />
            </div>
          </div>
        </div>

        {/* Feature Flags */}
        <div className="bg-card border rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Sparkles className="size-4 text-[#EE5A0E]" /> Feature
              Entitlements
            </h2>
            <span className="text-[11px] text-muted-foreground">
              Controlled by `has({`{ feature }`})` across client app
            </span>
          </div>

          <div className="space-y-3">
            <label className="flex items-start gap-3 p-3 rounded-lg border bg-muted/20 hover:bg-muted/40 cursor-pointer">
              <input
                type="checkbox"
                name="ai_agent"
                defaultChecked={org.featureFlags?.ai_agent !== false}
                className="mt-0.5 rounded border-input"
              />
              <div>
                <p className="text-xs font-semibold">
                  AI Talent Agent (Vetra MCP)
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Enables Ask Vetra floating dock and semantic sourcing
                  assistant.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 rounded-lg border bg-muted/20 hover:bg-muted/40 cursor-pointer">
              <input
                type="checkbox"
                name="unlimited_jobs"
                defaultChecked={org.featureFlags?.unlimited_jobs !== false}
                className="mt-0.5 rounded border-input"
              />
              <div>
                <p className="text-xs font-semibold">Unlimited Jobs</p>
                <p className="text-[11px] text-muted-foreground">
                  If disabled, restricts client to starter quota (1 active job).
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 rounded-lg border bg-muted/20 hover:bg-muted/40 cursor-pointer">
              <input
                type="checkbox"
                name="unlimited_candidates"
                defaultChecked={
                  org.featureFlags?.unlimited_candidates !== false
                }
                className="mt-0.5 rounded border-input"
              />
              <div>
                <p className="text-xs font-semibold">
                  Unlimited Talent Candidates
                </p>
                <p className="text-[11px] text-muted-foreground">
                  If disabled, restricts talent candidate pool to 25 CVs.
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* Quotas & Storage Limits */}
        <div className="bg-card border rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold flex items-center gap-2 border-b pb-3">
            <HardDrive className="size-4 text-sky-500" /> Quotas & Storage
            Limits
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">
                Recruiter Seat Limit
              </Label>
              <Input
                type="number"
                name="maxSeats"
                defaultValue={org.quotas?.maxSeats ?? 5}
                className="text-xs h-8 font-mono"
              />
              <p className="text-[11px] text-muted-foreground">
                Maximum teammates allowed
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">
                Dedicated Storage (MB)
              </Label>
              <Input
                type="number"
                name="maxStorageMb"
                defaultValue={org.quotas?.maxStorageMb ?? 2000}
                className="text-xs h-8 font-mono"
              />
              <p className="text-[11px] text-muted-foreground">
                CVs & attachment limit
              </p>
            </div>
          </div>
        </div>

        {/* Internal Agency Notes */}
        <div className="bg-card border rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold flex items-center gap-2 border-b pb-3">
            Internal Agency Notes
          </h2>
          <textarea
            name="notes"
            rows={2}
            defaultValue={org.notes || ""}
            placeholder="Special commercial terms, UPI payment reference, bank contract..."
            className="w-full text-xs p-3 rounded-lg border bg-card text-foreground"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="submit"
            className="bg-[#131120] text-white hover:bg-[#201d33] dark:bg-white dark:text-black font-medium text-xs h-9 px-5"
          >
            Save Workspace Changes
          </Button>
        </div>
      </form>

      {/* Recruiter Accounts in this Workspace */}
      <div className="bg-card border rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-semibold flex items-center gap-2 border-b pb-3">
          <Users className="size-4 text-[#9F8BEF]" /> Client Recruiter Accounts
          ({users.length})
        </h2>

        <div className="divide-y">
          {users.map((u) => (
            <div
              key={u._id}
              className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div>
                <p className="text-xs font-semibold">{u.name}</p>
                <p className="text-[11px] font-mono text-muted-foreground">
                  {u.email}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <Badge variant="outline" className="text-[10px] font-mono">
                  {u.role}
                </Badge>

                {/* Quick Password Reset */}
                <form
                  action={async (formData: FormData) => {
                    "use server";
                    const newPassword = String(formData.get("newPassword"));
                    await resetClientPassword(u._id, newPassword);
                  }}
                  className="flex items-center gap-1.5"
                >
                  <Input
                    name="newPassword"
                    placeholder="New password..."
                    className="h-7 text-[11px] w-32 font-mono"
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    className="h-7 text-[11px] gap-1"
                  >
                    <KeyRound className="size-3" /> Reset
                  </Button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
