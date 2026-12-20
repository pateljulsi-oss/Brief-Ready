from typing import Literal, Optional
from pydantic import BaseModel, Field

ProjectType = Literal[
    "Website",
    "Mobile App",
    "Design / Branding",
    "Content",
    "Other",
]

RequirementStatus = Literal["confirmed", "unclear", "missing"]

FindingCategory = Literal[
    "Deliverable",
    "Feature",
    "Constraint",
    "Timeline",
    "Responsibility",
    "Definition of done",
    "Ambiguity",
    "Decision gap",
]

SourceKind = Literal["demo_fixture", "local_heuristic", "verified_backend"]
AnalysisMode = Literal["ai_verified", "rules_only_fallback"]
PriorityLevel = Literal["High", "Medium", "Low"]
ClarificationResolutionStatus = Literal["unresolved", "follow_up", "resolved"]
ScopeChangeKind = Literal["added", "removed", "modified"]
ReviewDecisionState = Literal["proposed", "approved", "declined"]
ChangeRequestStatus = Literal["proposed", "needs_discussion", "approved", "declined"]


class EvidenceSpan(BaseModel):
    start: int = Field(ge=0)
    end: int = Field(ge=0)
    quote: str


class AnalysisFinding(BaseModel):
    id: str
    category: FindingCategory
    statement: str
    originalStatus: RequirementStatus
    status: RequirementStatus
    explanation: str
    evidenceQuote: Optional[str] = None
    evidenceOffset: Optional[EvidenceSpan] = None
    relatedQuestion: Optional[str] = None
    sourceKind: SourceKind


class VerificationTrustSummary(BaseModel):
    source: Literal["verified_backend"] = "verified_backend"
    verifiedCount: int = Field(ge=0)
    downgradedCount: int = Field(ge=0)
    droppedCount: int = Field(ge=0)
    requiresReviewCount: int = Field(ge=0)


class VagueTermFinding(BaseModel):
    id: str
    term: str
    matchedText: str
    start: int = Field(ge=0)
    end: int = Field(ge=0)
    reason: str
    clarificationQuestion: str
    status: RequirementStatus = "unclear"


class MissingDecisionItem(BaseModel):
    id: str
    area: str
    status: Literal["missing", "mentioned"]
    reason: str
    matchedExcerpt: Optional[str] = None
    clarificationQuestion: str


class EditableBriefFields(BaseModel):
    overview: str = "To be confirmed"
    deliverables: str = "To be confirmed"
    features: str = "To be confirmed"
    constraints: str = "To be confirmed"
    timeline: str = "To be confirmed"
    responsibilities: str = "To be confirmed"
    definitionOfDone: str = "To be confirmed"


class DeliverablesChecklistItem(BaseModel):
    id: str
    label: str
    checked: bool = False
    origin: Literal["confirmed_scope", "user_created"] = "confirmed_scope"
    sourceFindingId: Optional[str] = None


class ClarificationQuestion(BaseModel):
    id: str
    topic: str
    question: str
    reason: str
    relatedFindingId: Optional[str] = None
    relatedQuote: Optional[str] = None
    priority: PriorityLevel
    resolutionStatus: ClarificationResolutionStatus = "unresolved"
    clientReply: Optional[str] = None
    proposedResolutionNote: Optional[str] = None
    humanReviewed: bool = False


class AnalyzeRequest(BaseModel):
    requestText: str
    projectType: Optional[ProjectType] = None
    source: Literal["user", "sample"] = "user"


class AnalyzeResponse(BaseModel):
    analysisMode: AnalysisMode
    fallbackReason: Optional[str] = None
    projectType: ProjectType
    inferredProjectType: ProjectType
    findings: list[AnalysisFinding]
    trustSummary: Optional[VerificationTrustSummary] = None
    vagueTerms: list[VagueTermFinding]
    missingDecisions: list[MissingDecisionItem]
    briefFields: EditableBriefFields
    checklist: list[DeliverablesChecklistItem]
    clarifications: list[ClarificationQuestion]


class CandidateExtractedItem(BaseModel):
    """Untrusted candidate output produced by Gemini before Python verification."""

    id: Optional[str] = None
    category: str
    status: str
    statement: str
    quote: Optional[str] = None
    reason: str
    relatedQuestion: Optional[str] = None


class ClarifyEvaluateRequest(BaseModel):
    questionId: str
    topic: str
    question: str
    relatedQuote: Optional[str] = None
    clientReply: str


class ClarifyEvaluateResponse(BaseModel):
    questionId: str
    suggestedStatus: ClarificationResolutionStatus
    explanation: str
    followUpQuestion: Optional[str] = None
    extractedEvidenceQuote: Optional[str] = None
    evidenceOffset: Optional[EvidenceSpan] = None
    evaluationMode: AnalysisMode
    humanApprovalRequired: Literal[True] = True


class ScopeCompareRequest(BaseModel):
    baselineBrief: EditableBriefFields
    proposedRequestText: str
    baselineFindings: Optional[list[AnalysisFinding]] = None


class ScopeComparisonEntry(BaseModel):
    id: str
    kind: ScopeChangeKind
    area: str
    beforeText: Optional[str] = None
    afterText: Optional[str] = None
    potentialImpact: str
    evidenceNote: str
    reviewState: Literal["proposed"] = "proposed"


class ScopeCompareResponse(BaseModel):
    analysisMode: AnalysisMode
    fallbackReason: Optional[str] = None
    entries: list[ScopeComparisonEntry]
    unchangedAreas: list[str]
    humanApprovalRequired: Literal[True] = True


class BriefPdfExportRequest(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    fields: EditableBriefFields
    checklist: list[DeliverablesChecklistItem] = Field(default_factory=list)
    note: Optional[str] = None


class ChangeRequestHistoryEvent(BaseModel):
    id: str
    timestamp: str
    action: str
    note: Optional[str] = None


class ChangeRequestPdfExportRequest(BaseModel):
    id: str
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1)
    relatedScopeItem: str
    impactSummary: str
    status: ChangeRequestStatus
    createdAt: str
    updatedAt: str
    history: list[ChangeRequestHistoryEvent] = Field(default_factory=list)