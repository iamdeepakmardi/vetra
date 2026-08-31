# Chapter 4: Backend Server Actions & API Routes

## 1. Overview: The Unified Enforcement Path

Vetra leverages **Next.js 16 Server Actions** (`"use server"`) as its primary backend mutation and query layer. This architecture provides distinct advantages over conventional REST or GraphQL controllers:

1. **End-to-End Type Safety**: Server actions import and return standard TypeScript types directly to client components without needing API code generation or manual contract testing.
2. **Unified Enforcement Path**: The web UI buttons and the **Ask Vetra AI copilot tools** call the exact same Server Actions (`moveApplication`, `createJob`, `createCandidate`). There is zero divergent logic: permissions, tenant checks (`requireOrg` + `assertOwned`), and plan limits are verified in one place.
3. **No Middleware Bypass**: All server action invocations validate origin headers, verify CSRF safety, and extract session identity exclusively from the server-side HTTP cookies.

---

## 2. Server Action Catalog (`lib/actions/`)

All actions reside under `lib/actions/` and operate in a strict `server-only` context.

```
lib/actions/
├── applications.ts      # Drag-and-drop pipeline moves, new applications, offers
├── candidates.ts        # Talent pool additions, edits, archives, unarchives
├── companies.ts         # Client account management, creation, updates, deletes
├── jobs.ts              # Job opening, status toggle (open/closed), editing
├── interviews.ts        # Interview logging, debrief updates, round deletions
├── sourcing.ts          # Hybrid semantic embedding scoring & candidate matching
├── team.ts              # Recruiter teammate onboarding & seat limit checks
├── admin-auth.ts        # Super admin authentication & logout
├── admin-orgs.ts        # Workspace provisioning, quota updates, impersonation
├── admin-payments.ts    # Direct UPI / UTR approvals, rejections, manual records
└── auth.ts              # Recruiter login & logout handlers
```

---

## 3. Deep Dive into Core Action Modules

### 3.1 Application Actions (`lib/actions/applications.ts`)

Manages the core lifecycle of candidates moving through the agency's hiring pipeline.

#### `moveApplication(id: string, stage: Stage)`

Moves a candidate application to a new stage (e.g., `screening` → `interviewing`).

- **Authorization**: Calls `requireOrg()` and `assertOwned(id, orgId)` to ensure the application belongs to the calling agency.
- **Cache Optimization**: Deliberately does **not** call `revalidatePath()`. The Kanban board updates state optimistically in the client via `@dnd-kit/core`; a server revalidation mid-drag would cause jarring UI layout jumps.
- **Timestamp Tracking**: Updates `stageUpdatedAt: new Date().toISOString()`. This timestamp drives the 14-day stale detection algorithm.

#### `createApplication(jobId: string, candidateId: string)`

Enters a candidate into a job requisition at the `"applied"` stage.

- **Preconditions**:
  1. Validates that both `jobId` and `candidateId` belong to the agency via `Promise.all([assertOwned(jobId, orgId), assertOwned(candidateId, orgId)])`.
  2. Executes a duplicate check query:
     ```groq
     count(*[_type == "application" && orgId == $orgId && job._ref == $jobId && candidate._ref == $candidateId]) == 0
     ```
- **Mutation**: Creates an `application` document with `stage: "applied"`. Calls `revalidatePath("/dashboard/jobs/[id]")` and `revalidatePath("/dashboard/pipeline")`.

#### `recordOffer(applicationId: string, { amount, note }: RecordOfferInput)`

Records commercial offer terms. If the candidate was previously in `applied`, `screening`, or `interviewing`, it automatically moves their stage to `"offer"` and records `offerSentAt`.

#### `removeApplication(id: string)`

Removes an application reference from a job pipeline while preserving the candidate's core profile in the talent pool.

---

### 3.2 Candidate Actions (`lib/actions/candidates.ts`)

Handles recruiter interactions with the agency's talent pool.

#### `createCandidate(input: CreateCandidateInput)`

Creates a candidate document in Sanity.

- **Plan Enforcement**:
  ```typescript
  if (!has({ feature: "unlimited_candidates" })) {
    const count = await countCandidates(orgId);
    if (count >= FREE_CANDIDATE_LIMIT) {
      // 25 candidates
      return {
        error: "Free plan is limited to 25 candidates — upgrade for unlimited.",
        limitReached: true,
      };
    }
  }
  ```
- **Fields Persisted**: Full name, email, headline, skills array, candidate source, and the raw text `cvText` (crucial for semantic search).

#### `archiveCandidate(id: string)` & `unarchiveCandidate(id: string)`

Soft-deletes a candidate by toggling `archived: true`. Archived candidates do not appear in talent searches or job board pickers, but past placement records and interview debriefs remain intact.

---

### 3.3 Job Actions (`lib/actions/jobs.ts`)

Manages client job openings and requisitions.

#### `createJob(formData: FormData)`

Opens a new recruitment search.

- **Quota Validation**: Verifies that the agency has not exceeded its job cap:
  ```typescript
  if (!has({ feature: "unlimited_jobs" })) {
    const count = await countJobs(orgId);
    if (count >= FREE_JOB_LIMIT) {
      // 1 job
      return {
        error: "Free plan is limited to 1 job — upgrade to Pro for unlimited.",
        limitReached: true,
      };
    }
  }
  ```
- **Referential Integrity**: Checks that the associated `companyId` exists and belongs to the agency.

#### `closeJob(id: string)` & `reopenJob(id: string)`

Toggles the job status between `"open"` and `"closed"`. Closing a job renders its Kanban board read-only to prevent unauthorized moves while preserving audit history.

---

### 3.4 Interview Actions (`lib/actions/interviews.ts`)

Logs structured debriefs and feedback against candidates.

#### `createInterview(input: CreateInterviewInput)`

- **Parameters**: `applicationId`, `roundName`, `interviewer`, `scheduledAt`, `feedbackText`, and `outcome` (`"pending"` | `"pass"` | `"fail"`).
- **Semantic Impact**: The `feedbackText` field is indexed in Sanity embeddings. Debriefs entered here can immediately be queried by Ask Vetra (e.g., _"Summarize Henrik's feedback from the founder interview"_).

---

### 3.5 Semantic Sourcing Action (`lib/actions/sourcing.ts`)

Implements **one-click candidate sourcing** without requiring external vector databases or complex LLM extraction jobs.

#### `sourceCandidates(jobId: string): Promise<SourceCandidatesResult>`

1. **Entitlement Gate**: Checks `has({ feature: "ai_agent" })`. If false, returns `{ upgrade: true }`.
2. **Context Compilation**: Reads the job's title, seniority, and brief description, combining them into a query string (`queryText`) truncated to 1,200 characters.
3. **Hybrid Embeddings GROQ Query**:
   ```groq
   *[
     _type == "candidate" &&
     orgId == $orgId &&
     archived != true &&
     count(*[_type == "application" && orgId == $orgId && job._ref == $jobId && candidate._ref == ^._id]) == 0
   ] | score(text::semanticSimilarity($queryText)) | order(_score desc) [0...30] {
     _id, name, headline, avatarUrl, skills, _score
   }
   ```
4. **Dynamic Contrast-Stretching**:
   Raw cosine similarity scores from text embeddings cluster in a narrow numerical band (typically 0.72 - 0.88). To provide an intuitive indicator for recruiters, Vetra performs contrast-stretching across the active pool:

   ```typescript
   const max = scored[0]._score;
   const min = scored[scored.length - 1]._score;
   const spread = max - min;

   matches = scored.slice(0, 8).map(({ _score, ...candidate }) => ({
     ...candidate,
     pct: spread > 0 ? Math.round(35 + 60 * ((_score - min) / spread)) : 75,
   }));
   ```

5. **Graceful Fallback**: If Sanity embeddings are unavailable or not configured, the action automatically falls back to an intelligent keyword and skill-scoring algorithm.

---

### 3.6 Team Actions (`lib/actions/team.ts`)

#### `createTeamMember(formData: FormData)`

- **Seat Limit Gate**: Compares current recruiter count against `org.quotas.maxSeats` (default 5 seats for Pro Desk, 20 for Scale).
- **Credential Generation**: Hashes the provided initial password with `bcryptjs` and creates a `user` document with role `"client_member"` linked to the agency.

---

### 3.7 Super Admin Actions (`lib/actions/admin-*.ts`)

- **`adminLogin(formData)`** / **`adminLogout()`**: Authenticates super administrators and manages the `vetra_admin_session` cookie.
- **`createWorkspace(formData)`**: Provisions a new recruitment agency, generating an `org.<slug>` document and an initial `client_admin` user account.
- **`updateOrgSubscription(orgId, formData)`**: Adjusts an agency's tier (`starter`, `pro`, `scale`, `enterprise`), updates feature flags (`ai_agent`, `unlimited_jobs`), and modifies seat quotas.
- **`approvePayment(paymentId)`**: Verifies a client's UPI/bank payment, marks the `paymentRecord` as `"approved"`, and extends `org.validUntil` by the specified billing months.
- **`rejectPayment(paymentId, reason)`**: Flags a transaction as rejected and logs administrative audit notes.
- **`impersonateWorkspace(orgId)`**: Issues a 5-minute signed transfer token and redirects the admin into the client workspace.

---

## 4. API Endpoints (`app/api/`)

### 4.1 AI Streaming Route: `POST /api/agent`

Powers the **Ask Vetra** interactive copilot using the Vercel AI SDK and Google Gemini.

- **Authentication**: Validates session via `requireOrg()`; confirms `has({ feature: "ai_agent" })`.
- **MCP Client Binding**: Connects dynamically to the agency's org-scoped Sanity Context MCP URL (`orgScopedMcpUrl(orgId)`).
- **Tool Suite**: Injects 8 server action write tools and 2 browser navigation tools.
- **Lifecycle Cleanup**: Enforces clean teardown of MCP connections via `onFinish`, `onError`, and `onAbort`.
- **Telemetry**: Integrates with `sanityInsightsIntegration()` to log agent query metrics to the Sanity Studio dashboard.

### 4.2 Impersonation Transfer: `GET /api/auth/impersonate`

- **Query Parameter**: `?token=<JWT>`
- **Validation**: Verifies token cryptographic signature using `SESSION_SECRET` and confirms `payload.role === "super_admin"`.
- **Action**: Sets the `vetra_session` cookie with the target `orgId` and `impersonatedBy` metadata, then redirects to `/dashboard`.

### 4.3 External Webhook Ingestion: `POST /api/webhooks`

- **Security**: Verifies optional `x-agency-webhook-secret` header against `process.env.AGENCY_WEBHOOK_SECRET`.
- **Event Handling**: Ingests external bank transfer notifications, automated UPI settlement updates, or upstream data synchronization signals.
