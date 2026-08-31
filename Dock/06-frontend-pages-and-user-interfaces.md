# Chapter 6: Frontend Pages & User Interfaces

## 1. Overview & Navigation Architecture

Vetra’s frontend is constructed with the **Next.js 16 App Router**, **React 19.2 (with React Compiler)**, and styled using **Tailwind CSS v4** following the strict design rules outlined in `docs/design-language.md`:

- **Color Means Something**: Ink (`primary`) for main buttons; Stage ramp (`stage-applied` … `stage-rejected`) exclusively for pipeline states; Violet (`ai`, `ai-foreground`, `ai-soft`) **exclusively** for AI features (Ask Vetra, tool receipts, semantic sourcing).
- **Light Craft-ATS Aesthetics**: High-density typography (13-14px body), 36-44px table rows, hairline borders, and surface depth instead of heavy box-shadows.

---

## 2. Page Directory Map (`app/`)

```
app/
├── admin/                           # Super Admin Console
│   ├── login/page.tsx               # Admin authentication
│   ├── organizations/[id]/page.tsx  # Workspace details, quotas, subscription
│   ├── organizations/page.tsx       # All client agencies list
│   ├── payments/page.tsx            # UPI / Bank transfer verification ledger
│   └── page.tsx                     # Admin redirect / dashboard
├── dashboard/                       # Agency Recruiter Workspace
│   ├── billing/page.tsx             # Subscription renewal & UPI QR payment
│   ├── candidates/
│   │   ├── [id]/
│   │   │   ├── edit/page.tsx        # Candidate edit form
│   │   │   └── page.tsx             # Candidate 360 profile dossier
│   │   ├── new/page.tsx             # New candidate entry page
│   │   └── page.tsx                 # Searchable Talent Pool
│   ├── companies/
│   │   ├── [id]/
│   │   │   ├── edit/page.tsx        # Client company edit form
│   │   │   └── page.tsx             # Client 360 & jobs history
│   │   ├── new/page.tsx             # New client company entry page
│   │   └── page.tsx                 # Client Ledger (Promise tracking)
│   ├── jobs/
│   │   ├── [id]/
│   │   │   ├── edit/page.tsx        # Job edit form
│   │   │   ├── source/page.tsx      # One-click AI Candidate Sourcing
│   │   │   └── page.tsx             # Role-specific Kanban board
│   │   ├── new/page.tsx             # New job requisition form
│   │   └── page.tsx                 # Roles Grid & CSS Gantt Timeline
│   ├── org/[[...rest]]/page.tsx     # Recruiter Team management & seats
│   ├── pipeline/page.tsx            # Master Cross-Client Kanban Floor
│   ├── layout.tsx                   # App sidebar, UserNav, and AgentDock
│   └── page.tsx                     # Today Triage Queue & Desk Vitals
├── onboarding/page.tsx              # Workspace setup wizard
├── sign-in/[[...sign-in]]/page.tsx  # Recruiter login page
├── studio/[[...tool]]/page.tsx      # Embedded Sanity Studio CMS
├── layout.tsx                       # Root layout & typography
└── page.tsx                         # Public marketing landing page
```

---

## 3. Recruiter Workspace Pages Deep-Dive

### 3.1 Today Triage Queue (`app/dashboard/page.tsx`)

The home view for recruiters. Rather than showing passive dashboard charts, it acts as an **action-oriented triage queue** answering: _"What will hurt the agency first if I don't handle it today?"_

#### The Three Urgency Buckets:

1. **Overdue / Stalled**:
   - Offers out without reply for > 5 days.
   - Completed interviews with no written debrief logged.
   - Candidates sitting in `screening` for > 14 days without movement.
2. **Due Today**:
   - Interviews scheduled for today.
   - Candidate follow-ups due.
3. **Waiting on Someone Else**:
   - Offers awaiting candidate signature.
   - Resumes submitted to client awaiting hiring manager feedback.

#### Desk Vitals (Right Rail):

- **Stage Mix Bar**: Visual distribution of candidates currently in `applied`, `screening`, `interviewing`, and `offer`.
- **Conversion Metrics**: Automatic calculation of `Screen → Interview %` and `Interview → Offer %`.
- **Clients to Update**: Identifies hiring managers who have had zero movement on their searches for > 6 days.
- **Peek Drawer**: Clicking any candidate card slides out an interactive drawer showing their stage history, interview debrief timeline, and one-click prompts for Ask Vetra.

---

### 3.2 Master Pipeline Floor (`app/dashboard/pipeline/page.tsx`)

A cross-client, panoramic drag-and-drop Kanban board showing every active application across the agency.

- **Optimistic Stage Moves**: Powered by `@dnd-kit/core`. Dropping a card in a new column updates UI instantly without waiting for network round-trips.
- **Filter Controls**:
  - Filter by Client Company.
  - Filter by `"Stale only"` (highlights candidates stuck in a stage > 14 days).
- **Cards**: Show candidate name, target role, client company, and an **offer badge** if an offer has been recorded.

---

### 3.3 The Client Ledger (`app/dashboard/companies/page.tsx`)

Recruiters don't just manage jobs—they manage commercial relationships. The Ledger presents client companies as expandable ledger rows with a **computed relationship promise**:

- `"Offer chasing reply"` (Danger): Offer extended > 5 days ago with no answer.
- `"Needs an update"` (Danger): Client hasn't had communication in > 10 days.
- `"Going quiet"` (Warning): No activity for 6–9 days.
- `"Offer accepted"` (Success): Candidate placed in the last 7 days.
- `"On track"` (Muted): Healthy pipeline movement within the last 5 days.
- **Expandable Search Blurbs**: Clicking a row reveals all live searches, median days in stage, and recent activity logs.

---

### 3.4 Roles & Search Timeline (`app/dashboard/jobs/page.tsx`)

Provides two viewing modes for the agency's open and closed searches:

1. **Grid View**: Displays job cards with client name, seniority, total candidate count, stale count, and a stacked `StageMixBar`.
2. **Pure-CSS Gantt Timeline View (`JobsGantt`)**: Visualizes active searches on a chronological grid from the day each role was opened to today, color-tinted to match the client's initial avatar.

---

### 3.5 Role Detail & In-Board Kanban (`app/dashboard/jobs/[id]/page.tsx`)

The dedicated operating board for a specific role search:

- Contains an in-board Kanban board scoped exclusively to candidates applied to this role.
- **In-Board Semantic Match %**: Automatically scores candidates on the board against the job brief using Sanity embeddings, displaying violet match percentages on card headers.
- **Action Buttons**:
  - _"Add candidate"_: Search existing talent pool to pull into this job.
  - _"Source candidates"_: Opens the AI Sourcing screen.
  - _"Close Job / Reopen Job"_: Toggles active status.

---

### 3.6 One-Click AI Sourcing (`app/dashboard/jobs/[id]/source/page.tsx`)

Matches the job requisition against the agency's entire talent pool using `text::semanticSimilarity` over `cvText`:

- Scores the pool in real time without making costly external LLM calls.
- Shows candidate cards ranked by contrast-stretched match strength (e.g., 94%, 88%, 76%).
- Clicking **"Add to pipeline"** creates an `application` record directly at the `"applied"` stage.

---

### 3.7 Candidate 360 Dossier (`app/dashboard/candidates/[id]/page.tsx`)

The comprehensive profile view for a candidate:

- **Left Column**: Contact details, headline, source tag, skills badges, and full raw `cvText` viewer.
- **Right Column (Applications & Debriefs)**:
  - Active and past applications across jobs.
  - Interactive **Stage Rail** showing current status.
  - **Interview Debrief Timeline**: Displays round name, interviewer, outcome badge (`pass` / `fail` / `pending`), and written feedback.
  - **Log Interview Modal**: Recruiter can log new interview notes.
  - **Record Offer Modal**: Record compensation amount, notes, and automatically transition candidate to the Offer lane.

---

### 3.8 Direct UPI & Subscription Billing (`app/dashboard/billing/page.tsx`)

Allows agencies to view and renew their workspace subscription:

- Displays active plan tier (`Pro Desk` / `Scale Agency`), validity date, and expiration alerts.
- Renders direct Indian UPI payment details (VPA, QR Code, IFSC, Account Number) with one-click copy buttons.
- Recruiter submits their 12-digit UPI UTR / Bank Reference Number after transferring funds.
- Historical ledger displays past payment verifications and status (`Pending`, `Approved`, `Rejected`).

---

### 3.9 Team & Quota Management (`app/dashboard/org/[[...rest]]/page.tsx`)

Enables the agency administrator to manage recruiter seats:

- Visual quota cards: Recruiter seats used (e.g. `2 / 5 Seats`), candidate count, storage tracking.
- Recruiter list table with roles (`Agency Admin` vs `Recruiter`).
- **"Add Teammate"** dialog to provision new recruiter login credentials.

---

## 4. Super Admin Console Pages (`app/admin/`)

Accessible via the `admin.*` subdomain or `/admin`:

- **`app/admin/login/page.tsx`**: Dedicated admin credentials login using `vetra_admin_session`.
- **`app/admin/organizations/page.tsx`**: Multi-tenant directory listing all agency workspaces, active plans, candidate counts, and expiration dates.
- **`app/admin/organizations/[id]/page.tsx`**: Agency management interface to adjust plan tiers, edit granular feature flags, modify seat quotas, reset recruiter passwords, or **impersonate the workspace**.
- **`app/admin/payments/page.tsx`**: The financial verification ledger. Displays pending client UPI submissions. Admins can click **Approve** (which automatically extends the agency's subscription validity by the selected months) or **Reject** with an audit reason.
