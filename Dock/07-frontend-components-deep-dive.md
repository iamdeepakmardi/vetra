# Chapter 7: Frontend Components Deep-Dive

## 1. Component Architecture & Principles

Vetra's UI layer is organized modularly under `components/`. It balances high-density information architecture with snappy interactive states by adhering to three architectural principles:

1. **Optimistic Local State with Server Action Revert**: Dragging cards on the Kanban board or toggling stages immediately updates the client DOM. If the backend mutation fails, the component rolls back the single affected card without disrupting concurrent updates.
2. **Deterministic Primitives**: Reusable identity chips (`InitialsChip`), stacked pipeline bars (`StageMixBar`), and soft status pills (`StagePill`) ensure consistent visual grammar across every screen.
3. **Non-Modal AI Dock**: Ask Vetra is engineered as a persistent floating dock rather than a disruptive full-page modal or backdrop sheet, allowing recruiters to converse with the agent while navigating pages.

---

## 2. Component Hierarchy Map

```
components/
├── admin/                      # Super Admin dialogs & sidebar
│   ├── admin-sidebar.tsx       # Super admin navigation drawer
│   ├── create-workspace-dialog.tsx  # Modal to provision new agency tenants
│   └── reject-payment-dialog.tsx    # Modal to reject UPI submissions with reason
├── agent/                      # Ask Vetra Copilot UI
│   ├── AgentClientWrapper.tsx  # Dynamic client wrapper for AI gate checks
│   ├── AgentDock.tsx           # Floating trigger pill on dashboard pages
│   ├── AgentPanel.tsx          # Streaming chat drawer, markdown pills, tool receipts
│   └── ask-vetra-modal.tsx     # ⌘I Quick-ask dialog with typewriter animation
├── kanban/                     # @dnd-kit Drag-and-Drop Pipeline
│   ├── add-candidate-modal.tsx # Talent pool search & insertion modal
│   ├── job-form.tsx            # Form to create or edit job requisitions
│   ├── kanban-board.tsx        # DndContext container & column renderer
│   └── kanban-card.tsx         # Drag-overlay card with drift flags & offer badges
├── today/                      # Today Triage Queue
│   ├── today-queue.tsx         # Overdue/Due-today cards & Peek Drawer
│   └── ask-vetra.tsx           # One-click prompt trigger chip
├── ledger/                     # Client Relationship Tracker
│   └── ledger-rows.tsx         # Expandable client rows & activity history
├── billing/                    # Direct UPI & Netbanking
│   └── direct-upi-billing.tsx  # QR code, bank info copy buttons, UTR form
├── sourcing/                   # Semantic Matching
│   ├── add-to-pipeline-button.tsx  # Button to insert sourced candidate
│   └── source-candidates-modal.tsx # Modal dialog for quick sourcing
├── candidates/                 # Candidate Profile Components
│   ├── candidate-form.tsx      # Comprehensive candidate creation form
│   ├── edit-interview-dialog.tsx   # Dialog to edit interview feedback
│   └── log-interview-form.tsx  # Dialog to log an interview round
├── offers/                     # Commercial Offers
│   └── record-offer-dialog.tsx # Dialog to log offer figure & terms
├── shell/                      # Layout Panels
│   └── panels.tsx              # PageHeader, Section, FieldRow primitives
├── app-sidebar.tsx             # Collapsible app navigation rail
├── command-menu.tsx            # ⌘K Global command palette (cmdk)
├── filter-chips.tsx            # URL-driven filter chips & dropdowns
├── initials-chip.tsx           # Deterministic colored avatar chip
├── jobs-gantt.tsx              # Pure CSS search duration timeline
├── stage-mix-bar.tsx           # Stacked pipeline distribution bar
└── stage-rail.tsx              # Stage pills & compact dot rail glyph
```

---

## 3. Core Component Analysis

### 3.1 `KanbanBoard` & `KanbanCard` (`components/kanban/`)

Implements the drag-and-drop recruitment floor powered by `@dnd-kit/core`.

#### Features & State Management:

- **`DndContext` Configuration**:
  - Uses `PointerSensor` with an activation constraint of 8px movement or 250ms press delay to prevent accidental drags when clicking candidate links.
  - Collision detection via `closestCorners`.
- **Optimistic Mutation Logic**:

  ```typescript
  const revert = () =>
    setApplications((prev) =>
      prev.map((a) =>
        a._id === application._id
          ? {
              ...a,
              stage: application.stage,
              stageUpdatedAt: application.stageUpdatedAt,
            }
          : a,
      ),
    );

  // Optimistically move card
  setApplications((prev) =>
    prev.map((a) =>
      a._id === application._id
        ? { ...a, stage: targetStage, stageUpdatedAt: new Date().toISOString() }
        : a,
    ),
  );

  moveApplication(application._id, targetStage)
    .then((result) => {
      if ("error" in result) revert();
    })
    .catch(revert);
  ```

- **Stale Detection Flag**: If `daysSince(stageUpdatedAt) > 14`, the card displays a warning badge indicating the candidate is at risk of going cold.
- **Offer Badge & Inline Dialog**: Candidates in the `offer` stage show an amber offer badge. Clicking it opens `RecordOfferDialog` directly from the board.

---

### 3.2 `AgentPanel` & `AgentDock` (`components/agent/`)

The interactive interface for **Ask Vetra**.

#### Architectural Highlights:

- **Streaming Messages via `@ai-sdk/react`**: Utilizes `useChat()` with `DefaultChatTransport` connecting to `/api/agent`.
- **Tool Receipts (`ReceiptChip`)**:
  When Ask Vetra calls tools (such as querying Sanity via GROQ), the component displays an expandable receipt chip:
  - Collapsed: Plain-English summary (_"Searching your records"_).
  - Expanded: Syntax-highlighted GROQ query or tool payload for full recruiter transparency.
- **Interactive Markdown Entity Pills**:
  The markdown renderer parses standard internal links (`/dashboard/candidates/<id>`, `/dashboard/jobs/<id>`, `/dashboard/companies/<id>`) and replaces them with inline avatar pills. Clicking an entity pill navigates the recruiter directly to the target profile.
- **Browser-Executed Client Tools**:
  Handles `get_current_page` (inspecting `window.location.pathname`) and `navigate_to` (calling Next.js `router.push()`) via `onToolCall`.
- **Plain-Text Export**: Provides a "Copy text" button that converts markdown into clean, formatted email copy ready to send to clients or candidates.

---

### 3.3 `TodayQueue` & Peek Drawer (`components/today/today-queue.tsx`)

Renders the recruiter's priority tasks:

- **Card Buckets**: Groups applications into Overdue, Due Today, and Waiting.
- **Slide-Out Peek Drawer**: Clicking a queue card opens a side drawer without unmounting the queue. It displays:
  - Reason why the item was flagged (e.g. _"Stuck in screening for 16 days"_).
  - Interview timeline with debrief outcome badges (`pass` / `fail` / `pending`).
  - Pre-computed prompt chips for Ask Vetra (_"Summarize interview notes"_, _"Draft rejection notice"_).

---

### 3.4 `CommandMenu` (`components/command-menu.tsx`)

A global keyboard shortcut (`⌘K` or `Ctrl+K`) command palette built on `cmdk`:

- Instant client-side fuzzy search across all candidates, open jobs, and client companies.
- Quick navigation shortcuts to core CRM pages (`Today`, `Pipeline`, `Ledger`, `Billing`, `Team`).
- Quick creation actions (`"Add candidate"`, `"Add job"`, `"Add company"`).

---

### 3.5 `JobsGantt` (`components/jobs-gantt.tsx`)

A high-performance, pure-CSS Gantt chart:

- Computes the duration of every active recruitment search based on `job.createdAt` relative to `Date.now()`.
- Calculates grid column spans dynamically to render horizontal duration bars.
- Eliminates heavy third-party charting libraries, maintaining an ultra-light client bundle size.

---

### 3.6 Design Primitives (`components/initials-chip.tsx`, `components/stage-mix-bar.tsx`)

- **`InitialsChip`**: Deterministically generates high-contrast pastel background colors from string hashes of candidate or client names, ensuring a candidate always has the same avatar color across tables, Kanban cards, and AI receipts.
- **`StageMixBar`**: Renders a stacked horizontal micro-bar representing the exact proportion of candidates across pipeline stages (`applied`, `screening`, `interviewing`, `offer`).
