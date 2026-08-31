"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  CreditCard,
  Database,
  ExternalLink,
  LogOut,
  Shield,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";
import { adminLogout } from "@/lib/actions/admin-auth";
import { cn } from "@/lib/utils";

export function AdminSidebar({
  adminName,
  adminEmail,
  orgCount,
  pendingPaymentsCount,
}: {
  adminName: string;
  adminEmail: string;
  orgCount?: number;
  pendingPaymentsCount?: number;
}) {
  const pathname = usePathname();

  const navItems = [
    {
      href: "/organizations",
      label: "Workspaces",
      icon: Building2,
      count: orgCount,
    },
    {
      href: "/payments",
      label: "Payments & UPI",
      icon: CreditCard,
      count: pendingPaymentsCount,
      alert: (pendingPaymentsCount || 0) > 0,
    },
  ];

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b p-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <Link href="/organizations" className="flex items-center gap-2">
            <span className="font-display text-lg font-bold tracking-tight">
              Vetra<span className="text-[#9F8BEF]">.</span>
            </span>
            <Badge
              variant="outline"
              className="border-[#9F8BEF]/30 bg-[#9F8BEF]/10 text-[#9F8BEF] font-mono text-[9px] uppercase tracking-wider py-0 px-1.5"
            >
              <Shield className="size-2.5 mr-1" /> Super Admin
            </Badge>
          </Link>
        </div>

        <div className="mt-2 rounded-lg border bg-muted/40 p-2 text-xs">
          <div className="flex items-center gap-2">
            <div className="flex size-6 shrink-0 items-center justify-center rounded-md bg-[#9F8BEF]/20 text-[#9F8BEF]">
              <Shield className="size-3.5" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold text-[11px] leading-tight">
                Agency Control Plane
              </p>
              <p className="text-muted-foreground truncate text-[10px]">
                Global Management
              </p>
            </div>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] uppercase font-mono tracking-wider">
            Management
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/" && pathname.startsWith(item.href));
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={isActive}
                      render={<Link href={item.href} />}
                      tooltip={item.label}
                      className={cn(
                        "text-[13px] h-[30px]",
                        isActive && "font-semibold bg-muted",
                      )}
                    >
                      <Icon className="size-4 opacity-75 shrink-0" />
                      <span className="flex-1">{item.label}</span>
                    </SidebarMenuButton>
                    {item.count !== undefined ? (
                      <SidebarMenuBadge
                        className={cn(
                          "font-mono text-[10px]",
                          item.alert
                            ? "bg-amber-500/20 text-amber-600 font-bold"
                            : "text-muted-foreground",
                        )}
                      >
                        {item.count}
                      </SidebarMenuBadge>
                    ) : null}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] uppercase font-mono tracking-wider">
            Infrastructure
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  render={<Link href="/studio" target="_blank" />}
                  tooltip="Sanity Content Lake"
                  className="text-[13px] h-[30px]"
                >
                  <Database className="size-4 opacity-75 shrink-0" />
                  <span className="flex-1">Sanity Studio</span>
                  <ExternalLink className="size-3 opacity-50 shrink-0" />
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t p-2">
        <div className="flex items-center justify-between p-1.5 rounded-lg border bg-card">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-foreground text-background text-[11px] font-bold">
              {adminName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold leading-tight">
                {adminName}
              </p>
              <p className="text-muted-foreground truncate text-[10px]">
                {adminEmail}
              </p>
            </div>
          </div>
          <form action={adminLogout}>
            <button
              type="submit"
              title="Sign out of Super Admin"
              className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            >
              <LogOut className="size-3.5" />
            </button>
          </form>
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
