
# BriefReady — Frontend

React + TypeScript + Vite workspace for BriefReady (**AI extracts. Python verifies. The client decides.**).

## Modes of Operation

1. **Connected Mode (`VITE_API_BASE_URL` configured, e.g. `http://127.0.0.1:8000`):**
   - `/analyse` streams and runs live extraction + Python verification via `POST /analyze/stream` and `POST /analyze`.
   - `/briefs` and `/insights/changes` export binary PDFs via `POST /export/pdf` and `POST /export/change-request/pdf`.
   - `/clarifications` evaluates client replies via `POST /clarify/evaluate`, verifies reply quotes, and updates linked findings, briefs, and checklists only upon human confirmation.
   - `/insights/comparison` compares revised scope against the baseline brief via `POST /scope/compare` and applies baseline updates only on client confirmation.

2. **Standalone / Unconfigured Mode (`VITE_API_BASE_URL` blank):**
   - Safely saves validated drafts locally, provides the Alder Street Bakery interactive demo fixture, and runs deterministic browser-side vague-term, missing-decision, and demo reply checks without fabricating AI verification.

## Setup & Commands

Run inside `frontend/`:

```powershell
Copy-Item .env.example .env
npm install
npm run dev      # http://localhost:3000
npm run lint     # TypeScript check (tsc --noEmit)
npm run test     # Runs frontend unit, sync, chart, compliance & regression tests
npm run build    # Production build in frontend/dist
```

**Security reminder:** Never place GEMINI_API_KEY or server secrets inside frontend/.env. Set only VITE_API_BASE_URL.
