import "server-only";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { readClient } from "./sanity/client";

export type OrgMetadata = {
  _id: string;
  name: string;
  slug?: string;
  plan?: string;
  subscriptionStatus?: "active" | "expired" | "suspended" | "trial";
  validUntil?: string | null;
  featureFlags?: {
    ai_agent?: boolean;
    unlimited_jobs?: boolean;
    unlimited_candidates?: boolean;
  };
  quotas?: {
    maxJobs?: number;
    maxCandidates?: number;
    maxSeats?: number;
    maxStorageMb?: number;
  };
};

/**
 * Cache org metadata in memory for 60 seconds per instance to avoid
 * hammering Sanity on every single server request.
 */
const orgCache = new Map<
  string,
  { data: OrgMetadata | null; fetchedAt: number }
>();
const CACHE_TTL_MS = 60 * 1000;

export async function getCachedOrg(orgId: string): Promise<OrgMetadata | null> {
  const cached = orgCache.get(orgId);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.data;
  }

  const docId = orgDocId(orgId);
  const data = await readClient.fetch<OrgMetadata | null>(
    `*[_type == "organization" && (_id == $docId || slug == $orgId)][0]{
      _id,
      name,
      slug,
      plan,
      subscriptionStatus,
      validUntil,
      featureFlags,
      quotas
    }`,
    { docId, orgId },
  );

  orgCache.set(orgId, { data, fetchedAt: Date.now() });
  return data;
}

export function clearOrgCache(orgId?: string) {
  if (orgId) {
    orgCache.delete(orgId);
  } else {
    orgCache.clear();
  }
}

export type HasParams = {
  feature?: string;
  plan?: string;
  role?: string;
  permission?: string;
};

/**
 * Central Tenant Boundary:
 * The orgId ALWAYS comes from the validated session — never from client inputs.
 */
export async function requireOrg() {
  const session = await getSession();

  if (!session?.userId) {
    redirect("/sign-in");
  }

  const { orgId, userId, role } = session;

  if (!orgId) {
    redirect("/sign-in");
  }

  assertValidOrgId(orgId);

  const org = await getCachedOrg(orgId);

  // Check subscription expiration or suspension (except for Super Admins)
  const isExpired =
    org?.subscriptionStatus === "expired" ||
    (Boolean(org?.validUntil) &&
      new Date(org!.validUntil!).getTime() < Date.now());

  const has = ({ feature, plan, role: checkRole }: HasParams): boolean => {
    // Super admins always have full access
    if (role === "super_admin") return true;

    if (checkRole) {
      return role === checkRole;
    }

    // Feature flag check
    if (feature) {
      // If org has explicit feature flags defined:
      if (org?.featureFlags) {
        return Boolean(
          org.featureFlags[feature as keyof typeof org.featureFlags] ?? false,
        );
      }
      // Default: if pro/scale plan, features are enabled
      const planName = org?.plan || "pro";
      if (
        planName === "pro" ||
        planName === "scale" ||
        planName === "enterprise"
      ) {
        return true;
      }
      return false;
    }

    // Plan check
    if (plan) {
      const currentPlan = org?.plan || "pro";
      return currentPlan === plan;
    }

    return true;
  };

  return {
    userId,
    orgId,
    role,
    has,
    org,
    isExpired,
  };
}

/** Sanity _id of the synced organization document for an agency org. */
export function orgDocId(orgId: string): string {
  return `org.${orgId}`;
}

/** Weak reference to the org document. */
export function orgRef(orgId: string) {
  return { _type: "reference" as const, _ref: orgDocId(orgId), _weak: true };
}

export function assertValidOrgId(orgId: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(orgId)) {
    throw new Error("Invalid organization id");
  }
}

/**
 * Sanity patches/deletes target _ids and carry no filter — this guard is the
 * write-side tenant boundary. Throws unless the document belongs to the org.
 */
export async function assertOwned(id: string, orgId: string): Promise<string> {
  assertValidOrgId(orgId);
  const hit = await readClient.fetch<string | null>(
    `*[_id == $id && orgId == $orgId][0]._id`,
    { id, orgId },
  );
  if (!hit) throw new Error("Not found in this organization");
  return hit;
}
