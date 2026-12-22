
# BriefReady

**AI extracts. Python verifies. The client decides.**

BriefReady is an evidence-based project scope intelligence workspace built by **Team ELVORA** for freelancers, studios, and small development teams. It turns vague, unstructured client emails and chat messages into verified, editable project briefs without allowing AI assumptions to pass as confirmed client requirements.

---

## 1. Problem Statement

Client project inquiries often look like:

> *"Build a modern website quickly. Needs to look simple, and we want it like our competitor's. I'll send the logo. Launch before the end of the month."*

Important decisions—page lists, interactive features, content ownership, hosting, calendar deadlines, revision limits, and acceptance criteria—are routinely omitted. Standard AI summarisation prompts fill those gaps with plausible guesses and present them as agreed facts, leading to misaligned expectations and scope creep.

## 2. Solution Overview

BriefReady treats the LLM strictly as an untrusted candidate extractor:

1. **Extract (AI):** Google Gemini proposes candidate requirements, ambiguities, and missing decisions as structured JSON.
2. **Verify (Python):** A deterministic Python verification layer checks every quotation against the original unmodified request, calculates exact character offsets, downgrades unverified claims, flags vague terminology, and applies project-type decision checklists.
3. **Decide (Human):** Only verified **Confirmed** items populate the factual project brief and deliverables checklist. Everything else stays **`To be confirmed`** and becomes a prioritised clarification list for the client.

## 3. How BriefReady Works

1. Paste a raw client request (`30`–`20,000` characters) on `/analyse` and pick a project type (`Website`, `Mobile App`, `Design / Branding`, `Content`, or `Other`).
2. `POST /analyze/stream` (with `POST /analyze` fallback) validates input, calls Gemini (`gemini-3.5-flash-lite` by default) or switches cleanly to deterministic rules-only fallback if Gemini is unavailable.
3. Python verifies every quotation verbatim (exact match, whitespace/curly-quote normalisation, or conservative `>= 0.90` fuzzy snap) and computes UTF-16-compatible offsets for side-by-side source highlighting.
4. Review findings on `/analyse`—changing a finding status immediately synchronises the confirmed brief and checklist while blocking unsupported confirmation of items without verified evidence.
5. Export or edit the confirmed brief and deliverables checklist on `/briefs` (Copy, `.md`, `.txt`, or binary PDF via `POST /export/pdf`).
6. Send prioritised questions from `/clarifications`, paste client replies for evaluation (`POST /clarify/evaluate`), verify reply quotes against the reply text itself, and explicitly decide whether to confirm or reopen.
7. Compare scope revisions on `/insights/comparison` (`POST /scope/compare`) and track change requests on `/insights/changes` (`POST /export/change-request/pdf`), keeping internal reviews separate from actual client confirmation.

## 4. Core Features

- **Request Validation & Input Guardrails:** Enforces 30–20,000 character limits, alphanumeric readability checks, 100 KB payload limit, and sliding-window rate limiting.
- **Side-by-Side Source Evidence Highlighting:** Clicking any finding or vague term highlights and scrolls to its exact span in the original request.
- **Three Explicit Statuses:** `Confirmed`, `Unclear`, and `Missing` (always shown with icon, label, and explanation—never colour alone).
- **Deterministic Rules Engine:** Flags 12 vague terms (*Modern, Simple, Clean, Fast, Quickly, ASAP, Soon, User-friendly, Professional, Nice, Intuitive, Scalable*), relative date/budget cues, and project-type missing decisions.
- **Verification Trust Panel:** Reports verified, downgraded, dropped, and review-required counts from genuine backend runs.
- **Confirmed-Only Brief & Deliverables Checklist:** Synchronised live with finding statuses; unresolved sections default strictly to `To be confirmed`.
- **4-State Clarification Resolution Loop:** Tracks `awaiting_answer`, `answer_received_unresolved`, `needs_clarification`, and `decision_confirmed` with resolution history and reply-vs-original provenance.
- **Scope Comparison & Change Requests:** Detects additions, removals, and modifications; calculates impact risk; distinguishes `approval_requested`, `internal_recorded`, and `client_confirmed`; updates baseline scope only on client confirmation.
- **Visual Scope Analytics:** Interactive `Scope Clarity`, `Requirement Distribution`, and `Scope Readiness` charts.
- **PDF, Markdown & Plain-Text Exports:** Downloadable PDFs generated server-side with `fpdf2` alongside client-side `.md`, `.txt`, and clipboard exports.

## 5. Innovation & Differentiation

1. **Evidence-Gated Extraction:** No requirement can appear as `Confirmed` without a verbatim quotation verified independently by Python against the source text.
2. **Hybrid Vague-Term & Decision-Gap Engine:** Deterministic rules downgrade `Confirmed` items that rely on subjective terms (such as `"modern"` or `"soon"`) and inject missing decision prompts per project type.
3. **Human-Gated Clarification & Scope Approval Loops:** Reply evaluation and scope comparison never auto-approve scope; internal team decisions remain visibly separate from actual client confirmations.

## 6. System Architecture

```text
Browser (React + TypeScript + localStorage)
   ├── POST /analyze, /analyze/stream ──► FastAPI Orchestrator
   │                                         ├── Input validation & rate limiting
   │                                         ├── Google Gemini (untrusted JSON extractor)
   │                                         ├── Python Quote & Offset Verifier (exact/normalised/fuzzy)
   │                                         ├── Deterministic Rules & Merger (downgrade-only)
   │                                         └── Rules-only fallback (if Gemini unavailable/malformed)
   ├── POST /clarify/evaluate ───────────► Reply evaluator + reply quote verification
   ├── POST /scope/compare ──────────────► Baseline diff + impact summary (always "proposed")
   └── POST /export/pdf, /export/change-request/pdf ──► fpdf2 binary PDF generator
```

## Project Structure

```text
Brief-Ready/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, middleware, routers
│   │   ├── core/                # settings.py, errors.py, security.py
│   │   ├── schemas/             # models.py (Pydantic v2 contracts)
│   │   ├── routes/              # health.py, analyze.py, clarify.py, scope.py, export.py
│   │   └── services/            # llm_client.py, verifier.py, rules.py, merger.py,
│   │                            # orchestrator.py, clarification.py, scope_comparison.py, pdf_generator.py
│   ├── tests/                   # pytest + httpx test suite
│   ├── .env.example
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── components/          # UI primitives, charts, ErrorBoundary
    │   ├── data/                # navigation, sample requests, demo & evaluation fixtures
    │   ├── features/            # analysis, brief checklist, clarifications, history
    │   ├── hooks/               # workspace context, localStorage hooks
    │   ├── layouts/             # AppLayout, Sidebar, TopBar
    │   ├── pages/               # 11 route views
    │   ├── services/            # apiService, analysisClient, exportService, storageService
    │   ├── tests/               # tsx unit, sync, compliance & regression suites
    │   ├── types/               # domain types & API endpoint definitions
    │   └── utils/               # validation, textAnalysis, briefBuilder, clarificationSync, scopeSync
    ├── .env.example
    └── package.json
```

## 7. Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, lucide-react, react-router-dom
- **Backend:** Python 3.14, FastAPI, Pydantic v2, pydantic-settings, Uvicorn
- **AI Extraction:** Google Gemini API via google-genai (gemini-3.5-flash-lite default, configurable)
- **Verification & Rules:** Python re, difflib.SequenceMatcher, UTF-16 offset mapping
- **PDF Export:** fpdf2 (pure Python binary PDF generation)
- **Persistence:** Browser localStorage (up to 10 sessions; stateless backend with no server database)
- **Testing:** pytest + httpx (backend), tsx + Node assert (frontend)

---

## 8. Backend Setup (Windows PowerShell)

1. Open **PowerShell** and move into the backend folder:

   ```powershell
   cd C:\dev\Brief-Ready\backend
   ```

2. Create and activate a Python virtual environment:

   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```

   *(If PowerShell blocks script execution, run Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser once, then re-activate.)*

3. Install dependencies:

   ```powershell
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   ```

4. Create backend/.env from the example file:

   ```powershell
   Copy-Item .env.example .env
   ```

5. Open backend/.env locally and set your Gemini API key:

   ```env
   GEMINI_API_KEY=your-real-gemini-api-key-here
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```

   **Security rule:** Keep GEMINI_API_KEY strictly inside backend/.env. Never place it in frontend/.env, frontend source code, or Git. (Leaving GEMINI_API_KEY blank runs the backend safely in rules-only fallback mode.)

## 9. Frontend Setup (Windows PowerShell)

1. Open a second **PowerShell** window and move into frontend:

   ```powershell
   cd C:\dev\Brief-Ready\frontend
   ```

2. Install Node dependencies:

   ```powershell
   npm install
   ```

3. Create frontend/.env from frontend/.env.example:

   ```powershell
   Copy-Item .env.example .env
   ```

4. Confirm frontend/.env points to your local backend:

   ```env
   VITE_API_BASE_URL=http://127.0.0.1:8000
   ```

## 10. Starting Both Applications

- **Terminal 1 (Backend, inside `C:\dev\Brief-Ready\backend` with `.venv` active):**

  ```powershell
  uvicorn app.main:app --reload --port 8000
  ```

  Health check: [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health) · Interactive API docs: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

- **Terminal 2 (Frontend, inside `C:\dev\Brief-Ready\frontend`):**

  ```powershell
  npm run dev
  ```

  Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 11. API Endpoints

All endpoints return a consistent error envelope on 4xx/5xx (`{"detail": "...", "message": "...", "code": "..."}`).

| **Method** | **Route** | **Purpose** |
| ---------- | --------- | ----------- |
| GET | /health | Safe readiness check (status, geminiConfigured, mode; never exposes secrets) |
| POST | /analyze | Validates request, runs Gemini + Python verification (or rules-only fallback), returns findings, brief, checklist & clarifications |
| POST | /analyze/stream | Streams NDJSON (application/x-ndjson) progress events followed by complete (AnalyzeResponse) or error |
| POST | /clarify/evaluate | Evaluates a client reply against an open question (awaiting_answer / answer_received_unresolved / needs_clarification / decision_confirmed); humanApprovalRequired: true |
| POST | /scope/compare | Compares revised text against baseline brief (added / removed / modified, impact summary, all reviewState: "proposed") |
| POST | /export/pdf | Returns downloadable binary application/pdf of the reviewed brief |
| POST | /export/change-request/pdf | Returns downloadable binary application/pdf of a change request with explicit approval-stage notice |

## 12. Testing Commands

- **Backend automated suite (Gemini mocked, runs offline):**

  ```powershell
  cd C:\dev\Brief-Ready\backend
  .\.venv\Scripts\Activate.ps1
  pytest -v
  ```

- **Frontend type-check, tests & production build:**

  ```powershell
  cd C:\dev\Brief-Ready\frontend
  npm run lint
  npm run test
  npm run build
  ```

- **Manual live Gemini verification:** Start both servers with a real GEMINI_API_KEY in backend/.env, visit [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health) (geminiConfigured: true), and run an analysis on [http://localhost:3000/analyse](http://localhost:3000/analyse).

## 13. Privacy & Security Notes

- Original client request text is **not stored in any server database or logged by application handlers**, though when GEMINI_API_KEY is configured, submitted text is transmitted to the FastAPI backend and Google's Gemini API for processing.
- Data retention and model-improvement policies for Gemini calls depend on your Google Gemini API tier; do not paste sensitive or regulated client secrets unless you accept those terms.
- Client requests are wrapped inside `<untrusted_client_request>` tags to resist prompt injection, and all UI text renders as plain React text (no dangerouslySetInnerHTML).
- Local sessions and edits reside strictly in browser localStorage (not a shared cloud database or encrypted vault).

## 14. Known Limitations

- The deterministic vague-term lexicon and decision-gap rules are English-focused.
- Built-in PDF rendering uses Helvetica (latin-1), transliterating common symbols (“”, ‘’, —, €, £, ₹) and replacing unsupported characters cleanly.
- In-memory rate limiting resets on server restart and applies per worker process.
- No multi-user accounts or cross-device sync (browser localStorage caps history at 10 sessions).

## 15. Team ELVORA

**UPL University of Sustainable Technology**

- **Julsi Patel** — Backend Development and AI Integration
- **Pooja Jangid** — Frontend Development and UI/UX
- **Anjali Yadav** — Validation, Testing and Integration Support
