# Chapter 10: Product & Technical Suggestions

## 1. Overview

Vetra possesses an exceptionally strong architectural foundation: Next.js 16 App Router, React 19 Compiler, real-time Sanity Content Lake, edge-safe JWT authentication, and a multi-tenant Sanity Context MCP integration powered by Google Gemini.

To elevate Vetra from a powerful educational reference implementation into a market-leading commercial enterprise CRM for recruitment agencies, this document outlines **prioritized, actionable recommendations** across four critical domains:

1. **Recruitment Feature Enhancements (ATS & CRM)**
2. **AI Copilot & Automation Capabilities**
3. **Architecture, Performance & Infrastructure**
4. **Security, Governance & Multi-Tenancy**

---

## 2. Priority 1: High-Impact Recruitment Features

### 2.1 Native CV & Resume Parser (PDF / DOCX Extraction)

- **Current State**: Recruiters must manually copy and paste unstructured resume text into the `cvText` textarea when creating or editing a candidate.
- **Proposed Enhancement**:
  - Integrate an automated document upload handler supporting `.pdf`, `.docx`, and `.txt`.
  - Use `pdf-parse` or an edge-compatible text extractor (or an LLM extraction pass via Gemini) to automatically extract candidate full name, email address, phone number, work history, education, and skills.
  - Populate structured fields automatically while streaming the full parsed resume into `cvText` for instant semantic indexing.

### 2.2 Bi-Directional Email & Calendar Sync (Gmail / Outlook)

- **Current State**: Interview debriefs and candidate notes must be typed directly into the app. Interview times are logged as static dates without calendar invites.
- **Proposed Enhancement**:
  - Implement OAuth integrations for Google Workspace and Microsoft 365.
  - **1-Click Interview Scheduling**: When logging an interview round, automatically generate Google Meet / Microsoft Teams calendar links and send ICS invites to both the candidate and client interviewer.
  - **Email Tracking Timeline**: Log inbound and outbound recruiter emails directly against the candidate's application activity feed.

### 2.3 Client Portal & Feedback Submission Link

- **Current State**: Agency recruiters must receive client debriefs verbally or via Slack/email and manually enter them into the CRM.
- **Proposed Enhancement**:
  - Generate secure, signed, one-click feedback links for hiring managers:
    `https://vetracrm.com/feedback/[token]`
  - Clients can review the candidate's sanitized profile and submit written ratings, pass/fail recommendations, and interview debrief notes directly into Sanity without needing a CRM user account.

### 2.4 Bulk Actions in the Talent Pool

- **Current State**: Candidates must be added to job pipelines or archived one by one.
- **Proposed Enhancement**:
  - Add multi-select checkboxes to the Talent Pool table (`/dashboard/candidates`).
  - Support bulk operations: _"Add 5 selected candidates to Job X"_, _"Export to CSV"_, and _"Bulk Archive"_.

---

## 3. Priority 2: AI Copilot & Automation Upgrades

### 3.1 Proactive Candidate Outreach & Pitch Drafter

- **Current State**: Ask Vetra can draft client pipeline summaries upon recruiter request.
- **Proposed Enhancement**:
  - Add a dedicated tool or prompt: _"Draft personalized candidate outreach for Priya"_.
  - The copilot reads Priya's specific achievements from `cvText`, matches them against the target job brief, and generates a hyper-tailored cold outreach email or LinkedIn InMail message emphasizing relevant past projects.

### 3.2 Automated Interview Debrief Synthesis

- **Current State**: When multiple interview rounds are logged (e.g. Recruiter Screen, Technical Architecture, Founder Fit), the recruiter must read through each separate debrief.
- **Proposed Enhancement**:
  - Add an _"AI Executive Summary"_ button to the candidate dossier.
  - Ask Vetra reviews all interview rounds, highlights consensus strengths and concerns, and generates a structured client-ready submission dossier in one click.

### 3.3 Audio Voice Debrief Transcription

- **Current State**: Recruiters typing feedback after a phone call often omit nuanced impressions due to lack of time.
- **Proposed Enhancement**:
  - Add a micro-voice recorder inside `LogInterviewModal`.
  - Recruiter speaks for 60 seconds after hanging up. Gemini 2.5 Flash processes the audio directly, extracting structured takeaways and populating `feedbackText`.

---

## 4. Priority 3: Architecture & Performance Optimizations

### 4.1 Granular Invalidation with Next.js `revalidateTag`

- **Current State**: Server actions frequently call coarse-grained `revalidatePath("/dashboard/...")` to refresh layouts.
- **Proposed Enhancement**:
  - Implement Next.js 16 cache tags:
    `revalidateTag(`org-${orgId}-jobs`)`, `revalidateTag(`org-${orgId}-candidates`)`.
  - This ensures that updating a single candidate profile does not purge the cache for unaffected job listings or client ledger rows.

### 4.2 Distributed Rate Limiting on AI Routes

- **Current State**: The `/api/agent` route enforces authentication and feature flag checks, but does not limit request frequency.
- **Proposed Enhancement**:
  - Implement a token-bucket rate limiter using Upstash Redis or Cloudflare KV:
    - Limit Free tier to 10 queries / hour.
    - Limit Pro Desk to 100 queries / hour / seat.
  - Protects the agency from runaway API billing while preventing automated denial-of-service attempts.

### 4.3 Database Connection Pooling & Resilience

- **Current State**: Sanity client instances are initialized directly with static tokens.
- **Proposed Enhancement**:
  - Add exponential backoff retry wrappers around `readClient.fetch` and `writeClient.commit` to gracefully handle transient network timeouts or upstream Sanity 429 rate limit spikes.

---

## 5. Priority 4: Security, Governance & Compliance

### 5.1 GDPR & Data Protection Toolkit

- **Current State**: Candidate records can be archived (`archived: true`), but full data purges require manual Sanity Studio mutations.
- **Proposed Enhancement**:
  - Add a _"Right to be Forgotten (GDPR Purge)"_ button on candidate records.
  - Anonymizes candidate personal identifiers (name, email, avatar, CV text) while preserving anonymized aggregate pipeline conversion statistics.

### 5.2 Granular RBAC (Role-Based Access Control)

- **Current State**: Agency users are divided into `client_admin` and `client_member`. Both have read/write access to all jobs and candidates.
- **Proposed Enhancement**:
  - Introduce desk-level scoping:
    - **Junior Recruiter**: Can only view and edit candidates assigned to their own active searches.
    - **Senior Consultant**: Can view agency-wide talent pool and post new jobs.
    - **Managing Director**: Has full access to commercial offer amounts, client ledger health, and billing.

---

## 6. Summary Matrix of Recommendations

| Initiative                          | Category       | Effort | Commercial Impact |   Recommended Horizon    |
| :---------------------------------- | :------------- | :----: | :---------------: | :----------------------: |
| **CV / Resume Parser (PDF/DOCX)**   | ATS Feature    | Medium |   🔥 Very High    | Immediate (Next Sprint)  |
| **Rate Limiting on `/api/agent`**   | Infrastructure |  Low   |       High        | Immediate (Next Sprint)  |
| **Personalized Outreach Drafter**   | AI Copilot     |  Low   |       High        | Short-Term (1-2 Months)  |
| **Client Feedback Submission Link** | CRM Feature    | Medium |       High        | Short-Term (1-2 Months)  |
| **Google / Outlook Calendar Sync**  | Integration    |  High  |   🔥 Very High    | Medium-Term (2-4 Months) |
| **Audio Voice Debriefs**            | AI Feature     | Medium |      Medium       | Medium-Term (2-4 Months) |
| **GDPR Compliance Toolkit**         | Security       | Medium | High (EU Market)  | Medium-Term (2-4 Months) |
| **Desk-Level RBAC**                 | Governance     |  High  |       High        |  Long-Term (4-6 Months)  |
