# BriefReady — Realistic Frontend Demo Script

Use this script for live demonstrations of the **current frontend-only** workspace. Every step uses only implemented browser behaviour and clearly labels illustrative demo data versus pending backend verification.

> **Do not claim** live Gemini extraction, Python quote verification, or server-side PDF generation are running until the separate backend is connected via `VITE_API_BASE_URL`.

## 1. Opening Frame (Overview — `/`)
- Open `/` and point out the core principle: **"AI extracts. Python verifies. The client decides."**
- Highlight **Scope Readiness**: explain that when only request drafts (or zero sessions) exist in `localStorage`, BriefReady intentionally shows an honest empty state instead of fabricating percentages or implying client approval.

## 2. Request Validation & Frontend-Only Mode (`Analyse Request` — `/analyse`)
- Try submitting a short phrase (e.g. `"Need a website ASAP."`) to show friendly validation preventing low-context submissions.
- Point out the `Frontend-only mode (no backend connected)` notice and the live word/20,000-character meter.

## 3. Interactive Demo & Evidence Highlighting
- Click **Load interactive demo** to populate the Alder Street Bakery sample inquiry with static demo findings containing genuine verbatim character offsets.
- Walk through the **Scope Clarity** donut chart (Confirmed `#8A9B7B`, Unclear `#C76545`, Missing `#D7B66D`) — hover a legend row or arc to inspect counts and percentages. Note the visible **Illustrative Demo Data** label.
- Inside the review panel:
  - Click a finding card or **Highlight in source** to jump directly to the exact quoted span in the left-hand request pane.
  - Switch to the **Vague terms** and **Missing decisions** tabs to demonstrate deterministic client-side checks on the raw text.
  - Inspect the **Requirement Distribution** bar chart inside the **Findings** tab; toggle **Confirmed / Unclear / Missing** status filters to show the chart updates accurately while clearly noting active filter scope. Click a category bar to narrow findings, then clear it.
  - Change one finding's status dropdown and observe both **Scope Clarity** and **Requirement Distribution** recalculate live. Show **Reset status edits**.
- Briefly open the **Overview** page to show **Scope Readiness** automatically reflecting the active demo session (still clearly marked **Illustrative Demo Data**, never client approval or project completion).

## 4. Confirmed-Only Project Brief & Deliverables Checklist (`Project Briefs` — `/briefs`)
- Show that only confirmed items populate the draft brief; unresolved sections strictly display **`To be confirmed`**.
- Edit a section inline, click **Compare original**, and demonstrate **Reset**.
- Check off a deliverable, add a user-created checklist item, and test **Copy brief**, **Markdown**, or **Text** export (noting **PDF (backend)** cleanly reports when `/export/pdf` is not connected).

## 5. Clarifications & Human-in-the-Loop Reply Resolution (`Clarifications` — `/clarifications`)
- Show priority labels, edit a question, reorder items up/down, and copy single or all questions.
- Paste a sample client reply inside **Resolve a client reply** (clearly labelled **Demo-only reply evaluation**) and show that nothing is auto-approved — the user must explicitly select and apply the final status.

## 6. Scope Comparison, Change Requests, History & Privacy
- Open **Scope Comparison** (`/insights/comparison`) to show **Proposed** changes kept separate from **Reviewed** decisions.
- Open **Change Requests** (`/insights/changes`) to load the sample record or create a proposed change with timestamped history.
- Open **Analysis History** (`/history`) to show local session search, filtering, and the 10-session `localStorage` limit.
- Open **Privacy** (`/privacy`) and **About** (`/about`) to reinforce local-only storage, human oversight, and no exposed API keys.

## 7. Backend Integration Talking Point (Pending Partner Work)
- Reference the 7 declared endpoint contracts in `frontend/src/types/api.ts` (`/health`, `/analyze`, `/analyze/stream`, `/clarify/evaluate`, `/scope/compare`, `/export/pdf`, `/export/change-request/pdf`).
- Note that `frontend/src/data/evaluationFixtures.ts` provides 16 structured test fixtures for repeatable verification once the backend developer connects the API.
