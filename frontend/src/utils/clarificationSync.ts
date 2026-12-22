import type {
  AnalysisFinding,
  ClarificationQuestion,
  ClarificationResolutionEvent,
  ClarificationResolutionStatus,
  DecisionAuthority,
  DeliverablesChecklistItem,
  EditableBriefFields,
} from '../types';
import {
  buildDeliverablesChecklist,
  reconcileBriefWithFindings,
} from './briefBuilder';
import { createLocalId } from './id';
import { detectVagueTerms, findVerbatimOffset } from './textAnalysis';

const REPLY_HEDGE_PATTERN =
  /\b(maybe|probably|not sure|unsure|flexible|eventually|might|later|tbd|if possible|hopefully|i think|we'll see|decide later|around)\b/i;

const PURE_ACK_PATTERN =
  /^(ok|okay|yes|no|sure|thanks|thank you|noted|got it|will do|sounds good|confirmed)[.! ]*$/i;

const CONFIRMATION_SUFFIX_RE =
  /\s*Confirmed via verified client reply \([^)]+\)\./g;

export interface ApplyClarificationDecisionParams {
  questions: readonly ClarificationQuestion[];
  findings: readonly AnalysisFinding[];
  currentBrief: EditableBriefFields;
  currentChecklist: readonly DeliverablesChecklistItem[];
  questionId: string;
  clientReply: string;
  selectedStatus: ClarificationResolutionStatus;
  decisionAuthority: DecisionAuthority;
  evaluationNote: string;
  aiSuggestedStatus?: ClarificationResolutionStatus;
  verifiedQuoteCandidate?: string | null;
  includeQuotesInBrief?: boolean;
  timestamp?: string;
}

export interface ClarificationSyncResult {
  questions: ClarificationQuestion[];
  findings: AnalysisFinding[];
  briefFields: EditableBriefFields;
  checklist: DeliverablesChecklistItem[];
  findingUpdated: boolean;
  notice: string;
}

/**
 * Checks whether the supplied client reply and candidate verbatim quote
 * are concrete enough to resolve an open clarification.
 */
export function checkReplySufficiency(
  clientReply: string,
  verifiedQuote: string
): { sufficient: true } | { sufficient: false; reason: string } {
  const trimmedReply = clientReply.trim();
  const trimmedQuote = verifiedQuote.trim();

  if (trimmedReply.length < 10 || PURE_ACK_PATTERN.test(trimmedReply)) {
    return {
      sufficient: false,
      reason:
        'Client reply is too brief or incomplete to confirm a requirement.',
    };
  }

  const wordMatches = trimmedQuote.match(/[a-zA-Z0-9]{2,}/g) ?? [];
  if (trimmedQuote.length < 8 || wordMatches.length < 2) {
    return {
      sufficient: false,
      reason:
        'Verified reply quotation is too short to serve as confirmed scope evidence.',
    };
  }

  const vagueInQuote = detectVagueTerms(trimmedQuote);
  if (vagueInQuote.length > 0) {
    const terms = vagueInQuote.map((v) => `“${v.term}”`).join(', ');
    return {
      sufficient: false,
      reason: `Reply quotation still contains vague wording (${terms}) and needs further clarification.`,
    };
  }

  if (REPLY_HEDGE_PATTERN.test(trimmedQuote)) {
    return {
      sufficient: false,
      reason:
        'Reply quotation contains tentative or inconclusive phrasing rather than a concrete decision.',
    };
  }

  // Also reject when the full reply only hedges (even if a tiny fragment had no hedge word)
  if (
    trimmedReply.length <= 120 &&
    (REPLY_HEDGE_PATTERN.test(trimmedReply) || detectVagueTerms(trimmedReply).length > 0)
  ) {
    return {
      sufficient: false,
      reason:
        'Client reply remains tentative or ambiguous and cannot confirm project scope yet.',
    };
  }

  return { sufficient: true };
}

function stripConfirmationSuffix(explanation: string): string {
  return explanation.replace(CONFIRMATION_SUFFIX_RE, '').trim();
}

/**
 * Applies a human decision to a clarification question and synchronises the
 * linked requirement, brief, and checklist.
 *
 * Strictly enforces:
 * - Original-request quotes NEVER substitute for missing/unverified client-reply evidence.
 * - Internal team decisions NEVER promote unconfirmed scope to client-confirmed.
 * - Reopening or moving back to open status cleanly reverts reply-based confirmations.
 */
export function applyClarificationDecision(
  params: ApplyClarificationDecisionParams
): ClarificationSyncResult {
  const now = params.timestamp ?? new Date().toISOString();
  const targetQuestion = params.questions.find((q) => q.id === params.questionId);
  if (!targetQuestion) {
    return {
      questions: [...params.questions],
      findings: [...params.findings],
      briefFields: params.currentBrief,
      checklist: [...params.currentChecklist],
      findingUpdated: false,
      notice: 'Clarification question could not be found.',
    };
  }

  const trimmedReply = params.clientReply.trim();
  const candidateQuote = params.verifiedQuoteCandidate?.trim() || '';
  const replyOffset =
    trimmedReply && candidateQuote
      ? findVerbatimOffset(params.clientReply, candidateQuote)
      : undefined;

  const linkedFinding = targetQuestion.relatedFindingId
    ? params.findings.find((f) => f.id === targetQuestion.relatedFindingId)
    : undefined;

  let finalQuestionStatus: ClarificationResolutionStatus = params.selectedStatus;
  let notice = `Saved status “${params.selectedStatus.replace(/_/g, ' ')}” for “${targetQuestion.topic}”.`;
  let updatedFindings = [...params.findings];
  let findingUpdated = false;

  const rejectedAiSuggestion =
    params.aiSuggestedStatus !== undefined &&
    params.aiSuggestedStatus !== params.selectedStatus;

  if (params.selectedStatus === 'decision_confirmed') {
    if (params.decisionAuthority !== 'client_confirmed') {
      finalQuestionStatus = 'needs_clarification';
      notice =
        'Internal team decision recorded. Actual client confirmation is required before promoting this item into confirmed project scope.';
    } else if (!trimmedReply) {
      finalQuestionStatus = 'awaiting_answer';
      notice =
        'Cannot confirm decision: no client reply text was supplied.';
    } else if (!replyOffset) {
      finalQuestionStatus = 'needs_clarification';
      notice =
        'Cannot confirm scope yet: a verbatim quotation must be verified inside the client reply itself (original request quotes cannot substitute for reply evidence).';
    } else {
      const sufficiency = checkReplySufficiency(params.clientReply, replyOffset.quote);
      if (!sufficiency.sufficient) {
        finalQuestionStatus = 'needs_clarification';
        notice = sufficiency.reason;
      } else if (linkedFinding) {
        updatedFindings = params.findings.map((finding) => {
          if (finding.id !== linkedFinding.id) return finding;

          const nextStatement =
            finding.status === 'missing'
              ? `${finding.category}: ${replyOffset.quote}`
              : finding.statement;

          const cleanBaseExplanation = stripConfirmationSuffix(finding.explanation);

          return {
            ...finding,
            statement: nextStatement,
            status: 'confirmed',
            // Preserve original evidenceQuote & evidenceOffset untouched; record reply separately
            evidenceSource: 'client_reply',
            clientReplyEvidence: {
              replyText: params.clientReply,
              quote: replyOffset.quote,
              start: replyOffset.start,
              end: replyOffset.end,
              recordedAt: now,
            },
            decisionAuthority: 'client_confirmed',
            explanation: `${cleanBaseExplanation} Confirmed via verified client reply (${now.slice(0, 10)}).`,
          };
        });
        findingUpdated = true;
        notice = `Decision confirmed with verified client-reply evidence; “${targetQuestion.topic}” and the project brief were updated.`;
      }
    }
  } else if (
    linkedFinding &&
    (linkedFinding.evidenceSource === 'client_reply' ||
      linkedFinding.decisionAuthority === 'client_confirmed') &&
    linkedFinding.status === 'confirmed'
  ) {
    updatedFindings = params.findings.map((finding) =>
      finding.id === linkedFinding.id
        ? {
            ...finding,
            status:
              finding.originalStatus === 'confirmed'
                ? 'unclear'
                : finding.originalStatus,
            evidenceSource: 'original_request',
            clientReplyEvidence: undefined,
            decisionAuthority: undefined,
            explanation: stripConfirmationSuffix(finding.explanation),
          }
        : finding
    );
    findingUpdated = true;
  }

  const historyEvent: ClarificationResolutionEvent = {
    id: createLocalId('cl_ev'),
    timestamp: now,
    action: 'decision_applied',
    status: finalQuestionStatus,
    decisionAuthority: params.decisionAuthority,
    note: rejectedAiSuggestion
      ? `User overrode AI suggestion (${params.aiSuggestedStatus}) → ${finalQuestionStatus}. ${params.evaluationNote}`
      : finalQuestionStatus !== params.selectedStatus
        ? `${params.evaluationNote} (${notice})`
        : params.evaluationNote,
    clientReply: trimmedReply || undefined,
    verifiedQuote:
      finalQuestionStatus === 'decision_confirmed' ? replyOffset?.quote : undefined,
  };

  const updatedQuestions = params.questions.map((q) => {
    if (q.id !== targetQuestion.id) return q;
    return {
      ...q,
      clientReply: trimmedReply || q.clientReply,
      resolutionStatus: finalQuestionStatus,
      proposedResolutionNote:
        finalQuestionStatus === 'decision_confirmed'
          ? params.evaluationNote
          : notice,
      decisionAuthority: params.decisionAuthority,
      humanReviewed: true,
      resolutionHistory: [historyEvent, ...(q.resolutionHistory ?? [])],
    };
  });

  const nextBrief = reconcileBriefWithFindings({
    previousFindings: params.findings,
    nextFindings: updatedFindings,
    currentBrief: params.currentBrief,
    includeQuotes: params.includeQuotesInBrief,
  });

  const nextChecklist = buildDeliverablesChecklist(
    updatedFindings,
    params.currentChecklist
  );

  return {
    questions: updatedQuestions,
    findings: updatedFindings,
    briefFields: nextBrief,
    checklist: nextChecklist,
    findingUpdated,
    notice,
  };
}

/**
 * Reopens a clarification question, clears misleading active confirmation claims,
 * and reverts any client-reply confirmation on the linked requirement.
 */
export function reopenClarificationQuestion(params: {
  questions: readonly ClarificationQuestion[];
  findings: readonly AnalysisFinding[];
  currentBrief: EditableBriefFields;
  currentChecklist: readonly DeliverablesChecklistItem[];
  questionId: string;
  reason?: string;
  includeQuotesInBrief?: boolean;
  timestamp?: string;
}): ClarificationSyncResult {
  const now = params.timestamp ?? new Date().toISOString();
  const target = params.questions.find((q) => q.id === params.questionId);
  if (!target) {
    return {
      questions: [...params.questions],
      findings: [...params.findings],
      briefFields: params.currentBrief,
      checklist: [...params.currentChecklist],
      findingUpdated: false,
      notice: 'Clarification question could not be found.',
    };
  }

  let updatedFindings = [...params.findings];
  let findingUpdated = false;

  if (target.relatedFindingId) {
    updatedFindings = params.findings.map((finding) => {
      if (finding.id !== target.relatedFindingId) return finding;
      if (
        finding.status !== finding.originalStatus ||
        finding.evidenceSource === 'client_reply' ||
        finding.clientReplyEvidence !== undefined
      ) {
        findingUpdated = true;
        return {
          ...finding,
          status:
            finding.originalStatus === 'confirmed'
              ? 'unclear'
              : finding.originalStatus,
          evidenceSource: 'original_request',
          clientReplyEvidence: undefined,
          decisionAuthority: undefined,
          explanation: stripConfirmationSuffix(finding.explanation),
        };
      }
      return finding;
    });
  }

  const reopenNote =
    params.reason?.trim() ||
    'Clarification reopened by user; previous confirmation removed from active scope.';

  const reopenEvent: ClarificationResolutionEvent = {
    id: createLocalId('cl_ev'),
    timestamp: now,
    action: 'reopened',
    status: 'needs_clarification',
    note: reopenNote,
  };

  const updatedQuestions = params.questions.map((q) =>
    q.id === target.id
      ? {
          ...q,
          resolutionStatus: 'needs_clarification' as const,
          proposedResolutionNote: reopenNote,
          decisionAuthority: undefined,
          humanReviewed: false,
          resolutionHistory: [reopenEvent, ...(q.resolutionHistory ?? [])],
        }
      : q
  );

  const nextBrief = reconcileBriefWithFindings({
    previousFindings: params.findings,
    nextFindings: updatedFindings,
    currentBrief: params.currentBrief,
    includeQuotes: params.includeQuotesInBrief,
  });

  const nextChecklist = buildDeliverablesChecklist(
    updatedFindings,
    params.currentChecklist
  );

  return {
    questions: updatedQuestions,
    findings: updatedFindings,
    briefFields: nextBrief,
    checklist: nextChecklist,
    findingUpdated,
    notice: `Reopened “${target.topic}” and updated the project brief and checklist.`,
  };
}