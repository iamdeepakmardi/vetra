import { createClient } from "@sanity/client";
import bcrypt from "bcryptjs";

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
  const orgId = "org_deepak";
  const docId = `org.${orgId}`;
  const validUntil = new Date();
  validUntil.setFullYear(validUntil.getFullYear() + 1);

  console.log("1. Creating Organization 'Deepak Agency' (org_deepak)...");
  await client.createOrReplace({
    _id: docId,
    _type: "organization",
    name: "Deepak Agency",
    slug: "deepak-agency",
    clerkOrgId: orgId,
    plan: "pro",
    subscriptionStatus: "active",
    validUntil: validUntil.toISOString(),
    featureFlags: {
      ai_agent: true,
      unlimited_jobs: true,
      unlimited_candidates: true,
    },
    quotas: {
      maxJobs: 100,
      maxCandidates: 1000,
      maxSeats: 10,
      maxStorageMb: 5000,
    },
    notes: "Deepak agency workspace with full CRM seed data",
    createdAt: new Date().toISOString(),
    syncedAt: new Date().toISOString(),
  });

  console.log("2. Creating Client User 'deepak@gmail.com'...");
  const passwordHash = await bcrypt.hash("asdfghjkl", 10);
  await client.createOrReplace({
    _id: "user.deepak",
    _type: "user",
    name: "Deepak",
    email: "deepak@gmail.com",
    passwordHash,
    role: "client_admin",
    orgId,
    organization: { _type: "reference", _ref: docId },
    isActive: true,
    createdAt: new Date().toISOString(),
  });

  console.log("✅ Created client user deepak@gmail.com successfully!\n");
}

main().catch((err) => {
  console.error("Error creating Deepak account:", err);
  process.exit(1);
});
