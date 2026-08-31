# Chapter 1: System Overview & Architecture

## 1. Executive Summary

**Vetra** is an AI-native CRM engineered specifically for recruitment and staffing firms. Traditional Applicant Tracking Systems (ATS) and CRMs treat data as relational silos requiring complex ETL pipelines, vector sync jobs, and clumsy keyword lookups. Vetra re-architects the recruitment desk by unifying three foundational systems into a cohesive application:

1. **The Modern Recruiter Desk**: A fast, high-density interface tailored to daily agency workflows (Today triage queue, cross-client Kanban board, Client Ledger with relationship health tracking, Candidate 360 dossiers, and pure CSS timeline visualizations).
2. **The Sanity Content Lake**: Sanity serves as the primary multi-tenant datastore. Structured records (clients, jobs, candidates, applications, interviews) are queried using GROQ in real-time, eliminating the need for relational databases and vector caching layers.
3. **The AI Copilot ("Ask Vetra")**: An in-app assistant powered by Google Gemini (via the Vercel AI SDK) and connected to live Sanity Content via the Model Context Protocol (MCP). It executes complex hybrid retrieval (combining strict structural date/stage filters with semantic embedding ranking over CVs and interview feedback) and performs safe, tenant-isolated mutations via Server Actions.

---

## 2. High-Level System Architecture

```
                                  +-------------------------------------------------------------+
                                  |                    CLIENT BROWSER                           |
                                  |                                                             |
                                  |  - Next.js 16 App Router UI (React 19, Tailwind CSS v4)    |
                                  |  - Drag & Drop Kanban (@dnd-kit/core)                       |
                                  |  - Global Command Palette (⌘K) & Quick Ask (⌘I)             |
                                  |  - Non-modal Floating Agent Dock & Streaming Panel          |
                                  +------------------------------+------------------------------+
                                                                 |
                                              HTTPS / WebSockets | (Cookies: vetra_session / vetra_admin_session)
                                                                 v
                                  +-------------------------------------------------------------+
                                  |                     NEXT.JS 16 SERVER                       |
                                  |               (Edge / Cloudflare Pages runtime)             |
                                  |                                                             |
                                  |  1. middleware.ts: Subdomain routing (admin.* vs client)     |
                                  |  2. lib/tenant.ts: requireOrg(), assertOwned() tenant guards |
                                  |  3. lib/actions/*: Server Actions (One enforcement path)    |
                                  |  4. app/api/agent: Streaming AI pipeline with MCP tools      |
                                  +---------------+-----------------------------+---------------+
                                                  |                             |
                       Sanity Client (Viewer/Editor)|                             | Vercel AI SDK + MCP
                       GROQ Queries & Mutations   |                             | Streaming API
                                                  v                             v
+-------------------------------------------------+-----------+   +-------------+-------------------------------+
|                       SANITY CONTENT LAKE                   |   |                 GOOGLE GEMINI               |
|                                                             |   |                                             |
|  - Real-time JSON Document Store                            |   |  - Gemini 2.5 / 1.5 Flash Model             |
|  - Dataset Embeddings (text::semanticSimilarity)            |   |  - Real-time Tool Calling & Reasoning        |
|  - Sanity Context MCP Endpoint (/context/mcp/...)           |   |  - Dynamic System Prompt with Org Context   |
|  - Embedded CMS Studio (/studio)                            |   +---------------------------------------------+
+-------------------------------------------------------------+
```

---

## 3. Core Architectural Pillars

### Pillar A: Sanity is the Database (Zero ETL)

In conventional AI applications, content is stored in PostgreSQL or MongoDB, extracted via webhook, chunked, converted into vector embeddings, stored in Pinecone/pgvector, and queried via approximate nearest neighbors (ANN). This creates synchronization lag, stale data, and inability to perform exact mathematical filtering (e.g., "interviewed in the last 14 days").

In Vetra:

- **Sanity is the only database**. Documents (`candidate`, `job`, `application`, `company`, `interview`) live in the Sanity Content Lake.
- **Hybrid Retrieval in One GROQ Query**: Sanity's `text::semanticSimilarity` executes directly inside GROQ queries. An agent can filter `appliedAt > "2026-08-01" && stage == "interviewing"` while simultaneously sorting candidates by semantic match against an unstructured role brief in a single database round-trip.
- **Embedded Studio**: Agency admins or developers can access the full visual CMS interface at `/studio` for live content inspection and schema exploration.

### Pillar B: Multi-Tenancy Architecture

Vetra was built for multi-tenant SaaS. Multiple recruitment agencies operate within the same Sanity dataset while maintaining absolute cryptographic isolation:

1. **The `orgId` Tenant Key**: Every agency document contains an `orgId` string matching the agency workspace ID.
2. **Session-Driven Identity**: The tenant ID is never accepted from client query strings or payload bodies. It is extracted strictly from the verified JWT cookie (`vetra_session`) via `requireOrg()`.
3. **Database-Level MCP Scoping**: The Sanity Context MCP endpoint URL is dynamically minted per request:
   ```
   https://api.sanity.io/v2026-03-03/context/mcp/<proj>/<dataset>/vetra?groqFilter=_type in [...] && orgId == "<orgId>"
   ```
   The AI cannot see, query, or hallucinate records from other agencies because the Sanity MCP gateway rejects cross-tenant data at the protocol level.
4. **Unified Enforcement Path**: The AI agent does not execute raw database mutations. Its action tools (`create_job`, `move_application`, `log_interview`) call the exact same Server Actions that the web UI buttons call. Plan limits, ownership checks (`assertOwned`), and validation logic are shared 100%.

### Pillar C: Next.js 16 & React 19 Modernization

- **React Compiler Enabled**: Optimizes re-renders automatically without manual `useMemo` and `useCallback` clutter.
- **Server Actions Everywhere**: Forms and button interactions leverage native server actions, eliminating the boilerplate of ad-hoc REST API controllers.
- **Optimistic UI with Instant Rollback**: The Kanban board (`@dnd-kit/core`) moves candidates across stages immediately upon drag drop, only reverting if the underlying `moveApplication` server action returns an error.

---

## 4. Directory Structure Map

```
├── app/                        # Next.js 16 App Router
│   ├── admin/                  # Super Admin console (subdomain or /admin)
│   │   ├── login/              # Admin login interface
│   │   ├── organizations/      # Agency workspace management & limits
│   │   └── payments/           # Direct UPI / Bank verification ledger
│   ├── api/                    # API Endpoints
│   │   ├── agent/route.ts      # Vercel AI SDK streaming endpoint
│   │   ├── auth/impersonate/   # Super admin transfer token handler
│   │   └── webhooks/route.ts   # Ingestion for payment & system webhooks
│   ├── dashboard/              # Recruiter Workspace
│   │   ├── billing/            # Direct UPI billing & invoice history
│   │   ├── candidates/         # Talent pool & candidate 360 pages
│   │   ├── companies/          # Client Ledger & promise tracking
│   │   ├── jobs/               # Roles grid, Gantt timeline, AI sourcing
│   │   ├── org/                # Team recruiter seats & quotas
│   │   ├── pipeline/           # Cross-client master Kanban floor
│   │   └── page.tsx            # Today Triage Queue & Desk Vitals
│   ├── sign-in/                # Recruiter member login
│   ├── studio/                 # Embedded Sanity Studio CMS
│   ├── globals.css             # Tailwind CSS v4 & theme variables
│   ├── layout.tsx              # Root HTML & font definitions
│   └── page.tsx                # High-converting landing page
├── components/                 # React 19 UI Components
│   ├── admin/                  # Super admin modals & dialogs
│   ├── agent/                  # Ask Vetra Dock, panel, streaming chat
│   ├── applications/           # Pipeline buttons & modals
│   ├── auth/                   # Client login & user nav components
│   ├── billing/                # Direct UPI billing UI with QR codes
│   ├── candidates/             # Candidate forms, interview debrief modals
│   ├── kanban/                 # @dnd-kit Kanban board & cards
│   ├── landing/                # Interactive landing page demos
│   ├── ledger/                 # Expandable client ledger rows
│   ├── offers/                 # Record offer modal dialog
│   ├── shell/                  # Layout panels, section headers
│   ├── sourcing/               # AI sourcing score match cards
│   ├── today/                  # Today queue cards & Peek drawer
│   └── ui/                     # Accessible shadcn/Radix primitives
├── lib/                        # Core Logic & Infrastructure
│   ├── actions/                # Server Actions (applications, jobs, candidates, etc.)
│   ├── auth/                   # JWT session & bcrypt password security
│   ├── sanity/                 # Read/Write Sanity client instances
│   ├── agent-prompt.ts         # Ask Vetra system prompt & citation rules
│   ├── agent-suggestions.ts    # Route-aware suggestion chips
│   ├── agent-tools.ts          # AI tool declarations (action & client tools)
│   ├── billing.ts              # Plan definitions & seat packages
│   ├── mcp.ts                  # Sanity Context MCP tenant URL generator
│   ├── plan-limits.ts          # Free tier quota checks
│   └── tenant.ts               # requireOrg & assertOwned security gates
├── sanity/                     # Sanity CMS Configuration
│   ├── schemas/                # Document schema definitions (TS)
│   └── structure.ts            # Studio desk hierarchy
└── scripts/                    # Automation & Seeding
    ├── create-superadmin.mts   # Super admin provisioning script
    └── seed.mts                # Synthetic agency test data generator
```

---

## 5. Deployment Topology

Vetra is configured for flexible deployment across modern edge and serverless architectures:

- **Cloudflare Workers / Pages**: Built using `@opennextjs/cloudflare` and configured via `wrangler.jsonc` (for the agency CRM) and `wrangler.admin.jsonc` (for the admin console).
- **Edge-Safe Libraries**: Pure JavaScript dependencies (such as `jose` for JWTs and `bcryptjs` for password hashing) guarantee that authentication executes reliably in restricted edge V8 isolates without native Node.js C++ bindings.
- **Node.js Server**: Can also be deployed directly as a containerized Node.js service using `pnpm build` and `pnpm start`.
