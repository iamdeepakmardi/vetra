"use client";

import dynamic from "next/dynamic";

const AgentPanel = dynamic(
  () => import("./AgentPanel").then((mod) => mod.AgentPanel),
  { ssr: false },
);

export function AgentClientWrapper({ allowed }: { allowed: boolean }) {
  return <AgentPanel allowed={allowed} />;
}
