# BriefReady — Frontend

The frontend is the part of BriefReady that users interact with. It provides the workspace for analysing client requests, reviewing evidence, preparing project briefs, resolving clarifications and managing scope changes.

It is built with React, TypeScript and Vite, with a responsive interface designed to make project requirements easier to understand and review.

## What the frontend does

The frontend guides users through the project-scoping workflow.

Some of its main responsibilities include:

- Providing the workspace and project navigation.
- Accepting original client requests.
- Displaying extracted requirements and their evidence.
- Showing Confirmed, Unclear and Missing statuses.
- Highlighting original source quotations.
- Allowing users to edit their project brief.
- Managing deliverables and clarification questions.
- Supporting client reply review.
- Providing requirement traceability.
- Comparing project scope and reviewing changes.
- Managing analysis history and saved drafts.
- Exporting project documents through the connected backend.

The analysis results are displayed on a dedicated Evidence Review page rather than being placed underneath the request-entry form.

## Technology used

- React 19
- TypeScript
- Vite 6
- Tailwind CSS v4
- React Router DOM
- Lucide React
- Browser localStorage

## Application modes

The frontend supports two operating modes.

### 1. Connected mode

Connected mode is used when the backend API is configured.

Set the API URL in your frontend `.env` file:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

In this mode, the frontend communicates with the FastAPI backend for:

- AI-assisted analysis.
- Evidence verification.
- Streaming analysis progress.
- Clarification evaluation.
- Scope comparison.
- Project brief PDF export.
- Change Request PDF export.

The analysis stream uses NDJSON responses.

### 2. Standalone mode

If `VITE_API_BASE_URL` is blank or not configured, the frontend can still be used in its standalone mode.

Standalone mode includes:

- Local draft and history storage.
- Sample project data.
- The interactive Alder Street Bakery demo.
- Browser-side deterministic checks for vague wording and missing decisions.

AI-powered extraction and backend-dependent operations require connected mode.

## Getting started

### Prerequisites

Install:

- Node.js
- npm

### 1. Install dependencies

Open PowerShell or a terminal in the `frontend` folder:

```powershell
npm install
```

### 2. Configure the backend URL

Create a `.env` file in the frontend directory if you want to use connected mode.

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

For standalone mode, leave the API URL unset or blank.

Make sure the backend is running before using connected mode.

### 3. Start the development server

```powershell
npm run dev
```

Vite will provide a local URL in the terminal. Open that address in your browser.

### 4. Create a production build

```powershell
npm run build
```

The generated production files are placed in the `dist/` directory.

To preview a production build locally, use:

```powershell
npm run preview
```

## Backend connection

The frontend communicates with these backend endpoints:

| Endpoint | Purpose |
|---|---|
| `GET /health` | Check backend health |
| `POST /analyze` | Analyse a client request |
| `POST /analyze/stream` | Stream analysis progress |
| `POST /clarify/evaluate` | Evaluate client clarification replies |
| `POST /scope/compare` | Compare project scopes |
| `POST /export/pdf` | Export a project brief |
| `POST /export/change-request/pdf` | Export a Change Request |

The API base URL is controlled through `VITE_API_BASE_URL`.

## Data storage

The frontend uses browser localStorage for local drafts and analysis history.

This means saved information is associated with the browser and device being used. It is not automatically synchronised between different devices or browsers.

Avoid treating local browser storage as a secure document-management system. Users should be careful when working with confidential client information.

## Project structure

```text
frontend/
│
├── public/
├── src/
│   ├── api/
│   ├── components/
│   ├── pages/
│   ├── lib/
│   ├── tests/
│   └── ...
│
├── index.html
├── package.json
├── package-lock.json
├── vite.config.ts
└── README.md
```

The frontend is kept separate from the backend so that the interface and API can be developed and maintained independently.

## Important notes

- The frontend does not contain the Gemini API key.
- Connected mode requires a running and correctly configured backend.
- Standalone mode does not provide live Gemini extraction.
- Browser history and drafts are stored locally.
- A successful production build does not by itself confirm that the live backend integration is working.

For backend setup and API configuration, see `../backend/README.md`.

---

**BriefReady Frontend — A clearer workspace for better project decisions.**