# BriefReady — Frontend

The frontend is where the BriefReady workflow comes together for the person using the application.

It is designed around a simple problem: when a developer receives a client request, they should not have to guess which parts of the request are confirmed, which parts are unclear and which decisions are still missing.

The interface gives users a workspace to analyse the original request, inspect the extracted evidence, edit the resulting brief, prepare clarification questions and follow changes to the project scope.

The frontend is built with **React 19 and TypeScript**, uses **Vite 6** for development and production builds, and communicates with the FastAPI backend when connected mode is enabled.

---

## Table of Contents

- [The role of the frontend](#the-role-of-the-frontend)
- [The user workflow](#the-user-workflow)
- [Main application areas](#main-application-areas)
- [How the frontend communicates with the backend](#how-the-frontend-communicates-with-the-backend)
- [Connected and standalone modes](#connected-and-standalone-modes)
- [Local data management](#local-data-management)
- [Technology stack](#technology-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Available scripts](#available-scripts)
- [Environment configuration](#environment-configuration)
- [Testing](#testing)
- [Production build](#production-build)
- [Important implementation notes](#important-implementation-notes)

---

## The role of the frontend

BriefReady is not intended to display an AI-generated paragraph and leave the user to figure out what to do next.

The frontend presents the result as a sequence of reviewable decisions.

A user starts with the original client message. After analysis, the application provides a separate evidence-review experience where findings can be inspected alongside their source quotations and statuses.

From there, the user can work with the project brief, deliverables, clarification questions, requirement traceability and proposed scope changes.

The interface is responsible for making this information understandable and accessible. It does not independently decide that an AI-generated requirement is correct. In connected mode, that processing is handled by the backend, while the frontend presents the returned result and supports the user's review.

## The user workflow

### Starting an analysis

The Analyse Request page provides the initial workspace for entering the client's original project description.

The request composer collects the text and allows the user to begin the analysis process.

The frontend performs input validation before sending a request. This helps prevent empty or unsuitable input from being submitted unnecessarily.

### Reviewing extracted evidence

Analysis results are presented on the Evidence Review page.

This separation is important: the original request-entry experience remains focused on collecting the request, while the evidence-review experience focuses on understanding the result.

Users can inspect the extracted findings, their statuses and the supporting source quotations.

The interface is designed to keep the connection between a finding and its original request visible instead of presenting extracted information as an unexplained list.

### Preparing the project brief

The project brief workspace allows users to work with the structured information produced by analysis.

The brief can be reviewed and edited, and the deliverables checklist helps organise the work that is expected to be completed.

The frontend also maintains the distinction between information that has been confirmed and information that still needs attention.

### Resolving clarification questions

When a requirement is unclear or missing, the clarification workflow gives the user a way to prepare questions and review client replies.

The reply resolver communicates with the backend in connected mode. The returned evaluation helps the user understand whether the response resolves the original question or whether another clarification is needed.

The final decision remains with the user.

### Tracking requirements

The Traceability workspace connects requirements with deliverables.

This is useful when the project contains several requirements and the developer needs to check whether each one has been accounted for.

The interface also supports reviewing mappings, gaps and traceability overrides.

### Reviewing scope changes

The Scope Comparison page helps users inspect a proposed project revision against an existing baseline.

The Change Requests area provides a place to manage proposed changes, their revisions and approval states.

A document export is kept separate from the approval decision. Generating a Change Request PDF does not mean that the proposed work has been accepted.

## Main application areas

The frontend is organised into pages, reusable components and feature-specific sections.

| Application area | Responsibility |
|---|---|
| Landing page | Introduces BriefReady and its purpose. |
| Overview | Provides the main workspace overview. |
| Analyse Request | Collects the original client request. |
| Evidence Review | Presents extracted findings and source evidence. |
| Project Briefs | Supports reviewing and editing project brief information. |
| Clarifications | Supports clarification questions and client reply review. |
| Traceability | Connects requirements with deliverables. |
| Scope Comparison | Presents differences between scope versions. |
| Change Requests | Manages proposed changes and approval states. |
| History | Provides access to saved analysis sessions. |
| Settings | Manages workspace preferences. |
| About and Privacy | Provides project and privacy information. |

These areas are supported by shared layouts, navigation components, status indicators, notices, dialogs and other reusable interface elements.

## How the frontend communicates with the backend

The frontend keeps API communication in dedicated service modules rather than placing every network request directly inside page components.

The API base URL is read from the Vite environment variable:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

The frontend service layer uses this base URL when communicating with the FastAPI backend.

The main integration points are:

| Endpoint | Frontend purpose |
|---|---|
| `GET /health` | Checks backend availability. |
| `POST /analyze` | Submits a request for analysis. |
| `POST /analyze/stream` | Receives analysis progress and the completed result. |
| `POST /clarify/evaluate` | Sends a client clarification reply for evaluation. |
| `POST /scope/compare` | Compares a proposed scope with the baseline. |
| `POST /export/pdf` | Requests a project brief PDF. |
| `POST /export/change-request/pdf` | Requests a Change Request PDF. |

### Streaming analysis

BriefReady uses the `/analyze/stream` endpoint to receive progress updates while analysis is running.

The backend returns an NDJSON response: each event is a separate JSON record, and the final completion event contains the analysis result.

The frontend reads this stream and updates the analysis experience as progress is received.

This is different from Server-Sent Events (SSE), so the client and server must continue to agree on the NDJSON response format.

### API response validation

The frontend does not need to assume that every response received from an API is valid.

The service and utility layers include response-handling and validation logic to help protect the application from unexpected response structures and invalid data.

This is especially important because the backend processes AI-generated information and external service responses.

## Connected and standalone modes

The frontend supports two operating modes.

### Connected mode

Connected mode is enabled when `VITE_API_BASE_URL` contains a valid backend address.

In this mode, the frontend can use the backend for:

- AI-assisted requirement extraction.
- Python evidence verification.
- Deterministic backend analysis.
- Streaming progress updates.
- Clarification reply evaluation.
- Scope comparison.
- Project brief PDF generation.
- Change Request PDF generation.

The backend must be running and configured correctly. AI-assisted extraction also requires the backend Gemini configuration.

### Standalone mode

When the API base URL is blank or not configured, the frontend can still run without a live backend connection.

Standalone mode provides a browser-based experience that includes local drafts and history, sample project information, the interactive Alder Street Bakery demonstration and deterministic browser-side checks for vague wording and missing decisions.

Standalone mode is useful for exploring the interface and demonstrating parts of the workflow.

It is important to understand that browser-side analysis is not the same as the full connected AI extraction and Python verification pipeline.

## Local data management

BriefReady currently uses browser localStorage for user-side persistence.

The storage service manages several categories of information, including:

- Saved analysis sessions.
- Workspace settings.
- Editable brief information.
- Deliverables checklist data.
- Clarification questions.
- Scope comparison information.
- Scope change history.
- Change Request records.
- Requirement traceability overrides.

The application uses separate storage keys for these categories and applies validation when reading saved data.

This helps prevent malformed or outdated browser data from being used as if it were valid application state.

Saved information remains in the browser where it was created. It is not automatically synchronised between devices, and clearing browser storage can remove locally saved work.

Because localStorage is not a secure document-management system, confidential client information should be handled carefully.

## Technology stack

| Technology | Role in the frontend |
|---|---|
| React 19 | Builds the component-based interface. |
| TypeScript | Provides type checking for application code and data structures. |
| Vite 6 | Runs the development server and creates production builds. |
| Tailwind CSS v4 | Handles interface styling. |
| React Router DOM v7 | Manages application navigation and routes. |
| Lucide React | Provides interface icons. |
| tsx | Runs the TypeScript test scripts. |
| localStorage | Stores browser-side application data. |

## Project structure

The frontend is organised by responsibility so that pages, shared interface elements, feature workflows and supporting logic can be maintained separately.

```text
frontend/
│
├── public/
│
├── src/
│   ├── components/
│   │   └── Shared interface components
│   │
│   ├── data/
│   │   └── Demo fixtures and sample data
│   │
│   ├── features/
│   │   ├── analysis/
│   │   ├── brief/
│   │   ├── clarifications/
│   │   ├── history/
│   │   └── traceability/
│   │
│   ├── hooks/
│   │   └── Reusable application hooks
│   │
│   ├── layouts/
│   │   └── Shared application layouts
│   │
│   ├── pages/
│   │   └── Application pages
│   │
│   ├── services/
│   │   ├── analysisClient.ts
│   │   ├── apiService.ts
│   │   ├── exportService.ts
│   │   └── storageService.ts
│   │
│   ├── tests/
│   │   └── Frontend test scripts
│   │
│   ├── types/
│   │   └── Application and API types
│   │
│   └── utils/
│       └── Validation, traceability and other helpers
│
├── index.html
├── package.json
├── package-lock.json
├── vite.config.ts
└── README.md
```

The `features` directory keeps related workflow components together, while `components` contains reusable interface elements.

The `services` directory separates communication and persistence from the visual presentation. The `utils` and `types` directories provide shared validation, data handling and application definitions.

## Getting started

### Prerequisites

You will need:

- Node.js.
- npm.
- The BriefReady backend if you want to use connected mode.

### 1. Install dependencies

Open a terminal in the `frontend` directory:

```powershell
npm install
```

### 2. Configure the environment

For connected mode, create a `.env` file in the frontend directory:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

The URL should point to the backend that is actually running.

For standalone mode, leave the variable blank or unset.

Do not put the Gemini API key in this file. Vite exposes `VITE_` variables to the browser bundle, so private server credentials must remain on the backend.

### 3. Start the development server

```powershell
npm run dev
```

The Vite configuration starts the development server on port `3000`.

Open the local address shown in the terminal.

## Available scripts

The following commands are defined in `package.json`:

| Command | What it does |
|---|---|
| `npm run dev` | Starts the Vite development server on port 3000. |
| `npm run lint` | Runs TypeScript checking using `tsc --noEmit`. |
| `npm run test` | Runs the frontend test scripts. |
| `npm run build` | Creates the production build. |
| `npm run preview` | Serves the generated production build locally. |

## Testing

The frontend test command runs checks for several parts of the application.

These include:

- Input and domain validation.
- Analysis behaviour.
- Chart metrics.
- Regression scenarios.
- Project brief synchronisation.
- Clarification synchronisation.
- Scope synchronisation.
- Requirement traceability.
- PDF compliance.
- Browser storage validation.
- API response validation.

Run the complete test command:

```powershell
npm run test
```

Run TypeScript checking:

```powershell
npm run lint
```

These commands are intended to be run from the frontend directory.

## Production build

To create a production build:

```powershell
npm run build
```

Vite generates the production files in:

```text
frontend/dist/
```

To preview that build locally:

```powershell
npm run preview
```

The preview is useful for checking the production output separately from the development server.

## Important implementation notes

- Keep API communication inside the service layer.
- Maintain compatibility between frontend request types and backend Pydantic schemas.
- Validate data loaded from browser storage before using it.
- Do not expose private API credentials in frontend environment variables.
- Keep the distinction between Confirmed, Unclear and Missing visible in the interface.
- Do not present a generated Change Request document as proof of client approval.
- Keep standalone-mode behaviour clearly separate from backend-powered analysis.
- When changing a workflow, review its related tests and the corresponding backend integration.

For backend setup, API configuration and processing details, see [`../backend/README.md`](../backend/README.md).

---

**BriefReady Frontend — Making project requirements easier to review, understand and manage.**