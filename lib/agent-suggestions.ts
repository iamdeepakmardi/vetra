export function screenKind(
  pathname: string,
): "companies" | "jobs" | "candidates" | null {
  return (
    (/^\/dashboard\/(companies|jobs|candidates)\/[^/]+/.exec(pathname)?.[1] as
      | "companies"
      | "jobs"
      | "candidates"
      | undefined) ?? null
  );
}

export function suggestionsFor(
  pathname: string,
  entity: string | null,
): string[] {
  const detail = screenKind(pathname);

  if (detail === "companies") {
    const name = entity ?? "this client";
    return [
      `Summarize the pipeline for ${name}`,
      `Who's stalled in screening at ${name}?`,
      `Which of ${name === "this client" ? "this client's" : `${name}'s`} roles still need candidates?`,
    ];
  }
  if (detail === "jobs") {
    const title = entity ?? "this role";
    return [
      `Who are the strongest matches for ${title}?`,
      `Who's been stuck on ${title} for over two weeks?`,
      `Summarize the interview feedback for ${title}`,
    ];
  }
  if (detail === "candidates") {
    const name = entity ?? "this candidate";
    return [
      `Summarize ${name}'s interview feedback`,
      `Which open roles fit ${name} best?`,
      `Where is ${name} in our pipelines right now?`,
    ];
  }
  if (pathname.startsWith("/dashboard/companies")) {
    return [
      "Which client has the most candidates in play?",
      "Which clients have open roles with no candidates yet?",
      "Summarize this month's activity across my clients",
    ];
  }
  if (pathname.startsWith("/dashboard/jobs")) {
    return [
      "Which roles are going stale?",
      "Where are candidates getting stuck right now?",
      "Which open roles have nobody past screening?",
    ];
  }
  if (pathname.startsWith("/dashboard/candidates")) {
    return [
      "Find React candidates with fintech experience",
      "Who joined the pool in the last two weeks?",
      "Who gave strong system-design answers recently?",
    ];
  }
  return [
    "What moved in my pipeline this week?",
    "Who's stalled in screening?",
    "Which candidates are closest to an offer?",
  ];
}
