import { createClient } from "@sanity/client";

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET;
const token = process.env.SANITY_API_WRITE_TOKEN;

if (!projectId || !dataset || !token) {
  console.error("Missing Sanity credentials in environment.");
  process.exit(1);
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2026-08-01",
  useCdn: false,
  token,
});

async function main() {
  console.log("Ensuring Sanity Agent Context 'vetra' exists...");

  await client.createOrReplace({
    _id: "sanity.context.vetra",
    _type: "sanity.agentContext",
    version: "1",
    name: "Vetra",
    slug: {
      _type: "slug",
      current: "vetra",
    },
    groqFilter: 'orgId == "__none__"',
    instructions:
      "Vetra recruitment CRM context: companies, jobs, candidates, applications, interviews. Tenant-isolated per agency workspace.",
  });

  console.log("✅ Sanity Agent Context 'vetra' published successfully!");
}

main().catch((err) => {
  console.error("Failed to publish context document:", err);
});
