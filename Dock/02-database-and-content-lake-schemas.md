# Chapter 2: Database & Content Lake Schemas

## 1. Architectural Philosophy: The Sanity Content Lake

In Vetra, **Sanity is the single source of truth**. Rather than maintaining a separate relational database (such as PostgreSQL) with an ORM (like Prisma or Drizzle) alongside a vector index (like Pinecone), all agency data is stored directly in Sanity's real-time document store.

### Key Advantages for Recruitment Firms:

1. **Zero ETL & Instant Availability**: As soon as a candidate profile is saved or an interview debrief is logged, it is instantly available for GROQ queries, full-text search, and semantic AI queries.
2. **Schema-Driven Validation**: Document types and relationships are strictly defined in TypeScript via Sanity schema builders (`defineType` and `defineField`).
3. **Draft/Published Lifecycle**: Supports transactional updates and patch operations via the Sanity mutations API.
4. **Embedded Visual Studio**: Recruiters and agency owners can view raw records or edit rich content at `/studio`.

---

## 2. Schema Catalog Overview

All schema definitions live in `sanity/schemas/` and are registered in `sanity/schemas/index.ts`.

| Document Type (`_type`) | Title             | Description                                                                                | Primary Key / Indexing  |
| :---------------------- | :---------------- | :----------------------------------------------------------------------------------------- | :---------------------- |
| `organization`          | Agency Workspace  | Represents a recruitment agency tenant account, its subscription plan, limits, and quotas. | `_id: "org.<orgId>"`    |
| `user`                  | User Account      | Recruiter and agency administrator accounts with hashed passwords and role assignments.    | `_id: auto / user.<id>` |
| `company`               | Client Company    | Client companies that hire the agency to fill job openings.                                | `_id: auto`             |
| `job`                   | Job Requisition   | Open and closed hiring searches managed by the agency for client companies.                | `_id: auto`             |
| `candidate`             | Candidate Profile | Talent records including contact info, skills, source, and unstructured CV text.           | `_id: auto`             |
| `application`           | Job Application   | Connects a candidate to a specific job requisition within the recruitment pipeline.        | `_id: auto`             |
| `interview`             | Interview Debrief | An interview round logged against an application, containing debrief notes and outcomes.   | `_id: auto`             |
| `paymentRecord`         | Payment Record    | Direct UPI and bank wire verification records submitted by clients or created by admins.   | `_id: auto`             |

---

## 3. Detailed Schema Specifications

### 3.1 `candidate` (`sanity/schemas/candidate.ts`)

The `candidate` document represents an individual in the agency's talent pool. It contains both structured metadata and the crucial semantic text field (`cvText`).

```typescript
export const candidate = defineType({
  name: "candidate",
  title: "Candidate",
  type: "document",
  fields: [
    defineField({
      name: "orgId",
      title: "Agency (Org ID)",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "organization",
      title: "Agency",
      type: "reference",
      to: [{ type: "organization" }],
      weak: true,
    }),
    defineField({
      name: "name",
      title: "Full Name",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "email", title: "Email Address", type: "string" }),
    defineField({
      name: "headline",
      title: "Headline",
      type: "string",
      description:
        "One-line summary (e.g. 'Senior Distributed Systems Engineer')",
    }),
    defineField({
      name: "avatarUrl",
      title: "Avatar URL",
      type: "url",
    }),
    defineField({
      name: "skills",
      title: "Skills",
      type: "array",
      of: [{ type: "string" }],
      options: { layout: "tags" },
    }),
    defineField({
      name: "cvText",
      title: "CV / Profile Text",
      type: "text",
      rows: 20,
      description:
        "Full CV as raw text — searched semantically via AI embeddings.",
    }),
    defineField({
      name: "source",
      title: "Candidate Source",
      type: "string",
      options: {
        list: ["referral", "linkedin", "job-board", "outreach", "other"],
      },
    }),
    defineField({
      name: "archived",
      title: "Archived",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "createdAt",
      title: "Added At",
      type: "datetime",
      validation: (rule) => rule.required(),
    }),
  ],
});
```

#### Special Architectural Notes:

- **`cvText` as Semantic Anchor**: This field is automatically indexed by Sanity dataset embeddings. The `sourceCandidates` action and the Ask Vetra AI copilot use `text::semanticSimilarity(cvText, $query)` to perform true meaning-based matching without needing exact keyword overlap.
- **`archived` Flag**: Archiving soft-deletes a candidate from the active pool and dropdown pickers while preserving historical applications and interview records.

---

### 3.2 `job` (`sanity/schemas/job.ts`)

The `job` document models an open or closed search requisition managed on behalf of a client company.

```typescript
export const job = defineType({
  name: "job",
  title: "Job",
  type: "document",
  fields: [
    defineField({
      name: "orgId",
      title: "Agency Org ID",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "organization",
      title: "Agency",
      type: "reference",
      to: [{ type: "organization" }],
      weak: true,
    }),
    defineField({
      name: "title",
      title: "Job Title",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "description",
      title: "Job Description / Brief",
      type: "text",
      rows: 8,
    }),
    defineField({
      name: "seniority",
      title: "Seniority Level",
      type: "string",
      options: {
        list: ["junior", "mid", "senior", "staff", "lead", "executive"],
      },
    }),
    defineField({
      name: "salaryRange",
      title: "Salary Range",
      type: "string",
      description: "e.g. '£85,000 - £100,000' or '₹25,00,000 - ₹32,00,000'",
    }),
    defineField({
      name: "status",
      title: "Status",
      type: "string",
      options: { list: ["open", "closed"], layout: "radio" },
      initialValue: "open",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "company",
      title: "Client Company",
      type: "reference",
      to: [{ type: "company" }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "createdAt",
      title: "Created At",
      type: "datetime",
      validation: (rule) => rule.required(),
    }),
  ],
});
```

#### Special Architectural Notes:

- **Free Plan Quota**: The free tier restricts an agency to **1 open job**. Closing a job does not bypass this quota (calculated via `count(*[_type == "job" && orgId == $orgId])`).
- **Gantt Chart Representation**: The `createdAt` timestamp is used by `JobsGantt` to calculate the visual duration of searches across a CSS timeline grid.

---

### 3.3 `application` (`sanity/schemas/application.ts`)

The `application` document is the central join entity connecting a `candidate` to a `job`. It tracks the candidate's journey through the hiring funnel.

```typescript
export const application = defineType({
  name: "application",
  title: "Application",
  type: "document",
  fields: [
    defineField({
      name: "orgId",
      title: "Agency Org ID",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "organization",
      title: "Agency",
      type: "reference",
      to: [{ type: "organization" }],
      weak: true,
    }),
    defineField({
      name: "candidate",
      title: "Candidate",
      type: "reference",
      to: [{ type: "candidate" }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "job",
      title: "Job",
      type: "reference",
      to: [{ type: "job" }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "stage",
      title: "Current Pipeline Stage",
      type: "string",
      options: { list: [...STAGES] },
      initialValue: "applied",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "appliedAt",
      title: "Applied At",
      type: "datetime",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "stageUpdatedAt",
      title: "Stage Last Updated At",
      type: "datetime",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "offerAmount",
      title: "Offer Amount",
      type: "string",
      description:
        "Freeform string preserving currency format (e.g. '£75,000' or '₹28 LPA')",
    }),
    defineField({
      name: "offerSentAt",
      title: "Offer Sent At",
      type: "datetime",
    }),
    defineField({
      name: "offerNote",
      title: "Offer Note",
      type: "text",
      rows: 2,
    }),
  ],
});
```

#### Pipeline Stages (`sanity/schemas/stages.ts`):

```typescript
export const STAGES = [
  "applied", // 1. Initial inbound or sourced candidate
  "screening", // 2. Recruiter phone screen / preliminary vetting
  "interviewing", // 3. Active client interviews
  "offer", // 4. Commercial offer extended
  "hired", // 5. Successful placement (Closed Won)
  "rejected", // 6. Archived from search (Closed Lost)
] as const;
```

#### Special Architectural Notes:

- **`stageUpdatedAt` & Stale Drift Detection**: Whenever an application moves across columns, `stageUpdatedAt` is set to `new Date().toISOString()`. If `Date.now() - stageUpdatedAt > 14 days` in an active stage (`applied`, `screening`, `interviewing`, `offer`), the CRM flags the candidate as **stale**, surfacing them in the Today queue and on Kanban cards.
- **Offer Metadata**: If a recruiter records an offer from any preceding stage, the server action automatically transitions the stage to `"offer"` and sets `offerSentAt`.

---

### 3.4 `interview` (`sanity/schemas/interview.ts`)

Captures feedback, dates, and interviewer debriefs for an active application round.

```typescript
export const interview = defineType({
  name: "interview",
  title: "Interview",
  type: "document",
  fields: [
    defineField({
      name: "orgId",
      title: "Agency Org ID",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "organization",
      title: "Agency",
      type: "reference",
      to: [{ type: "organization" }],
      weak: true,
    }),
    defineField({
      name: "application",
      title: "Application Reference",
      type: "reference",
      to: [{ type: "application" }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "roundName",
      title: "Round Name",
      type: "string",
      description:
        "e.g. 'Initial Recruiter Screen', 'System Architecture', 'Founder Final'",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "scheduledAt",
      title: "Scheduled Date & Time",
      type: "datetime",
    }),
    defineField({
      name: "interviewer",
      title: "Interviewer Name / Team",
      type: "string",
    }),
    defineField({
      name: "feedbackText",
      title: "Written Feedback / Debrief",
      type: "text",
      rows: 10,
      description: "Interviewer notes — semantically indexed for AI reasoning.",
    }),
    defineField({
      name: "outcome",
      title: "Round Outcome",
      type: "string",
      options: { list: ["pending", "pass", "fail"], layout: "radio" },
      initialValue: "pending",
    }),
  ],
});
```

#### Special Architectural Notes:

- **`feedbackText` Semantic Querying**: Ask Vetra can answer nuanced recruiter questions like _"Who gave strong system design answers?"_ or _"Did any candidates express concerns about compensation?"_ by querying this field directly using embedding similarity.

---

### 3.5 `company` (`sanity/schemas/company.ts`)

Represents the hiring client organization.

```typescript
export const company = defineType({
  name: "company",
  title: "Client Company",
  type: "document",
  fields: [
    defineField({
      name: "orgId",
      title: "Agency Org ID",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "organization",
      title: "Agency",
      type: "reference",
      to: [{ type: "organization" }],
      weak: true,
    }),
    defineField({
      name: "name",
      title: "Company Name",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "website", title: "Company Website", type: "url" }),
    defineField({ name: "industry", title: "Industry Sector", type: "string" }),
    defineField({
      name: "notes",
      title: "Account Notes & Client Preferences",
      type: "text",
      rows: 4,
    }),
  ],
});
```

---

### 3.6 `organization` (`sanity/schemas/organization.ts`)

Represents an agency workspace tenant. Configured by Super Admins to define tier limits, subscription status, and quotas.

```typescript
export const organization = defineType({
  name: "organization",
  title: "Agency Workspace",
  type: "document",
  fields: [
    defineField({
      name: "name",
      title: "Agency Name",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({ name: "slug", title: "Workspace Slug", type: "string" }),
    defineField({ name: "imageUrl", title: "Logo URL", type: "url" }),
    defineField({
      name: "plan",
      title: "Subscription Plan",
      type: "string",
      options: {
        list: [
          { title: "Starter / Free", value: "free" },
          { title: "Pro Desk", value: "pro" },
          { title: "Scale Agency", value: "scale" },
          { title: "Custom Enterprise", value: "enterprise" },
        ],
      },
      initialValue: "pro",
    }),
    defineField({
      name: "subscriptionStatus",
      title: "Subscription Status",
      type: "string",
      options: {
        list: [
          { title: "Active", value: "active" },
          { title: "Expired (Awaiting Payment)", value: "expired" },
          { title: "Suspended", value: "suspended" },
          { title: "Trial", value: "trial" },
        ],
      },
      initialValue: "active",
    }),
    defineField({ name: "validUntil", title: "Valid Until", type: "datetime" }),
    defineField({
      name: "featureFlags",
      title: "Feature Flags",
      type: "object",
      fields: [
        defineField({
          name: "ai_agent",
          title: "AI Talent Agent (Vetra)",
          type: "boolean",
          initialValue: true,
        }),
        defineField({
          name: "unlimited_jobs",
          title: "Unlimited Jobs",
          type: "boolean",
          initialValue: true,
        }),
        defineField({
          name: "unlimited_candidates",
          title: "Unlimited Candidates",
          type: "boolean",
          initialValue: true,
        }),
      ],
    }),
    defineField({
      name: "quotas",
      title: "Quotas & Limits",
      type: "object",
      fields: [
        defineField({ name: "maxJobs", title: "Max Jobs", type: "number" }),
        defineField({
          name: "maxCandidates",
          title: "Max Candidates",
          type: "number",
        }),
        defineField({
          name: "maxSeats",
          title: "Max Recruiter Seats",
          type: "number",
          initialValue: 5,
        }),
        defineField({
          name: "maxStorageMb",
          title: "Storage Limit (MB)",
          type: "number",
          initialValue: 1000,
        }),
      ],
    }),
    defineField({ name: "notes", title: "Admin Notes", type: "text", rows: 3 }),
    defineField({ name: "createdAt", title: "Created At", type: "datetime" }),
    defineField({ name: "syncedAt", title: "Last Updated", type: "datetime" }),
  ],
});
```

---

### 3.7 `user` (`sanity/schemas/user.ts`)

Stores recruiter user accounts and agency administrators.

```typescript
export const user = defineType({
  name: "user",
  title: "User Account",
  type: "document",
  fields: [
    defineField({
      name: "email",
      title: "Email",
      type: "string",
      validation: (r) => r.required().email(),
    }),
    defineField({
      name: "name",
      title: "Full Name",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "passwordHash",
      title: "Password Hash (bcrypt)",
      type: "string",
      hidden: true,
    }),
    defineField({
      name: "role",
      title: "Role",
      type: "string",
      options: {
        list: [
          { title: "Super Admin", value: "super_admin" },
          { title: "Client Admin", value: "client_admin" },
          { title: "Client Member", value: "client_member" },
        ],
      },
    }),
    defineField({
      name: "organization",
      title: "Organization",
      type: "reference",
      to: [{ type: "organization" }],
      weak: true,
    }),
    defineField({ name: "orgId", title: "Organization ID", type: "string" }),
    defineField({
      name: "isActive",
      title: "Is Active",
      type: "boolean",
      initialValue: true,
    }),
    defineField({ name: "createdAt", title: "Created At", type: "datetime" }),
  ],
});
```

---

### 3.8 `paymentRecord` (`sanity/schemas/payment-record.ts`)

Tracks client payment submissions, UTR reference numbers, and manual payments recorded by Super Admins.

```typescript
export const paymentRecord = defineType({
  name: "paymentRecord",
  title: "Payment Record",
  type: "document",
  fields: [
    defineField({
      name: "orgId",
      title: "Organization ID",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "organization",
      title: "Organization",
      type: "reference",
      to: [{ type: "organization" }],
      weak: true,
    }),
    defineField({
      name: "amount",
      title: "Amount",
      type: "number",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "currency",
      title: "Currency",
      type: "string",
      initialValue: "INR",
    }),
    defineField({
      name: "paymentMethod",
      title: "Payment Method",
      type: "string",
      options: { list: ["upi", "bank_transfer", "wire", "cash"] },
      initialValue: "upi",
    }),
    defineField({
      name: "utrNumber",
      title: "UTR / Transaction Reference",
      type: "string",
    }),
    defineField({
      name: "status",
      title: "Status",
      type: "string",
      options: { list: ["pending", "approved", "rejected"] },
      initialValue: "pending",
    }),
    defineField({
      name: "billingMonths",
      title: "Billing Extension (Months)",
      type: "number",
      initialValue: 1,
    }),
    defineField({ name: "submittedBy", title: "Submitted By", type: "string" }),
    defineField({ name: "notes", title: "Notes", type: "text", rows: 3 }),
    defineField({
      name: "submittedAt",
      title: "Submitted At",
      type: "datetime",
    }),
    defineField({ name: "verifiedAt", title: "Verified At", type: "datetime" }),
  ],
});
```

---

## 4. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    ORGANIZATION ||--o{ USER : employs
    ORGANIZATION ||--o{ COMPANY : manages
    ORGANIZATION ||--o{ JOB : owns
    ORGANIZATION ||--o{ CANDIDATE : pools
    ORGANIZATION ||--o{ APPLICATION : tracks
    ORGANIZATION ||--o{ PAYMENT_RECORD : submits

    COMPANY ||--o{ JOB : "hires for"
    JOB ||--o{ APPLICATION : "has applicants"
    CANDIDATE ||--o{ APPLICATION : "applies via"
    APPLICATION ||--o{ INTERVIEW : "schedules rounds"

    CANDIDATE {
        string _id
        string orgId
        string name
        string email
        string headline
        string cvText
        string source
        boolean archived
    }

    JOB {
        string _id
        string orgId
        string title
        string seniority
        string salaryRange
        string status
        ref company
    }

    APPLICATION {
        string _id
        string orgId
        ref candidate
        ref job
        string stage
        datetime appliedAt
        datetime stageUpdatedAt
        string offerAmount
        string offerNote
    }

    INTERVIEW {
        string _id
        string orgId
        ref application
        string roundName
        string feedbackText
        string outcome
        datetime scheduledAt
    }
```
