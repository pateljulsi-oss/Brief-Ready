export type ProjectType =
  | 'Website'
  | 'Mobile App'
  | 'Design / Branding'
  | 'Content'
  | 'Other';

export const PROJECT_TYPES: ProjectType[] = [
  'Website',
  'Mobile App',
  'Design / Branding',
  'Content',
  'Other',
];

export const REQUEST_MIN_CHARS = 30;
export const REQUEST_MAX_CHARS = 20_000;

export type SessionStatus =
  | 'draft_local'
  | 'awaiting_backend'
  | 'analysed_backend'
  | 'rules_fallback';

export interface LocalAnalysisSession {
  id: string;
  title: string;
  projectType: ProjectType;
  requestText: string;
  characterCount: number;
  wordCount: number;
  createdAt: string;
  updatedAt: string;
  status: SessionStatus;
  source: 'user' | 'sample';
  analysis?: BackendAnalyzeResponse;
}

export interface SampleRequestTemplate {
  id: string;
  label: string;
  title: string;
  projectType: ProjectType;
  summary: string;
  text: string;
}

export interface SampleEvidenceItem {
  id: string;
  category: 'confirmed' | 'unclear' | 'missing';
  statement: string;
  evidenceQuote?: string;
  note: string;
}

export interface SampleClarificationItem {
  id: string;
  topic: string;
  question: string;
  whyItMatters: string;
  relatedQuote?: string;
  priority: 'High' | 'Medium' | 'Low';
}

export interface SampleProjectBrief {
  id: string;
  title: string;
  projectType: ProjectType;
  clientLabel: string;
  preparedNote: string;
  overview: string;
  sourceExcerpt: string;
  items: SampleEvidenceItem[];
  clarifications: SampleClarificationItem[];
}

export interface WorkspaceSettings {
  displayName: string;
  defaultProjectType: ProjectType;
  confirmBeforeClear: boolean;
  relaxedEditorFont: boolean;
}

export interface ValidationResult {
  valid: boolean;
  error: string | null;
  warning: string | null;
  characterCount: number;
  wordCount: number;
}

/* -------------------------------------------------------------------------- */
/* Part 2/3 Domain Types                                                      */
/* -------------------------------------------------------------------------- */

export const MAX_LOCAL_SESSIONS = 10;

export type RequirementStatus = 'confirmed' | 'unclear' | 'missing';

export type FindingCategory =
  | 'Deliverable'
  | 'Feature'
  | 'Constraint'
  | 'Timeline'
  | 'Responsibility'
  | 'Definition of done'
  | 'Ambiguity'
  | 'Decision gap';

export interface EvidenceSpan {
  start: number;
  end: number;
  quote: string;
}

export type DecisionAuthority = 'internal_review' | 'client_confirmed';

export interface ClientReplyEvidence {
  replyText: string;
  quote: string;
  start: number;
  end: number;
  recordedAt: string;
}

export interface AnalysisFinding {
  id: string;
  category: FindingCategory;
  statement: string;
  originalStatus: RequirementStatus;
  status: RequirementStatus;
  explanation: string;
  evidenceQuote?: string;
  evidenceOffset?: EvidenceSpan;
  evidenceSource?: 'original_request' | 'client_reply';
  clientReplyEvidence?: ClientReplyEvidence;
  decisionAuthority?: DecisionAuthority;
  relatedQuestion?: string;
  sourceKind: 'demo_fixture' | 'local_heuristic' | 'verified_backend';
}

export interface VagueTermFinding {
  id: string;
  term: string;
  matchedText: string;
  start: number;
  end: number;
  reason: string;
  clarificationQuestion: string;
  status: RequirementStatus;
}

export interface MissingDecisionItem {
  id: string;
  area: string;
  status: 'missing' | 'mentioned';
  reason: string;
  matchedExcerpt?: string;
  clarificationQuestion: string;
}

export interface VerificationTrustSummary {
  source: 'verified_backend';
  verifiedCount: number;
  downgradedCount: number;
  droppedCount: number;
  requiresReviewCount: number;
}

export type BriefSectionKey =
  | 'overview'
  | 'deliverables'
  | 'features'
  | 'constraints'
  | 'timeline'
  | 'responsibilities'
  | 'definitionOfDone';

export type EditableBriefFields = Record<BriefSectionKey, string>;

export interface DeliverablesChecklistItem {
  id: string;
  label: string;
  checked: boolean;
  origin: 'confirmed_scope' | 'user_created';
  sourceFindingId?: string;
}

export type ClarificationResolutionStatus =
  | 'awaiting_answer'
  | 'answer_received_unresolved'
  | 'needs_clarification'
  | 'decision_confirmed';

export interface ClarificationResolutionEvent {
  id: string;
  timestamp: string;
  action: 'reply_evaluated' | 'decision_applied' | 'reopened';
  status: ClarificationResolutionStatus;
  decisionAuthority?: DecisionAuthority;
  note: string;
  clientReply?: string;
  verifiedQuote?: string;
}

export interface ClarificationQuestion {
  id: string;
  topic: string;
  question: string;
  reason: string;
  relatedFindingId?: string;
  relatedQuote?: string;
  priority: 'High' | 'Medium' | 'Low';
  resolutionStatus: ClarificationResolutionStatus;
  clientReply?: string;
  proposedResolutionNote?: string;
  decisionAuthority?: DecisionAuthority;
  humanReviewed: boolean;
  resolutionHistory?: ClarificationResolutionEvent[];
}

export type ScopeChangeKind = 'added' | 'removed' | 'modified';
export type ReviewDecisionState = 'proposed' | 'approved' | 'declined';
export type ApprovalStage =
  | 'approval_requested'
  | 'internal_recorded'
  | 'client_confirmed';

export interface ScopeComparisonEntry {
  id: string;
  kind: ScopeChangeKind;
  area: string;
  targetBriefSection?: BriefSectionKey;
  beforeText?: string;
  afterText?: string;
  potentialImpact: string;
  evidenceNote: string;
  reviewState: ReviewDecisionState;
  approvalStage?: ApprovalStage;
  appliedToBaseline?: boolean;
}

export interface ScopeImpactSummary {
  addedCount: number;
  removedCount: number;
  modifiedCount: number;
  affectedSections: BriefSectionKey[];
  overallRiskLevel: 'none' | 'low' | 'medium' | 'high';
  summaryText: string;
}

export interface ScopeChangeHistoryEvent {
  id: string;
  timestamp: string;
  entryId: string;
  area: string;
  reviewState: ReviewDecisionState;
  approvalStage: ApprovalStage;
  baselineUpdated: boolean;
  note: string;
}

export type ChangeRequestStatus =
  | 'proposed'
  | 'needs_discussion'
  | 'approved'
  | 'declined';

export interface ChangeRequestHistoryEvent {
  id: string;
  timestamp: string;
  action: string;
  note?: string;
}

export interface ChangeRequestRecord {
  id: string;
  title: string;
  description: string;
  relatedScopeItem: string;
  targetBriefSection?: BriefSectionKey;
  impactSummary: string;
  status: ChangeRequestStatus;
  approvalStage?: ApprovalStage;
  appliedToBaseline?: boolean;
  createdAt: string;
  updatedAt: string;
  history: ChangeRequestHistoryEvent[];
}

/* -------------------------------------------------------------------------- */
/* Requirement Traceability Types                                             */
/* -------------------------------------------------------------------------- */

export type TraceabilityCoverageStatus =
  | 'covered'
  | 'partial'
  | 'missing_mapping';

export interface TraceabilityOverride {
  findingId: string;
  briefSection: BriefSectionKey | 'unmapped';
  deliverableId?: string | null;
  clarificationId?: string | null;
  note?: string;
  updatedAt: string;
}

export interface TraceabilityRow {
  findingId: string;
  category: FindingCategory;
  requirementStatement: string;
  requirementStatus: RequirementStatus;
  evidenceQuote?: string;
  evidenceOffset?: EvidenceSpan;
  clientReplyQuote?: string;
  mappedBriefSection: BriefSectionKey | 'unmapped';
  mappedBriefContent: string;
  briefSectionCovered: boolean;
  mappedDeliverableId: string | null;
  mappedDeliverableLabel: string | null;
  requiresDeliverableMapping: boolean;
  deliverableCovered: boolean;
  mappedClarificationId: string | null;
  mappedClarificationQuestion: string | null;
  clarificationStatus: ClarificationResolutionStatus | null;
  requiresClarification: boolean;
  clarificationCovered: boolean;
  coverageStatus: TraceabilityCoverageStatus;
  gapReason: string | null;
  isOverridden: boolean;
}

export interface TraceabilitySummary {
  totalRequirements: number;
  coveredCount: number;
  partialCount: number;
  missingMappingCount: number;
  clarificationsLinkedCount: number;
  unresolvedClarificationsCount: number;
  coveragePercentage: number | null;
  gapCount: number;
  gaps: string[];
}

/* -------------------------------------------------------------------------- */
/* Confirmed Backend API Response Shapes                                      */
/* -------------------------------------------------------------------------- */

export type BackendAnalysisMode = 'ai_verified' | 'rules_only_fallback';

export interface BackendAnalyzeResponse {
  analysisMode: BackendAnalysisMode;
  fallbackReason: string | null;
  projectType: ProjectType;
  inferredProjectType: ProjectType;
  findings: AnalysisFinding[];
  trustSummary: VerificationTrustSummary | null;
  vagueTerms: VagueTermFinding[];
  missingDecisions: MissingDecisionItem[];
  briefFields: EditableBriefFields;
  checklist: DeliverablesChecklistItem[];
  clarifications: ClarificationQuestion[];
}

export interface BackendClarifyEvaluateResponse {
  questionId: string;
  suggestedStatus:
    | 'answer_received_unresolved'
    | 'needs_clarification'
    | 'decision_confirmed';
  explanation: string;
  followUpQuestion: string | null;
  extractedEvidenceQuote: string | null;
  evidenceOffset: EvidenceSpan | null;
  evaluationMode: BackendAnalysisMode;
  humanApprovalRequired: true;
}

export interface BackendScopeCompareResponse {
  analysisMode: BackendAnalysisMode;
  fallbackReason: string | null;
  entries: ScopeComparisonEntry[];
  unchangedAreas: string[];
  impactSummary: ScopeImpactSummary;
  humanApprovalRequired: true;
}