# BriefReady

### AI extracts. Python verifies. The client decides.

BriefReady helps freelancers, independent developers and small teams turn unclear client requests into structured, reviewable project scopes.

A client might say, *"I need a modern website with all the necessary features, as soon as possible."* It sounds like a starting point, but important details are still missing. Which pages are needed? Who provides the content? What does "modern" mean? When is the actual deadline?

BriefReady helps identify these gaps before development begins.

Instead of simply asking AI to summarise a request, BriefReady combines AI-powered extraction with deterministic Python verification. It separates what the client actually said from what still needs clarification.

## What makes BriefReady different?

The main idea is simple: **a requirement should not be treated as a confirmed fact unless it has supporting evidence.**

BriefReady follows a hybrid workflow:

1. **Extract:** AI analyses the client's original request and identifies possible requirements.
2. **Verify:** Python checks whether the quoted evidence actually appears in the original request.
3. **Review:** A rule-based analysis identifies vague wording and missing decisions.
4. **Build the brief:** Confirmed information is organised into an editable project brief and deliverables checklist.
5. **Clarify:** Unclear and missing information becomes a prioritised list of questions for the client.
6. **Manage changes:** Once requirements are established, users can review scope differences, trace requirements and manage change requests.

BriefReady does not silently fill in missing information. Unresolved details remain marked as **To be confirmed**.

## Key features

- AI-assisted project requirement extraction.
- Evidence-linked findings with source quotations.
- Three requirement statuses: Confirmed, Unclear and Missing.
- Detection of vague wording and missing project decisions.
- Editable project brief.
- Deliverables checklist based on confirmed requirements.
- Prioritised client clarification questions.
- Client reply evaluation and clarification workflow.
- Requirement Traceability.
- Scope comparison and impact analysis.
- Change Request management and approval workflow.
- PDF export for project briefs and change requests.
- Browser-based analysis history and draft storage.
- Rules-based fallback when AI extraction is unavailable.

## How the system works

```text
Client's Original Request
          |
          v
     AI Extraction
          |
          v
  Structured Requirements
          |
          v
  Python Evidence Verification
          |
          v
  Rule-Based Analysis
          |
          v
 Confirmed / Unclear / Missing
          |
          v
 Editable Brief + Questions
          |
          v
 Client Clarification
          |
          v
 Scope Review and Change Management
```

The AI model proposes extracted information. The verification and rule layers determine what can safely be presented as supported information.

## Technology stack

| Area | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite 6 |
| Styling | Tailwind CSS v4 |
| Routing | React Router |
| Icons | Lucide React |
| Backend | Python, FastAPI |
| Data validation | Pydantic v2 |
| AI integration | Google Gemini API |
| PDF generation | fpdf2 |
| Browser storage | localStorage |

## Project structure

```text
Brief-Ready/
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── tests/
│   ├── package.json
│   └── README.md
│
├── backend/
│   ├── app/
│   │   ├── core/
│   │   ├── routes/
│   │   ├── schemas/
│   │   └── services/
│   ├── tests/
│   ├── requirements.txt
│   └── README.md
│
├── .env.example
├── .gitignore
└── README.md
```

## Getting started

You need Node.js and Python installed.

### 1. Clone the repository

```bash
git clone https://github.com/pateljulsi-oss/Brief-Ready.git
cd Brief-Ready
```

### 2. Start the backend

Open a terminal:

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment on Windows:

```powershell
.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create your local `.env` file using the provided `.env.example` as a reference. Configure the Gemini API key and other required settings according to that example.

Start the API:

```bash
uvicorn app.main:app --reload
```

The backend will normally be available at:

`http://127.0.0.1:8000`

FastAPI documentation:

`http://127.0.0.1:8000/docs`

### 3. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
```

Configure `VITE_API_BASE_URL` in the frontend environment file to point to your running backend:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the development server:

```bash
npm run dev
```

Vite will display the local frontend address in the terminal.

For additional instructions, see the README files inside `frontend/` and `backend/`.

## Two ways to use BriefReady

**Connected mode**

When `VITE_API_BASE_URL` is configured, the frontend communicates with the FastAPI backend for AI extraction, verification, clarification, scope comparison and PDF export.

**Standalone mode**

When the API URL is not configured, the frontend can still provide its local workflow, browser-saved drafts and history, sample data and deterministic browser-side analysis. AI-powered backend functionality requires the connected backend.

## Data and privacy

BriefReady currently uses browser localStorage for saved drafts and analysis history. The backend does not use a project database or user-account system.

When connected AI extraction is used, the original request may be sent to Google's Gemini service for processing. Do not paste confidential client information or sensitive business data unless you have checked the relevant provider terms and have permission to share it.

Keep API keys in backend environment variables. Never place a Gemini API key in frontend code or commit real `.env` files to GitHub.

## Project philosophy

BriefReady is designed around three principles:

- Evidence before confirmation.
- Uncertainty should be visible, not hidden.
- The user remains responsible for reviewing and approving project scope.

AI assists with understanding the request. It does not replace the developer's judgement or the client's approval.

## Team

**Team ELVORA**

- Julsi Patel — Frontend Development and UI/UX
- Pooja Jangid — Backend Development and AI Integration
- Anjali Yadav — Validation, Testing and Integration Support

## AI disclosure

BriefReady uses Google Gemini for AI-assisted requirement extraction and related language-processing tasks. Deterministic application logic verifies quoted evidence and applies project rules. AI-generated suggestions are not treated as client approval.

## Contributing

Contributions, suggestions and improvements are welcome. Before making significant changes, please check the existing frontend/backend structure and keep the evidence-verification principles intact.

---

**BriefReady — Understand the request before committing to the scope.**