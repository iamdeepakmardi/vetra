import { requireOrg } from "@/lib/tenant";
import { AgentPanel } from "./AgentPanel";

export async function AgentDock() {
  const { has } = await requireOrg();
  return <AgentPanel allowed={has({ feature: "ai_agent" })} />;
}
