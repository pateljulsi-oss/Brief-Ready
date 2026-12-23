# BriefReady

### AI extracts. Python verifies. The client decides.

**BriefReady turns unstructured client requests into evidence-linked, editable project scopes, helping freelancers and development teams understand what has actually been agreed upon before development begins.**

A project rarely starts with a perfectly written specification.

A freelancer might receive a message such as:

*"I need a modern website for my business with all the necessary pages and features. It should look professional and be completed as soon as possible."*

At first glance, the request seems clear enough to begin. But once development starts, several questions appear. Which pages does the client actually need? Who will provide the content? What does "professional" mean in this particular project? Are there any specific features? What is the actual deadline?

If these details are not discussed early, both the client and developer may have different expectations about what was included in the original agreement.

**BriefReady was built to address this problem.**

Instead of simply summarising a client's message or allowing an AI model to fill in missing information, BriefReady helps turn the original request into a structured project brief. It highlights what is supported by the request, what remains unclear and what still needs a decision.

The goal is not to make assumptions on behalf of the client. The goal is to make those assumptions visible before they become development problems.

---

## Table of Contents

- [The problem we are solving](#the-problem-we-are-solving)
- [Our approach](#our-approach)
- [How BriefReady works](#how-briefready-works)
- [Features](#features)
- [Understanding requirement statuses](#understanding-requirement-statuses)
- [Requirement traceability](#requirement-traceability)
- [Scope comparison and change requests](#scope-comparison-and-change-requests)
- [System architecture](#system-architecture)
- [Technology stack](#technology-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Connected and standalone modes](#connected-and-standalone-modes)
- [API overview](#api-overview)
- [Testing](#testing)
- [Data storage and privacy](#data-storage-and-privacy)
- [Current limitations](#current-limitations)
- [Team ELVORA](#team-elvora)

---

## The problem we are solving

Freelancers and small development teams often work directly from informal client communication. This can include emails, chat messages, short descriptions or a collection of loosely connected requirements.

The difficulty is that a request can contain a mixture of:

- Details that the client has clearly specified.
- Requirements that have been mentioned but are not fully explained.
- Vague descriptions that can be interpreted in different ways.
- Important decisions that have not been discussed at all.

Traditional note-taking and AI summarisation can make these messages easier to read, but they do not necessarily help a developer understand which statements are supported by the original request.

An AI-generated project brief can even make the situation worse if it turns an assumption into something that looks like an agreed requirement.

BriefReady approaches the problem differently. It keeps the original client request connected to the extracted findings and gives the developer a way to review uncertainty rather than hide it.

## Our approach

The central idea behind BriefReady is:

> A requirement should not be presented as a confirmed fact without supporting evidence from the original client request.

This principle influences the entire application.

BriefReady uses a hybrid approach in which AI assists with understanding the request, while Python-based verification and deterministic application rules process the extracted information.

The AI model is responsible for proposing possible requirements. It does not have the final authority over the project scope.

The application checks the returned information, keeps the original source text available for review and identifies details that still need clarification.

It is important to distinguish quotation verification from semantic correctness: confirming that a quotation exists in the source does not independently prove that every interpretation of that quotation is correct. Human review and client confirmation remain part of the process.

## How BriefReady works

The application follows a connected workflow rather than treating requirement extraction as a one-time AI response.

### 1. Start with the original request

The user pastes the client's original project description into the analysis workspace.

BriefReady works from this original text instead of asking the developer to rewrite the request into a formal specification first.

The application validates the input and prepares it for analysis.

### 2. Extract possible requirements

When the backend is connected and Gemini is configured, the request is sent for structured requirement extraction.

The model identifies possible project information, such as:

- Project type.
- Required pages.
- Features and functionality.
- Content requirements.
- Design direction.
- Deadline information.
- Constraints.
- Responsibilities.
- Definition of done.

The extracted information is returned in a structured format that the backend can validate and process.

### 3. Verify the supporting evidence

The backend checks whether the quotation associated with each extracted finding actually exists in the original request.

The verification layer works with the source text and evidence positions rather than trusting an AI-generated explanation on its own.

This helps the application identify unsupported quotations and prevent findings with invalid evidence from being treated as confirmed.

### 4. Identify uncertainty and missing decisions

BriefReady also applies deterministic rules to identify vague wording and project decisions that have not been provided.

For example, words such as "modern", "professional", "simple" or "ASAP" may sound meaningful, but they do not always provide enough information to define an actual project requirement.

Instead of silently interpreting these descriptions, the application makes them visible for review.

### 5. Prepare an editable project brief

The findings are organised into a structured project brief.

The user can review the extracted information, edit the brief, inspect deliverables and identify which details still need to be confirmed.

Only information that passes the application's confirmation rules is used to build the confirmed portion of the brief.

### 6. Resolve questions with the client

Unclear and missing information can be turned into prioritised clarification questions.

When the client responds, the reply can be evaluated against the unresolved question.

The response is not treated as automatic approval of the entire project scope. The developer remains responsible for reviewing the result and confirming the decision.

### 7. Track requirements and manage changes

Once a project scope has been prepared, BriefReady provides tools to map requirements to deliverables, compare scope versions and understand the impact of proposed changes.

Change Requests can be created, revised and exported as documents. Their approval state remains separate from document generation.

This makes the workflow useful beyond the initial project brief.

## Features

### Evidence-based requirement analysis

The analysis workflow combines AI-assisted extraction with application-side verification.

Users can inspect extracted findings alongside their original quotations, making it easier to understand where a requirement came from and whether it needs further review.

### Three clear requirement statuses

BriefReady uses three main statuses:

| Status | Meaning |
|---|---|
| Confirmed | The finding has passed the application's evidence and confirmation rules. |
| Unclear | Some information exists, but its meaning or details need clarification. |
| Missing | The original request does not provide the required project decision. |

Missing information is not automatically filled with an AI-generated assumption. Unresolved details remain visible as decisions that still need to be made.

### Editable project brief

The extracted information becomes the starting point for a structured project brief.

The user can review and edit project fields, organise deliverables and prepare a clearer description of the work before discussing the scope with the client.

### Clarification workflow

BriefReady identifies questions that should be answered before development proceeds.

Questions are prioritised so that important project decisions can be addressed first. Client replies can then be evaluated against the corresponding unresolved question.

### Requirement Traceability

Requirement Traceability helps users understand how project requirements relate to planned deliverables.

Users can inspect mappings, identify gaps, review requirement coverage and maintain traceability overrides or review decisions.

This is particularly useful when a project brief becomes longer or changes over time.

### Scope comparison and impact analysis

A project scope may change after the initial discussion.

BriefReady provides scope comparison functionality to identify differences between a proposed revision and the baseline brief.

The purpose is to make additions and changes visible before they are accepted into the working scope.

### Change Request management

When a requested change affects the agreed work, users can manage it through the Change Request workflow.

The application supports change request records, revisions, approval states and PDF export.

Creating a document does not automatically approve the proposed change. Human approval remains an explicit step.

### Document export and saved work

BriefReady supports PDF exports for project briefs and Change Requests.

It also maintains browser-based drafts and analysis history so that users can return to saved work in the same browser.

## Understanding requirement statuses

The status system is one of the most important parts of BriefReady.

Consider this example:

Original client request:

*"I need a five-page business website. I will provide the logo, and the website should look modern. It should be completed as soon as possible."*

A useful review might distinguish the information as follows:

| Information | Review |
|---|---|
| Five-page website | The requested page count is stated. |
| Logo provided by client | Responsibility is explicitly mentioned. |
| Modern design | The direction is vague and needs clarification. |
| Completion as soon as possible | No specific deadline has been supplied. |

The purpose is not to decide what the client probably meant. It is to show the developer what can be taken from the request and what still needs discussion.

## Requirement traceability

A project brief is more useful when each important requirement can be connected to the work intended to satisfy it.

BriefReady includes a traceability workspace where requirements and deliverables can be mapped and reviewed.

This helps answer questions such as:

- Has every important requirement been assigned to a deliverable?
- Are there deliverables that do not have a clear requirement behind them?
- Which requirements still need review?
- Has a requirement changed since the original brief?
- Is there an unresolved gap in the project scope?

Traceability is intended to support review and accountability, not to replace the developer's judgement.

## Scope comparison and change requests

BriefReady recognises that project requirements are not always fixed after the first conversation.

A client may request an additional page, a new feature or a change to an existing deliverable.

The scope comparison workflow helps review the proposed version against the baseline. The result makes it easier to understand what has changed and what might be affected.

Change Requests provide a separate record for discussing those proposed changes.

The application keeps the proposed state separate from the human approval decision. A generated PDF is a record of a proposal, not proof that the client has accepted it.

## System architecture

BriefReady is divided into two main applications: a React frontend and a Python backend.

The frontend handles the user workspace, navigation, editing, local persistence and presentation of analysis results.

The backend handles request processing, AI communication, evidence verification, deterministic rules, clarification evaluation, scope comparison and PDF generation.

```text
                  CLIENT REQUEST
                        |
                        v
                REACT FRONTEND
                        |
                        v
                 FASTAPI BACKEND
                        |
             +----------+----------+
             |                     |
             v                     v
       GEMINI EXTRACTION     INPUT VALIDATION
             |                     |
             +----------+----------+
                        |
                        v
              STRUCTURED FINDINGS
                        |
                        v
             PYTHON EVIDENCE CHECKS
                        |
                        v
              DETERMINISTIC RULES
                        |
                        v
           CONFIRMED / UNCLEAR / MISSING
                        |
                        v
                ANALYSIS RESPONSE
                        |
                        v
              EDITABLE PROJECT BRIEF
                        |
             +----------+----------+
             |                     |
             v                     v
       CLARIFICATIONS       REQUIREMENT TRACEABILITY
             |                     |
             +----------+----------+
                        |
                        v
              SCOPE COMPARISON
                        |
                        v
              CHANGE REQUESTS
                        |
                        v
                 HUMAN APPROVAL
```

The backend also supports a rules-only fallback when AI extraction is unavailable or produces an unusable result. This fallback provides a more limited analysis and is not equivalent to full AI-assisted extraction.

## Technology stack

| Area | Technology |
|---|---|
| Frontend framework | React 19 |
| Language | TypeScript |
| Frontend build tool | Vite 6 |
| Styling | Tailwind CSS v4 |
| Routing | React Router DOM v7 |
| Icons | Lucide React |
| Backend framework | FastAPI |
| Backend language | Python |
| Data validation | Pydantic v2 |
| Configuration | pydantic-settings |
| AI integration | Google Gemini API |
| PDF generation | fpdf2 |
| Frontend persistence | Browser localStorage |
| Frontend tests | TypeScript test scripts using tsx |
| Backend tests | pytest and HTTPX |

## Project structure

```text
Brief-Ready/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── data/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── tests/
│   │   ├── types/
│   │   └── utils/
│   ├── package.json
│   ├── vite.config.ts
│   └── README.md
│
├── backend/
│   ├── app/
│   │   ├── core/
│   │   ├── routes/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   ├── tests/
│   ├── requirements.txt
│   └── README.md
│
├── .env.example
├── .gitignore
└── README.md
```

## Getting started

The frontend and backend run as separate applications during local development. Start the backend first, then start the frontend in another terminal.

### Prerequisites

Before starting, make sure you have:

- Git.
- Node.js and npm.
- Python and pip.
- A Google Gemini API key for AI-powered extraction.

### 1. Clone the repository

```powershell
git clone https://github.com/pateljulsi-oss/Brief-Ready.git
cd Brief-Ready
```

### 2. Set up the backend

Open PowerShell in the project directory:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

Create a local `backend/.env` file using `backend/.env.example` as the reference.

At minimum, configure your Gemini API key:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Keep this key private. It must never be added to the frontend environment file or committed to GitHub.

Start the backend:

```powershell
uvicorn app.main:app --reload
```

The backend will normally run at:

`http://127.0.0.1:8000`

You can inspect the interactive API documentation at:

`http://127.0.0.1:8000/docs`

### 3. Set up the frontend

Open a second PowerShell terminal from the project root:

```powershell
cd frontend
npm install
```

Create `frontend/.env` using `frontend/.env.example` as a reference.

For local connected mode, set:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the frontend:

```powershell
npm run dev
```

Vite runs the development server on port `3000`. Open the local URL shown in the terminal.

## Connected and standalone modes

BriefReady supports two ways of running the frontend.

**Connected mode** is used when `VITE_API_BASE_URL` points to a running backend. It enables backend-dependent operations such as Gemini extraction, Python verification, clarification evaluation, scope comparison and PDF generation.

**Standalone mode** is available when the API URL is blank or not configured. The browser can still provide local drafts and history, sample project data, the Alder Street Bakery demonstration and deterministic browser-side checks.

Standalone mode is useful for exploring the interface, but it should not be confused with a live AI-powered backend analysis.

## API overview

The backend exposes the following endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Check whether the API is available. |
| POST | `/analyze` | Run the complete analysis pipeline. |
| POST | `/analyze/stream` | Receive NDJSON analysis progress and the final result. |
| POST | `/clarify/evaluate` | Evaluate a reply to a clarification question. |
| POST | `/scope/compare` | Compare a proposed scope with a baseline. |
| POST | `/export/pdf` | Generate a project brief PDF. |
| POST | `/export/change-request/pdf` | Generate a Change Request PDF. |

For detailed request and response schemas, run the backend and visit `/docs`.

## Testing

The frontend includes checks for validation, analysis, charts, regression behaviour, brief synchronisation, clarification synchronisation, scope synchronisation, traceability, PDF compliance, storage validation and API response validation.

Run frontend checks from the `frontend` directory:

```powershell
npm run lint
npm run test
npm run build
```

The backend test suite covers API behaviour, health checks, clarification and scope operations, AI retry and fallback behaviour, PDF export, verification and deterministic rules.

Run backend tests from the `backend` directory with the virtual environment activated:

```powershell
python -m pytest -v
```

## Data storage and privacy

BriefReady currently uses browser localStorage to save drafts, analysis sessions, workspace settings, editable brief data, clarification information, scope history, Change Requests and traceability overrides.

There is no server-side project database or user-account system in the current implementation. Browser-saved information is associated with the browser and device where it was created; it is not automatically synchronised across devices.

When connected AI extraction is used, the original client request may be sent to Google's Gemini service for processing. Users should obtain the necessary permission before sharing confidential client information and review the applicable provider terms.

Never commit real `.env` files or expose private API credentials in frontend code.

## Current limitations

BriefReady is designed as a project-scoping and review tool, not as a replacement for a signed client contract or a complete project-management platform.

Some important boundaries are:

- Quotation matching confirms that text exists in the source; it does not independently prove that the AI's interpretation is semantically correct.
- Human review is still required before a project scope is treated as agreed.
- Browser localStorage is not a centralised or encrypted document-management system.
- Standalone mode does not provide live Gemini extraction.
- The rules-only fallback offers a more limited analysis than the AI-assisted workflow.
- PDF export records the supplied project information; it does not itself establish client approval.

These boundaries are intentional parts of how the current application should be understood and used.

## Team ELVORA

BriefReady is developed by **Team ELVORA** at UPL University of Sustainable Technology.

| Team member | Responsibility |
|---|---|
| Julsi Patel | Frontend Development, UI/UX |
| Pooja Jangid | Backend Development, AI Integration |
| Anjali Yadav | Validation, Testing, Integration Support |

The team works across the interface, backend processing and validation of the overall application.

## AI disclosure

BriefReady uses Google Gemini for AI-assisted requirement extraction. The backend validates the returned structure and applies Python-based evidence checks and deterministic rules before presenting the analysis.

AI-generated findings are suggestions for review. They are not a substitute for the developer's judgement or the client's explicit decisions.

---

**BriefReady — Understand the request before committing to the scope.**