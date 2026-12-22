import {
  PROJECT_TYPES,
  type AnalysisFinding,
  type ApprovalStage,
  type BackendAnalysisMode,
  type BackendAnalyzeResponse,
  type BackendClarifyEvaluateResponse,
  type BackendScopeCompareResponse,
  type BriefSectionKey,
  type ChangeRequestHistoryEvent,
  type ChangeRequestRecord,
  type ChangeRequestStatus,
  type ClarificationQuestion,
  type ClarificationResolutionEvent,
  type ClarificationResolutionStatus,
  type ClientReplyEvidence,
  type DecisionAuthority,
  type DeliverablesChecklistItem,
  type EditableBriefFields,
  type EvidenceSpan,
  type FindingCategory,
  type LocalAnalysisSession,
  type MissingDecisionItem,
  type ProjectType,
  type RequirementStatus,
  type ReviewDecisionState,
  type ScopeChangeHistoryEvent,
  type ScopeChangeKind,
  type ScopeComparisonEntry,
  type ScopeImpactSummary,
  type SessionStatus,
  type TraceabilityOverride,
  type VagueTermFinding,
  type VerificationTrustSummary,
} from '../types';
import { isPlainObject } from './apiResponseGuard';

const VALID_SESSION_STATUSES = new Set<SessionStatus>([
  'draft_local',
  'awaiting_backend',
  'analysed_backend',
  'rules_fallback',
]);

const VALID_REQUIREMENT_STATUSES = new Set<RequirementStatus>([
  'confirmed',
  'unclear',
  'missing',
]);

const VALID_FINDING_CATEGORIES = new Set<FindingCategory>([
  'Deliverable',
  'Feature',
  'Constraint',
  'Timeline',
  'Responsibility',
  'Definition of done',
  'Ambiguity',
  'Decision gap',
]);

const VALID_SOURCE_KINDS = new Set<AnalysisFinding['sourceKind']>([
  'demo_fixture',
  'local_heuristic',
  'verified_backend',
]);

const VALID_DECISION_AUTHORITIES = new Set<DecisionAuthority>([
  'internal_review',
  'client_confirmed',
]);

const VALID_BRIEF_SECTIONS = new Set<BriefSectionKey>([
  'overview',
  'deliverables',
  'features',
  'constraints',
  'timeline',
  'responsibilities',
  'definitionOfDone',
]);

const VALID_PRIORITIES = new Set<ClarificationQuestion['priority']>([
  'High',
  'Medium',
  'Low',
]);

const VALID_CLARIFICATION_ACTIONS = new Set<
  ClarificationResolutionEvent['action']
>(['reply_evaluated', 'decision_applied', 'reopened']);

const VALID_CLARIFICATION_STATUSES = new Set<ClarificationResolutionStatus>([
  'awaiting_answer',
  'answer_received_unresolved',
  'needs_clarification',
  'decision_confirmed',
]);

const VALID_SCOPE_KINDS = new Set<ScopeChangeKind>([
  'added',
  'removed',
  'modified',
]);

const VALID_REVIEW_STATES = new Set<ReviewDecisionState>([
  'proposed',
  'approved',
  'declined',
]);

const VALID_APPROVAL_STAGES = new Set<ApprovalStage>([
  'approval_requested',
  'internal_recorded',
  'client_confirmed',
]);

const VALID_CHANGE_REQUEST_STATUSES = new Set<ChangeRequestStatus>([
  'proposed',
  'needs_discussion',
  'approved',
  'declined',
]);

const VALID_ANALYSIS_MODES = new Set<BackendAnalysisMode>([
  'ai_verified',
  'rules_only_fallback',
]);

const VALID_RISK_LEVELS = new Set<ScopeImpactSummary['overallRiskLevel']>([
  'none',
  'low',
  'medium',
  'high',
]);

const BRIEF_KEYS: readonly BriefSectionKey[] = [
  'overview',
  'deliverables',
  'features',
  'constraints',
  'timeline',
  'responsibilities',
  'definitionOfDone',
];

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isNonNegativeInt(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    Number.isInteger(value) &&
    value >= 0
  );
}

function readOptionalString(
  value: unknown
): { ok: true; value: string | undefined } | { ok: false } {
  if (value === undefined || value === null) {
    return { ok: true, value: undefined };
  }
  if (typeof value === 'string') {
    return { ok: true, value };
  }
  return { ok: false };
}

function readOptionalNonEmptyString(
  value: unknown
): { ok: true; value: string | undefined } | { ok: false } {
  if (value === undefined || value === null) {
    return { ok: true, value: undefined };
  }
  if (isNonEmptyString(value)) {
    return { ok: true, value };
  }
  return { ok: false };
}

export function isValidProjectType(value: unknown): value is ProjectType {
  return (
    typeof value === 'string' &&
    PROJECT_TYPES.includes(value as ProjectType)
  );
}

export function normaliseClarificationStatus(
  rawStatus: unknown
): ClarificationResolutionStatus | null {
  if (rawStatus === 'awaiting_answer' || rawStatus === 'unresolved') {
    return 'awaiting_answer';
  }
  if (rawStatus === 'answer_received_unresolved') {
    return 'answer_received_unresolved';
  }
  if (rawStatus === 'needs_clarification' || rawStatus === 'follow_up') {
    return 'needs_clarification';
  }
  if (rawStatus === 'decision_confirmed' || rawStatus === 'resolved') {
    return 'decision_confirmed';
  }
  return null;
}

export function validateEvidenceSpan(
  raw: unknown,
  sourceText?: string
): EvidenceSpan | null {
  if (!isPlainObject(raw)) return null;
  if (!isNonNegativeInt(raw.start) || !isNonNegativeInt(raw.end)) return null;
  if (raw.end <= raw.start) return null;
  if (!isNonEmptyString(raw.quote)) return null;

  if (typeof sourceText === 'string') {
    if (raw.end > sourceText.length) return null;
    if (sourceText.slice(raw.start, raw.end) !== raw.quote) return null;
  }

  return {
    start: raw.start,
    end: raw.end,
    quote: raw.quote,
  };
}

export function validateClientReplyEvidence(
  raw: unknown
): ClientReplyEvidence | null {
  if (!isPlainObject(raw)) return null;
  if (!isNonEmptyString(raw.replyText)) return null;
  if (!isNonEmptyString(raw.quote)) return null;
  if (!isNonEmptyString(raw.recordedAt)) return null;
  if (!isNonNegativeInt(raw.start) || !isNonNegativeInt(raw.end)) return null;
  if (raw.end <= raw.start || raw.end > raw.replyText.length) return null;
  if (raw.replyText.slice(raw.start, raw.end) !== raw.quote) return null;

  return {
    replyText: raw.replyText,
    quote: raw.quote,
    start: raw.start,
    end: raw.end,
    recordedAt: raw.recordedAt,
  };
}

function validateFindingCore(
  raw: unknown,
  sourceText: string | undefined,
  strictApiMode: boolean
): { ok: true; data: AnalysisFinding } | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, error: 'Finding entry must be an object.' };
  }
  if (!isNonEmptyString(raw.id)) {
    return { ok: false, error: 'Finding entry is missing a valid id.' };
  }
  if (
    typeof raw.category !== 'string' ||
    !VALID_FINDING_CATEGORIES.has(raw.category as FindingCategory)
  ) {
    return {
      ok: false,
      error: `Finding "${raw.id}" has an invalid category.`,
    };
  }
  if (!isNonEmptyString(raw.statement)) {
    return {
      ok: false,
      error: `Finding "${raw.id}" is missing a valid statement.`,
    };
  }
  if (
    typeof raw.originalStatus !== 'string' ||
    !VALID_REQUIREMENT_STATUSES.has(raw.originalStatus as RequirementStatus)
  ) {
    return {
      ok: false,
      error: `Finding "${raw.id}" has an invalid originalStatus.`,
    };
  }
  if (
    typeof raw.status !== 'string' ||
    !VALID_REQUIREMENT_STATUSES.has(raw.status as RequirementStatus)
  ) {
    return {
      ok: false,
      error: `Finding "${raw.id}" has an invalid status.`,
    };
  }
  if (typeof raw.explanation !== 'string') {
    return {
      ok: false,
      error: `Finding "${raw.id}" is missing a string explanation.`,
    };
  }
  if (
    typeof raw.sourceKind !== 'string' ||
    !VALID_SOURCE_KINDS.has(raw.sourceKind as AnalysisFinding['sourceKind'])
  ) {
    return {
      ok: false,
      error: `Finding "${raw.id}" has an invalid sourceKind.`,
    };
  }

  const evidenceQuoteRes = readOptionalNonEmptyString(raw.evidenceQuote);
  if (!evidenceQuoteRes.ok) {
    return {
      ok: false,
      error: `Finding "${raw.id}" has a malformed evidenceQuote.`,
    };
  }

  const relatedQuestionRes = readOptionalString(raw.relatedQuestion);
  if (!relatedQuestionRes.ok) {
    return {
      ok: false,
      error: `Finding "${raw.id}" has a malformed relatedQuestion.`,
    };
  }

  let evidenceSource: AnalysisFinding['evidenceSource'];
  if (raw.evidenceSource !== undefined && raw.evidenceSource !== null) {
    if (
      raw.evidenceSource !== 'original_request' &&
      raw.evidenceSource !== 'client_reply'
    ) {
      return {
        ok: false,
        error: `Finding "${raw.id}" has an invalid evidenceSource.`,
      };
    }
    evidenceSource = raw.evidenceSource;
  }

  let decisionAuthority: DecisionAuthority | undefined;
  if (raw.decisionAuthority !== undefined && raw.decisionAuthority !== null) {
    if (
      typeof raw.decisionAuthority !== 'string' ||
      !VALID_DECISION_AUTHORITIES.has(raw.decisionAuthority as DecisionAuthority)
    ) {
      return {
        ok: false,
        error: `Finding "${raw.id}" has an invalid decisionAuthority.`,
      };
    }
    decisionAuthority = raw.decisionAuthority as DecisionAuthority;
  }

  let evidenceOffset: EvidenceSpan | undefined;
  if (raw.evidenceOffset !== undefined && raw.evidenceOffset !== null) {
    const validatedSpan = validateEvidenceSpan(raw.evidenceOffset, sourceText);
    if (!validatedSpan) {
      if (strictApiMode) {
        return {
          ok: false,
          error: `Finding "${raw.id}" returned invalid or mismatched evidence offsets.`,
        };
      }
    } else {
      evidenceOffset = validatedSpan;
    }
  }

  const evidenceQuote = evidenceQuoteRes.value;
  if (evidenceQuote && evidenceOffset) {
    if (evidenceQuote.trim() !== evidenceOffset.quote.trim()) {
      if (strictApiMode) {
        return {
          ok: false,
          error: `Finding "${raw.id}" evidenceQuote does not match evidenceOffset.quote.`,
        };
      }
      evidenceOffset = undefined;
    }
  }

  let clientReplyEvidence: ClientReplyEvidence | undefined;
  if (raw.clientReplyEvidence !== undefined && raw.clientReplyEvidence !== null) {
    const validatedReplyEv = validateClientReplyEvidence(raw.clientReplyEvidence);
    if (!validatedReplyEv) {
      if (strictApiMode) {
        return {
          ok: false,
          error: `Finding "${raw.id}" returned malformed clientReplyEvidence.`,
        };
      }
    } else {
      clientReplyEvidence = validatedReplyEv;
    }
  }

  const hasValidOriginalEvidence =
    raw.sourceKind !== 'local_heuristic' &&
    Boolean(evidenceQuote) &&
    Boolean(evidenceOffset);

  const hasValidReplyEvidence =
    decisionAuthority === 'client_confirmed' && Boolean(clientReplyEvidence);

  let status = raw.status as RequirementStatus;
  let originalStatus = raw.originalStatus as RequirementStatus;
  let explanation = raw.explanation;

  if (
    strictApiMode &&
    status === 'confirmed' &&
    !hasValidOriginalEvidence &&
    !hasValidReplyEvidence
  ) {
    return {
      ok: false,
      error: `Finding "${raw.id}" was marked confirmed without valid verbatim evidence.`,
    };
  }

  if (originalStatus === 'confirmed' && !hasValidOriginalEvidence) {
    originalStatus = 'unclear';
  }
  if (
    status === 'confirmed' &&
    !hasValidOriginalEvidence &&
    !hasValidReplyEvidence
  ) {
    status = 'unclear';
    const note =
      'Downgraded during validation: missing or invalid verbatim evidence.';
    if (!explanation.includes(note)) {
      explanation = explanation ? `${explanation} ${note}` : note;
    }
  }

  return {
    ok: true,
    data: {
      id: raw.id,
      category: raw.category as FindingCategory,
      statement: raw.statement,
      originalStatus,
      status,
      explanation,
      evidenceQuote,
      evidenceOffset,
      evidenceSource,
      clientReplyEvidence,
      decisionAuthority,
      relatedQuestion: relatedQuestionRes.value,
      sourceKind: raw.sourceKind as AnalysisFinding['sourceKind'],
    },
  };
}

export function validateAnalysisFinding(
  raw: unknown,
  sourceText?: string
): AnalysisFinding | null {
  const res = validateFindingCore(raw, sourceText, false);
  return res.ok ? res.data : null;
}

export function validateVerificationTrustSummary(
  raw: unknown
): VerificationTrustSummary | null {
  if (!isPlainObject(raw)) return null;
  if (raw.source !== 'verified_backend') return null;
  if (
    !isNonNegativeInt(raw.verifiedCount) ||
    !isNonNegativeInt(raw.downgradedCount) ||
    !isNonNegativeInt(raw.droppedCount) ||
    !isNonNegativeInt(raw.requiresReviewCount)
  ) {
    return null;
  }

  return {
    source: 'verified_backend',
    verifiedCount: raw.verifiedCount,
    downgradedCount: raw.downgradedCount,
    droppedCount: raw.droppedCount,
    requiresReviewCount: raw.requiresReviewCount,
  };
}

export function validateVagueTermFinding(
  raw: unknown,
  sourceText?: string
): VagueTermFinding | null {
  if (!isPlainObject(raw)) return null;
  if (
    !isNonEmptyString(raw.id) ||
    !isNonEmptyString(raw.term) ||
    !isNonEmptyString(raw.matchedText) ||
    !isNonEmptyString(raw.reason) ||
    !isNonEmptyString(raw.clarificationQuestion)
  ) {
    return null;
  }
  if (!isNonNegativeInt(raw.start) || !isNonNegativeInt(raw.end)) return null;
  if (raw.end <= raw.start) return null;
  if (typeof sourceText === 'string' && raw.end > sourceText.length) {
    return null;
  }
  if (
    typeof raw.status !== 'string' ||
    !VALID_REQUIREMENT_STATUSES.has(raw.status as RequirementStatus)
  ) {
    return null;
  }

  return {
    id: raw.id,
    term: raw.term,
    matchedText: raw.matchedText,
    start: raw.start,
    end: raw.end,
    reason: raw.reason,
    clarificationQuestion: raw.clarificationQuestion,
    status: raw.status as RequirementStatus,
  };
}

export function validateMissingDecisionItem(
  raw: unknown
): MissingDecisionItem | null {
  if (!isPlainObject(raw)) return null;
  if (
    !isNonEmptyString(raw.id) ||
    !isNonEmptyString(raw.area) ||
    !isNonEmptyString(raw.reason) ||
    !isNonEmptyString(raw.clarificationQuestion)
  ) {
    return null;
  }
  if (raw.status !== 'missing' && raw.status !== 'mentioned') return null;

  const matchedExcerptRes = readOptionalString(raw.matchedExcerpt);
  if (!matchedExcerptRes.ok) return null;

  return {
    id: raw.id,
    area: raw.area,
    status: raw.status,
    reason: raw.reason,
    matchedExcerpt: matchedExcerptRes.value,
    clarificationQuestion: raw.clarificationQuestion,
  };
}

export function validateEditableBriefFields(
  raw: unknown
): EditableBriefFields | null {
  if (!isPlainObject(raw)) return null;
  for (const key of BRIEF_KEYS) {
    if (typeof raw[key] !== 'string') return null;
  }
  return {
    overview: raw.overview as string,
    deliverables: raw.deliverables as string,
    features: raw.features as string,
    constraints: raw.constraints as string,
    timeline: raw.timeline as string,
    responsibilities: raw.responsibilities as string,
    definitionOfDone: raw.definitionOfDone as string,
  };
}

export function validateDeliverablesChecklistItem(
  raw: unknown,
  requireExplicitOrigin = false
): DeliverablesChecklistItem | null {
  if (!isPlainObject(raw)) return null;
  if (!isNonEmptyString(raw.id)) return null;
  if (!isNonEmptyString(raw.label)) return null;
  if (typeof raw.checked !== 'boolean') return null;

  const sourceFindingIdRes = readOptionalNonEmptyString(raw.sourceFindingId);
  if (!sourceFindingIdRes.ok) return null;

  let origin: DeliverablesChecklistItem['origin'];
  if (raw.origin === undefined || raw.origin === null) {
    if (requireExplicitOrigin) return null;
    origin = sourceFindingIdRes.value ? 'confirmed_scope' : 'user_created';
  } else if (
    raw.origin === 'confirmed_scope' ||
    raw.origin === 'user_created'
  ) {
    origin = raw.origin;
  } else {
    return null;
  }

  return {
    id: raw.id,
    label: raw.label,
    checked: raw.checked,
    origin,
    sourceFindingId: sourceFindingIdRes.value,
  };
}

export function validateClarificationResolutionEvent(
  raw: unknown,
  strictEnums = false
): ClarificationResolutionEvent | null {
  if (!isPlainObject(raw)) return null;
  if (!isNonEmptyString(raw.id)) return null;
  if (!isNonEmptyString(raw.timestamp)) return null;
  if (
    typeof raw.action !== 'string' ||
    !VALID_CLARIFICATION_ACTIONS.has(
      raw.action as ClarificationResolutionEvent['action']
    )
  ) {
    return null;
  }
  const status = strictEnums
    ? typeof raw.status === 'string' &&
      VALID_CLARIFICATION_STATUSES.has(
        raw.status as ClarificationResolutionStatus
      )
      ? (raw.status as ClarificationResolutionStatus)
      : null
    : normaliseClarificationStatus(raw.status);
  if (!status) return null;
  if (typeof raw.note !== 'string') return null;

  let decisionAuthority: DecisionAuthority | undefined;
  if (raw.decisionAuthority !== undefined && raw.decisionAuthority !== null) {
    if (
      typeof raw.decisionAuthority !== 'string' ||
      !VALID_DECISION_AUTHORITIES.has(raw.decisionAuthority as DecisionAuthority)
    ) {
      return null;
    }
    decisionAuthority = raw.decisionAuthority as DecisionAuthority;
  }

  const clientReplyRes = readOptionalString(raw.clientReply);
  const verifiedQuoteRes = readOptionalString(raw.verifiedQuote);
  if (!clientReplyRes.ok || !verifiedQuoteRes.ok) return null;

  return {
    id: raw.id,
    timestamp: raw.timestamp,
    action: raw.action as ClarificationResolutionEvent['action'],
    status,
    decisionAuthority,
    note: raw.note,
    clientReply: clientReplyRes.value,
    verifiedQuote: verifiedQuoteRes.value,
  };
}

function validateClarificationCore(
  raw: unknown,
  strictApiMode: boolean
): ClarificationQuestion | null {
  if (!isPlainObject(raw)) return null;
  if (!isNonEmptyString(raw.id)) return null;
  if (!isNonEmptyString(raw.topic)) return null;
  if (!isNonEmptyString(raw.question)) return null;
  if (!isNonEmptyString(raw.reason)) return null;
  if (
    typeof raw.priority !== 'string' ||
    !VALID_PRIORITIES.has(raw.priority as ClarificationQuestion['priority'])
  ) {
    return null;
  }

  const status = strictApiMode
    ? typeof raw.resolutionStatus === 'string' &&
      VALID_CLARIFICATION_STATUSES.has(
        raw.resolutionStatus as ClarificationResolutionStatus
      )
      ? (raw.resolutionStatus as ClarificationResolutionStatus)
      : null
    : normaliseClarificationStatus(raw.resolutionStatus);
  if (!status) return null;

  let humanReviewed: boolean;
  if (raw.humanReviewed === undefined || raw.humanReviewed === null) {
    if (strictApiMode) return null;
    humanReviewed = false;
  } else if (typeof raw.humanReviewed === 'boolean') {
    humanReviewed = raw.humanReviewed;
  } else {
    return null;
  }

  const relatedFindingIdRes = readOptionalNonEmptyString(raw.relatedFindingId);
  const relatedQuoteRes = readOptionalString(raw.relatedQuote);
  const clientReplyRes = readOptionalString(raw.clientReply);
  const proposedResolutionNoteRes = readOptionalString(
    raw.proposedResolutionNote
  );
  if (
    !relatedFindingIdRes.ok ||
    !relatedQuoteRes.ok ||
    !clientReplyRes.ok ||
    !proposedResolutionNoteRes.ok
  ) {
    return null;
  }

  let decisionAuthority: DecisionAuthority | undefined;
  if (raw.decisionAuthority !== undefined && raw.decisionAuthority !== null) {
    if (
      typeof raw.decisionAuthority !== 'string' ||
      !VALID_DECISION_AUTHORITIES.has(raw.decisionAuthority as DecisionAuthority)
    ) {
      return null;
    }
    decisionAuthority = raw.decisionAuthority as DecisionAuthority;
  }

  let resolutionHistory: ClarificationResolutionEvent[] = [];
  if (raw.resolutionHistory !== undefined && raw.resolutionHistory !== null) {
    if (!Array.isArray(raw.resolutionHistory)) {
      return null;
    }
    for (const rawEv of raw.resolutionHistory) {
      const ev = validateClarificationResolutionEvent(rawEv, strictApiMode);
      if (!ev) {
        if (strictApiMode) return null;
      } else {
        resolutionHistory.push(ev);
      }
    }
  } else if (strictApiMode) {
    return null;
  }

  return {
    id: raw.id,
    topic: raw.topic,
    question: raw.question,
    reason: raw.reason,
    relatedFindingId: relatedFindingIdRes.value,
    relatedQuote: relatedQuoteRes.value,
    priority: raw.priority as ClarificationQuestion['priority'],
    resolutionStatus: status,
    clientReply: clientReplyRes.value,
    proposedResolutionNote: proposedResolutionNoteRes.value,
    decisionAuthority,
    humanReviewed,
    resolutionHistory,
  };
}

export function validateClarificationQuestion(
  raw: unknown
): ClarificationQuestion | null {
  return validateClarificationCore(raw, false);
}

/**
 * Storage-recovery validator for persisted BackendAnalyzeResponse snapshots.
 * Preserves valid siblings while stripping malformed individual items.
 */
export function validateBackendAnalyzeResponse(
  raw: unknown,
  sourceText?: string
): BackendAnalyzeResponse | null {
  if (!isPlainObject(raw)) return null;
  if (
    typeof raw.analysisMode !== 'string' ||
    !VALID_ANALYSIS_MODES.has(raw.analysisMode as BackendAnalysisMode)
  ) {
    return null;
  }

  let fallbackReason: string | null = null;
  if (raw.fallbackReason !== undefined && raw.fallbackReason !== null) {
    if (typeof raw.fallbackReason !== 'string') return null;
    fallbackReason = raw.fallbackReason;
  }

  if (!isValidProjectType(raw.projectType)) return null;
  const inferredProjectType = isValidProjectType(raw.inferredProjectType)
    ? raw.inferredProjectType
    : raw.projectType;

  if (
    !Array.isArray(raw.findings) ||
    !Array.isArray(raw.vagueTerms) ||
    !Array.isArray(raw.missingDecisions) ||
    !Array.isArray(raw.checklist) ||
    !Array.isArray(raw.clarifications)
  ) {
    return null;
  }

  const briefFields = validateEditableBriefFields(raw.briefFields);
  if (!briefFields) return null;

  let trustSummary: VerificationTrustSummary | null = null;
  if (raw.trustSummary !== undefined && raw.trustSummary !== null) {
    trustSummary = validateVerificationTrustSummary(raw.trustSummary);
    if (!trustSummary) return null;
  }

  const findings = raw.findings
    .map((item) => validateAnalysisFinding(item, sourceText))
    .filter((item): item is AnalysisFinding => item !== null);
  if (raw.findings.length > 0 && findings.length === 0) return null;

  const vagueTerms = raw.vagueTerms
    .map((item) => validateVagueTermFinding(item, sourceText))
    .filter((item): item is VagueTermFinding => item !== null);
  if (raw.vagueTerms.length > 0 && vagueTerms.length === 0) return null;

  const missingDecisions = raw.missingDecisions
    .map(validateMissingDecisionItem)
    .filter((item): item is MissingDecisionItem => item !== null);
  if (raw.missingDecisions.length > 0 && missingDecisions.length === 0) {
    return null;
  }

  const checklist = raw.checklist
    .map((item) => validateDeliverablesChecklistItem(item, false))
    .filter((item): item is DeliverablesChecklistItem => item !== null);
  if (raw.checklist.length > 0 && checklist.length === 0) return null;

  const clarifications = raw.clarifications
    .map(validateClarificationQuestion)
    .filter((item): item is ClarificationQuestion => item !== null);
  if (raw.clarifications.length > 0 && clarifications.length === 0) return null;

  return {
    analysisMode: raw.analysisMode as BackendAnalysisMode,
    fallbackReason,
    projectType: raw.projectType,
    inferredProjectType,
    findings,
    trustSummary,
    vagueTerms,
    missingDecisions,
    briefFields,
    checklist,
    clarifications,
  };
}

/**
 * Strict API-boundary validator for POST /analyze and POST /analyze/stream.
 * Rejects any malformed nested item, invalid offset, invalid enum, or unverified confirmed item.
 */
export function validateApiAnalyzeResponse(
  raw: unknown,
  sourceText?: string
): { ok: true; data: BackendAnalyzeResponse } | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return {
      ok: false,
      error: 'Backend /analyze response must be a JSON object.',
    };
  }
  if (
    typeof raw.analysisMode !== 'string' ||
    !VALID_ANALYSIS_MODES.has(raw.analysisMode as BackendAnalysisMode)
  ) {
    return {
      ok: false,
      error: 'Backend /analyze response had an invalid analysisMode.',
    };
  }

  let fallbackReason: string | null = null;
  if (raw.fallbackReason !== undefined && raw.fallbackReason !== null) {
    if (typeof raw.fallbackReason !== 'string') {
      return {
        ok: false,
        error: 'Backend /analyze response had a non-string fallbackReason.',
      };
    }
    fallbackReason = raw.fallbackReason;
  }

  if (!isValidProjectType(raw.projectType)) {
    return {
      ok: false,
      error: 'Backend /analyze response had an invalid projectType.',
    };
  }
  if (!isValidProjectType(raw.inferredProjectType)) {
    return {
      ok: false,
      error: 'Backend /analyze response had an invalid inferredProjectType.',
    };
  }

  let trustSummary: VerificationTrustSummary | null = null;
  if (raw.trustSummary !== undefined && raw.trustSummary !== null) {
    trustSummary = validateVerificationTrustSummary(raw.trustSummary);
    if (!trustSummary) {
      return {
        ok: false,
        error: 'Backend /analyze response returned malformed trustSummary counts.',
      };
    }
  }

  if (!Array.isArray(raw.findings)) {
    return {
      ok: false,
      error: 'Backend /analyze response is missing a findings array.',
    };
  }
  const findings: AnalysisFinding[] = [];
  for (let i = 0; i < raw.findings.length; i += 1) {
    const res = validateFindingCore(raw.findings[i], sourceText, true);
    if (!res.ok) {
      return { ok: false, error: `findings[${i}]: ${res.error}` };
    }
    findings.push(res.data);
  }

  if (!Array.isArray(raw.vagueTerms)) {
    return {
      ok: false,
      error: 'Backend /analyze response is missing a vagueTerms array.',
    };
  }
  const vagueTerms: VagueTermFinding[] = [];
  for (let i = 0; i < raw.vagueTerms.length; i += 1) {
    const vt = validateVagueTermFinding(raw.vagueTerms[i], sourceText);
    if (!vt) {
      return {
        ok: false,
        error: `Backend /analyze response contained a malformed vagueTerms[${i}] item.`,
      };
    }
    vagueTerms.push(vt);
  }

  if (!Array.isArray(raw.missingDecisions)) {
    return {
      ok: false,
      error: 'Backend /analyze response is missing a missingDecisions array.',
    };
  }
  const missingDecisions: MissingDecisionItem[] = [];
  for (let i = 0; i < raw.missingDecisions.length; i += 1) {
    const md = validateMissingDecisionItem(raw.missingDecisions[i]);
    if (!md) {
      return {
        ok: false,
        error: `Backend /analyze response contained a malformed missingDecisions[${i}] item.`,
      };
    }
    missingDecisions.push(md);
  }

  const briefFields = validateEditableBriefFields(raw.briefFields);
  if (!briefFields) {
    return {
      ok: false,
      error: 'Backend /analyze response returned malformed briefFields.',
    };
  }

  if (!Array.isArray(raw.checklist)) {
    return {
      ok: false,
      error: 'Backend /analyze response is missing a checklist array.',
    };
  }
  const checklist: DeliverablesChecklistItem[] = [];
  for (let i = 0; i < raw.checklist.length; i += 1) {
    const chk = validateDeliverablesChecklistItem(raw.checklist[i], true);
    if (!chk) {
      return {
        ok: false,
        error: `Backend /analyze response contained a malformed checklist[${i}] item.`,
      };
    }
    checklist.push(chk);
  }

  if (!Array.isArray(raw.clarifications)) {
    return {
      ok: false,
      error: 'Backend /analyze response is missing a clarifications array.',
    };
  }
  const clarifications: ClarificationQuestion[] = [];
  for (let i = 0; i < raw.clarifications.length; i += 1) {
    const cl = validateClarificationCore(raw.clarifications[i], true);
    if (!cl) {
      return {
        ok: false,
        error: `Backend /analyze response contained a malformed clarifications[${i}] item.`,
      };
    }
    clarifications.push(cl);
  }

  return {
    ok: true,
    data: {
      analysisMode: raw.analysisMode as BackendAnalysisMode,
      fallbackReason,
      projectType: raw.projectType,
      inferredProjectType: raw.inferredProjectType,
      findings,
      trustSummary,
      vagueTerms,
      missingDecisions,
      briefFields,
      checklist,
      clarifications,
    },
  };
}

export function validateLocalAnalysisSession(
  raw: unknown
): LocalAnalysisSession | null {
  if (!isPlainObject(raw)) return null;
  if (!isNonEmptyString(raw.id)) return null;
  if (!isNonEmptyString(raw.title)) return null;
  if (!isValidProjectType(raw.projectType)) return null;
  if (typeof raw.requestText !== 'string' || !raw.requestText.trim()) return null;
  if (
    !isNonNegativeInt(raw.characterCount) ||
    !isNonNegativeInt(raw.wordCount)
  ) {
    return null;
  }
  if (!isNonEmptyString(raw.createdAt)) return null;

  let updatedAt: string;
  if (raw.updatedAt === undefined || raw.updatedAt === null) {
    updatedAt = raw.createdAt;
  } else if (isNonEmptyString(raw.updatedAt)) {
    updatedAt = raw.updatedAt;
  } else {
    return null;
  }

  if (
    typeof raw.status !== 'string' ||
    !VALID_SESSION_STATUSES.has(raw.status as SessionStatus)
  ) {
    return null;
  }

  let source: LocalAnalysisSession['source'];
  if (raw.source === undefined || raw.source === null) {
    source = 'user';
  } else if (raw.source === 'user' || raw.source === 'sample') {
    source = raw.source;
  } else {
    return null;
  }

  let status = raw.status as SessionStatus;
  let analysis: BackendAnalyzeResponse | undefined;
  if (raw.analysis !== undefined && raw.analysis !== null) {
    const validatedAnalysis = validateBackendAnalyzeResponse(
      raw.analysis,
      raw.requestText
    );
    if (validatedAnalysis) {
      analysis = validatedAnalysis;
    } else if (status === 'analysed_backend' || status === 'rules_fallback') {
      status = 'awaiting_backend';
    }
  } else if (status === 'analysed_backend' || status === 'rules_fallback') {
    status = 'awaiting_backend';
  }

  return {
    id: raw.id,
    title: raw.title,
    projectType: raw.projectType,
    requestText: raw.requestText,
    characterCount: raw.characterCount,
    wordCount: raw.wordCount,
    createdAt: raw.createdAt,
    updatedAt,
    status,
    source,
    ...(analysis ? { analysis } : {}),
  };
}

export function validateScopeComparisonEntry(
  raw: unknown
): ScopeComparisonEntry | null {
  if (!isPlainObject(raw)) return null;
  if (!isNonEmptyString(raw.id)) return null;
  if (
    typeof raw.kind !== 'string' ||
    !VALID_SCOPE_KINDS.has(raw.kind as ScopeChangeKind)
  ) {
    return null;
  }
  if (!isNonEmptyString(raw.area)) return null;
  if (typeof raw.potentialImpact !== 'string') return null;
  if (typeof raw.evidenceNote !== 'string') return null;
  if (
    typeof raw.reviewState !== 'string' ||
    !VALID_REVIEW_STATES.has(raw.reviewState as ReviewDecisionState)
  ) {
    return null;
  }

  let targetBriefSection: BriefSectionKey | undefined;
  if (raw.targetBriefSection !== undefined && raw.targetBriefSection !== null) {
    if (
      typeof raw.targetBriefSection !== 'string' ||
      !VALID_BRIEF_SECTIONS.has(raw.targetBriefSection as BriefSectionKey)
    ) {
      return null;
    }
    targetBriefSection = raw.targetBriefSection as BriefSectionKey;
  }

  const beforeTextRes = readOptionalString(raw.beforeText);
  const afterTextRes = readOptionalString(raw.afterText);
  if (!beforeTextRes.ok || !afterTextRes.ok) return null;

  let approvalStage: ApprovalStage | undefined;
  if (raw.approvalStage !== undefined && raw.approvalStage !== null) {
    if (
      typeof raw.approvalStage !== 'string' ||
      !VALID_APPROVAL_STAGES.has(raw.approvalStage as ApprovalStage)
    ) {
      return null;
    }
    approvalStage = raw.approvalStage as ApprovalStage;
  }

  let appliedToBaseline: boolean | undefined;
  if (raw.appliedToBaseline !== undefined && raw.appliedToBaseline !== null) {
    if (typeof raw.appliedToBaseline !== 'boolean') return null;
    appliedToBaseline = raw.appliedToBaseline;
  }

  return {
    id: raw.id,
    kind: raw.kind as ScopeChangeKind,
    area: raw.area,
    targetBriefSection,
    beforeText: beforeTextRes.value,
    afterText: afterTextRes.value,
    potentialImpact: raw.potentialImpact,
    evidenceNote: raw.evidenceNote,
    reviewState: raw.reviewState as ReviewDecisionState,
    approvalStage,
    appliedToBaseline,
  };
}

export function validateScopeImpactSummary(
  raw: unknown
): ScopeImpactSummary | null {
  if (!isPlainObject(raw)) return null;
  if (
    !isNonNegativeInt(raw.addedCount) ||
    !isNonNegativeInt(raw.removedCount) ||
    !isNonNegativeInt(raw.modifiedCount)
  ) {
    return null;
  }
  if (!Array.isArray(raw.affectedSections)) return null;
  const affectedSections: BriefSectionKey[] = [];
  for (const sec of raw.affectedSections) {
    if (
      typeof sec !== 'string' ||
      !VALID_BRIEF_SECTIONS.has(sec as BriefSectionKey)
    ) {
      return null;
    }
    affectedSections.push(sec as BriefSectionKey);
  }
  if (
    typeof raw.overallRiskLevel !== 'string' ||
    !VALID_RISK_LEVELS.has(
      raw.overallRiskLevel as ScopeImpactSummary['overallRiskLevel']
    )
  ) {
    return null;
  }
  if (!isNonEmptyString(raw.summaryText)) return null;

  return {
    addedCount: raw.addedCount,
    removedCount: raw.removedCount,
    modifiedCount: raw.modifiedCount,
    affectedSections,
    overallRiskLevel:
      raw.overallRiskLevel as ScopeImpactSummary['overallRiskLevel'],
    summaryText: raw.summaryText,
  };
}

export function validateApiScopeCompareResponse(
  raw: unknown
): { ok: true; data: BackendScopeCompareResponse } | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return {
      ok: false,
      error: 'Backend /scope/compare response must be a JSON object.',
    };
  }
  if (
    typeof raw.analysisMode !== 'string' ||
    !VALID_ANALYSIS_MODES.has(raw.analysisMode as BackendAnalysisMode)
  ) {
    return {
      ok: false,
      error: 'Backend /scope/compare response had an invalid analysisMode.',
    };
  }

  let fallbackReason: string | null = null;
  if (raw.fallbackReason !== undefined && raw.fallbackReason !== null) {
    if (typeof raw.fallbackReason !== 'string') {
      return {
        ok: false,
        error: 'Backend /scope/compare response had a non-string fallbackReason.',
      };
    }
    fallbackReason = raw.fallbackReason;
  }

  if (raw.humanApprovalRequired !== true) {
    return {
      ok: false,
      error:
        'Backend /scope/compare response violated humanApprovalRequired=true.',
    };
  }

  if (!Array.isArray(raw.entries)) {
    return {
      ok: false,
      error: 'Backend /scope/compare response is missing an entries array.',
    };
  }
  const entries: ScopeComparisonEntry[] = [];
  for (let i = 0; i < raw.entries.length; i += 1) {
    const entry = validateScopeComparisonEntry(raw.entries[i]);
    if (!entry) {
      return {
        ok: false,
        error: `Backend /scope/compare returned a malformed entries[${i}] item.`,
      };
    }
    if (!isNonEmptyString(entry.potentialImpact)) {
      return {
        ok: false,
        error: `Backend /scope/compare entries[${i}] is missing potentialImpact.`,
      };
    }
    if (entry.reviewState !== 'proposed') {
      return {
        ok: false,
        error: `Backend /scope/compare entries[${i}] attempted non-proposed reviewState "${entry.reviewState}".`,
      };
    }
    entries.push(entry);
  }

  if (!Array.isArray(raw.unchangedAreas)) {
    return {
      ok: false,
      error: 'Backend /scope/compare response is missing unchangedAreas.',
    };
  }
  const unchangedAreas: string[] = [];
  for (let i = 0; i < raw.unchangedAreas.length; i += 1) {
    if (typeof raw.unchangedAreas[i] !== 'string') {
      return {
        ok: false,
        error: `Backend /scope/compare unchangedAreas[${i}] must be a string.`,
      };
    }
    unchangedAreas.push(raw.unchangedAreas[i] as string);
  }

  const impactSummary = validateScopeImpactSummary(raw.impactSummary);
  if (!impactSummary) {
    return {
      ok: false,
      error: 'Backend /scope/compare response returned a malformed impactSummary.',
    };
  }

  return {
    ok: true,
    data: {
      analysisMode: raw.analysisMode as BackendAnalysisMode,
      fallbackReason,
      entries,
      unchangedAreas,
      impactSummary,
      humanApprovalRequired: true,
    },
  };
}

export function validateApiClarifyEvaluateResponse(
  raw: unknown,
  replyText?: string
): { ok: true; data: BackendClarifyEvaluateResponse } | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return {
      ok: false,
      error: 'Backend /clarify/evaluate response must be a JSON object.',
    };
  }
  if (!isNonEmptyString(raw.questionId)) {
    return {
      ok: false,
      error: 'Backend /clarify/evaluate response is missing questionId.',
    };
  }
  if (
    raw.suggestedStatus !== 'answer_received_unresolved' &&
    raw.suggestedStatus !== 'needs_clarification' &&
    raw.suggestedStatus !== 'decision_confirmed'
  ) {
    return {
      ok: false,
      error: 'Backend /clarify/evaluate response had an invalid suggestedStatus.',
    };
  }
  if (!isNonEmptyString(raw.explanation)) {
    return {
      ok: false,
      error: 'Backend /clarify/evaluate response is missing explanation.',
    };
  }
  if (
    typeof raw.evaluationMode !== 'string' ||
    !VALID_ANALYSIS_MODES.has(raw.evaluationMode as BackendAnalysisMode)
  ) {
    return {
      ok: false,
      error: 'Backend /clarify/evaluate response had an invalid evaluationMode.',
    };
  }
  if (raw.humanApprovalRequired !== true) {
    return {
      ok: false,
      error:
        'Backend /clarify/evaluate response violated humanApprovalRequired=true.',
    };
  }

  let followUpQuestion: string | null = null;
  if (raw.followUpQuestion !== undefined && raw.followUpQuestion !== null) {
    if (typeof raw.followUpQuestion !== 'string') {
      return {
        ok: false,
        error: 'Backend /clarify/evaluate followUpQuestion must be a string.',
      };
    }
    followUpQuestion = raw.followUpQuestion;
  }

  let extractedEvidenceQuote: string | null = null;
  if (
    raw.extractedEvidenceQuote !== undefined &&
    raw.extractedEvidenceQuote !== null
  ) {
    if (typeof raw.extractedEvidenceQuote !== 'string') {
      return {
        ok: false,
        error:
          'Backend /clarify/evaluate extractedEvidenceQuote must be a string.',
      };
    }
    extractedEvidenceQuote = raw.extractedEvidenceQuote.trim()
      ? raw.extractedEvidenceQuote
      : null;
  }

  let evidenceOffset: EvidenceSpan | null = null;
  if (raw.evidenceOffset !== undefined && raw.evidenceOffset !== null) {
    evidenceOffset = validateEvidenceSpan(raw.evidenceOffset, replyText);
    if (!evidenceOffset) {
      return {
        ok: false,
        error:
          'Backend /clarify/evaluate returned invalid or mismatched evidenceOffset.',
      };
    }
  }

  if (
    extractedEvidenceQuote &&
    evidenceOffset &&
    extractedEvidenceQuote.trim() !== evidenceOffset.quote.trim()
  ) {
    return {
      ok: false,
      error:
        'Backend /clarify/evaluate extractedEvidenceQuote did not match evidenceOffset.quote.',
    };
  }

  let suggestedStatus: BackendClarifyEvaluateResponse['suggestedStatus'] =
    raw.suggestedStatus;
  let explanation = raw.explanation;
  if (
    suggestedStatus === 'decision_confirmed' &&
    (!extractedEvidenceQuote || !evidenceOffset)
  ) {
    suggestedStatus = 'needs_clarification';
    explanation = `${explanation} Downgraded on client: missing verified verbatim reply evidence.`;
  }

  return {
    ok: true,
    data: {
      questionId: raw.questionId,
      suggestedStatus,
      explanation,
      followUpQuestion,
      extractedEvidenceQuote,
      evidenceOffset,
      evaluationMode: raw.evaluationMode as BackendAnalysisMode,
      humanApprovalRequired: true,
    },
  };
}

export function validateApiHealthResponse(raw: unknown):
  | {
      ok: true;
      data: {
        status: string;
        service: string;
        version: string;
        geminiConfigured: boolean;
        mode: string;
      };
    }
  | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, error: 'Backend /health response must be a JSON object.' };
  }
  if (
    !isNonEmptyString(raw.status) ||
    !isNonEmptyString(raw.service) ||
    !isNonEmptyString(raw.version) ||
    typeof raw.geminiConfigured !== 'boolean' ||
    !isNonEmptyString(raw.mode)
  ) {
    return {
      ok: false,
      error: 'Backend /health response is missing required readiness fields.',
    };
  }
  return {
    ok: true,
    data: {
      status: raw.status,
      service: raw.service,
      version: raw.version,
      geminiConfigured: raw.geminiConfigured,
      mode: raw.mode,
    },
  };
}

export function validateScopeChangeHistoryEvent(
  raw: unknown
): ScopeChangeHistoryEvent | null {
  if (!isPlainObject(raw)) return null;
  if (
    !isNonEmptyString(raw.id) ||
    !isNonEmptyString(raw.timestamp) ||
    !isNonEmptyString(raw.entryId) ||
    !isNonEmptyString(raw.area) ||
    typeof raw.note !== 'string'
  ) {
    return null;
  }
  if (
    typeof raw.reviewState !== 'string' ||
    !VALID_REVIEW_STATES.has(raw.reviewState as ReviewDecisionState)
  ) {
    return null;
  }
  if (
    typeof raw.approvalStage !== 'string' ||
    !VALID_APPROVAL_STAGES.has(raw.approvalStage as ApprovalStage)
  ) {
    return null;
  }
  if (typeof raw.baselineUpdated !== 'boolean') return null;

  return {
    id: raw.id,
    timestamp: raw.timestamp,
    entryId: raw.entryId,
    area: raw.area,
    reviewState: raw.reviewState as ReviewDecisionState,
    approvalStage: raw.approvalStage as ApprovalStage,
    baselineUpdated: raw.baselineUpdated,
    note: raw.note,
  };
}

export function validateChangeRequestHistoryEvent(
  raw: unknown
): ChangeRequestHistoryEvent | null {
  if (!isPlainObject(raw)) return null;
  if (
    !isNonEmptyString(raw.id) ||
    !isNonEmptyString(raw.timestamp) ||
    !isNonEmptyString(raw.action)
  ) {
    return null;
  }
  const noteRes = readOptionalString(raw.note);
  if (!noteRes.ok) return null;

  return {
    id: raw.id,
    timestamp: raw.timestamp,
    action: raw.action,
    note: noteRes.value,
  };
}

export function validateChangeRequestRecord(
  raw: unknown
): ChangeRequestRecord | null {
  if (!isPlainObject(raw)) return null;
  if (
    !isNonEmptyString(raw.id) ||
    !isNonEmptyString(raw.title) ||
    !isNonEmptyString(raw.description) ||
    typeof raw.relatedScopeItem !== 'string' ||
    typeof raw.impactSummary !== 'string' ||
    !isNonEmptyString(raw.createdAt) ||
    !isNonEmptyString(raw.updatedAt)
  ) {
    return null;
  }
  if (
    typeof raw.status !== 'string' ||
    !VALID_CHANGE_REQUEST_STATUSES.has(raw.status as ChangeRequestStatus)
  ) {
    return null;
  }
  if (!Array.isArray(raw.history)) return null;

  let targetBriefSection: BriefSectionKey | undefined;
  if (raw.targetBriefSection !== undefined && raw.targetBriefSection !== null) {
    if (
      typeof raw.targetBriefSection !== 'string' ||
      !VALID_BRIEF_SECTIONS.has(raw.targetBriefSection as BriefSectionKey)
    ) {
      return null;
    }
    targetBriefSection = raw.targetBriefSection as BriefSectionKey;
  }

  let approvalStage: ApprovalStage | undefined;
  if (raw.approvalStage !== undefined && raw.approvalStage !== null) {
    if (
      typeof raw.approvalStage !== 'string' ||
      !VALID_APPROVAL_STAGES.has(raw.approvalStage as ApprovalStage)
    ) {
      return null;
    }
    approvalStage = raw.approvalStage as ApprovalStage;
  }

  let appliedToBaseline: boolean | undefined;
  if (raw.appliedToBaseline !== undefined && raw.appliedToBaseline !== null) {
    if (typeof raw.appliedToBaseline !== 'boolean') return null;
    appliedToBaseline = raw.appliedToBaseline;
  }

  const history = raw.history
    .map(validateChangeRequestHistoryEvent)
    .filter((ev): ev is ChangeRequestHistoryEvent => ev !== null);

  return {
    id: raw.id,
    title: raw.title,
    description: raw.description,
    relatedScopeItem: raw.relatedScopeItem,
    targetBriefSection,
    impactSummary: raw.impactSummary,
    status: raw.status as ChangeRequestStatus,
    approvalStage,
    appliedToBaseline,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    history,
  };
}

export function validateTraceabilityOverride(
  raw: unknown
): TraceabilityOverride | null {
  if (!isPlainObject(raw)) return null;
  if (!isNonEmptyString(raw.findingId)) return null;
  if (
    raw.briefSection !== 'unmapped' &&
    (typeof raw.briefSection !== 'string' ||
      !VALID_BRIEF_SECTIONS.has(raw.briefSection as BriefSectionKey))
  ) {
    return null;
  }

  let deliverableId: string | null | undefined;
  if (raw.deliverableId !== undefined) {
    if (raw.deliverableId !== null && !isNonEmptyString(raw.deliverableId)) {
      return null;
    }
    deliverableId = raw.deliverableId;
  }

  let clarificationId: string | null | undefined;
  if (raw.clarificationId !== undefined) {
    if (
      raw.clarificationId !== null &&
      !isNonEmptyString(raw.clarificationId)
    ) {
      return null;
    }
    clarificationId = raw.clarificationId;
  }

  const noteRes = readOptionalString(raw.note);
  if (!noteRes.ok) return null;

  let updatedAt: string;
  if (raw.updatedAt === undefined || raw.updatedAt === null) {
    updatedAt = '';
  } else if (typeof raw.updatedAt === 'string') {
    updatedAt = raw.updatedAt;
  } else {
    return null;
  }

  return {
    findingId: raw.findingId,
    briefSection: raw.briefSection as BriefSectionKey | 'unmapped',
    deliverableId,
    clarificationId,
    note: noteRes.value,
    updatedAt,
  };
}