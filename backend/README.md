# BriefReady — Backend

The BriefReady backend is responsible for the processing that happens after a user submits a client project request.

It receives the original text from the frontend, coordinates AI-assisted requirement extraction, validates the returned information, checks the supporting quotations and applies deterministic rules before returning a structured analysis.

It also handles clarification evaluation, project scope comparison and PDF generation.

The backend is built with **Python and FastAPI**. Its design follows one important principle: an AI model can suggest what a client might be asking for, but the application must not blindly treat every generated statement as an established project requirement.

The backend therefore separates AI extraction from evidence verification and the rules used to prepare the final response.

---

## Table of Contents

- [What the backend is responsible for](#what-the-backend-is-responsible-for)
- [The analysis pipeline](#the-analysis-pipeline)
- [AI extraction and fallback behaviour](#ai-extraction-and-fallback-behaviour)
- [Evidence verification](#evidence-verification)
- [Deterministic rules and requirement statuses](#deterministic-rules-and-requirement-statuses)
- [Clarification evaluation](#clarification-evaluation)
- [Scope comparison](#scope-comparison)
- [PDF generation](#pdf-generation)
- [API reference](#api-reference)
- [Project structure](#project-structure)
- [Technology stack](#technology-stack)
- [Getting started](#getting-started)
- [Environment configuration](#environment-configuration)
- [Running the backend](#running-the-backend)
- [Testing](#testing)
- [Security and reliability](#security-and-reliability)
- [Data handling and limitations](#data-handling-and-limitations)
- [Development guidelines](#development-guidelines)

---

## What the backend is responsible for

The backend provides the application logic that the BriefReady frontend depends on.

Its responsibilities are grouped into a few related areas:

**Analysis:** Receives the client's original request, validates it, coordinates Gemini extraction and prepares the final structured analysis.

**Verification:** Checks whether extracted quotations can be found in the original request and processes findings through the application's verification rules.

**Requirement analysis:** Identifies vague terms and missing project decisions, then prepares requirement statuses and related information.

**Clarification:** Evaluates a client's reply against an unresolved clarification question without automatically approving the project scope.

**Scope management:** Compares a proposed scope revision with a baseline and returns structured information about the differences.

**Document generation:** Produces downloadable project brief and Change Request PDFs.

The backend exposes these operations through HTTP endpoints consumed by the React frontend.

## The analysis pipeline

The main analysis workflow is coordinated by the analysis orchestrator.

It is useful to understand the order of operations because BriefReady does not simply send a request to Gemini and return the model's response directly.

### Step 1: Receive and validate the request

The frontend sends the original project description to the `/analyze` or `/analyze/stream` endpoint.

The backend validates the input before starting the analysis process.

The validation checks that the request:

- Is not empty.
- Meets the minimum character requirement.
- Does not exceed the configured maximum request length.
- Contains readable alphanumeric content rather than only symbols.

The original request text is preserved for evidence matching. This is important because quotation verification depends on locating the extracted text in the original source.

### Step 2: Determine the project type

The backend uses project-type inference to identify a possible project category from the request.

If the user has supplied a project type, that selection can be used instead of the inferred value.

The effective project type is then passed into the rest of the analysis pipeline.

### Step 3: Run deterministic text analysis

Before the final response is assembled, the backend checks the request for vague wording and missing project decisions.

These checks are handled by the rules service.

The intention is to identify descriptions that may need further discussion instead of allowing an AI model to interpret them as precise technical requirements.

### Step 4: Request structured AI extraction

When Gemini is configured, the LLM client sends the original request and relevant project context for structured extraction.

The backend expects structured candidate information rather than an unrestricted paragraph.

The returned data is processed through the application's validation and merging workflow before it becomes part of the final analysis.

### Step 5: Verify extracted evidence

The verification service checks the quotation associated with each candidate finding against the original request.

The purpose is to establish whether the cited source text actually exists and whether its location can be identified.

This is an important safeguard against unsupported or fabricated quotations.

However, quotation existence and semantic correctness are different things. A quotation can exist while an AI-generated interpretation still goes beyond what the client meant. The backend therefore does not make human review unnecessary.

### Step 6: Merge findings and build the response

The merger processes the extracted candidates together with the verification results, vague-term analysis and missing-decision information.

The backend then prepares:

- Structured findings.
- Trust summary information.
- Vague-term results.
- Missing-decision results.
- Confirmed brief fields.
- Deliverables checklist.
- Prioritised clarification questions.

Only findings that pass the application's confirmation rules are used to build the confirmed portion of the brief.

### Step 7: Return the result

The completed analysis is returned using the response schema defined by the backend.

The frontend uses this response to populate the Evidence Review experience and the related project workspaces.

## AI extraction and fallback behaviour

BriefReady uses Google Gemini for AI-assisted requirement extraction.

The Gemini integration is isolated in the LLM client service so that external model communication is not mixed directly into the API route handlers or verification rules.

The application expects structured candidate information from the model.

This makes it possible for the backend to validate the returned structure and process the candidates through the same verification and merging logic used by the rest of the analysis pipeline.

### What happens when Gemini is unavailable?

AI services can fail because of missing configuration, timeouts, unavailable services or unusable responses.

BriefReady includes a rules-only fallback for supported extraction failure conditions.

When the AI extraction path cannot be used, the orchestrator can build a limited set of candidates from deterministic analysis results and continue preparing an analysis response.

The response identifies the analysis mode as:

- `ai_verified` for the AI-assisted path.
- `rules_only_fallback` for the limited fallback path.

The fallback should not be described as equivalent to Gemini extraction. It allows a more limited workflow to continue, but it does not provide the same level of requirement extraction.

## Evidence verification

Evidence verification is one of the central backend responsibilities.

The application needs to preserve the relationship between an extracted finding and the original client request.

For that reason, the verifier works with the source text and the quotation supplied with the candidate finding.

The verification process checks whether the quoted content can be located in the original request and uses the resulting evidence information when processing the finding.

This helps prevent an AI-generated quotation from being treated as source evidence when the text does not actually appear in the request.

### Why this distinction matters

Suppose a client writes:

*"I will provide the company logo."*

An extracted finding might correctly quote that sentence but interpret it as:

*"The client will provide all branding assets."*

The quotation exists, but the broader interpretation is not established by that sentence alone.

This is why quotation matching should be understood as evidence-location verification, not a complete semantic proof system.

BriefReady keeps the source evidence available for human review and does not replace the need for the developer to check the meaning of the requirement.

## Deterministic rules and requirement statuses

The rules service identifies vague terms and missing decisions from the original request.

These checks are designed to highlight areas where the client has not provided enough detail for a reliable project scope.

For example:

| Client wording | Why it needs review |
|---|---|
| "Modern design" | The expected visual direction is not defined. |
| "User-friendly" | The expected user experience is not specified. |
| "ASAP" | A concrete delivery date has not been supplied. |
| "All necessary features" | The required functionality has not been listed. |
| "Affordable" | No actual budget or price range has been provided. |

The analysis uses three main requirement statuses:

**Confirmed** — The finding has passed the application's evidence and confirmation rules.

**Unclear** — Some relevant information exists, but the meaning or required details need clarification.

**Missing** — The request does not contain the necessary decision.

The merger combines the candidate findings with the verification and rule-analysis results before constructing the final response.

This is the layer that prevents the AI extraction result from being used as the final project brief without application-side processing.

## Clarification evaluation

The clarification service handles replies to questions that were generated from unresolved requirements.

The frontend sends the original question and the client's reply to `/clarify/evaluate`.

The backend evaluates the response and returns structured information that helps the user understand whether the original uncertainty has been resolved.

A clarification reply does not automatically approve the complete project scope.

The endpoint's implementation explicitly keeps human approval required. This ensures that evaluating a response and accepting a project decision remain separate actions.

## Scope comparison

The scope comparison service handles a proposed project revision against an existing baseline brief.

It provides structured comparison information so that the frontend can display changes for review.

The comparison is intended to help the developer understand what has been added, changed or affected before accepting a new version.

The backend keeps returned comparison items in a proposed review state. A comparison result does not automatically update the approved baseline.

This distinction is important because identifying a change and agreeing to that change are two different decisions.

## PDF generation

BriefReady provides two document-generation operations.

### Project brief PDF

The `/export/pdf` endpoint receives the reviewed brief information and generates a downloadable PDF.

The document is intended to provide a readable record of the project scope and its relevant details.

### Change Request PDF

The `/export/change-request/pdf` endpoint generates a PDF containing the supplied Change Request information.

The backend sanitises the document filename and returns the generated PDF as an application response.

Generating the document does not change the approval state of the Change Request. Approval remains a separate workflow decision.

## API reference

The backend exposes the following endpoints:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Returns the backend health response. |
| POST | `/analyze` | Runs the complete analysis pipeline and returns a structured response. |
| POST | `/analyze/stream` | Streams NDJSON progress events followed by the completed analysis result. |
| POST | `/clarify/evaluate` | Evaluates a client reply against a clarification question. |
| POST | `/scope/compare` | Compares a proposed scope revision against its baseline. |
| POST | `/export/pdf` | Generates a project brief PDF. |
| POST | `/export/change-request/pdf` | Generates a Change Request PDF. |

### Interactive API documentation

FastAPI generates interactive API documentation from the application and its request/response schemas.

After starting the backend locally, visit:

`http://127.0.0.1:8000/docs`

This is the easiest way to inspect the available endpoints and experiment with their request formats during development.

### NDJSON streaming

The `/analyze/stream` endpoint returns a `StreamingResponse` with the media type:

`application/x-ndjson`

The response consists of individual JSON events, including progress updates and a final completion event containing the analysis response.

The frontend must read the response as an NDJSON stream rather than expecting a single JSON document or an SSE connection.

## Project structure

The backend is organised into four main areas: core application configuration, API routes, data schemas and processing services.

```text
backend/
│
├── app/
│   │
│   ├── core/
│   │   ├── errors.py
│   │   ├── security.py
│   │   └── settings.py
│   │
│   ├── routes/
│   │   ├── analyze.py
│   │   ├── clarify.py
│   │   ├── export.py
│   │   ├── health.py
│   │   └── scope.py
│   │
│   ├── schemas/
│   │   └── models.py
│   │
│   ├── services/
│   │   ├── clarification.py
│   │   ├── llm_client.py
│   │   ├── merger.py
│   │   ├── orchestrator.py
│   │   ├── pdf_generator.py
│   │   ├── rules.py
│   │   ├── scope_comparison.py
│   │   └── verifier.py
│   │
│   └── main.py
│
├── tests/
│   ├── test_analyze_api.py
│   ├── test_clarify_and_scope.py
│   ├── test_health.py
│   ├── test_llm_retry_and_fallback.py
│   ├── test_pdf_export.py
│   └── test_verifier_and_rules.py
│
├── requirements.txt
└── README.md
```

### Core application files

**`main.py`**

Creates the FastAPI application, configures middleware, registers exception handlers and includes the application routers.

**`core/settings.py`**

Loads application configuration from environment variables and the backend `.env` file. It also provides the cached settings object used by the application.

**`core/security.py`**

Contains request protection utilities, including payload-size handling and rate-limit enforcement.

**`core/errors.py`**

Provides the application's structured error-handling registration.

### API routes

The `routes` directory keeps HTTP endpoint definitions separate from the underlying processing logic.

- `analyze.py` handles standard and streaming analysis.
- `clarify.py` handles clarification evaluation.
- `scope.py` handles scope comparison.
- `export.py` handles PDF generation.
- `health.py` handles the health-check endpoint.

The route handlers call the relevant service functions rather than containing the entire business workflow themselves.

### Schemas

The `schemas/models.py` file defines the Pydantic models used for request and response validation.

Keeping these structures centralised helps maintain consistent data formats between the backend and frontend.

### Services

The `services` directory contains the main application logic.

| Service | Responsibility |
|---|---|
| `llm_client.py` | Communicates with Google Gemini and handles extraction failures. |
| `orchestrator.py` | Coordinates the main analysis pipeline. |
| `verifier.py` | Checks extracted quotations against the original request. |
| `rules.py` | Detects vague wording and missing decisions. |
| `merger.py` | Combines findings and prepares the analysis response. |
| `clarification.py` | Evaluates client clarification replies. |
| `scope_comparison.py` | Compares baseline and proposed scope versions. |
| `pdf_generator.py` | Generates project brief and Change Request PDFs. |

## Technology stack

| Technology | Purpose |
|---|---|
| Python | Backend programming language. |
| FastAPI | HTTP API framework. |
| Pydantic v2 | Request, response and data validation. |
| pydantic-settings | Environment-based configuration. |
| Google GenAI SDK | Gemini integration. |
| Uvicorn | ASGI application server. |
| fpdf2 | PDF generation. |
| pytest | Backend testing. |
| HTTPX | API testing support. |

## Getting started

### Prerequisites

You will need:

- Python.
- pip.
- A Google Gemini API key for AI-assisted extraction.

### 1. Open the backend directory

From the project root:

```powershell
cd backend
```

### 2. Create a virtual environment

```powershell
python -m venv .venv
```

A virtual environment keeps the backend's installed dependencies separate from other Python projects on the same machine.

### 3. Activate the environment

For Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

If PowerShell prevents activation because of its execution policy, use an appropriate local policy setting for your development environment or another supported activation method.

### 4. Install the dependencies

```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
```

This installs the packages listed in `requirements.txt`, including FastAPI, Uvicorn, Pydantic, the Google GenAI SDK, fpdf2, pytest and HTTPX.

### 5. Configure environment variables

Create a local `backend/.env` file using `backend/.env.example` as the reference.

The example configuration is:

```env
ENVIRONMENT=development
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_TIMEOUT_SECONDS=25.0

ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173
RATE_LIMIT_PER_MINUTE=30
```

Replace the API-key placeholder with your own Gemini key.

The environment file is for local configuration and must not be committed to a public repository.

### 6. Start the server

```powershell
uvicorn app.main:app --reload
```

The API will normally run at:

`http://127.0.0.1:8000`

Open the interactive documentation at:

`http://127.0.0.1:8000/docs`

## Environment configuration

The backend uses pydantic-settings to load configuration from the environment and `backend/.env`.

| Variable | Purpose | Default |
|---|---|---|
| `ENVIRONMENT` | Identifies the application environment. | `development` |
| `GEMINI_API_KEY` | Private Gemini API credential. | Empty |
| `GEMINI_MODEL` | Model used for extraction. | `gemini-3.5-flash-lite` |
| `GEMINI_TIMEOUT_SECONDS` | Gemini request timeout. | `25.0` |
| `ALLOWED_ORIGINS` | Comma-separated list of permitted frontend origins. | Local development origins |
| `RATE_LIMIT_PER_MINUTE` | Configured request rate limit. | `30` |

The application also defines internal request-validation and payload-size limits in its settings.

The frontend's production origin must be included in the backend's allowed origins configuration when deploying the two applications separately.

## Running the backend

Start the development server from the backend directory:

```powershell
uvicorn app.main:app --reload
```

The `--reload` option is useful during development because the server restarts when source files change.

For a production deployment, use the deployment platform's configured application start command rather than relying on the local development workflow.

## Testing

The backend test suite is located in `backend/tests/`.

It covers the main API and service areas:

| Test file | Area |
|---|---|
| `test_analyze_api.py` | Analysis API behaviour. |
| `test_clarify_and_scope.py` | Clarification and scope comparison. |
| `test_health.py` | Health endpoint. |
| `test_llm_retry_and_fallback.py` | AI retry and fallback behaviour. |
| `test_pdf_export.py` | PDF generation and export. |
| `test_verifier_and_rules.py` | Evidence verification and deterministic rules. |

Run the test suite from the backend directory:

```powershell
python -m pytest -v
```

Using `python -m pytest` ensures that pytest runs through the active Python environment.

## Security and reliability

The backend includes several safeguards around incoming requests and external processing.

**Input validation:** Requests are validated before analysis begins, including checks for empty, short or excessively long text.

**Payload protection:** The application registers middleware to limit request payload size.

**CORS configuration:** Permitted frontend origins are loaded from application settings rather than being treated as unrestricted by default.

**Rate limiting:** The analysis, clarification, scope and export operations use the application's rate-limit dependency.

**Structured error handling:** Application exceptions are handled through the registered exception handlers.

**AI fallback:** The analysis pipeline can continue through a limited rules-only path when supported AI extraction failures occur.

These safeguards improve the application's handling of invalid input and service failures. They should not be interpreted as a substitute for a full production security audit.

## Data handling and privacy

The backend does not currently maintain user accounts or a server-side project-history database.

Saved drafts and analysis history are managed by the frontend in browser localStorage.

When the Gemini integration is active, the original client request may be transmitted to Google's Gemini service for processing. Users should obtain the appropriate permission before submitting confidential client material and should review the applicable provider terms.

API keys must remain on the backend. They should never be exposed through Vite frontend environment variables or committed to source control.

## Current limitations

A few boundaries are important when working on or extending the backend:

- Evidence quotation matching establishes whether the cited text exists in the original request. It is not a complete semantic entailment check.
- AI-generated interpretations still require human review.
- Rules-only fallback provides limited analysis and does not reproduce full AI extraction.
- The backend does not currently maintain a persistent project database or account system.
- Scope comparison produces proposed review information; it does not independently establish client approval.
- PDF generation creates a document but does not approve the underlying project decision.

These distinctions should be preserved when adding features or changing the processing pipeline.

## Development guidelines

When making backend changes:

1. Keep HTTP route handlers focused on request and response handling.
2. Put reusable business logic in the service layer.
3. Keep Pydantic schemas aligned with the frontend's expected data structures.
4. Preserve the original request text when changing evidence-verification logic.
5. Do not treat the existence of a quotation as proof that an interpretation is correct.
6. Keep AI extraction separate from deterministic verification.
7. Preserve the distinction between Confirmed, Unclear and Missing.
8. Keep human approval separate from clarification evaluation and document generation.
9. Test both normal and fallback paths when changing AI-related services.
10. Never expose API credentials or sensitive client request content in logs.

For frontend setup and integration details, see [`../frontend/README.md`](../frontend/README.md).

---

**BriefReady Backend — Turning AI-extracted information into structured, reviewable project decisions.**