import { requireOrg } from "@/lib/tenant";
import { readClient } from "@/lib/sanity/client";
import { PageHeader } from "@/components/shell/panels";
import { Badge } from "@/components/ui/badge";
import { AddTeammateDialog } from "@/components/team/add-teammate-dialog";
import { Users, HardDrive, Briefcase, UserCheck } from "lucide-react";

type Member = {
  _id: string;
  name: string;
  email: string;
  role: string;
  createdAt?: string;
};

export default async function TeamPage() {
  const { orgId, org } = await requireOrg();

  const [members, candidateCount] = await Promise.all([
    readClient.fetch<Member[]>(
      `*[_type == "user" && orgId == $orgId] | order(createdAt asc){
        _id,
        name,
        email,
        role,
        createdAt
      }`,
      { orgId },
    ),
    readClient.fetch<number>(
      `count(*[_type == "candidate" && orgId == $orgId && archived != true])`,
      { orgId },
    ),
  ]);

  const maxSeats = org?.quotas?.maxSeats || 5;
  const isAtLimit = members.length >= maxSeats;

  return (
    <div className="flex flex-col gap-6 pb-6">
      <PageHeader
        title="Agency Team & Quotas"
        description="Manage your recruiters, review plan entitlements, and team access."
        actions={<AddTeammateDialog isAtLimit={isAtLimit} />}
      />

      {/* Quota Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Users className="size-3.5 text-primary" /> Recruiter Seats
          </p>
          <p className="text-2xl font-bold font-mono mt-1">
            {members.length}{" "}
            <span className="text-sm font-normal text-muted-foreground">
              / {maxSeats}
            </span>
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {isAtLimit
              ? "All seats filled"
              : `${maxSeats - members.length} seats available`}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <HardDrive className="size-3.5 text-primary" /> Storage Quota
          </p>
          <p className="text-2xl font-bold font-mono mt-1">
            &lt; 1{" "}
            <span className="text-sm font-normal text-muted-foreground">
              / {org?.quotas?.maxStorageMb || 1000} MB
            </span>
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {candidateCount} talent records (&lt; 1% quota used)
          </p>
        </div>

        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Briefcase className="size-3.5 text-primary" /> Active Plan
          </p>
          <p className="text-2xl font-bold font-mono mt-1 uppercase">
            {org?.plan || "PRO"}
          </p>
          <p className="text-[11px] text-emerald-500 mt-0.5">
            Direct Agency Billing
          </p>
        </div>
      </div>

      {/* Team Member List */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="px-5 py-3 border-b flex items-center justify-between">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <UserCheck className="size-4 text-muted-foreground" /> Team Members
          </h2>
          <span className="text-xs text-muted-foreground font-mono">
            {members.length} members
          </span>
        </div>

        {members.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            No team members added yet. Click &quot;Add Teammate&quot; above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-muted/50 text-muted-foreground uppercase font-mono text-[10px] border-b">
                <tr>
                  <th className="py-2.5 px-4">Name</th>
                  <th className="py-2.5 px-4">Email</th>
                  <th className="py-2.5 px-4">Role</th>
                  <th className="py-2.5 px-4">Added</th>
                </tr>
              </thead>
              <tbody className="divide-y text-foreground/90">
                {members.map((m) => (
                  <tr key={m._id} className="hover:bg-muted/30">
                    <td className="py-3 px-4 font-medium">{m.name}</td>
                    <td className="py-3 px-4 font-mono text-muted-foreground">
                      {m.email}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="outline" className="text-[10px]">
                        {m.role === "client_admin"
                          ? "Agency Admin"
                          : "Recruiter"}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground font-mono text-[11px]">
                      {m.createdAt
                        ? new Date(m.createdAt).toLocaleDateString()
                        : "Initial"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
