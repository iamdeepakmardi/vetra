import { getAdminSession } from "@/lib/auth/session";
import { readClient } from "@/lib/sanity/client";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import Link from "next/link";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getAdminSession();

  // If not logged in (e.g. on /login), render the clean auth container without sidebar
  if (!admin) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        {children}
      </div>
    );
  }

  // Fetch counts for the Admin Sidebar badges
  const [orgCount, pendingPaymentsCount] = await Promise.all([
    readClient.fetch<number>(`count(*[_type == "organization"])`),
    readClient.fetch<number>(
      `count(*[_type == "paymentRecord" && status == "pending"])`,
    ),
  ]);

  return (
    <SidebarProvider>
      <AdminSidebar
        adminName={admin.name || "Super Admin"}
        adminEmail={admin.email}
        orgCount={orgCount}
        pendingPaymentsCount={pendingPaymentsCount}
      />

      <SidebarInset>
        {/* Mobile top bar with sidebar trigger */}
        <div className="flex items-center gap-2 border-b px-3 py-2 md:hidden">
          <SidebarTrigger />
          <Link
            href="/organizations"
            className="font-display text-base font-bold tracking-tight"
          >
            Vetra<span className="text-[#9F8BEF]">.</span>
          </Link>
          <span className="text-[10px] font-mono uppercase bg-muted px-1.5 py-0.5 rounded text-muted-foreground ml-auto">
            Super Admin
          </span>
        </div>

        {/* Main Content Area matching client dashboard shell */}
        <main className="flex min-w-0 flex-1 flex-col px-3 sm:px-5 pb-24 lg:px-8">
          <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col">
            {children}
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
