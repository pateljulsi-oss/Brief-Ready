import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  HelpCircle,
  MessageSquareText,
  MessageSquareWarning,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { SectionNotice } from '../components/SectionNotice';
import {
  buildDemoBakeryFindings,
  DEMO_CLARIFICATION_QUESTIONS,
  DEMO_CONFIRMED_CHECKLIST,
  DEMO_ORIGINAL_BRIEF_FIELDS,
} from '../data/demoFixtures';
import { ClientReplyResolver } from '../features/clarifications/ClientReplyResolver';
import { useWorkspace } from '../hooks/useWorkspaceContext';
import { briefReadyApi } from '../services/apiService';
import { copyTextToClipboard } from '../services/exportService';
import {
  loadChecklist,
  loadClarifications,
  loadEditableBrief,
  saveChecklist,
  saveClarifications,
  saveEditableBrief,
} from '../services/storageService';
import type {
  ClarificationQuestion,
  ClarificationResolutionStatus,
  DecisionAuthority,
} from '../types';
import {
  applyClarificationDecision,
  reopenClarificationQuestion,
} from '../utils/clarificationSync';
import { formatQuestionsAsText } from '../utils/exportFormat';
import { formatTimestamp } from '../utils/format';

type ViewFilter = 'all' | 'open' | ClarificationResolutionStatus;

const RESOLUTION_DISPLAY: Record<
  ClarificationResolutionStatus,
  {
    label: string;
    badgeClass: string;
    icon: typeof CheckCircle2;
  }
> = {
  awaiting_answer: {
    label: 'awaiting_answer',
    badgeClass: 'bg-warning-container text-on-warning-container',
    icon: Clock,
  },
  answer_received_unresolved: {
    label: 'answer_received_unresolved',
    badgeClass: 'bg-warning-container text-on-warning-container',
    icon: HelpCircle,
  },
  needs_clarification: {
    label: 'needs_clarification',
    badgeClass: 'bg-light-error-container text-light-on-error-container',
    icon: MessageSquareWarning,
  },
  decision_confirmed: {
    label: 'decision_confirmed',
    badgeClass: 'bg-success-container text-on-success-container',
    icon: CheckCircle2,
  },
};

export function ClarificationsPage() {
  const { sessions, analysisDraft, updateAnalysisDraft, addSession } =
    useWorkspace();
  const latestAnalysed = sessions.find((s) => Boolean(s.analysis)) ?? null;
  const activeBackend =
    analysisDraft.backendAnalysis ?? latestAnalysed?.analysis ?? null;

  const [questions, setQuestions] = useState<ClarificationQuestion[]>(
    () =>
      loadClarifications() ??
      activeBackend?.clarifications ??
      DEMO_CLARIFICATION_QUESTIONS
  );
  const [viewFilter, setViewFilter] = useState<ViewFilter>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyAllDone, setCopyAllDone] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingQuestion, setEditingQuestion] = useState('');
  const [editingPriority, setEditingPriority] = useState<'High' | 'Medium' | 'Low'>(
    'Medium'
  );
  const [pendingDelete, setPendingDelete] =
    useState<ClarificationQuestion | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const singleCopyTimerRef = useRef<number | null>(null);
  const allCopyTimerRef = useRef<number | null>(null);

  const backendConfigured = briefReadyApi.isConfigured();

  useEffect(() => {
    setQuestions(
      loadClarifications() ??
        activeBackend?.clarifications ??
        DEMO_CLARIFICATION_QUESTIONS
    );
  }, [latestAnalysed?.updatedAt, analysisDraft.backendAnalysis]);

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

  const counts = useMemo(
    () => ({
      all: questions.length,
      open: questions.filter((q) => q.resolutionStatus !== 'decision_confirmed')
        .length,
      awaiting_answer: questions.filter(
        (q) => q.resolutionStatus === 'awaiting_answer'
      ).length,
      answer_received_unresolved: questions.filter(
        (q) => q.resolutionStatus === 'answer_received_unresolved'
      ).length,
      needs_clarification: questions.filter(
        (q) => q.resolutionStatus === 'needs_clarification'
      ).length,
      decision_confirmed: questions.filter(
        (q) => q.resolutionStatus === 'decision_confirmed'
      ).length,
    }),
    [questions]
  );

  const visibleQuestions = useMemo(() => {
    return questions.filter((item) => {
      if (viewFilter === 'all') return true;
      if (viewFilter === 'open') {
        return item.resolutionStatus !== 'decision_confirmed';
      }
      return item.resolutionStatus === viewFilter;
    });
  }, [questions, viewFilter]);

  const combinedHistory = useMemo(() => {
    const events: {
      id: string;
      topic: string;
      timestamp: string;
      status: ClarificationResolutionStatus;
      note: string;
    }[] = [];
    for (const q of questions) {
      for (const ev of q.resolutionHistory ?? []) {
        events.push({
          id: ev.id,
          topic: q.topic,
          timestamp: ev.timestamp,
          status: ev.status,
          note: ev.note,
        });
      }
    }
    return events
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
      .slice(0, 8);
  }, [questions]);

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
      allCopyTimerRef.current = window.setTimeout(
        () => setCopyAllDone(false),
        1800
      );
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

  const syncWorkspaceState = (
    syncResult: ReturnType<typeof applyClarificationDecision>
  ) => {
    persistQuestions(syncResult.questions);

    try {
      saveEditableBrief(syncResult.briefFields);
      saveChecklist(syncResult.checklist);
    } catch {
      setStorageWarning(
        'Could not persist updated brief or checklist to browser storage.'
      );
    }

    if (activeBackend) {
      const updatedAnalysis = {
        ...activeBackend,
        findings: syncResult.findings,
        briefFields: syncResult.briefFields,
        checklist: syncResult.checklist,
        clarifications: syncResult.questions,
      };
      updateAnalysisDraft({ backendAnalysis: updatedAnalysis });
      const targetSession = analysisDraft.savedResult?.session ?? latestAnalysed;
      if (targetSession) {
        const updatedSession = {
          ...targetSession,
          updatedAt: new Date().toISOString(),
          analysis: updatedAnalysis,
        };
        addSession(updatedSession);
        if (analysisDraft.savedResult?.session.id === targetSession.id) {
          updateAnalysisDraft({
            savedResult: {
              ...analysisDraft.savedResult,
              session: updatedSession,
            },
          });
        }
      }
    } else {
      updateAnalysisDraft({ demoFindings: syncResult.findings });
    }

    setSyncNotice(syncResult.notice);
  };

  const handleApplyReplyDecision = (
    id: string,
    payload: {
      clientReply: string;
      resolutionStatus: ClarificationResolutionStatus;
      decisionAuthority: DecisionAuthority;
      proposedResolutionNote: string;
      aiSuggestedStatus?: ClarificationResolutionStatus;
      verifiedQuoteCandidate?: string | null;
    }
  ) => {
    const currentFindings =
      activeBackend?.findings ??
      (analysisDraft.demoFindings.length > 0
        ? analysisDraft.demoFindings
        : buildDemoBakeryFindings());
    const currentBrief =
      loadEditableBrief() ??
      activeBackend?.briefFields ??
      DEMO_ORIGINAL_BRIEF_FIELDS;
    const currentChecklist =
      loadChecklist() ?? activeBackend?.checklist ?? DEMO_CONFIRMED_CHECKLIST;

    const result = applyClarificationDecision({
      questions,
      findings: currentFindings,
      currentBrief,
      currentChecklist,
      questionId: id,
      clientReply: payload.clientReply,
      selectedStatus: payload.resolutionStatus,
      decisionAuthority: payload.decisionAuthority,
      evaluationNote: payload.proposedResolutionNote,
      aiSuggestedStatus: payload.aiSuggestedStatus,
      verifiedQuoteCandidate: payload.verifiedQuoteCandidate,
      includeQuotesInBrief: Boolean(activeBackend),
    });

    syncWorkspaceState(result);
  };

  const handleReopenQuestion = (id: string) => {
    const currentFindings =
      activeBackend?.findings ??
      (analysisDraft.demoFindings.length > 0
        ? analysisDraft.demoFindings
        : buildDemoBakeryFindings());
    const currentBrief =
      loadEditableBrief() ??
      activeBackend?.briefFields ??
      DEMO_ORIGINAL_BRIEF_FIELDS;
    const currentChecklist =
      loadChecklist() ?? activeBackend?.checklist ?? DEMO_CONFIRMED_CHECKLIST;

    const result = reopenClarificationQuestion({
      questions,
      findings: currentFindings,
      currentBrief,
      currentChecklist,
      questionId: id,
      includeQuotesInBrief: Boolean(activeBackend),
    });

    syncWorkspaceState(result);
  };

  const filterTabs: { key: ViewFilter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: counts.all },
    { key: 'open', label: 'Open', count: counts.open },
    {
      key: 'awaiting_answer',
      label: 'awaiting_answer',
      count: counts.awaiting_answer,
    },
    {
      key: 'answer_received_unresolved',
      label: 'answer_received_unresolved',
      count: counts.answer_received_unresolved,
    },
    {
      key: 'needs_clarification',
      label: 'needs_clarification',
      count: counts.needs_clarification,
    },
    {
      key: 'decision_confirmed',
      label: 'decision_confirmed',
      count: counts.decision_confirmed,
    },
  ];

  return (
    <div className="space-y-gutter-xl">
      <PageHeader
        eyebrow={
          activeBackend
            ? 'Stage IV · Client Clarifications'
            : 'Stage IV · Demo Preview'
        }
        title="Clarifications & Client Decisions"
        description="Resolve unclear or missing requirements by recording actual client replies. AI and Python evaluate evidence sufficiency, while only explicit client confirmation locks a decision."
        actions={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                persistQuestions(
                  activeBackend?.clarifications ?? DEMO_CLARIFICATION_QUESTIONS
                );
                setSyncNotice(null);
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset list</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={handleCopyAll}>
              {copyAllDone ? (
                <>
                  <Check className="h-4 w-4 text-success" aria-hidden="true" />
                  <span>Copied questions</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy all</span>
                </>
              )}
            </Button>
            <Link
              to="/insights/traceability"
              className="inline-flex min-h-[36px] items-center rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface transition-colors hover:bg-light-surface-container-low"
            >
              Traceability
            </Link>
          </>
        }
      />

      {activeBackend ? (
        <SectionNotice
          tone="info"
          title="Synchronised with your latest analysed request"
        >
          Resolving or reopening a clarification here updates the linked requirement
          finding, confirmed brief, and deliverables checklist stored in your browser.
        </SectionNotice>
      ) : (
        <SectionNotice
          tone={backendConfigured ? 'info' : 'warning'}
          title={
            backendConfigured
              ? 'Demo clarification list (analyse a request to replace)'
              : 'Illustrative sample questions (demo data)'
          }
        >
          {backendConfigured
            ? 'Run an analysis in Analyse Request to populate questions from a live client brief. Edits and reply tests below still persist locally.'
            : 'Backend API is not configured. Edits, reordering, and local reply decisions persist inside your browser.'}
        </SectionNotice>
      )}

      {storageWarning ? (
        <SectionNotice tone="error" title="Storage warning">
          {storageWarning}
        </SectionNotice>
      ) : null}

      {/* Underline Status Filter Tabs */}
      <div className="border-b border-light-outline-variant">
        <div
          className="flex flex-wrap items-center gap-gutter-lg"
          role="tablist"
          aria-label="Filter clarifications by status"
        >
          {filterTabs.map((tab) => {
            const active = viewFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setViewFilter(tab.key)}
                className={`border-b-2 pb-gutter-sm font-label text-label-md whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'border-light-primary text-light-primary'
                    : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <span className={tab.key.includes('_') ? 'font-mono text-mono-sm' : ''}>
                  {tab.label}
                </span>{' '}
                <span className="font-mono text-mono-sm tabular-nums opacity-80">
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 12-Column Clarifications Ledger */}
      <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
        {/* Left 8 Cols: Question Cards & Client Reply Resolver */}
        <div className="space-y-gutter-lg lg:col-span-8">
          {visibleQuestions.length > 0 ? (
            <div className="space-y-gutter-md">
              {visibleQuestions.map((item, visibleIndex) => {
                const globalIndex = questions.findIndex((q) => q.id === item.id);
                const isEditing = editingId === item.id;
                const resMeta =
                  RESOLUTION_DISPLAY[item.resolutionStatus] ??
                  RESOLUTION_DISPLAY.awaiting_answer;
                const ResIcon = resMeta.icon;
                const historyList = item.resolutionHistory ?? [];

                return (
                  <Card key={item.id} padding="md" className="space-y-gutter-md">
                    {/* Card Header */}
                    <div className="flex flex-col gap-gutter-sm border-b border-light-outline-variant pb-gutter-md sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex flex-wrap items-center gap-x-gutter-sm gap-y-1 font-mono text-mono-sm text-light-on-surface-variant">
                        <span className="font-medium text-light-primary tabular-nums">
                          CLR-{String(visibleIndex + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-label text-label-md text-light-on-surface">
                          {item.topic}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            item.priority === 'High'
                              ? 'text-light-error'
                              : item.priority === 'Medium'
                                ? 'text-warning'
                                : 'text-light-secondary'
                          }
                        >
                          {item.priority} priority
                        </span>
                        <span
                          role="status"
                          className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 font-mono text-mono-sm ${resMeta.badgeClass}`}
                        >
                          <ResIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{resMeta.label}</span>
                        </span>
                        {item.decisionAuthority ? (
                          <span className="rounded-sm border border-light-outline-variant bg-light-surface-container-low px-2 py-0.5 font-label text-label-sm text-light-on-surface">
                            {item.decisionAuthority === 'client_confirmed'
                              ? 'Client confirmed'
                              : 'Internal review'}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        {item.resolutionStatus === 'decision_confirmed' ? (
                          <button
                            type="button"
                            onClick={() => handleReopenQuestion(item.id)}
                            className="inline-flex min-h-[32px] items-center gap-1 rounded border border-light-error bg-light-error-container/70 px-2.5 py-1 font-label text-label-sm text-light-on-error-container hover:bg-light-error-container cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            <span>Reopen</span>
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={globalIndex <= 0}
                          onClick={() => handleMove(item.id, -1)}
                          aria-label={`Move ${item.topic} up`}
                          className="inline-flex h-[32px] w-[32px] items-center justify-center rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={globalIndex >= questions.length - 1}
                          onClick={() => handleMove(item.id, 1)}
                          aria-label={`Move ${item.topic} down`}
                          className="inline-flex h-[32px] w-[32px] items-center justify-center rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          className="min-h-[32px] rounded border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1 font-label text-label-sm text-light-primary hover:bg-light-surface-variant cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopySingle(item.id, item.question)}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container cursor-pointer"
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check
                                className="h-3.5 w-3.5 text-success"
                                aria-hidden="true"
                              />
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
                          className="inline-flex h-[32px] w-[32px] items-center justify-center rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:border-light-error hover:bg-light-error-container hover:text-light-error cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="space-y-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
                        <textarea
                          rows={3}
                          value={editingQuestion}
                          onChange={(event) => setEditingQuestion(event.target.value)}
                          className="w-full rounded border border-light-primary bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:outline-none"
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
                            className="min-h-[36px] rounded border border-light-outline bg-light-surface-container-lowest px-3 font-body text-body-sm text-light-on-surface"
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
                      <h2 className="font-title text-title-lg text-light-on-surface">
                        {item.question}
                      </h2>
                    )}

                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      <strong className="font-medium text-light-on-surface">
                        Why it matters:{' '}
                      </strong>
                      {item.reason}
                    </p>

                    {item.relatedQuote ? (
                      <p className="rounded border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 font-body text-body-sm italic text-light-on-surface-variant">
                        Original request quote: “{item.relatedQuote}”
                      </p>
                    ) : null}

                    {item.clientReply ? (
                      <div className="space-y-1 rounded border border-success/35 bg-success-container/45 px-3.5 py-2.5 font-body text-body-sm text-on-success-container">
                        <p className="font-medium">
                          Recorded client reply (separate from original request):
                        </p>
                        <p>{item.clientReply}</p>
                        {item.proposedResolutionNote ? (
                          <p className="text-[12px] opacity-85">
                            {item.proposedResolutionNote}
                          </p>
                        ) : null}
                      </div>
                    ) : null}

                    {historyList.length > 0 ? (
                      <div className="border-t border-light-outline-variant pt-gutter-sm">
                        <p className="mb-1 font-mono text-mono-sm text-light-on-surface-variant">
                          Resolution History
                        </p>
                        <ul className="space-y-1 font-body text-body-sm text-light-on-surface-variant">
                          {historyList.map((ev) => (
                            <li key={ev.id} className="flex flex-wrap gap-x-2">
                              <span className="font-mono text-mono-sm tabular-nums">
                                {formatTimestamp(ev.timestamp)}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-mono-sm text-light-on-surface">
                                [{ev.status}]
                              </span>
                              <span>{ev.note}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </Card>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={MessageSquareText}
              title="No clarifications match this filter"
              description={
                questions.length === 0
                  ? 'Every requirement in this session is resolved or no clarification questions exist yet.'
                  : 'Switch to All or another status tab to view the rest of your clarification queue.'
              }
              action={
                viewFilter !== 'all' ? (
                  <Button
                    variant="secondary"
                    onClick={() => setViewFilter('all')}
                  >
                    Show all ({questions.length})
                  </Button>
                ) : undefined
              }
            />
          )}

          <ClientReplyResolver
            questions={questions}
            lastActionNotice={syncNotice}
            onApplyHumanDecision={handleApplyReplyDecision}
          />
        </div>

        {/* Right 4 Cols: Authority Legend & Combined Resolution History */}
        <aside className="flex flex-col gap-gutter-lg lg:col-span-4">
          <Card tone="ivory" padding="md" className="space-y-gutter-md">
            <h2 className="font-title text-title-md text-light-on-surface">
              Decision Authority
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              BriefReady separates automated analysis from human accountability:
            </p>
            <ul className="flex flex-col gap-gutter-sm font-body text-body-sm text-light-on-surface">
              <li className="flex items-start gap-gutter-sm">
                <ShieldAlert
                  className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                  aria-hidden="true"
                />
                <span>
                  <strong>AI / Python Evaluation:</strong> Checks whether a client
                  reply includes concrete evidence. Never approves scope.
                </span>
              </li>
              <li className="flex items-start gap-gutter-sm">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-light-secondary"
                  aria-hidden="true"
                />
                <span>
                  <strong>Client Confirmation:</strong> Scope updates occur only
                  when you select client confirmation with a verified reply quote.
                </span>
              </li>
            </ul>
          </Card>

          <Card padding="md" className="space-y-gutter-md">
            <h2 className="font-title text-title-md text-light-on-surface">
              Resolution History
            </h2>
            {combinedHistory.length > 0 ? (
              <ul className="flex flex-col gap-gutter-md font-body text-body-sm">
                {combinedHistory.map((ev) => (
                  <li
                    key={ev.id}
                    className={`flex flex-col gap-0.5 border-l-2 pl-gutter-sm ${
                      ev.status === 'decision_confirmed'
                        ? 'border-light-secondary'
                        : 'border-light-outline-variant'
                    }`}
                  >
                    <span className="text-light-on-surface">
                      <strong>{ev.topic}</strong> →{' '}
                      <span className="font-mono text-mono-sm">{ev.status}</span>
                    </span>
                    <span className="text-light-on-surface-variant">{ev.note}</span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {formatTimestamp(ev.timestamp)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                No reply decisions applied yet. Record a client reply below to build
                an audit log.
              </p>
            )}
          </Card>
        </aside>
      </div>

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