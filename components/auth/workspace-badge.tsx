import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Building2, Shield } from "lucide-react";

export function WorkspaceBadge({
  orgName,
  plan,
  isSuperAdmin,
}: {
  orgName: string;
  plan?: string;
  isSuperAdmin?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5 p-2 rounded-lg bg-muted/50 border">
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <Building2 className="size-3.5 text-muted-foreground shrink-0" />
          <span className="text-xs font-semibold truncate tracking-tight">
            {orgName}
          </span>
        </div>
        <Badge
          variant="outline"
          className="text-[9.5px] uppercase font-mono px-1.5 py-0 shrink-0"
        >
          {plan || "PRO"}
        </Badge>
      </div>

      {isSuperAdmin ? (
        <Link
          href="/admin/organizations"
          className="text-[10px] text-[#9F8BEF] hover:underline flex items-center gap-1 font-mono"
        >
          <Shield className="size-2.5" /> Return to Super Admin
        </Link>
      ) : null}
    </div>
  );
}
