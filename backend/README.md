# BriefReady — Backend

The BriefReady backend handles the processing and verification work behind the application.

It is built with Python and FastAPI. Its main responsibility is to turn AI-extracted requirements into structured information that the frontend can safely present to the user.

The important distinction is that the AI model proposes information, while application logic checks and processes that information before it becomes part of the project brief.

## What the backend does

The backend provides the services required by the BriefReady frontend.

Its responsibilities include:

- Receiving client project requests.
- Requesting structured extraction from Google Gemini.
- Validating AI-generated responses.
- Checking quoted evidence against the original request.
- Applying rules for vague wording and missing decisions.
- Assigning or correcting requirement statuses.
- Processing client clarification replies.
- Comparing project scopes.
- Generating project brief PDFs.
- Generating Change Request PDFs.
- Providing health-check and error responses.

## Technology used

| Technology | Purpose |
|---|---|
| Python | Main programming language |
| FastAPI | API framework |
| Pydantic v2 | Request and response validation |
| Google Gemini | AI-assisted requirement extraction |
| Uvicorn | ASGI server |
| fpdf2 | PDF generation |

## How the processing pipeline works

BriefReady does not rely on the AI model alone to decide whether a requirement is confirmed.

The backend follows this general process:

1. Receive the original client request.
2. Send the request for structured AI extraction when AI is configured.
3. Validate the returned structure.
4. Verify the extracted quotations against the original request.
5. Apply deterministic rules to detect vague wording and missing decisions.
6. Downgrade or reject unsupported findings where appropriate.
7. Return structured results to the frontend.

A quotation appearing in the source is evidence that the text exists. It does not automatically prove that every interpretation of that quotation is semantically correct or approved by the client. Users must still review the findings.

## API endpoints

The current backend exposes the following endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Backend health check |
| POST | `/analyze` | Analyse a client request |
| POST | `/analyze/stream` | Stream analysis progress using NDJSON |
| POST | `/clarify/evaluate` | Evaluate clarification replies |
| POST | `/scope/compare` | Compare two project scopes |
| POST | `/export/pdf` | Generate a project brief PDF |
| POST | `/export/change-request/pdf` | Generate a Change Request PDF |

FastAPI also provides interactive API documentation.

Once the server is running, open:

`http://127.0.0.1:8000/docs`

## Getting started

### Prerequisites

Install:

- Python 3.11 or a compatible Python version supported by the dependencies.
- pip

### 1. Open the backend directory

```powershell
cd backend
```

### 2. Create a virtual environment

```powershell
python -m venv .venv
```

### 3. Activate the environment

On Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

If PowerShell blocks script execution, use an appropriate execution-policy setting for your environment or activate the virtual environment using another supported method.

### 4. Install dependencies

```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### 5. Configure environment variables

Create a local `.env` file using `backend/.env.example` as the reference.

Add your Gemini API key and configure the other settings shown in the example file.

Keep real credentials private. Never commit the actual `.env` file or expose API keys in frontend code.

### 6. Start the server

```powershell
uvicorn app.main:app --reload
```

The API will normally be available at:

`http://127.0.0.1:8000`

Interactive documentation:

`http://127.0.0.1:8000/docs`

## Running tests

The backend test suite is located in the `tests/` directory.

After installing the project dependencies, run:

```powershell
python -m pytest -v
```

Run tests from the backend directory with its virtual environment activated.

Use the actual test results from your local environment when reporting test coverage or pass counts.

## Project structure

```text
backend/
│
├── app/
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
├── requirements.txt
└── README.md
```

## Error handling and reliability

The backend validates incoming data and handles failures from external AI processing.

The application is designed to avoid treating unsupported AI output as confirmed information. Where AI extraction is unavailable or produces unusable output, the rules-based fallback can help preserve a limited analysis workflow.

The streaming endpoint returns NDJSON rather than Server-Sent Events (SSE).

## Data and privacy

The backend is stateless with respect to saved project history. It does not currently use a server-side project database or user-account system.

The frontend stores drafts and history in browser localStorage.

When AI extraction is enabled, client request content may be sent to Google's Gemini service for processing. Users should not submit confidential information without checking the provider's applicable data-use terms and obtaining the necessary permission.

API credentials must remain in backend environment variables.

## Development notes

- Keep request and response schemas consistent with the frontend.
- Validate AI-generated data before using it.
- Do not treat quotation matching as proof of semantic correctness.
- Keep client approval separate from AI evaluation.
- Preserve the distinction between Confirmed, Unclear and Missing.
- Do not log sensitive client request bodies.
- Test both normal and fallback behaviour when changing the extraction pipeline.

---

**BriefReady Backend — AI-assisted extraction, deterministic verification and controlled project decisions.**