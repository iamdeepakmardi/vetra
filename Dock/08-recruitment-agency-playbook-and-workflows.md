# Chapter 8: Recruitment Agency Playbook & Workflows

## 1. Overview: How a Recruitment Firm Uses Vetra

Recruitment agencies operate in high-pressure, relationship-driven environments where speed, candidate tracking, and client transparency directly dictate revenue. Stalled candidates lose interest, uncontacted clients take their searches to competing agencies, and disorganized interview feedback results in mis-hires.

Vetra is organized around the **commercial recruitment lifecycle**:

```
   [ Client Requisition ] ──> [ Candidate Sourcing ] ──> [ Pipeline & Debriefs ] ──> [ Offer Negotiation ] ──> [ Placement & Retainers ]
            │                           │                           │                         │                          │
            v                           v                           v                         v                          v
      Client Ledger                AI Sourcing &               Kanban Floor &            Record Offer &             Today Queue /
     & Roles Gantt                 Talent Pool                 Peek Drawer               Offer Chasing              Desk Vitals
```

This operational playbook outlines standard operating procedures (SOPs) for recruitment consultants, account managers, and agency owners using Vetra.

---

## 2. The Recruiter's Daily Routine

### 🌅 Phase 1: The Morning Standup & Triage (8:30 AM – 9:15 AM)

1. **Open the Today Queue (`/dashboard`)**:
   - The recruiter begins their day on the **Today Queue**, which surfaces prioritized urgency buckets rather than vanity statistics.
   - **Triage Priority 1: Overdue Offers**: Check candidates in the `offer` stage who have not replied for > 5 days. Click their card to review terms and call the candidate immediately to resolve counter-offers.
   - **Triage Priority 2: Missing Debriefs**: Find interviews marked as completed where the client or recruiter failed to log written feedback. Open the **Peek Drawer** and click _"Log interview"_ to record notes before details fade.
   - **Triage Priority 3: Stalled Screenings**: Identify applicants who have sat in `screening` for > 14 days. Either reject them to keep the talent pool clean, or move them forward to `interviewing`.
2. **Review Desk Vitals (Right Rail)**:
   - Check the **Clients to Update** list. If a client is highlighted in red (`10d+`), they have not heard from the agency in over a week.
   - Click the Ask Vetra quick prompt: _"Draft this week's client update for [Client]"_ to generate an executive email draft summarizing candidate movement.

---

### 🔍 Phase 2: Sourcing & Building Talent Pools (9:15 AM – 11:30 AM)

When taking on a new job requisition from a client:

1. **Open a New Job (`/dashboard/jobs/new`)**:
   - Select the hiring client company.
   - Enter Job Title, Seniority (`mid`, `senior`, `staff`, etc.), Salary Range, and the detailed Job Description brief.
2. **Run One-Click AI Candidate Sourcing (`/dashboard/jobs/[id]/source`)**:
   - Navigate to the new job and click **"Help source candidates"**.
   - Vetra scans the agency's entire candidate database using embedding similarity over `cvText`.
   - Review the top-ranked matches (e.g., 92% semantic match). Candidates with strong relevant experience are highlighted regardless of exact keyword phrasing.
   - Click **"Add to pipeline"** on top matches to instantly insert them into the job's Kanban board at the `"applied"` stage.
3. **Adding Fresh Inbound / Outbound Talent (`/dashboard/candidates/new`)**:
   - Add new candidates found on LinkedIn or referrals.
   - Paste their complete resume or profile summary into the **CV / Profile Text** field. This ensures they are immediately discoverable for future semantic searches.

---

### 📞 Phase 3: Client Submissions & Pipeline Management (11:30 AM – 3:30 PM)

1. **Managing the Pipeline Kanban (`/dashboard/jobs/[id]` or `/dashboard/pipeline`)**:
   - After completing a phone screen, drag the candidate's card from `screening` to `interviewing`.
   - The card updates optimistically on screen, and `stageUpdatedAt` is recorded.
2. **Logging Interview Debriefs**:
   - Open the candidate's profile (`/dashboard/candidates/[id]`).
   - Click **"Log interview"**: Enter the round name (e.g., _"Technical Architecture Round"_), interviewer name, scheduled date, and detailed feedback notes in `feedbackText`.
   - Set the outcome: `pass`, `fail`, or `pending`.
3. **Querying Interview History with Ask Vetra**:
   - When preparing for a client sync, open Ask Vetra (`⌘I` or click the dock):
     - _"Summarize Henrik's interview feedback across all rounds"_
     - _"What did candidates highlight as the main technical challenges during the tech screen?"_
   - Vetra reads the structured debrief text and provides an instant synthesized debrief.

---

### 🤝 Phase 4: Closing Offers & Managing Placements (3:30 PM – 5:30 PM)

1. **Extending & Recording an Offer**:
   - When a client issues an offer, locate the candidate on the Kanban board or profile page.
   - Click **"Record offer"**:
     - Enter Amount: (e.g. `"£95,000 + 15% bonus"` or `"₹35 LPA"`).
     - Enter Offer Note: (e.g. _"Target start date Nov 1. Competing offer from Stripe expiring Friday."_).
   - Saving the dialog automatically moves the application into the `offer` stage and sets `offerSentAt`.
2. **Handling the Outcome**:
   - **Candidate Accepts**: Drag card to `hired`. The client's Ledger row transitions to `"Offer accepted"` (marked in green for the next 7 days).
   - **Candidate Declines / Rejected**: Drag card to `rejected` with a clear debrief note for future candidate re-engagement.

---

## 3. The Client Relationship Ledger (`/dashboard/companies`)

Recruitment agency account managers use the **Ledger** to maintain relationship health across hiring clients:

| Ledger Promise State            | Meaning for the Account Manager                                                                              | Recommended Action                                                                                             |
| :------------------------------ | :----------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------- |
| **Needs an update** (Red)       | Client has had no candidate submissions or pipeline movement in > 10 days. High risk of search cancellation. | Open Ask Vetra, generate a search progress summary, and schedule a client catch-up call today.                 |
| **Offer chasing reply** (Amber) | A candidate has had an active offer sitting for > 5 days.                                                    | Contact candidate immediately to identify blockers, address competing offers, or agree on a decision deadline. |
| **Going quiet** (Yellow)        | No activity on this account for 6 to 9 days.                                                                 | Send a quick pulse check or shortlist fresh sourced candidates from the talent pool.                           |
| **On track** (Muted)            | Healthy interview and candidate movement logged within the last 5 days.                                      | Regular weekly reporting cadence.                                                                              |
| **Dormant** (Gray)              | No active open roles or candidates in play.                                                                  | Account manager outreach for new hiring searches.                                                              |

---

## 4. Role-Based Permissions in the Agency

| Capability                              | Super Admin (SaaS Owner) | Client Admin (Agency Director) | Client Member (Recruiter) |
| :-------------------------------------- | :----------------------: | :----------------------------: | :-----------------------: |
| Access Recruiter Dashboard & Kanban     |  ✅ (via Impersonation)  |               ✅               |            ✅             |
| Add / Edit Candidates & CVs             |            ✅            |               ✅               |            ✅             |
| Move Pipeline Stages & Record Offers    |            ✅            |               ✅               |            ✅             |
| Log & Edit Interview Debriefs           |            ✅            |               ✅               |            ✅             |
| Use Ask Vetra AI Copilot & Sourcing     |            ✅            |               ✅               |   ✅ (Pro / Scale plan)   |
| Manage Recruiter Team & Seats           |  ❌ (Managed in Admin)   |     ✅ (`/dashboard/org`)      |            ❌             |
| Submit UPI Billing Renewals             |            ❌            |   ✅ (`/dashboard/billing`)    |            ❌             |
| Access Embedded Sanity Studio CMS       |            ✅            |         ✅ (`/studio`)         |            ❌             |
| Workspace Impersonation & Quota Setting |            ✅            |               ❌               |            ❌             |
