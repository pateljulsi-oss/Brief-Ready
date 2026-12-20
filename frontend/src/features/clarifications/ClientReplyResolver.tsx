import { CheckCircle2, HelpCircle, Loader2, MessageSquareWarning } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { SectionNotice } from '../../components/SectionNotice';
import { briefReadyApi } from '../../services/apiService';
import type {
  BackendClarifyEvaluateResponse,
  ClarificationQuestion,
} from '../../types';
import { isPlainObject, safeParseJson } from '../../utils/apiResponseGuard';

interface ClientReplyResolverProps {
  questions: ClarificationQuestion[];
  onApplyHumanDecision: (
    id: string,
    payload: {
      clientReply: string;
      resolutionStatus: 'unresolved' | 'follow_up' | 'resolved';
      proposedResolutionNote: string;
    }
  ) => void;
}

type ProposedOutcome = 'resolved' | 'follow_up' | 'unresolved';

function evaluateReplyDemo(reply: string): {
  suggestedStatus: ProposedOutcome;
  explanation: string;
} {
  const trimmed = reply.trim();
  const hasHedge = /\b(maybe|probably|not sure|flexible|eventually|might|later|tbd|unsure|if possible)\b/i.test(
    trimmed
  );
  const hasConcreteCue =
    /\b(\d{4}-\d{2}-\d{2}|\$\s?\d+|£\s?\d+|€\s?\d+|\d+\s?(pages?|rounds?|weeks?|days?|months?)|yes|no|inquiry form|checkout|ios|android|we will provide)\b/i.test(
      trimmed
    );

  if (trimmed.length < 15) {
    return {
      suggestedStatus: 'unresolved',
      explanation:
        'Demo heuristic: Reply is too brief to confirm scope clearly. Ask a focused follow-up.',
    };
  }
  if (hasHedge && !hasConcreteCue) {
    return {
      suggestedStatus: 'follow_up',
      explanation:
        'Demo heuristic: Reply contains tentative language (“maybe”, “not sure”, “flexible”) without a concrete commitment.',
    };
  }
  if (hasConcreteCue && !hasHedge) {
    return {
      suggestedStatus: 'resolved',
      explanation:
        'Demo heuristic: Reply includes concrete wording that may resolve the question once you verify it directly.',
    };
  }
  return {
    suggestedStatus: 'follow_up',
    explanation:
      'Demo heuristic: Reply mixes specifics with tentative phrasing. Confirm the final choice with the client before approving.',
  };
}

function isValidClarifyResponse(data: unknown): data is BackendClarifyEvaluateResponse {
  return (
    isPlainObject(data) &&
    (data.suggestedStatus === 'resolved' ||
      data.suggestedStatus === 'follow_up' ||
      data.suggestedStatus === 'unresolved') &&
    typeof data.explanation === 'string'
  );
}

export function ClientReplyResolver({
  questions,
  onApplyHumanDecision,
}: ClientReplyResolverProps) {
  const unresolvedOptions = questions.filter(
    (q) => q.resolutionStatus !== 'resolved'
  );
  const selectable = unresolvedOptions.length > 0 ? unresolvedOptions : questions;

  const [selectedId, setSelectedId] = useState<string>(selectable[0]?.id ?? '');
  const [replyText, setReplyText] = useState('');
  const [proposal, setProposal] = useState<{
    suggestedStatus: ProposedOutcome;
    explanation: string;
    followUpQuestion?: string | null;
    evaluationMode?: string;
  } | null>(null);
  const [manualStatus, setManualStatus] = useState<ProposedOutcome>('follow_up');
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  const backendConfigured = briefReadyApi.isConfigured();

  const activeQuestion =
    selectable.find((q) => q.id === selectedId) ?? selectable[0] ?? null;

  if (!activeQuestion) {
    return null;
  }

  const handleEvaluate = async () => {
    setAppliedNotice(null);
    setEvalError(null);

    if (!backendConfigured) {
      const result = evaluateReplyDemo(replyText);
      setProposal(result);
      setManualStatus(result.suggestedStatus);
      return;
    }

    setIsEvaluating(true);
    try {
      const response = await briefReadyApi.clarifyEvaluate({
        questionId: activeQuestion.id,
        topic: activeQuestion.topic,
        question: activeQuestion.question,
        relatedQuote: activeQuestion.relatedQuote ?? null,
        clientReply: replyText,
      });
      const parsed = safeParseJson(await response.text());
      if (!parsed.ok || !isValidClarifyResponse(parsed.data)) {
        throw new Error('Backend returned an unexpected reply-evaluation payload.');
      }
      setProposal({
        suggestedStatus: parsed.data.suggestedStatus,
        explanation: parsed.data.explanation,
        followUpQuestion: parsed.data.followUpQuestion,
        evaluationMode: parsed.data.evaluationMode,
      });
      setManualStatus(parsed.data.suggestedStatus);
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
      proposedResolutionNote:
        proposal?.explanation ?? 'Reviewed manually by user (no automated check).',
    });
    setAppliedNotice(
      `Saved manual status “${manualStatus.replace('_', ' ')}” for “${activeQuestion.topic}”.`
    );
    setReplyText('');
    setProposal(null);
  };

  const statusMeta = {
    resolved: {
      label: 'Proposed: Resolved',
      color: 'text-[#4D5E41]',
      icon: CheckCircle2,
    },
    follow_up: {
      label: 'Proposed: Needs follow-up',
      color: 'text-[#A85134]',
      icon: MessageSquareWarning,
    },
    unresolved: {
      label: 'Proposed: Unresolved',
      color: 'text-[#7C6024]',
      icon: HelpCircle,
    },
  };

  return (
    <Card padding="lg" className="space-y-5">
      <div className="space-y-1.5">
        <p className="text-[12.5px] font-medium text-[#8C5B4A]">
          {backendConfigured
            ? 'Backend-assisted evaluation · Human approval required'
            : 'Demo-only reply evaluation · Human approval required'}
        </p>
        <h2 className="font-editorial text-[22px] font-medium text-[#292329]">
          Resolve a client reply
        </h2>
        <p className="max-w-[66ch] text-[14px] leading-[1.6] text-[#66605D]">
          Select an open question and paste the client’s response to review a proposed
          resolution state. BriefReady never automatically approves a reply — you
          choose the final status explicitly.
        </p>
      </div>

      {!backendConfigured ? (
        <SectionNotice tone="info" title="Pending backend endpoint (/clarify/evaluate)">
          Evaluation below uses a simple local demo heuristic until{' '}
          <code className="font-mono text-[12.5px]">VITE_API_BASE_URL</code> is
          connected. Always read the client’s reply yourself before confirming.
        </SectionNotice>
      ) : null}

      {evalError ? (
        <SectionNotice tone="error" title="Could not evaluate reply">
          {evalError}
        </SectionNotice>
      ) : null}

      {appliedNotice ? (
        <SectionNotice tone="success" title="Decision recorded locally">
          {appliedNotice}
        </SectionNotice>
      ) : null}

      <div className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="reply-question-select"
            className="text-[13.5px] font-medium text-[#292329]"
          >
            Select question
          </label>
          <select
            id="reply-question-select"
            value={activeQuestion.id}
            onChange={(event) => {
              setSelectedId(event.target.value);
              setProposal(null);
              setAppliedNotice(null);
              setEvalError(null);
            }}
            className="min-h-[42px] w-full rounded-xl border border-[#DDD3C5] bg-[#FFFEFC] px-3.5 py-2 text-[14px] text-[#292329] focus:border-[#542846] focus:bg-white focus:outline-none"
          >
            {selectable.map((item) => (
              <option key={item.id} value={item.id}>
                [{item.resolutionStatus.replace('_', ' ')}] {item.topic} —{' '}
                {item.question.slice(0, 72)}
                {item.question.length > 72 ? '…' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="client-reply-input"
            className="text-[13.5px] font-medium text-[#292329]"
          >
            Paste client reply
          </label>
          <textarea
            id="client-reply-input"
            rows={4}
            value={replyText}
            onChange={(event) => {
              setReplyText(event.target.value);
              setProposal(null);
              setEvalError(null);
            }}
            placeholder="Paste the client's answer from email or chat…"
            className="w-full resize-y rounded-xl border border-[#DDD3C5] bg-[#FFFEFC] px-3.5 py-2.5 text-[14px] leading-[1.6] text-[#292329] placeholder:text-[#968E88] focus:border-[#542846] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            disabled={!replyText.trim() || isEvaluating}
            onClick={handleEvaluate}
          >
            {isEvaluating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Evaluating…</span>
              </>
            ) : (
              <span>{backendConfigured ? 'Evaluate reply' : 'Review reply (demo)'}</span>
            )}
          </Button>
        </div>

        {proposal ? (
          <div className="space-y-4 rounded-xl border border-[#E0D5C5] bg-[#FAF7F2] p-4">
            {(() => {
              const meta = statusMeta[proposal.suggestedStatus];
              const Icon = meta.icon;
              return (
                <div className="space-y-1.5">
                  <div
                    className={`inline-flex items-center gap-1.5 text-[13px] font-semibold ${meta.color}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{meta.label}</span>
                  </div>
                  <p className="text-[13.5px] leading-[1.55] text-[#57504D]">
                    {proposal.explanation}
                  </p>
                  {proposal.followUpQuestion ? (
                    <p className="text-[13px] text-[#542846]">
                      <span className="font-medium">Suggested follow-up: </span>
                      {proposal.followUpQuestion}
                    </p>
                  ) : null}
                </div>
              );
            })()}

            <div className="flex flex-col gap-3 border-t border-[#E6DDD0] pt-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1">
                <label
                  htmlFor="manual-resolution-status"
                  className="block text-[12.5px] font-medium text-[#292329]"
                >
                  Your final status decision (required)
                </label>
                <select
                  id="manual-resolution-status"
                  value={manualStatus}
                  onChange={(event) =>
                    setManualStatus(event.target.value as ProposedOutcome)
                  }
                  className="min-h-[38px] rounded-lg border border-[#DDD3C5] bg-white px-3 py-1 text-[13.5px] text-[#292329] focus:border-[#542846] focus:outline-none"
                >
                  <option value="unresolved">Keep unresolved</option>
                  <option value="follow_up">Needs follow-up</option>
                  <option value="resolved">Mark resolved (human reviewed)</option>
                </select>
              </div>
              <Button onClick={handleConfirmDecision}>
                Apply my decision
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
}