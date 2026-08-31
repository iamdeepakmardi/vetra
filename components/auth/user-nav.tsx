"use client";

import { clientLogout } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";

export function UserNav({
  user,
  impersonatedBy: _impersonatedBy,
}: {
  user: { name: string; email: string; role: string };
  impersonatedBy?: string;
}) {
  const initials = user.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "U";

  return (
    <div className="flex items-center gap-2">
      <div className="size-7 rounded-full bg-[#131120] text-white dark:bg-white dark:text-black flex items-center justify-center font-medium text-xs font-mono shrink-0 border">
        {initials}
      </div>

      <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
        <p className="text-xs font-medium truncate leading-none">{user.name}</p>
        <p className="text-[10px] text-muted-foreground truncate mt-0.5 font-mono">
          {user.role === "super_admin"
            ? "Super Admin"
            : user.role === "client_admin"
              ? "Agency Admin"
              : "Recruiter"}
        </p>
      </div>

      <form
        action={clientLogout}
        className="group-data-[collapsible=icon]:hidden"
      >
        <Button
          type="submit"
          variant="ghost"
          size="icon"
          className="size-7 text-muted-foreground hover:text-foreground"
          title="Sign out"
        >
          <LogOut className="size-3.5" />
        </Button>
      </form>
    </div>
  );
}
