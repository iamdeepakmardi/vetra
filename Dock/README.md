# Vetra Recruitment CRM — Technical & Operational Documentation

Welcome to the comprehensive documentation suite for **Vetra**, an AI-native CRM built specifically for modern recruitment and staffing agencies.

This documentation serves both as an **exhaustive architectural reference** for developers maintaining or extending the codebase, and as an **operational playbook** for agency owners, recruiters, and account managers using Vetra to run their daily recruitment desks.

---

## 📚 Documentation Index

| Chapter | Document                                                                                                                                                                     | Focus Area                                                                                                                                                 |
| :------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **00**  | [System Overview & Architecture](file:///Users/deepakmardi/dev/CRM-Recruitment-app-sanity-context-mcp-clerk-billing-auth/Dock/01-system-overview-and-architecture.md)        | High-level system design, Next.js 16 + React 19, Sanity Content Lake, and Cloudflare deployment.                                                           |
| **01**  | [Database & Content Lake Schemas](file:///Users/deepakmardi/dev/CRM-Recruitment-app-sanity-context-mcp-clerk-billing-auth/Dock/02-database-and-content-lake-schemas.md)      | In-depth breakdown of all 9 Sanity schemas (`candidate`, `job`, `application`, `interview`, `company`, `organization`, `user`, `paymentRecord`, `stages`). |
| **02**  | [Authentication, Tenancy & Security](file:///Users/deepakmardi/dev/CRM-Recruitment-app-sanity-context-mcp-clerk-billing-auth/Dock/03-authentication-tenancy-and-security.md) | JWT auth via Jose, dual cookie architecture, subdomain routing (`admin.*`), and database-level tenancy barriers (`requireOrg`, `assertOwned`).             |
| **03**  | [Backend Server Actions & API Routes](file:///Users/deepakmardi/dev/CRM-Recruitment-app-sanity-context-mcp-clerk-billing-auth/Dock/04-backend-server-actions-and-apis.md)    | Code-level documentation of all 11 Server Action files, mutation lifecycles, and API endpoints (`/api/agent`, `/api/webhooks`, etc.).                      |
| **04**  | [AI Copilot & Sanity Context MCP](file:///Users/deepakmardi/dev/CRM-Recruitment-app-sanity-context-mcp-clerk-billing-auth/Dock/05-ai-copilot-and-mcp-engine.md)              | Ask Vetra architecture, Google Gemini integration via Vercel AI SDK, dynamic MCP URL generation, system prompt guardrails, and action tools.               |
| **05**  | [Frontend Pages & Routing](file:///Users/deepakmardi/dev/CRM-Recruitment-app-sanity-context-mcp-clerk-billing-auth/Dock/06-frontend-pages-and-user-interfaces.md)            | Walkthrough of every page route in `app/`: Today triage queue, Kanban floor, Client Ledger, Candidate 360, Roles Gantt, and Admin console.                 |
| **06**  | [Frontend Components Deep-Dive](file:///Users/deepakmardi/dev/CRM-Recruitment-app-sanity-context-mcp-clerk-billing-auth/Dock/07-frontend-components-deep-dive.md)            | Component-by-component analysis: `@dnd-kit` Kanban board, Agent Dock/Panel, Today Peek Drawer, Command Menu (⌘K), and UI primitives.                       |
| **07**  | [Recruitment Agency Playbook](file:///Users/deepakmardi/dev/CRM-Recruitment-app-sanity-context-mcp-clerk-billing-auth/Dock/08-recruitment-agency-playbook-and-workflows.md)  | End-to-end operational guide: Daily recruiter routine, candidate sourcing, client account management, interview logging, and closing offers.               |
| **08**  | [Super Admin & Billing Operations](file:///Users/deepakmardi/dev/CRM-Recruitment-app-sanity-context-mcp-clerk-billing-auth/Dock/09-super-admin-and-billing-operations.md)    | Agency onboarding, custom seat/job quotas, Direct UPI & bank transfer verification, UTR approvals, and admin impersonation.                                |
| **09**  | [Product & Technical Suggestions](file:///Users/deepakmardi/dev/CRM-Recruitment-app-sanity-context-mcp-clerk-billing-auth/Dock/10-suggestions-and-improvements.md)           | Prioritized recommendations for future development: Resume parsing, email/calendar sync, analytics, and security enhancements.                             |

---

## ⚡ Tech Stack Summary

- **Framework**: [Next.js 16.3.3](https://nextjs.org/) (App Router, Server Actions, React 19.2, React Compiler enabled)
- **Primary Database / Content Lake**: [Sanity v6](https://sanity.io/) (Real-time content datastore, embedded Sanity Studio at `/studio`, zero ETL)
- **AI Infrastructure**: [Google Gemini (gemini-2.5-flash / gemini-1.5-flash)](https://deepmind.google/technologies/gemini/) powered by [Vercel AI SDK v6](https://sdk.vercel.ai/) & [@sanity/context MCP](https://www.sanity.io/docs/sanity-context)
- **Styling & Design System**: [Tailwind CSS v4](https://tailwindcss.com/) + custom design tokens (Bricolage Grotesque, Instrument Sans, Geist Mono)
- **Drag and Drop**: [@dnd-kit/core](https://dndkit.com/) with optimistic UI updates and instant rollback
- **Auth & Session Security**: Pure TypeScript JWT management via [Jose](https://github.com/panva/jose) + bcryptjs (Edge/Cloudflare compatible)
- **Deployment Target**: Edge runtime with Cloudflare Workers / Pages via `@opennextjs/cloudflare` + Wrangler

---

## 🚀 Quick Start for Developers

### Prerequisites

- Node.js 20+
- pnpm (`corepack enable pnpm`)
- Sanity Project ID & API Tokens (Read & Write permissions)
- Google Gemini API Key

### Environment Setup

Create a `.env.local` file at the project root with the following variables:

```bash
# Sanity Content Lake
NEXT_PUBLIC_SANITY_PROJECT_ID="your_sanity_project_id"
NEXT_PUBLIC_SANITY_DATASET="production"
SANITY_API_READ_TOKEN="sk..."
SANITY_API_WRITE_TOKEN="sk..."

# Sanity Context MCP Endpoint
SANITY_CONTEXT_MCP_BASE_URL="https://api.sanity.io/v2026-03-03/context/mcp/your_project_id/production"

# Google AI Gemini
GEMINI_API_KEY="AIzaSy..."
GEMINI_MODEL="gemini-2.5-flash"

# Session & JWT Secrets
SESSION_SECRET="vetra-agency-super-secure-secret-key-32-chars-min"
AGENCY_WEBHOOK_SECRET="whsec_..."
```

### Running Locally

```bash
# Install dependencies
pnpm install

# Run database seed script (optional, creates synthetic demo data)
pnpm seed

# Start the development server
pnpm dev
```

The client workspace will be accessible at `http://localhost:3000` and the super admin console at `http://admin.localhost:3000` (or `http://localhost:3000/admin`).
