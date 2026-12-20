# BriefReady — Frontend (Parts 1–3 Complete)

Evidence-based project scope intelligence workspace for freelancers and small teams.

> **AI extracts. Python verifies. The client decides.**

## Scope & Current Status

This directory contains the complete **frontend-only** BriefReady application ready for backend integration. No backend server, Python verifier, database, or Gemini API integration is included in this repository.

### Implemented Frontend Capabilities

- **Editorial Shell & Navigation**: White sidebar, compact breadcrumb header, warm cream workspace (`#F2EDE3` / `#F7F2E9`), burgundy primary actions (`#542846`), responsive desktop/tablet/mobile layouts, accessible mobile drawer, keyboard skip link, focus-trapped confirmation dialogs, and an error boundary.
- **Overview**: Welcome hero with editorial workspace asset, prominent `Analyse Request` action, 3-step evidence workflow, real recent local sessions (no invented counts), and getting-started guidance.
- **Analyse Request**: Controlled textarea, live word & 20,000-character counter, project type selector (`Website`, `Mobile App`, `Design / Branding`, `Content`, `Other`), 4 sample client requests, clear confirmation, input validation, loading/disabled/error states, and local draft saving.
- **Analysis Results & Evidence Highlighting**: Responsive side-by-side original request and findings panel, status filters (`Confirmed`, `Unclear`, `Missing`) with text + icon + explanation, safe React segment highlighting using genuine verbatim character offsets (no raw HTML injection), scroll-to-highlight with keyboard-accessible triggers, manual status changes with reset, deterministic vague-term detection (11 terms), project-specific missing-decision checklists, and an honest Trust Panel (never invents counts).
- **Editable Project Brief & Checklist**: 7 controlled sections (`Overview`, `Deliverables`, `Features`, `Constraints`, `Timeline`, `Responsibilities`, `Definition of done`) keeping unresolved sections as `"To be confirmed"`, per-section compare/reset against the original snapshot, plus a confirmed-scope-only deliverables checklist with check/edit/add/delete/copy.
- **Clarifications & Reply Resolution**: Priority, reason, related quotes, copy one/all, inline edit, reorder up/down, delete with confirmation, open/all filter, and a clearly labelled demo-only client reply review workflow requiring explicit human approval.
- **Scope Comparison & Change Requests**: Added/removed/modified comparison entries with separate `Proposed` vs `Reviewed` sections; local change-request creation, manual review states (never auto-approved), timestamped history, and backend-ready PDF export trigger.
- **Local History, Exports & Privacy**: Up to **10 sessions** persisted in browser `localStorage` (not cloud storage) with safe malformed/unavailable storage handling, search/filter/open/delete/clear, copy brief/checklist/questions with clipboard error fallback, Markdown (`.md`) and plain-text (`.txt`) file downloads, and honest `About`, `Privacy`, and `Settings` pages.

---

## Folder Structure

```text
frontend/
├── public/
│   └── favicon.svg
├── src/
│   ├── assets/images/          # Editorial workspace visual
│   ├── components/             # Shared UI primitives & ErrorBoundary
│   ├── data/                   # Navigation, sample requests & demo fixtures
│   ├── features/               # Analysis, brief checklist, clarifications & history
│   ├── hooks/                  # Local session, settings, context & media hooks
│   ├── layouts/                # AppLayout, Sidebar & TopBar
│   ├── pages/                  # All 10 route-level page views
│   ├── services/               # apiService, exportService, storageService, analysisClient
│   ├── styles/                 # Tailwind CSS v4 theme tokens & base rules
│   ├── tests/                  # Unit & regression test suites
│   ├── types/                  # Domain interfaces & replaceable API endpoint contracts
│   ├── utils/                  # Validation, text analysis, formatting & exports
│   ├── App.tsx
│   └── main.tsx
├── .env.example
├── index.html
├── package.json
├── README.md
├── tsconfig.json
└── vite.config.ts
```

---

## Local Setup & Commands

Run from inside `frontend/`:

```bash
npm install
npm run dev      # Starts Vite dev server on http://localhost:3000
npm run lint     # TypeScript strict check (tsc --noEmit)
npm run test     # Runs validation, analysis & regression tests via tsx
npm run build    # Produces production bundle in frontend/dist
npm run preview  # Serves production build locally
```

---

## Environment Configuration

Copy `.env.example` to `.env` inside `frontend/`:

```env
VITE_API_BASE_URL=
```

- **Do not** place Gemini API keys or server secrets in `frontend/.env` or any client-side code.
- When `VITE_API_BASE_URL` is blank, the frontend operates strictly in local/demo mode and surfaces clear notices instead of simulating backend success.

---

## Demo-Mode Behaviour

Without a configured backend:

- All user-entered data stays strictly inside browser `localStorage` (maximum 10 analysis sessions).
- Structured Alder Street Bakery findings, sample briefs, sample clarifications, and sample scope comparisons are explicitly labelled as **demo fixtures**.
- Vague-term scans, missing-decision checks, and client reply checks run as transparent client-side heuristics — never presented as live AI or Python verification.
- The **Trust Panel** displays no fabricated numbers; counts render only when genuine verified backend metrics are supplied.
- PDF export buttons call the replaceable API layer and clearly report when the backend endpoint is not connected.

---

## Backend Developer Handoff & Integration Guide

### Key Integration Files

- **Endpoint definitions & error shapes**: `frontend/src/types/api.ts`
- **HTTP transport & timeout wrapper**: `frontend/src/services/apiService.ts`
- **Export & PDF trigger wrapper**: `frontend/src/services/exportService.ts`
- **Local draft submission stub**: `frontend/src/services/analysisClient.ts`
- **Domain TypeScript models**: `frontend/src/types/index.ts`

`apiService.ts` includes `AbortController` timeout handling (default 30s) and distinct error codes: `BACKEND_NOT_CONFIGURED`, `TIMEOUT`, `ABORTED`, `NETWORK_ERROR`, and `HTTP_ERROR`.

### Expected API Endpoints

No request or response payload schemas have been assumed or invented.

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/health` | Backend readiness & health check |
| `POST` | `/analyze` | Non-streaming client request analysis |
| `POST` | `/analyze/stream` | Streaming request analysis (raw `Response` returned; no protocol assumed) |
| `POST` | `/clarify/evaluate` | Evaluate client reply against open clarification question(s) |
| `POST` | `/scope/compare` | Compare baseline scope vs revised request |
| `POST` | `/export/pdf` | Generate downloadable project brief PDF |
| `POST` | `/export/change-request/pdf` | Generate downloadable change request PDF |

### Contract Details the Backend Developer Must Confirm

Before wiring live calls in `frontend/src/services/`, please publish and confirm:

1. **Request fields** for every `POST` endpoint (headers, auth if applicable, body shape, limits).
2. **Response fields** for every endpoint (error envelope, HTTP status semantics, optional/nullable fields).
3. **Evidence source offsets** (character indexing convention — e.g., UTF-16 code units vs Unicode code points — and whether offsets are 0-based inclusive/exclusive).
4. **Status and reason fields** (`confirmed` / `unclear` / `missing`, downgrade reasons, drop reasons, and Trust Panel summary fields).
5. **Streaming protocol** for `/analyze/stream` (e.g., SSE, NDJSON, event names, heartbeats, cancellation, and error events).
6. **Clarification response states** for `/clarify/evaluate` (how `resolved`, `follow_up`, `unresolved`, and proposed explanations are structured while preserving mandatory human approval).
7. **Scope comparison structure** for `/scope/compare` (representation of added, removed, modified items, impact text, and evidence quotes).
8. **PDF response format** for `/export/pdf` and `/export/change-request/pdf` (binary `application/pdf` stream headers, filename conventions, or signed download URL).

---

## Pure Client-Side Modules & Evaluation Fixtures

- `frontend/src/utils/briefBuilder.ts`: Pure confirmed-only brief builder (`"To be confirmed"` fallbacks; excludes `Ambiguity`/`Decision gap`) and deliverables checklist generator preserving user items and checked states.
- `frontend/src/utils/questionRanker.ts`: Deterministic scoring rule (blocker + impact + missing + vagueness weights) with default cap of 8 items.
- `frontend/src/utils/diff.ts`: Pure finding change log, brief section diff, and scope comparison summary counters.
- `frontend/src/utils/chartMetrics.ts`: Pure calculators for Scope Clarity, Requirement Distribution, Scope Readiness, and honest source labelling.
- `frontend/src/utils/apiResponseGuard.ts`: Defensive JSON/URL/error-envelope guards without assuming unconfirmed schemas.
- `frontend/src/data/evaluationFixtures.ts`: 16 structured evaluation fixtures (ambiguous, detailed, mixed clarity, non-English-flavoured, too short, missing decisions, vague terminology, conflicting requirements). These are reference test cases — not measured AI accuracy claims.

Run the compliance suite anytime with:

```bash
npx tsx src/tests/pdfCompliance.test.ts
```

---

## UI States Matrix

| State | User-visible behaviour |
| :--- | :--- |
| **Empty** | Honest empty states on Overview `Scope Readiness`, `History`, `Scope Clarity`, `Requirement Distribution`, and `Change Requests` — no invented counts or placeholder metrics. |
| **Loading** | Submitting disables composer actions and displays `Validating & saving…`; PDF buttons display `Checking…`. |
| **Error** | Inline validation (`role="alert"`), storage refusal notices, clipboard failure notices, `ErrorBoundary` fallback, and distinct API error codes (`BACKEND_NOT_CONFIGURED`, `TIMEOUT`, `ABORTED`, `NETWORK_ERROR`, `HTTP_ERROR`). |
| **Frontend-only fallback** | Persistent banners explain when live backend verification is unavailable; demo fixtures and local heuristics are explicitly labelled and never presented as backend-verified. |

---

## Accessibility Notes

- Keyboard skip link to `#main-content`, visible `:focus-visible` outlines, and semantic landmarks/form labels.
- Mobile navigation drawer and `ConfirmDialog` include `Escape`/backdrop close, `Tab` focus trapping, focus restoration, and body scroll locking.
- `AnalyseRequestPage` includes a polite `role="status" aria-live="polite"` region announcing validation failures, saving progress, completion, errors, and demo loads.
- `SourceEvidenceViewer` announces highlight selections via `aria-live="polite"` and uses keyboard-focusable `<mark role="button">` elements.
- Status badges and all 3 charts combine colour with text, icons, `<title>`/`<desc>`, and screen-reader summaries.
- `prefers-reduced-motion: reduce` collapses CSS transitions/animations and switches programmatic highlight scrolling to instant positioning.

---

## Feature Priority Language & Data-Processing Note

- **Tier 1 — Core MVP (Frontend implemented; backend pending)**: Request input, validation, side-by-side evidence view, status labelling/filters, vague-term & missing-decision heuristics, confirmed-only brief & checklist builder, ranked clarification workflow, exports, local history, accessibility, and 3 data visualisations.
- **Tier 2 — Planned Extensions (UI previews implemented locally)**: Traceability, scope comparison, change request records, manual approval states, and timestamped change history. Live end-to-end backend workflows remain pending integration.
- **Data-processing caveat**: While unconfigured, all data stays in browser `localStorage` (not a secure vault or cloud database). Once a live backend connects, client request text is sent to the configured API and AI provider; data-use/retention terms depend on that provider's service tier, so users should avoid pasting confidential material without confirming policies.

See [`DEMO_SCRIPT.md`](./DEMO_SCRIPT.md) for a realistic walkthrough grounded strictly in implemented frontend capabilities.

