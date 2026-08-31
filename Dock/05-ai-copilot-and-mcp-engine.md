# Chapter 5: AI Copilot & Sanity Context MCP Engine

## 1. Overview: An AI Copilot That Genuinely Knows Your Desk

Most AI integrations in SaaS apps suffer from one of two fatal flaws:

1. **The Vector Flaw**: They export documents into an external vector database, meaning dates, numerical salaries, and pipeline stages cannot be queried accurately ("Who has been in screening for more than 14 days?" fails completely in pure vector search).
2. **The Security Flaw**: In multi-tenant environments, passing unfiltered context to an LLM or using global search indices inevitably leads to cross-tenant data leakage—a catastrophic failure in recruitment where salary offers and candidate CVs are strictly confidential.

**Ask Vetra** solves both problems by marrying **Sanity Context MCP** with **Google Gemini (via the Vercel AI SDK v6)**.

---

## 2. The Sanity Context MCP Architecture (`lib/mcp.ts`)

The **Model Context Protocol (MCP)** is an open standard that allows LLMs to query structured external data systems. Sanity Context exposes an MCP endpoint per dataset:

```
https://api.sanity.io/v2026-03-03/context/mcp/<projectId>/<dataset>/<slug>
```

```
                                +-----------------------------------+
                                |            ASK VETRA              |
                                |     (Google Gemini via AI SDK)    |
                                +-----------------+-----------------+
                                                  |
                         Per-Request Org-Scoped   | Writes 1 GROQ Query
                         MCP HTTP Transport       | (Structural + Semantic)
                                                  v
                                +-----------------------------------+
                                |      SANITY CONTEXT MCP GATEWAY   |
                                |  (?groqFilter=orgId=="<orgId>")   |
                                +-----------------+-----------------+
                                                  |
                                                  | Evaluates Query against
                                                  | Tenant Content Lake
                                                  v
                                +-----------------------------------+
                                |        SANITY CONTENT LAKE        |
                                |  - Structural: stages, dates, ids |
                                |  - Semantic: cvText, feedbackText |
                                +-----------------------------------+
```

### 2.1 Dynamic Per-Request Scoping (`orgScopedMcpUrl`)

The MCP URL is **never** declared as a global constant or module-level singleton. It is dynamically constructed per request in `lib/mcp.ts`:

```typescript
export function orgScopedMcpUrl(orgId: string): string {
  assertValidOrgId(orgId);
  const base = process.env.SANITY_CONTEXT_MCP_BASE_URL;
  if (!base) throw new Error("SANITY_CONTEXT_MCP_BASE_URL is not set");

  const filter = `_type in [${DOC_TYPES.map((t) => `"${t}"`).join(", ")}] && orgId == "${orgId}" && !(_id in path("drafts.**"))`;
  const url = `${base}/${AGENT_CONTEXT_SLUG}?groqFilter=${encodeURIComponent(filter)}`;

  if (!url.includes("groqFilter=")) {
    throw new Error("MCP URL is missing the tenant filter");
  }
  return url;
}
```

#### Why This Is Critical for Multi-Tenant SaaS:

- Query-string filters in Sanity MCP are evaluated on the server side by Sanity before any document is read.
- Even if the LLM attempts to query `*[_type == "candidate"]`, Sanity automatically appends `&& orgId == "<orgId>"`. The AI **cannot access or infer documents belonging to other recruitment agencies**.
- If an instance is warmed by Agency X, creating a new MCP client per request ensures Agency Y never inherits Agency X's filter.

### 2.2 Cached Schema Context (`/initial-context`)

Normally, an MCP agent must make an initial round-trip tool call (`initial_context`) just to learn what document types and schemas exist.

Vetra optimizes this:

1. `initialContextFor(orgId)` fetches `/initial-context` with the tenant's auth token and caches it in memory for 10 minutes, keyed by `orgId`.
2. The schema information and document counts are injected directly into the Gemini **system prompt**.
3. The redundant `initial_context` tool is stripped from the AI toolset, saving an entire network hop and reducing user latency by ~1.5 seconds.

---

## 3. The System Prompt Design (`lib/agent-prompt.ts`)

The system prompt strictly defines Ask Vetra's identity, behavioral constraints, citation formatting, and ethical boundaries:

### 3.1 Prompt Guardrails & Ethical Rules

1. **Recruiter Mindset**: Ask Vetra speaks like an experienced recruitment consultant—direct, clear, concise, and focused on commercial pipeline momentum.
2. **Never Rank or Reject Humans**: The prompt explicitly forbids the AI from assigning arbitrary numeric scores to candidates or recommending rejection based on automated scoring.
   > _"Scores are relative to your current pool — a place to start looking, not a ranking of people."_
3. **Transparent Citations (Markdown Entity Pills)**:
   Every time the AI mentions a candidate, job, or client, it is instructed to link the entity using internal markdown syntax:
   - Candidate: `[Candidate Name](/dashboard/candidates/<_id>)`
   - Job: `[Job Title](/dashboard/jobs/<_id>)`
   - Client: `[Company Name](/dashboard/companies/<_id>)`
     The custom markdown renderer in `AgentPanel.tsx` transforms these links into **interactive entity pills** displaying avatar initials, which navigate the recruiter directly to that record in the app.

---

## 4. The Agent Tool Suite (`lib/agent-tools.ts`)

Ask Vetra has access to two distinct categories of tools:

### 4.1 Server Action Write Tools (`buildActionTools`)

The AI copilot can take real operational actions upon user confirmation:

- **`create_company`**: Adds a new hiring client company to the workspace.
- **`create_job`**: Opens a new role requisition at an existing client company.
- **`set_job_status`**: Closes a search or reopens a previously closed role.
- **`create_candidate`**: Enters a new candidate into the talent pool.
- **`archive_candidate`**: Soft-archives a candidate from the active pool.
- **`add_to_pipeline`**: Enters an existing candidate into a job's pipeline at `"applied"`.
- **`move_application`**: Moves a candidate across pipeline stages (`screening`, `interviewing`, `offer`, `hired`, `rejected`).
- **`log_interview`**: Logs an interview round with written debrief notes and outcome.

> [!IMPORTANT]
> Because these action tools directly invoke the server action functions in `lib/actions/*`, the AI copilot inherits all tenant isolation checks (`requireOrg`), ownership assertions (`assertOwned`), and free plan quota limits automatically.

### 4.2 Browser Client Tools (`buildClientTools`)

Client tools have no server-side execution. They are emitted to the browser, executed inside `AgentPanel.tsx`, and their return values sent back via `addToolOutput`:

- **`get_current_page`**: Returns the current pathname and entity context (e.g. `/dashboard/jobs/job-123`). Allows the recruiter to say: _"Is this candidate a good fit for this role?"_ and the agent knows exactly which role they are viewing.
- **`navigate_to`**: Instructs Next.js `useRouter` to navigate the recruiter's browser to any valid `/dashboard/*` page.

---

## 5. Route-Aware Suggestion Engine (`lib/agent-suggestions.ts`)

To eliminate the "blank chat box" problem, Vetra includes a context-aware suggestion generator. Depending on which screen the recruiter is currently viewing, the agent dock renders tailored suggestion chips:

| Screen                                           | Sample Suggested Prompts                                                                                                                                        |
| :----------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Client Detail** (`/dashboard/companies/[id]`)  | _"Summarize the pipeline for [Client]"_<br>_"Who's stalled in screening at [Client]?"_<br>_"Which roles at [Client] still need candidates?"_                    |
| **Job Detail** (`/dashboard/jobs/[id]`)          | _"Who are the strongest matches for this role?"_<br>_"Who has been stuck on this role for over 2 weeks?"_<br>_"Summarize the interview feedback for this role"_ |
| **Candidate 360** (`/dashboard/candidates/[id]`) | _"Summarize [Candidate]'s interview feedback"_<br>_"Which open roles fit [Candidate] best?"_<br>_"Where is [Candidate] in our pipelines right now?"_            |
| **Today Queue** (`/dashboard`)                   | _"What moved in my pipeline this week?"_<br>_"Who's stalled in screening?"_<br>_"Which candidates are closest to an offer?"_                                    |
