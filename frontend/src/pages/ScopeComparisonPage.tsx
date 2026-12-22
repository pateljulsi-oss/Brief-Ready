import {
  CheckCircle2,
  GitCompareArrows,
  Loader2,
  MinusCircle,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';
import { SectionNotice } from '../components/SectionNotice';
import {
  DEMO_CONFIRMED_CHECKLIST,
  DEMO_ORIGINAL_BRIEF_FIELDS,
  DEMO_SCOPE_COMPARISON,
} from '../data/demoFixtures';
import { useWorkspace } from '../hooks/useWorkspaceContext';
import { briefReadyApi } from '../services/apiService';
import {
  loadChecklist,
  loadEditableBrief,
  loadScopeComparison,
  loadScopeHistory,
  saveChecklist,
  saveEditableBrief,
  saveScopeComparison,
  saveScopeHistory,
} from '../services/storageService';
import type {
  ApprovalStage,
  ReviewDecisionState,
  ScopeChangeHistoryEvent,
  ScopeComparisonEntry,
} from '../types';
import { safeParseJson } from '../utils/apiResponseGuard';
import { validateApiScopeCompareResponse } from '../utils/domainValidators';
import { formatTimestamp } from '../utils/format';
import {
  calculateScopeImpact,
  decideScopeComparisonEntry,
} from '../utils/scopeSync';

const KIND_META = {
  added: {
    pillLabel: 'ADDED',
    pillClass: 'bg-success-container text-on-success-container',
    icon: PlusCircle,
  },
  removed: {
    pillLabel: 'REMOVED',
    pillClass: 'bg-light-error-container text-light-on-error-container',
    icon: MinusCircle,
  },
  modified: {
    pillLabel: 'MODIFIED',
    pillClass: 'bg-warning-container text-on-warning-container',
    icon: RefreshCw,
  },
} as const;

export function ScopeComparisonPage() {
  const { sessions, analysisDraft, updateAnalysisDraft, addSession } =
    useWorkspace();
  const latestAnalysed = sessions.find((s) => Boolean(s.analysis)) ?? null;
  const activeBackend =
    analysisDraft.backendAnalysis ?? latestAnalysed?.analysis ?? null;

  const [entries, setEntries] = useState<ScopeComparisonEntry[]>(
    () => loadScopeComparison() ?? DEMO_SCOPE_COMPARISON
  );
  const [history, setHistory] = useState<ScopeChangeHistoryEvent[]>(() =>
    loadScopeHistory()
  );
  const [proposedText, setProposedText] = useState('');
  const [isComparing, setIsComparing] = useState(false);
  const [compareNotice, setCompareNotice] = useState<{
    tone: 'info' | 'warning' | 'error' | 'success';
    title: string;
    message: string;
  } | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const backendConfigured = briefReadyApi.isConfigured();
  const impactSummary = useMemo(() => calculateScopeImpact(entries), [entries]);

  const activeBaselineBrief =
    loadEditableBrief() ?? activeBackend?.briefFields ?? DEMO_ORIGINAL_BRIEF_FIELDS;

  const persistComparison = (
    nextEntries: ScopeComparisonEntry[],
    nextHistory: ScopeChangeHistoryEvent[]
  ) => {
    setEntries(nextEntries);
    setHistory(nextHistory);
    try {
      saveScopeComparison(nextEntries);
      saveScopeHistory(nextHistory);
      setStorageWarning(null);
    } catch {
      setStorageWarning('Could not save scope comparison state to browser storage.');
    }
  };

  const handleDecision = (
    entryId: string,
    reviewState: ReviewDecisionState,
    approvalStage: ApprovalStage
  ) => {
    const currentBrief =
      loadEditableBrief() ??
      activeBackend?.briefFields ??
      DEMO_ORIGINAL_BRIEF_FIELDS;
    const currentChecklist =
      loadChecklist() ?? activeBackend?.checklist ?? DEMO_CONFIRMED_CHECKLIST;

    const result = decideScopeComparisonEntry({
      entries,
      history,
      currentBrief,
      currentChecklist,
      entryId,
      reviewState,
      approvalStage,
    });

    persistComparison(result.entries, result.history);

    if (result.baselineUpdated) {
      try {
        saveEditableBrief(result.briefFields);
        saveChecklist(result.checklist);
      } catch {
        setStorageWarning(
          'Could not save updated baseline brief to browser storage.'
        );
      }

      if (activeBackend) {
        const updatedAnalysis = {
          ...activeBackend,
          briefFields: result.briefFields,
          checklist: result.checklist,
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
      }
    }

    const blockedBaselineApply =
      reviewState === 'approved' &&
      approvalStage === 'client_confirmed' &&
      !result.baselineUpdated;

    setCompareNotice({
      tone: blockedBaselineApply
        ? 'warning'
        : reviewState === 'approved' && approvalStage === 'client_confirmed'
          ? 'success'
          : 'info',
      title: blockedBaselineApply
        ? 'Manual baseline review required'
        : 'Scope decision recorded',
      message: result.notice,
    });
  };

  const handleRunComparison = async (event: React.FormEvent) => {
    event.preventDefault();
    setCompareNotice(null);

    if (!backendConfigured) {
      setCompareNotice({
        tone: 'info',
        title: 'Backend endpoint not connected',
        message:
          'Configure VITE_API_BASE_URL to run live comparisons via POST /scope/compare.',
      });
      return;
    }

    setIsComparing(true);
    try {
      const baselineBrief =
        loadEditableBrief() ??
        activeBackend?.briefFields ??
        DEMO_ORIGINAL_BRIEF_FIELDS;
      const response = await briefReadyApi.scopeCompare({
        baselineBrief,
        proposedRequestText: proposedText,
      });
      const parsed = safeParseJson(await response.text());
      if (!parsed.ok) {
        throw new Error(parsed.error);
      }
      const validated = validateApiScopeCompareResponse(parsed.data);
      if (!validated.ok) {
        throw new Error(validated.error);
      }

      const freshEntries = validated.data.entries.map((entry) => ({
        ...entry,
        approvalStage: 'approval_requested' as const,
        appliedToBaseline: false,
      }));

      persistComparison(freshEntries, history);
      setCompareNotice(
        validated.data.analysisMode === 'rules_only_fallback'
          ? {
              tone: 'warning',
              title: 'Rules-only scope comparison',
              message:
                validated.data.fallbackReason ??
                'AI comparison was unavailable; deterministic rules compared the text instead.',
            }
          : {
              tone: 'success',
              title: 'Scope comparison complete',
              message:
                validated.data.impactSummary.summaryText ||
                `Found ${freshEntries.length} proposed scope change(s). All items start as Proposed.`,
            }
      );
    } catch (error) {
      setCompareNotice({
        tone: 'error',
        title: 'Scope comparison failed',
        message:
          error instanceof Error
            ? error.message
            : 'Could not compare scope revisions.',
      });
    } finally {
      setIsComparing(false);
    }
  };

  const proposedEntries = entries.filter(
    (entry) => entry.reviewState === 'proposed'
  );
  const approvedEntries = entries.filter(
    (entry) => entry.reviewState === 'approved'
  );
  const declinedEntries = entries.filter(
    (entry) => entry.reviewState === 'declined'
  );

  const renderEntryCard = (entry: ScopeComparisonEntry) => {
    const kindMeta = KIND_META[entry.kind];
    const Icon = kindMeta.icon;
    const isClientConfirmed =
      entry.reviewState === 'approved' &&
      entry.approvalStage === 'client_confirmed';
    const isInternalOnly =
      entry.reviewState === 'approved' &&
      entry.approvalStage !== 'client_confirmed';

    return (
      <article
        key={entry.id}
        className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-[var(--shadow-card)]"
      >
        {/* Entry Header */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant bg-light-surface-container-low px-gutter-lg py-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span
              className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 font-mono text-mono-sm ${kindMeta.pillClass}`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{kindMeta.pillLabel}</span>
            </span>
            {entry.targetBriefSection ? (
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                section: {entry.targetBriefSection}
              </span>
            ) : null}
            <h3 className="font-title text-title-md text-light-on-surface">
              {entry.area}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-xs">
            {isClientConfirmed ? (
              <>
                <span className="rounded-sm border border-light-outline-variant bg-light-surface-container px-2 py-0.5 font-label text-label-sm text-light-on-surface">
                  Internal: Verified
                </span>
                <span className="inline-flex items-center gap-1 rounded-sm bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Client: Confirmed &amp; Applied</span>
                </span>
              </>
            ) : isInternalOnly ? (
              <>
                <span className="rounded-sm border border-light-outline-variant bg-light-surface-container px-2 py-0.5 font-label text-label-sm text-light-on-surface">
                  Internal: Decision Recorded
                </span>
                <span className="inline-flex items-center gap-1 rounded-sm bg-warning-container px-2 py-0.5 font-label text-label-sm text-on-warning-container">
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Client: Awaiting Sign-off</span>
                </span>
              </>
            ) : entry.reviewState === 'declined' ? (
              <span className="rounded-sm bg-light-error-container px-2 py-0.5 font-label text-label-sm text-light-on-error-container">
                Declined · Excluded from Baseline
              </span>
            ) : (
              <span className="rounded-sm bg-warning-container px-2 py-0.5 font-label text-label-sm text-on-warning-container">
                Proposed · Awaiting Review
              </span>
            )}
          </div>
        </div>

        {/* 3-Column Comparison Grid */}
        <div className="grid grid-cols-1 gap-gutter-lg p-gutter-lg md:grid-cols-12">
          <div className="flex flex-col gap-gutter-xs md:col-span-4">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Original Baseline
            </span>
            {entry.beforeText ? (
              <p
                className={`font-body text-body-sm ${
                  entry.kind === 'removed' || entry.kind === 'modified'
                    ? 'text-light-on-surface-variant line-through'
                    : 'text-light-on-surface'
                }`}
              >
                {entry.beforeText}
              </p>
            ) : (
              <p className="font-body text-body-sm italic text-light-on-surface-variant">
                Not present in baseline brief.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-gutter-xs md:col-span-4">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Proposed Revision
            </span>
            {entry.afterText ? (
              <p className="font-body text-body-sm text-light-on-surface">
                {entry.afterText}
              </p>
            ) : (
              <p className="font-body text-body-sm italic text-light-on-surface-variant">
                No revised text specified.
              </p>
            )}
            <span className="font-mono text-mono-sm text-light-tertiary">
              {entry.evidenceNote}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs border-t border-light-outline-variant pt-gutter-md md:col-span-4 md:border-t-0 md:border-l md:pt-0 md:pl-gutter-lg">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Impact Analysis
            </span>
            <p className="font-body text-body-sm text-light-on-surface">
              {entry.potentialImpact}
            </p>
          </div>
        </div>

        {/* Action Controls Footer */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-t border-light-outline-variant bg-light-surface-container-low/60 px-gutter-lg py-gutter-sm">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            {isInternalOnly
              ? 'Baseline brief remains unchanged until actual client confirmation arrives.'
              : isClientConfirmed
                ? 'Applied to baseline brief and deliverables checklist.'
                : 'Select an action below after reviewing with the client.'}
          </span>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            {entry.reviewState === 'proposed' ? (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    handleDecision(entry.id, 'approved', 'internal_recorded')
                  }
                >
                  Record internal approval
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    handleDecision(entry.id, 'approved', 'client_confirmed')
                  }
                >
                  Confirm client approval
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() =>
                    handleDecision(entry.id, 'declined', 'approval_requested')
                  }
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Decline</span>
                </Button>
              </>
            ) : (
              <>
                {isInternalOnly ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      handleDecision(entry.id, 'approved', 'client_confirmed')
                    }
                  >
                    Confirm client approval
                  </Button>
                ) : null}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    handleDecision(entry.id, 'proposed', 'approval_requested')
                  }
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reopen to Proposed</span>
                </Button>
              </>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-gutter-xl">
      <PageHeader
        eyebrow={
          backendConfigured
            ? 'Scope Governance · Baseline Comparison'
            : 'Scope Governance · Demo Preview'
        }
        title="Scope Comparison"
        description="Compare a revised client request against your baseline brief. Internal technical review is tracked separately from actual client confirmation."
        actions={
          <>
            <Link
              to="/insights/traceability"
              className="inline-flex min-h-[36px] items-center rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface transition-colors hover:bg-light-surface-container-low"
            >
              Traceability
            </Link>
            <Link
              to="/insights/changes"
              className="inline-flex min-h-[36px] items-center rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface transition-colors hover:bg-light-surface-container-low"
            >
              Change Requests
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                persistComparison(DEMO_SCOPE_COMPARISON, []);
                setCompareNotice(null);
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset demo</span>
            </Button>
          </>
        }
      />

      {!backendConfigured ? (
        <SectionNotice
          tone="warning"
          title="Demo fixture · Pending /scope/compare backend"
        >
          Entries below are illustrative examples so you can review the comparison
          ledger and human approval controls. Configure{' '}
          <code className="font-mono text-mono-sm">VITE_API_BASE_URL</code> to
          compare live follow-up requests.
        </SectionNotice>
      ) : null}

      {/* 2-Column Baseline vs Proposed Summary Strip */}
      <section className="grid grid-cols-1 gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-lg md:grid-cols-2">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-mono text-mono-sm text-light-on-surface-variant">
            CURRENT BASELINE BRIEF
          </span>
          <span className="font-title text-title-lg text-light-on-surface">
            {activeBackend
              ? `Active ${activeBackend.projectType} Brief`
              : 'Demo Baseline Snapshot'}
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            {
              Object.values(activeBaselineBrief).filter(
                (v) => v.trim() && v.trim() !== 'To be confirmed'
              ).length
            }{' '}
            of 7 brief sections populated · Protected against unconfirmed edits
          </span>
        </div>

        <div className="flex flex-col gap-gutter-xs md:border-l md:border-light-outline-variant md:pl-gutter-lg">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-mono-sm text-light-primary">
              PROPOSED COMPARISON IMPACT
            </span>
            <span className="font-mono text-mono-sm uppercase text-light-primary">
              Risk: {impactSummary.overallRiskLevel}
            </span>
          </div>
          <span className="font-title text-title-lg text-light-on-surface tabular-nums">
            {impactSummary.addedCount} Added · {impactSummary.modifiedCount}{' '}
            Modified · {impactSummary.removedCount} Removed
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            {impactSummary.summaryText}
          </span>
        </div>
      </section>

      {/* Run Scope Comparison Form */}
      <Card padding="lg">
        <form onSubmit={handleRunComparison} className="space-y-gutter-md">
          <div className="space-y-1">
            <h2 className="font-headline text-headline-md font-semibold text-light-on-surface">
              Compare a Revised Client Request
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Paste a client follow-up message or revised scope request (at least 15
              characters). Every detected change starts strictly as{' '}
              <strong className="font-medium text-light-on-surface">Proposed</strong>.
            </p>
          </div>

          <textarea
            rows={4}
            value={proposedText}
            onChange={(event) => setProposedText(event.target.value)}
            placeholder="Paste revised scope details or requested additions/removals…"
            aria-label="Revised client request text"
            className="w-full resize-y rounded border border-light-outline bg-light-surface-container-lowest p-gutter-md font-body text-body-md leading-relaxed text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
          />

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={isComparing || !proposedText.trim()}
            >
              {isComparing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Comparing against baseline…</span>
                </>
              ) : (
                <>
                  <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
                  <span>Compare against baseline brief</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </Card>

      {compareNotice ? (
        <SectionNotice tone={compareNotice.tone} title={compareNotice.title}>
          {compareNotice.message}
        </SectionNotice>
      ) : null}

      {storageWarning ? (
        <SectionNotice tone="error" title="Storage warning">
          {storageWarning}
        </SectionNotice>
      ) : null}

      {/* Proposed Section */}
      <section className="space-y-gutter-md">
        <div className="space-y-1">
          <h2 className="font-headline text-headline-md font-semibold text-light-on-surface">
            Proposed Changes (Awaiting Decision) — {proposedEntries.length}
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Never automatically promoted into the baseline brief.
          </p>
        </div>

        {proposedEntries.length > 0 ? (
          <div className="space-y-gutter-md">
            {proposedEntries.map(renderEntryCard)}
          </div>
        ) : (
          <Card tone="ivory" padding="md">
            <p className="font-body text-body-md text-light-on-surface-variant">
              No proposed changes awaiting review.
            </p>
          </Card>
        )}
      </section>

      {/* Approved Section */}
      <section className="space-y-gutter-md border-t border-light-outline-variant pt-gutter-lg">
        <div className="flex items-center gap-gutter-sm">
          <CheckCircle2 className="h-5 w-5 text-light-secondary" aria-hidden="true" />
          <h2 className="font-headline text-headline-md font-semibold text-light-on-surface">
            Approved Changes — {approvedEntries.length}
          </h2>
        </div>

        {approvedEntries.length > 0 ? (
          <div className="space-y-gutter-md">
            {approvedEntries.map(renderEntryCard)}
          </div>
        ) : (
          <Card tone="ivory" padding="md">
            <p className="font-body text-body-md text-light-on-surface-variant">
              No changes have been approved yet.
            </p>
          </Card>
        )}
      </section>

      {/* Declined Section */}
      <section className="space-y-gutter-md border-t border-light-outline-variant pt-gutter-lg">
        <div className="flex items-center gap-gutter-sm">
          <XCircle className="h-5 w-5 text-light-error" aria-hidden="true" />
          <h2 className="font-headline text-headline-md font-semibold text-light-on-surface">
            Declined Changes (Excluded from Baseline) — {declinedEntries.length}
          </h2>
        </div>

        {declinedEntries.length > 0 ? (
          <div className="space-y-gutter-md">
            {declinedEntries.map(renderEntryCard)}
          </div>
        ) : (
          <Card tone="ivory" padding="md">
            <p className="font-body text-body-md text-light-on-surface-variant">
              No changes have been declined.
            </p>
          </Card>
        )}
      </section>

      {/* Scope Review History */}
      {history.length > 0 ? (
        <Card padding="lg" className="space-y-gutter-sm">
          <h2 className="font-headline text-headline-md font-semibold text-light-on-surface">
            Scope Review History
          </h2>
          <ul className="divide-y divide-light-outline-variant font-body text-body-sm text-light-on-surface-variant">
            {history.map((ev) => (
              <li key={ev.id} className="flex flex-wrap gap-x-2 py-2">
                <span className="font-mono text-mono-sm tabular-nums">
                  {formatTimestamp(ev.timestamp)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-light-on-surface">{ev.area}</span>
                <span aria-hidden="true">·</span>
                <span>{ev.note}</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}