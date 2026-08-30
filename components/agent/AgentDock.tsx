import { requireOrg } from "@/lib/tenant";
import { AgentClientWrapper } from "./AgentClientWrapper";

export async function AgentDock() {
  const { has } = await requireOrg();
  return <AgentClientWrapper allowed={has({ feature: "ai_agent" })} />;
}
