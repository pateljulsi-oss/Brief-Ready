import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  HelpCircle,
  MessageSquareWarning,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageHeader } from '../components/PageHeader';
import { SectionNotice } from '../components/SectionNotice';
import { DEMO_CLARIFICATION_QUESTIONS } from '../data/demoFixtures';
import { ClientReplyResolver } from '../features/clarifications/ClientReplyResolver';
import { copyTextToClipboard } from '../services/exportService';
import { loadClarifications, saveClarifications } from '../services/storageService';
import type { ClarificationQuestion } from '../types';
import { formatQuestionsAsText } from '../utils/exportFormat';

type ViewFilter = 'all' | 'unresolved';

export function ClarificationsPage() {
  const [questions, setQuestions] = useState<ClarificationQuestion[]>(
    () => loadClarifications() ?? DEMO_CLARIFICATION_QUESTIONS
  );
  const [viewFilter, setViewFilter] = useState<ViewFilter>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyAllDone, setCopyAllDone] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingQuestion, setEditingQuestion] = useState('');
  const [editingPriority, setEditingPriority] = useState<'High' | 'Medium' | 'Low'>(
    'Medium'
  );
  const [pendingDelete, setPendingDelete] = useState<ClarificationQuestion | null>(
    null
  );
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const singleCopyTimerRef = useRef<number | null>(null);
  const allCopyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (singleCopyTimerRef.current !== null) {
        window.clearTimeout(singleCopyTimerRef.current);
      }
      if (allCopyTimerRef.current !== null) {
        window.clearTimeout(allCopyTimerRef.current);
      }
    };
  }, []);

  const persistQuestions = (next: ClarificationQuestion[]) => {
    setQuestions(next);
    try {
      saveClarifications(next);
      setStorageWarning(null);
    } catch {
      setStorageWarning('Could not persist clarification edits to browser storage.');
    }
  };

  const visibleQuestions = useMemo(
    () =>
      questions.filter(
        (item) => viewFilter === 'all' || item.resolutionStatus !== 'resolved'
      ),
    [questions, viewFilter]
  );

  const handleCopySingle = async (id: string, text: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedId(id);
      setStorageWarning(null);
      if (singleCopyTimerRef.current !== null) {
        window.clearTimeout(singleCopyTimerRef.current);
      }
      singleCopyTimerRef.current = window.setTimeout(() => setCopiedId(null), 1800);
    } else {
      setStorageWarning(
        'Clipboard access was blocked by this browser. Select the question text manually to copy.'
      );
    }
  };

  const handleCopyAll = async () => {
    const ok = await copyTextToClipboard(formatQuestionsAsText(visibleQuestions));
    if (ok) {
      setCopyAllDone(true);
      setStorageWarning(null);
      if (allCopyTimerRef.current !== null) {
        window.clearTimeout(allCopyTimerRef.current);
      }
      allCopyTimerRef.current = window.setTimeout(() => setCopyAllDone(false), 1800);
    } else {
      setStorageWarning(
        'Clipboard access was blocked by this browser. Select the questions manually to copy.'
      );
    }
  };

  const handleMove = (id: string, direction: -1 | 1) => {
    const index = questions.findIndex((item) => item.id === id);
    const target = index + direction;
    if (index === -1 || target < 0 || target >= questions.length) return;
    const next = [...questions];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    persistQuestions(next);
  };

  const startEdit = (item: ClarificationQuestion) => {
    setEditingId(item.id);
    setEditingQuestion(item.question);
    setEditingPriority(item.priority);
  };

  const saveEdit = (id: string) => {
    const trimmed = editingQuestion.trim();
    if (!trimmed) return;
    persistQuestions(
      questions.map((item) =>
        item.id === id
          ? { ...item, question: trimmed, priority: editingPriority }
          : item
      )
    );
    setEditingId(null);
    setEditingQuestion('');
  };

  const handleApplyReplyDecision = (
    id: string,
    payload: {
      clientReply: string;
      resolutionStatus: 'unresolved' | 'follow_up' | 'resolved';
      proposedResolutionNote: string;
    }
  ) => {
    persistQuestions(
      questions.map((item) =>
        item.id === id
          ? {
              ...item,
              clientReply: payload.clientReply,
              resolutionStatus: payload.resolutionStatus,
              proposedResolutionNote: payload.proposedResolutionNote,
              humanReviewed: true,
            }
          : item
      )
    );
  };

  const resolutionDisplay = {
    resolved: { label: 'Resolved (human reviewed)', color: 'text-[#4D5E41]', icon: CheckCircle2 },
    follow_up: { label: 'Needs follow-up', color: 'text-[#A85134]', icon: MessageSquareWarning },
    unresolved: { label: 'Unresolved', color: 'text-[#7C6024]', icon: HelpCircle },
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Workspace · Demo preview"
        title="Clarifications"
        description="Edit, reorder, copy, and resolve client clarification questions derived from unclear and missing items."
        actions={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => persistQuestions(DEMO_CLARIFICATION_QUESTIONS)}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset demo list</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={handleCopyAll}>
              {copyAllDone ? (
                <>
                  <Check className="h-4 w-4 text-[#5C6C4F]" aria-hidden="true" />
                  <span>Copied questions</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-[#542846]" aria-hidden="true" />
                  <span>Copy all</span>
                </>
              )}
            </Button>
          </>
        }
      />

      <SectionNotice tone="warning" title="Illustrative sample questions (demo data)">
        Live clarification generation is pending Part 3 backend integration. Edits,
        reordering, and manual reply decisions below persist locally inside your browser.
      </SectionNotice>

      {storageWarning ? (
        <SectionNotice tone="error" title="Storage warning">
          {storageWarning}
        </SectionNotice>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5" role="group" aria-label="Filter clarifications">
          <button
            type="button"
            onClick={() => setViewFilter('all')}
            className={`min-h-[36px] rounded-xl border px-3.5 py-1.5 text-[13px] font-medium cursor-pointer ${
              viewFilter === 'all'
                ? 'border-[#542846] bg-[#542846] text-white'
                : 'border-[#E6DDD0] bg-white text-[#4B4543] hover:bg-[#F7F2E9]'
            }`}
          >
            Show all ({questions.length})
          </button>
          <button
            type="button"
            onClick={() => setViewFilter('unresolved')}
            className={`min-h-[36px] rounded-xl border px-3.5 py-1.5 text-[13px] font-medium cursor-pointer ${
              viewFilter === 'unresolved'
                ? 'border-[#542846] bg-[#542846] text-white'
                : 'border-[#E6DDD0] bg-white text-[#4B4543] hover:bg-[#F7F2E9]'
            }`}
          >
            Open only (
            {questions.filter((q) => q.resolutionStatus !== 'resolved').length})
          </button>
        </div>
      </div>

      <div className="grid gap-4">
        {visibleQuestions.length > 0 ? (
          visibleQuestions.map((item, visibleIndex) => {
            const globalIndex = questions.findIndex((q) => q.id === item.id);
            const isEditing = editingId === item.id;
            const resMeta = resolutionDisplay[item.resolutionStatus];
            const ResIcon = resMeta.icon;

            return (
              <Card key={item.id} padding="md" className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-[#77716E]">
                    <span className="font-mono font-medium text-[#542846] tabular-nums">
                      {String(visibleIndex + 1).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#292329]">{item.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        item.priority === 'High'
                          ? 'text-[#A85134]'
                          : item.priority === 'Medium'
                            ? 'text-[#8C6E2C]'
                            : 'text-[#5C6C4F]'
                      }
                    >
                      {item.priority} priority
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${resMeta.color}`}
                    >
                      <ResIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {resMeta.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      disabled={globalIndex <= 0}
                      onClick={() => handleMove(item.id, -1)}
                      aria-label={`Move ${item.topic} up`}
                      className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[#E6DDD0] bg-[#FAF7F2] text-[#4B4543] hover:bg-[#EFE7DA] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={globalIndex >= questions.length - 1}
                      onClick={() => handleMove(item.id, 1)}
                      aria-label={`Move ${item.topic} down`}
                      className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[#E6DDD0] bg-[#FAF7F2] text-[#4B4543] hover:bg-[#EFE7DA] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="min-h-[34px] rounded-lg border border-[#E6DDD0] bg-[#FAF7F2] px-2.5 py-1 text-[12.5px] font-medium text-[#542846] hover:bg-[#EFE7DA] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopySingle(item.id, item.question)}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#E6DDD0] bg-[#FAF7F2] px-2.5 py-1 text-[12.5px] font-medium text-[#4B4543] hover:bg-[#EFE7DA] cursor-pointer"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#5C6C4F]" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(item)}
                      aria-label={`Delete ${item.topic}`}
                      className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[#E6DDD0] bg-white text-[#77716E] hover:border-[#E5C6BE] hover:bg-[#FBF0ED] hover:text-[#A63D28] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-3 rounded-xl border border-[#E0D5C5] bg-[#FAF7F2] p-3.5">
                    <textarea
                      rows={3}
                      value={editingQuestion}
                      onChange={(event) => setEditingQuestion(event.target.value)}
                      className="w-full rounded-lg border border-[#542846] bg-white px-3 py-2 text-[14px] text-[#292329] focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <select
                        value={editingPriority}
                        onChange={(event) =>
                          setEditingPriority(
                            event.target.value as 'High' | 'Medium' | 'Low'
                          )
                        }
                        aria-label="Question priority"
                        className="min-h-[36px] rounded-lg border border-[#DDD3C5] bg-white px-3 text-[13px] text-[#292329]"
                      >
                        <option value="High">High priority</option>
                        <option value="Medium">Medium priority</option>
                        <option value="Low">Low priority</option>
                      </select>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </Button>
                        <Button size="sm" onClick={() => saveEdit(item.id)}>
                          Save question
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <h2 className="font-editorial text-[19px] font-medium leading-[1.35] text-[#292329]">
                    {item.question}
                  </h2>
                )}

                <p className="text-[14px] leading-[1.6] text-[#66605D]">
                  <span className="font-medium text-[#351D35]">Why it matters: </span>
                  {item.reason}
                </p>

                {item.relatedQuote ? (
                  <p className="rounded-lg bg-[#F7F2E9] px-3.5 py-2 text-[13px] italic text-[#524A47]">
                    Related quote: “{item.relatedQuote}”
                  </p>
                ) : null}

                {item.clientReply ? (
                  <div className="space-y-1 rounded-xl border border-[#D3DEC9] bg-[#EFF3EB]/65 px-3.5 py-2.5 text-[13px] text-[#35402E]">
                    <p className="font-medium">Recorded client reply:</p>
                    <p>{item.clientReply}</p>
                    {item.proposedResolutionNote ? (
                      <p className="text-[12px] text-[#526149]">
                        {item.proposedResolutionNote}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </Card>
            );
          })
        ) : (
          <Card padding="md">
            <p className="text-[14px] text-[#66605D]">
              No clarification questions match the current view filter.
            </p>
          </Card>
        )}
      </div>

      <ClientReplyResolver
        questions={questions}
        onApplyHumanDecision={handleApplyReplyDecision}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this clarification question?"
        description={
          pendingDelete
            ? `Remove “${pendingDelete.topic}” from the local clarification list.`
            : ''
        }
        confirmLabel="Delete question"
        tone="danger"
        onConfirm={() => {
          if (pendingDelete) {
            persistQuestions(questions.filter((q) => q.id !== pendingDelete.id));
          }
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
