import Link from "next/link";
import { readClient } from "@/lib/sanity/client";
import { getAdminSession } from "@/lib/auth/session";
import { impersonateWorkspace } from "@/lib/actions/admin-orgs";
import { CreateWorkspaceDialog } from "@/components/admin/create-workspace-dialog";
import { PageHeader } from "@/components/shell/panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Building2,
  Users,
  Briefcase,
  Sparkles,
  LogIn,
  Sliders,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

type OrgRow = {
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
  createdAt?: string;
  userCount?: number;
  jobCount?: number;
  candidateCount?: number;
};

export default async function AdminOrganizationsPage() {
  await getAdminSession();

  const orgs = await readClient.fetch<OrgRow[]>(
    `*[_type == "organization"] | order(createdAt desc){
      _id,
      name,
      slug,
      plan,
      subscriptionStatus,
      validUntil,
      featureFlags,
      quotas,
      createdAt,
      "userCount": count(*[_type == "user" && (orgId == string::split(^._id, ".")[1] || orgId == ^.slug)]),
      "jobCount": count(*[_type == "job" && (orgId == string::split(^._id, ".")[1] || orgId == ^.slug)]),
      "candidateCount": count(*[_type == "candidate" && (orgId == string::split(^._id, ".")[1] || orgId == ^.slug)])
    }`,
  );

  const activeCount = orgs.filter(
    (o) =>
      o.subscriptionStatus !== "expired" &&
      (!o.validUntil || new Date(o.validUntil).getTime() > Date.now()),
  ).length;

  const totalJobs = orgs.reduce((acc, o) => acc + (o.jobCount || 0), 0);
  const totalCandidates = orgs.reduce(
    (acc, o) => acc + (o.candidateCount || 0),
    0,
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Client Agency Workspaces"
        description="Provision, manage feature entitlements, storage quotas, and client accounts."
        actions={<CreateWorkspaceDialog />}
      />

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Building2 className="size-3.5 text-[#9F8BEF]" /> Workspaces
          </p>
          <p className="text-2xl font-bold mt-1 font-mono">{orgs.length}</p>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            {activeCount} active subscriptions
          </span>
        </div>

        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Briefcase className="size-3.5 text-sky-500" /> Managed Roles
          </p>
          <p className="text-2xl font-bold mt-1 font-mono">{totalJobs}</p>
          <span className="text-[11px] text-muted-foreground">
            across all clients
          </span>
        </div>

        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Users className="size-3.5 text-violet-500" /> Talent Pool
          </p>
          <p className="text-2xl font-bold mt-1 font-mono">{totalCandidates}</p>
          <span className="text-[11px] text-muted-foreground">
            candidates tracked
          </span>
        </div>

        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Sparkles className="size-3.5 text-[#EE5A0E]" /> AI Agent
          </p>
          <p className="text-2xl font-bold mt-1 font-mono">
            {orgs.filter((o) => o.featureFlags?.ai_agent !== false).length}
          </p>
          <span className="text-[11px] text-muted-foreground">
            clients enabled
          </span>
        </div>
      </div>

      {/* Organizations Table */}
      <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
        <div className="px-5 py-3 border-b flex items-center justify-between">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Building2 className="size-4 text-muted-foreground" /> All Client
            Workspaces
          </h2>
          <span className="text-xs font-mono text-muted-foreground">
            {orgs.length} registered
          </span>
        </div>

        {orgs.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground text-sm">
            No agency workspaces found. Click &quot;Provision Workspace&quot; to
            create your first client.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-muted/50 text-muted-foreground uppercase font-mono tracking-wider border-b text-[10px]">
                <tr>
                  <th className="py-3 px-4">Workspace / Client</th>
                  <th className="py-3 px-4">Plan & Status</th>
                  <th className="py-3 px-4">Subscription Validity</th>
                  <th className="py-3 px-4">Enabled Features</th>
                  <th className="py-3 px-4">Usage</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y text-foreground/90">
                {orgs.map((org) => {
                  const orgId = org.slug || org._id.replace("org.", "");
                  const isExpired =
                    org.subscriptionStatus === "expired" ||
                    (org.validUntil &&
                      new Date(org.validUntil).getTime() < Date.now());

                  return (
                    <tr
                      key={org._id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      {/* Workspace Name & Info */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-foreground text-sm">
                          {org.name}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground mt-0.5">
                          <span>{orgId}</span>
                          <span>·</span>
                          <span>{org.userCount ?? 1} recruiters</span>
                        </div>
                      </td>

                      {/* Plan & Status */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <Badge
                            variant="outline"
                            className="uppercase font-mono text-[10px] px-1.5 py-0"
                          >
                            {org.plan || "pro"}
                          </Badge>
                          {isExpired ? (
                            <Badge className="bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20 text-[10px] px-1.5 py-0">
                              <AlertCircle className="size-2.5 mr-0.5" />{" "}
                              Expired
                            </Badge>
                          ) : (
                            <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] px-1.5 py-0">
                              <CheckCircle2 className="size-2.5 mr-0.5" />{" "}
                              Active
                            </Badge>
                          )}
                        </div>
                      </td>

                      {/* Validity */}
                      <td className="py-3.5 px-4 font-mono text-[11.5px] text-muted-foreground">
                        {org.validUntil ? (
                          <span
                            className={
                              isExpired ? "text-rose-500 font-semibold" : ""
                            }
                          >
                            {new Date(org.validUntil).toLocaleDateString(
                              "en-IN",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              },
                            )}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">
                            Lifetime / Active
                          </span>
                        )}
                      </td>

                      {/* Feature Flags */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1">
                          {org.featureFlags?.ai_agent !== false ? (
                            <Badge
                              variant="outline"
                              className="border-[#9F8BEF]/30 bg-[#9F8BEF]/10 text-[#9F8BEF] text-[9.5px]"
                            >
                              AI Agent
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="opacity-40 text-[9.5px]"
                            >
                              No AI
                            </Badge>
                          )}
                          {org.featureFlags?.unlimited_jobs !== false ? (
                            <Badge variant="outline" className="text-[9.5px]">
                              Unltd Jobs
                            </Badge>
                          ) : null}
                          {org.featureFlags?.unlimited_candidates !== false ? (
                            <Badge variant="outline" className="text-[9.5px]">
                              Unltd Talent
                            </Badge>
                          ) : null}
                        </div>
                      </td>

                      {/* Usage */}
                      <td className="py-3.5 px-4 font-mono text-[11.5px] text-muted-foreground">
                        <span>{org.jobCount ?? 0} jobs</span> ·{" "}
                        <span>{org.candidateCount ?? 0} candidates</span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link href={`/organizations/${orgId}`}>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs gap-1"
                            >
                              <Sliders className="size-3" /> Controls
                            </Button>
                          </Link>

                          <form action={impersonateWorkspace.bind(null, orgId)}>
                            <Button
                              type="submit"
                              size="sm"
                              className="bg-[#131120] text-white hover:bg-[#201d33] dark:bg-white dark:text-black font-medium h-7 text-xs gap-1"
                            >
                              <LogIn className="size-3" /> Login
                            </Button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
