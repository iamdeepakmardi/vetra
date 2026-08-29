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
  console.log("Creating Super Admin and Demo Client accounts in Sanity...\n");

  const superAdminEmail = "admin@agency.com";
  const superAdminPassword = "AdminPassword123!";
  const superAdminHash = await bcrypt.hash(superAdminPassword, 10);

  // 1. Create Super Admin User
  await client.createOrReplace({
    _id: "user.superadmin",
    _type: "user",
    name: "Agency Super Admin",
    email: superAdminEmail,
    passwordHash: superAdminHash,
    role: "super_admin",
    isActive: true,
    createdAt: new Date().toISOString(),
  });
  console.log(`✅ Super Admin created:`);
  console.log(`   Email:    ${superAdminEmail}`);
  console.log(`   Password: ${superAdminPassword}`);
  console.log(`   Subdomain URL: http://admin.localhost:3000 (or http://localhost:3000/admin)\n`);

  // 2. Ensure an initial Demo Client Organization exists
  const demoOrgId = "org_demo";
  const demoOrgDocId = `org.${demoOrgId}`;
  const validUntil = new Date();
  validUntil.setFullYear(validUntil.getFullYear() + 1);

  await client.createOrReplace({
    _id: demoOrgDocId,
    _type: "organization",
    name: "Apex Search Partners",
    slug: "apex-search",
    clerkOrgId: demoOrgId,
    plan: "pro",
    subscriptionStatus: "active",
    validUntil: validUntil.toISOString(),
    featureFlags: {
      ai_agent: true,
      unlimited_jobs: true,
      unlimited_candidates: true,
    },
    quotas: {
      maxJobs: 50,
      maxCandidates: 500,
      maxSeats: 10,
      maxStorageMb: 2000,
    },
    notes: "Default demo client agency workspace",
    createdAt: new Date().toISOString(),
    syncedAt: new Date().toISOString(),
  });

  // 3. Create Demo Client Recruiter Admin User
  const clientEmail = "recruiter@apexsearch.com";
  const clientPassword = "Recruiter123!";
  const clientHash = await bcrypt.hash(clientPassword, 10);

  await client.createOrReplace({
    _id: "user.demo_client",
    _type: "user",
    name: "Rohit Sharma",
    email: clientEmail,
    passwordHash: clientHash,
    role: "client_admin",
    orgId: demoOrgId,
    organization: { _type: "reference", _ref: demoOrgDocId },
    isActive: true,
    createdAt: new Date().toISOString(),
  });

  console.log(`✅ Demo Client Agency created:`);
  console.log(`   Org:      Apex Search Partners (${demoOrgId})`);
  console.log(`   Email:    ${clientEmail}`);
  console.log(`   Password: ${clientPassword}`);
  console.log(`   URL:      http://localhost:3000/sign-in\n`);
}

main().catch((err) => {
  console.error("Error creating accounts:", err);
  process.exit(1);
});
