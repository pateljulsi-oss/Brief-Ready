import {
  CheckCircle2,
  HelpCircle,
  Loader2,
  MessageSquareWarning,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { SectionNotice } from '../../components/SectionNotice';
import { briefReadyApi } from '../../services/apiService';
import type {
  ClarificationQuestion,
  ClarificationResolutionStatus,
  DecisionAuthority,
} from '../../types';
import { safeParseJson } from '../../utils/apiResponseGuard';
import { checkReplySufficiency } from '../../utils/clarificationSync';
import { validateApiClarifyEvaluateResponse } from '../../utils/domainValidators';
import { detectVagueTerms, findVerbatimOffset } from '../../utils/textAnalysis';

interface ClientReplyResolverProps {
  questions: ClarificationQuestion[];
  lastActionNotice?: string | null;
  onApplyHumanDecision: (
    id: string,
    payload: {
      clientReply: string;
      resolutionStatus: ClarificationResolutionStatus;
      decisionAuthority: DecisionAuthority;
      proposedResolutionNote: string;
      aiSuggestedStatus?: ClarificationResolutionStatus;
      verifiedQuoteCandidate?: string | null;
    }
  ) => void;
}

type ProposedOutcome =
  | 'answer_received_unresolved'
  | 'needs_clarification'
  | 'decision_confirmed';

const DEMO_HEDGE_RE =
  /\b(maybe|probably|not sure|unsure|flexible|eventually|might|later|tbd|if possible|hopefully|i think|we'll see|decide later|around)\b/i;

const DEMO_CONCRETE_RE =
  /\b(\d{4}-\d{2}-\d{2}|\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|\$\s?\d+|£\s?\d+|€\s?\d+|\d+\s?(?:pages?|rounds?|weeks?|days?|months?|users?)|inquiry form|checkout|ios|android|we will provide|i will write|no payment|phase one)\b/i;

const DEMO_STOPWORDS = new Set([
  'what', 'which', 'when', 'where', 'with', 'that', 'this', 'from', 'your',
  'will', 'would', 'should', 'could', 'does', 'have', 'about', 'into',
  'please', 'confirm', 'clarify', 'phase', 'version', 'need', 'needs',
]);

function isDemoReplyRelevant(question: ClarificationQuestion, reply: string): boolean {
  if (DEMO_CONCRETE_RE.test(reply)) return true;
  const qSource = `${question.topic} ${question.question} ${question.relatedQuote ?? ''}`.toLowerCase();
  const qTokens = (qSource.match(/[a-z]{4,}/g) ?? []).filter(
    (t) => !DEMO_STOPWORDS.has(t)
  );
  if (qTokens.length === 0) return true;
  const rTokens = reply.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  return qTokens.some((qt) =>
    rTokens.some((rt) => rt === qt || rt.slice(0, 4) === qt.slice(0, 4))
  );
}

function evaluateReplyDemo(
  question: ClarificationQuestion,
  reply: string
): {
  suggestedStatus: ProposedOutcome;
  explanation: string;
  extractedEvidenceQuote: string | null;
} {
  const trimmed = reply.trim();
  const vagueFound = detectVagueTerms(reply);
  const hasHedge = DEMO_HEDGE_RE.test(trimmed) || vagueFound.length > 0;
  const hasConcreteCue = DEMO_CONCRETE_RE.test(trimmed);

  if (trimmed.length < 15 || (trimmed.match(/[a-zA-Z0-9]{2,}/g) ?? []).length < 3) {
    return {
      suggestedStatus: 'answer_received_unresolved',
      explanation:
        'Local check: Reply is too brief or incomplete to confirm a decision.',
      extractedEvidenceQuote: null,
    };
  }

  if (!isDemoReplyRelevant(question, reply)) {
    return {
      suggestedStatus: 'answer_received_unresolved',
      explanation: `Local check: Reply does not appear to address “${question.topic}”.`,
      extractedEvidenceQuote: null,
    };
  }

  if (hasHedge) {
    return {
      suggestedStatus: 'needs_clarification',
      explanation:
        'Local check: Reply contains tentative or vague wording without a concrete commitment.',
      extractedEvidenceQuote: null,
    };
  }

  if (hasConcreteCue) {
    const firstSentence = trimmed.split(/[.!?\n]+/)[0]?.trim() || trimmed;
    const verified = findVerbatimOffset(reply, firstSentence);
    const sufficiency = verified
      ? checkReplySufficiency(reply, verified.quote)
      : { sufficient: false as const, reason: '' };
    if (verified && sufficiency.sufficient) {
      return {
        suggestedStatus: 'decision_confirmed',
        explanation:
          'Local check: Reply includes concrete wording that may resolve the question once you confirm client approval.',
        extractedEvidenceQuote: verified.quote,
      };
    }
  }

  return {
    suggestedStatus: 'needs_clarification',
    explanation:
      'Local check: Reply lacks clear concrete specifics. Confirm the final choice with the client before updating scope.',
    extractedEvidenceQuote: null,
  };
}

export function ClientReplyResolver({
  questions,
  lastActionNotice = null,
  onApplyHumanDecision,
}: ClientReplyResolverProps) {
  const openOptions = questions.filter(
    (q) => q.resolutionStatus !== 'decision_confirmed'
  );
  const selectable = openOptions.length > 0 ? openOptions : questions;

  const [selectedId, setSelectedId] = useState<string>(selectable[0]?.id ?? '');
  const [replyText, setReplyText] = useState('');
  const [proposal, setProposal] = useState<{
    suggestedStatus: ProposedOutcome;
    explanation: string;
    followUpQuestion?: string | null;
    extractedEvidenceQuote?: string | null;
    evaluationMode?: string;
  } | null>(null);
  const [manualStatus, setManualStatus] =
    useState<ProposedOutcome>('needs_clarification');
  const [decisionAuthority, setDecisionAuthority] =
    useState<DecisionAuthority>('internal_review');
  const [replyQuoteInput, setReplyQuoteInput] = useState('');
  const [evalError, setEvalError] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  const backendConfigured = briefReadyApi.isConfigured();

  const activeQuestion =
    selectable.find((q) => q.id === selectedId) ?? selectable[0] ?? null;

  if (!activeQuestion) {
    return null;
  }

  const handleEvaluate = async () => {
    setEvalError(null);

    if (!backendConfigured) {
      const result = evaluateReplyDemo(activeQuestion, replyText);
      setProposal(result);
      setManualStatus(result.suggestedStatus);
      // Never auto-select client_confirmed from evaluation; require explicit human selection
      setDecisionAuthority('internal_review');
      setReplyQuoteInput(result.extractedEvidenceQuote ?? '');
      return;
    }

    setIsEvaluating(true);
    try {
      const response = await briefReadyApi.clarifyEvaluate({
        questionId: activeQuestion.id,
        topic: activeQuestion.topic,
        question: activeQuestion.question,
        relatedFindingId: activeQuestion.relatedFindingId ?? null,
        relatedQuote: activeQuestion.relatedQuote ?? null,
        clientReply: replyText,
      });
      const parsed = safeParseJson(await response.text());
      if (!parsed.ok) {
        throw new Error(parsed.error);
      }
      const validated = validateApiClarifyEvaluateResponse(
        parsed.data,
        replyText
      );
      if (!validated.ok) {
        throw new Error(validated.error);
      }

      const data = validated.data;
      setProposal({
        suggestedStatus: data.suggestedStatus,
        explanation: data.explanation,
        followUpQuestion: data.followUpQuestion,
        extractedEvidenceQuote: data.extractedEvidenceQuote,
        evaluationMode: data.evaluationMode,
      });
      setManualStatus(data.suggestedStatus);
      // Never auto-select client_confirmed from AI evaluation
      setDecisionAuthority('internal_review');
      setReplyQuoteInput(data.extractedEvidenceQuote ?? '');
    } catch (error) {
      setEvalError(
        error instanceof Error
          ? error.message
          : 'Could not evaluate the client reply.'
      );
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleConfirmDecision = () => {
    onApplyHumanDecision(activeQuestion.id, {
      clientReply: replyText.trim(),
      resolutionStatus: manualStatus,
      decisionAuthority,
      proposedResolutionNote:
        proposal?.explanation ?? 'Reviewed manually by user.',
      aiSuggestedStatus: proposal?.suggestedStatus,
      verifiedQuoteCandidate: replyQuoteInput.trim() || null,
    });
    setReplyText('');
    setReplyQuoteInput('');
    setDecisionAuthority('internal_review');
    setProposal(null);
  };

  const handleRejectAiSuggestion = () => {
    onApplyHumanDecision(activeQuestion.id, {
      clientReply: replyText.trim(),
      resolutionStatus: 'needs_clarification',
      decisionAuthority: 'internal_review',
      proposedResolutionNote:
        'User rejected the evaluation suggestion and kept this clarification open.',
      aiSuggestedStatus: proposal?.suggestedStatus,
      verifiedQuoteCandidate: null,
    });
    setReplyText('');
    setReplyQuoteInput('');
    setDecisionAuthority('internal_review');
    setProposal(null);
  };

  const quoteMatchInReply = replyQuoteInput.trim()
    ? findVerbatimOffset(replyText, replyQuoteInput.trim())
    : undefined;

  const statusMeta = {
    decision_confirmed: {
      label: 'Proposed: decision_confirmed (requires human & client confirmation)',
      color: 'text-success',
      icon: CheckCircle2,
    },
    needs_clarification: {
      label: 'Proposed: needs_clarification',
      color: 'text-light-error',
      icon: MessageSquareWarning,
    },
    answer_received_unresolved: {
      label: 'Proposed: answer_received_unresolved',
      color: 'text-warning',
      icon: HelpCircle,
    },
  };

  return (
    <Card padding="lg" className="space-y-gutter-md">
      <div className="space-y-1 border-b border-light-outline-variant pb-gutter-md">
        <p className="font-mono text-mono-sm text-light-primary">
          {backendConfigured
            ? 'BACKEND-ASSISTED EVALUATION · HUMAN APPROVAL REQUIRED'
            : 'LOCAL REPLY CHECK · HUMAN APPROVAL REQUIRED'}
        </p>
        <h2 className="font-headline text-headline-md font-semibold text-light-on-surface">
          Record &amp; Evaluate a Client Reply
        </h2>
        <p className="max-w-[66ch] font-body text-body-sm text-light-on-surface-variant">
          Select an open question and paste the client&apos;s actual reply (kept
          separate from the original request). Confirming scope requires both explicit{' '}
          <strong className="font-medium text-light-on-surface">
            Client confirmation received
          </strong>{' '}
          authority and a verbatim quotation verified inside the reply itself.
        </p>
      </div>

      {!backendConfigured ? (
        <SectionNotice tone="info" title="Local reply evaluation mode">
          Configure <code className="font-mono text-mono-sm">VITE_API_BASE_URL</code>{' '}
          to use backend evaluation (
          <code className="font-mono text-mono-sm">/clarify/evaluate</code>).
          Internal reviews never count as client confirmation.
        </SectionNotice>
      ) : null}

      {evalError ? (
        <SectionNotice tone="error" title="Could not evaluate reply">
          {evalError}
        </SectionNotice>
      ) : null}

      {lastActionNotice ? (
        <SectionNotice tone="info" title="Clarification update">
          {lastActionNotice}
        </SectionNotice>
      ) : null}

      <div className="space-y-gutter-md">
        <div className="space-y-1.5">
          <label
            htmlFor="reply-question-select"
            className="block font-label text-label-md text-light-on-surface"
          >
            Select clarification question
          </label>
          <select
            id="reply-question-select"
            value={activeQuestion.id}
            onChange={(event) => {
              setSelectedId(event.target.value);
              setProposal(null);
              setReplyQuoteInput('');
              setDecisionAuthority('internal_review');
              setEvalError(null);
            }}
            className="min-h-[40px] w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
          >
            {selectable.map((item) => (
              <option key={item.id} value={item.id}>
                [{item.resolutionStatus}] {item.topic} —{' '}
                {item.question.slice(0, 72)}
                {item.question.length > 72 ? '…' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="client-reply-input"
            className="block font-label text-label-md text-light-on-surface"
          >
            Client reply text (separate from original request)
          </label>
          <textarea
            id="client-reply-input"
            rows={4}
            value={replyText}
            onChange={(event) => {
              setReplyText(event.target.value);
              setProposal(null);
              setReplyQuoteInput('');
              setDecisionAuthority('internal_review');
              setEvalError(null);
            }}
            placeholder="Paste the client's email or call confirmation here…"
            className="w-full resize-y rounded border border-light-outline bg-light-surface-container-lowest p-gutter-md font-body text-body-md leading-relaxed text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            AI/Python checks reply sufficiency; only explicit human confirmation
            updates scope.
          </span>
          <Button
            variant="primary"
            size="sm"
            disabled={!replyText.trim() || isEvaluating}
            onClick={handleEvaluate}
          >
            {isEvaluating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Evaluating…</span>
              </>
            ) : (
              <span>
                {backendConfigured
                  ? 'Record & Evaluate Reply'
                  : 'Review Reply (Local)'}
              </span>
            )}
          </Button>
        </div>

        {proposal ? (
          <div className="space-y-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
            {(() => {
              const meta = statusMeta[proposal.suggestedStatus];
              const Icon = meta.icon;
              return (
                <div className="space-y-2">
                  <div
                    className={`inline-flex items-center gap-1.5 font-mono text-mono-sm font-medium ${meta.color}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{meta.label}</span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface">
                    {proposal.explanation}
                  </p>
                  {proposal.extractedEvidenceQuote ? (
                    <p className="rounded border border-success/35 bg-success-container/60 px-3 py-2 font-body text-body-sm text-on-success-container">
                      <span className="font-medium">
                        Verified quote in client reply:{' '}
                      </span>
                      “{proposal.extractedEvidenceQuote}”
                    </p>
                  ) : null}
                  {proposal.followUpQuestion ? (
                    <p className="font-body text-body-sm text-light-primary">
                      <span className="font-medium">Suggested follow-up: </span>
                      {proposal.followUpQuestion}
                    </p>
                  ) : null}
                </div>
              );
            })()}

            <div className="grid gap-gutter-md border-t border-light-outline-variant pt-gutter-md sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="manual-resolution-status"
                  className="block font-label text-label-sm text-light-on-surface"
                >
                  Your final clarification status
                </label>
                <select
                  id="manual-resolution-status"
                  value={manualStatus}
                  onChange={(event) =>
                    setManualStatus(event.target.value as ProposedOutcome)
                  }
                  className="min-h-[38px] w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-1 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                >
                  <option value="answer_received_unresolved">
                    answer_received_unresolved — still unresolved
                  </option>
                  <option value="needs_clarification">
                    needs_clarification — follow-up needed
                  </option>
                  <option value="decision_confirmed">
                    decision_confirmed — update brief &amp; requirement
                  </option>
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="decision-authority-select"
                  className="block font-label text-label-sm text-light-on-surface"
                >
                  Decision authority (human choice required)
                </label>
                <select
                  id="decision-authority-select"
                  value={decisionAuthority}
                  onChange={(event) =>
                    setDecisionAuthority(event.target.value as DecisionAuthority)
                  }
                  className="min-h-[38px] w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-1 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                >
                  <option value="internal_review">
                    Internal team review (not client confirmed)
                  </option>
                  <option value="client_confirmed">
                    Client confirmation received in reply
                  </option>
                </select>
              </div>
            </div>

            {manualStatus === 'decision_confirmed' ? (
              <div className="space-y-1.5">
                <label
                  htmlFor="verified-reply-quote-input"
                  className="block font-label text-label-sm text-light-on-surface"
                >
                  Confirming verbatim quote from client reply (verified against
                  reply text)
                </label>
                <input
                  id="verified-reply-quote-input"
                  type="text"
                  value={replyQuoteInput}
                  onChange={(event) => setReplyQuoteInput(event.target.value)}
                  placeholder="Exact sentence or phrase copied from the client reply above…"
                  className="min-h-[38px] w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-1 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                />
                {replyQuoteInput.trim() ? (
                  <p
                    className={`font-mono text-mono-sm ${
                      quoteMatchInReply ? 'text-success' : 'text-light-error'
                    }`}
                  >
                    {quoteMatchInReply
                      ? `Matched verbatim in client reply (chars ${quoteMatchInReply.start}–${quoteMatchInReply.end}).`
                      : 'This quote does not match verbatim inside the client reply above.'}
                  </p>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    A verified verbatim quote inside the client reply is required to
                    confirm scope.
                  </p>
                )}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-end gap-gutter-sm">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleRejectAiSuggestion}
              >
                <XCircle className="h-3.5 w-3.5 text-light-error" aria-hidden="true" />
                <span>Reject suggestion &amp; keep open</span>
              </Button>
              <Button size="sm" onClick={handleConfirmDecision}>
                Apply my decision
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
}