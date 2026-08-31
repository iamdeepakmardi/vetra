"use server";

import { requireOrg, assertOwned } from "@/lib/tenant";
import { readClient } from "@/lib/sanity/client";

export type SourcedCandidate = {
  _id: string;
  name: string;
  headline: string | null;
  avatarUrl: string | null;
  skills: string[] | null;
  pct: number;
};

export type SourceCandidatesResult =
  | { matches: SourcedCandidate[] }
  | { upgrade: true }
  | { error: string };

const SCORED_QUERY = `*[
  _type == "candidate" &&
  orgId == $orgId &&
  archived != true &&
  count(*[_type == "application" && orgId == $orgId && job._ref == $jobId && candidate._ref == ^._id]) == 0
] | score(text::semanticSimilarity($queryText)) | order(_score desc) [0...30] {
  _id, name, headline, avatarUrl, skills, _score
}`;

/**
 * Semantic sourcing: scores every available candidate's cvText against the
 * role's own description via Sanity embeddings (no LLM involved). Raw scores
 * cluster in a narrow band, so percentages are a contrast-stretch across THIS
 * pool — a relative "where to look first", never an absolute candidate grade.
 */
export async function sourceCandidates(
  jobId: string,
): Promise<SourceCandidatesResult> {
  const { orgId, has } = await requireOrg();

  if (!has({ feature: "ai_agent" })) return { upgrade: true };

  try {
    await assertOwned(jobId, orgId);
  } catch {
    return { error: "That job is not in this workspace." };
  }

  const job = await readClient.fetch<{
    title: string;
    description: string | null;
    seniority: string | null;
  } | null>(
    `*[_type == "job" && _id == $jobId && orgId == $orgId][0]{ title, description, seniority }`,
    { jobId, orgId },
  );
  if (!job) return { error: "Job not found." };

  const queryText = [job.title, job.seniority, job.description]
    .filter(Boolean)
    .join(". ")
    .slice(0, 1200);

  let matches: SourcedCandidate[] = [];

  try {
    const scored = await readClient.fetch<
      (Omit<SourcedCandidate, "pct"> & { _score: number })[]
    >(SCORED_QUERY, { orgId, jobId, queryText });

    if (scored.length > 0) {
      const max = scored[0]._score;
      const min = scored[scored.length - 1]._score;
      const spread = max - min;

      matches = scored.slice(0, 8).map(({ _score, ...candidate }) => ({
        ...candidate,
        pct: spread > 0 ? Math.round(35 + 60 * ((_score - min) / spread)) : 75,
      }));
      return { matches };
    }
  } catch (err) {
    console.warn(
      "Semantic embeddings scoring unavailable, using keyword fallback:",
      err,
    );
  }

  // Graceful fallback: text/keyword and skill-based matching
  const FALLBACK_QUERY = `*[
    _type == "candidate" &&
    orgId == $orgId &&
    archived != true &&
    count(*[_type == "application" && orgId == $orgId && job._ref == $jobId && candidate._ref == ^._id]) == 0
  ] | order(createdAt desc) [0...30] {
    _id, name, headline, avatarUrl, skills, cvText
  }`;

  const candidates = await readClient.fetch<
    (Omit<SourcedCandidate, "pct"> & { cvText?: string | null })[]
  >(FALLBACK_QUERY, { orgId, jobId });

  if (candidates.length === 0) return { matches: [] };

  const keywords = queryText
    .toLowerCase()
    .split(/[^a-z0-9+#]+/)
    .filter((w) => w.length > 2);

  const scoredFallback = candidates.map((cand) => {
    let score = 0;
    const textToMatch =
      `${cand.name} ${cand.headline || ""} ${(cand.skills || []).join(" ")} ${cand.cvText || ""}`.toLowerCase();
    for (const kw of keywords) {
      if (textToMatch.includes(kw)) score += 1;
    }
    return {
      _id: cand._id,
      name: cand.name,
      headline: cand.headline,
      avatarUrl: cand.avatarUrl,
      skills: cand.skills,
      score,
    };
  });

  scoredFallback.sort((a, b) => b.score - a.score);

  const top = scoredFallback.slice(0, 8);
  const maxScore = Math.max(1, top[0]?.score || 1);

  matches = top.map((c, i) => ({
    _id: c._id,
    name: c.name,
    headline: c.headline,
    avatarUrl: c.avatarUrl,
    skills: c.skills,
    pct: Math.min(
      96,
      Math.max(55, Math.round(60 + (c.score / maxScore) * 35 - i * 2)),
    ),
  }));

  return { matches };
}
