import Link from "next/link";
import { requireOrg } from "@/lib/tenant";
import { getSession } from "@/lib/auth/session";
import { readClient } from "@/lib/sanity/client";
import { CommandMenu, type CommandEntities } from "@/components/command-menu";
import { AskVetraModal } from "@/components/agent/ask-vetra-modal";
import { AppSidebar, type NeedsAWordClient } from "@/components/app-sidebar";
import { AgentDock } from "@/components/agent/AgentDock";
import { WorkspaceBadge } from "@/components/auth/workspace-badge";
import { UserNav } from "@/components/auth/user-nav";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

const COMMAND_ENTITIES_QUERY = `{
  "candidates": *[_type == "candidate" && orgId == $orgId && archived != true] | order(name asc) [0...100] { _id, name, headline, avatarUrl },
  "jobs": *[_type == "job" && orgId == $orgId] | order(createdAt desc) [0...100] { _id, title, "companyName": company->name },
  "companies": *[_type == "company" && orgId == $orgId] | order(name asc) [0...100] { _id, name }
}`;

const RAIL_DATA_QUERY = `{
  "roles": count(*[_type == "job" && orgId == $orgId && status == "open"]),
  "inPlay": count(*[_type == "application" && orgId == $orgId && !(stage in ["hired", "rejected"])]),
  "touches": *[_type == "application" && orgId == $orgId]{
    stageUpdatedAt,
    "companyId": job->company->_id,
    "companyName": job->company->name
  }
}`;

type RailData = {
  roles: number;
  inPlay: number;
  touches: {
    stageUpdatedAt: string | null;
    companyId: string | null;
    companyName: string | null;
  }[];
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { orgId, org } = await requireOrg();
  const session = await getSession();

  const [entities, rail] = await Promise.all([
    readClient.fetch<CommandEntities>(COMMAND_ENTITIES_QUERY, { orgId }),
    readClient.fetch<RailData>(RAIL_DATA_QUERY, { orgId }),
  ]);

  // "Needs a word": clients whose most recent pipeline movement is going quiet.
  const lastTouch = new Map<string, { name: string; days: number }>();
  for (const touch of rail.touches) {
    if (!touch.companyId || !touch.companyName || !touch.stageUpdatedAt)
      continue;
    const days = Math.max(
      0,
      Math.floor(
        (Date.now() - new Date(touch.stageUpdatedAt).getTime()) / 86_400_000,
      ),
    );
    const current = lastTouch.get(touch.companyId);
    if (!current || days < current.days) {
      lastTouch.set(touch.companyId, { name: touch.companyName, days });
    }
  }
  const needsAWord: NeedsAWordClient[] = [...lastTouch.entries()]
    .map(([id, value]) => ({ id, ...value }))
    .filter((client) => client.days > 6)
    .sort((a, b) => b.days - a.days)
    .slice(0, 3);

  const orgName = org?.name || "Agency Workspace";

  return (
    <SidebarProvider>
      <AppSidebar
        counts={{
          pipeline: rail.inPlay,
          ledger: entities.companies.length,
          roles: rail.roles,
          talent: entities.candidates.length,
        }}
        needsAWord={needsAWord}
        orgSwitcher={
          <WorkspaceBadge
            orgName={orgName}
            plan={org?.plan}
            isSuperAdmin={session?.role === "super_admin"}
          />
        }
        search={<CommandMenu key="search" entities={entities} />}
        ask={<AskVetraModal key="ask" />}
        userButton={
          <UserNav
            key="user-nav"
            user={{
              name: session?.name || "Recruiter",
              email: session?.email || "",
              role: session?.role || "client_admin",
            }}
            impersonatedBy={session?.impersonatedBy}
          />
        }
        userName={session?.name || null}
      />

      <SidebarInset>
        {/* Mobile: compact bar with the sheet trigger */}
        <div className="flex items-center gap-2 border-b px-3 py-2 md:hidden">
          <SidebarTrigger />
          <Link
            href="/dashboard"
            className="font-display text-base font-bold tracking-tight"
          >
            Vetra<span className="text-ai">.</span>
          </Link>
        </div>
        <main className="flex min-w-0 flex-1 flex-col px-3 sm:px-5 pb-24 lg:px-8">
          <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col">
            {children}
          </div>
        </main>
      </SidebarInset>

      {/* Floating AI dock */}
      <AgentDock />
    </SidebarProvider>
  );
}
