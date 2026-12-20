import {
  CheckCircle2,
  GitCompareArrows,
  Loader2,
  MinusCircle,
  PlusCircle,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';
import { SectionNotice } from '../components/SectionNotice';
import {
  DEMO_ORIGINAL_BRIEF_FIELDS,
  DEMO_SCOPE_COMPARISON,
} from '../data/demoFixtures';
import { briefReadyApi } from '../services/apiService';
import {
  loadEditableBrief,
  loadScopeComparison,
  saveScopeComparison,
} from '../services/storageService';
import type {
  BackendScopeCompareResponse,
  ReviewDecisionState,
  ScopeComparisonEntry,
} from '../types';
import { isPlainObject, safeParseJson } from '../utils/apiResponseGuard';

const KIND_META = {
  added: {
    label: 'Added requirement',
    color: 'text-[#4D5E41]',
    icon: PlusCircle,
  },
  removed: {
    label: 'Removed requirement',
    color: 'text-[#A85134]',
    icon: MinusCircle,
  },
  modified: {
    label: 'Modified requirement',
    color: 'text-[#8C6E2C]',
    icon: RefreshCw,
  },
} as const;

function isValidScopeCompareResponse(data: unknown): data is BackendScopeCompareResponse {
  return isPlainObject(data) && Array.isArray(data.entries);
}

export function ScopeComparisonPage() {
  const [entries, setEntries] = useState<ScopeComparisonEntry[]>(
    () => loadScopeComparison() ?? DEMO_SCOPE_COMPARISON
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

  const persist = (next: ScopeComparisonEntry[]) => {
    setEntries(next);
    try {
      saveScopeComparison(next);
      setStorageWarning(null);
    } catch {
      setStorageWarning('Could not save review states to browser storage.');
    }
  };

  const updateReviewState = (id: string, nextState: ReviewDecisionState) => {
    persist(
      entries.map((entry) =>
        entry.id === id ? { ...entry, reviewState: nextState } : entry
      )
    );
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
      const baselineBrief = loadEditableBrief() ?? DEMO_ORIGINAL_BRIEF_FIELDS;
      const response = await briefReadyApi.scopeCompare({
        baselineBrief,
        proposedRequestText: proposedText,
      });
      const parsed = safeParseJson(await response.text());
      if (!parsed.ok || !isValidScopeCompareResponse(parsed.data)) {
        throw new Error('Backend returned an unexpected scope comparison payload.');
      }

      persist(parsed.data.entries);
      setCompareNotice(
        parsed.data.analysisMode === 'rules_only_fallback'
          ? {
              tone: 'warning',
              title: 'Rules-only scope comparison',
              message:
                parsed.data.fallbackReason ??
                'AI comparison was unavailable; deterministic rules compared the text instead.',
            }
          : {
              tone: 'success',
              title: 'Scope comparison complete',
              message: `Found ${parsed.data.entries.length} proposed scope change(s). All items remain awaiting human review.`,
            }
      );
    } catch (error) {
      setCompareNotice({
        tone: 'error',
        title: 'Scope comparison failed',
        message:
          error instanceof Error ? error.message : 'Could not compare scope revisions.',
      });
    } finally {
      setIsComparing(false);
    }
  };

  const proposedEntries = entries.filter((entry) => entry.reviewState === 'proposed');
  const reviewedEntries = entries.filter((entry) => entry.reviewState !== 'proposed');

  const renderEntryCard = (entry: ScopeComparisonEntry) => {
    const kindMeta = KIND_META[entry.kind];
    const Icon = kindMeta.icon;
    return (
      <Card key={entry.id} padding="md" className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className={`inline-flex items-center gap-1.5 text-[12.5px] font-semibold ${kindMeta.color}`}>
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{kindMeta.label}</span>
            </div>
            <h3 className="font-editorial text-[19px] font-medium text-[#292329]">
              {entry.area}
            </h3>
          </div>

          <label className="flex shrink-0 items-center gap-2 text-[12.5px] text-[#66605D]">
            <span>Review state:</span>
            <select
              value={entry.reviewState}
              onChange={(event) =>
                updateReviewState(entry.id, event.target.value as ReviewDecisionState)
              }
              className="min-h-[36px] rounded-lg border border-[#DDD3C5] bg-[#FAF7F2] px-2.5 py-1 text-[13px] font-medium text-[#292329] focus:border-[#542846] focus:bg-white focus:outline-none"
            >
              <option value="proposed">Proposed</option>
              <option value="approved">Approved</option>
              <option value="declined">Declined</option>
            </select>
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {entry.beforeText ? (
            <div className="rounded-xl border border-[#EDE6DB] bg-[#FAF7F2] px-3.5 py-2.5 text-[13.5px]">
              <p className="text-[12px] font-medium text-[#77716E]">Previous scope</p>
              <p className="mt-1 text-[#4B4543]">{entry.beforeText}</p>
            </div>
          ) : null}
          {entry.afterText ? (
            <div className="rounded-xl border border-[#EDE6DB] bg-[#F7F2E9] px-3.5 py-2.5 text-[13.5px]">
              <p className="text-[12px] font-medium text-[#542846]">Revised text</p>
              <p className="mt-1 text-[#292329]">{entry.afterText}</p>
            </div>
          ) : null}
        </div>

        <p className="text-[13.5px] leading-[1.55] text-[#66605D]">
          <span className="font-medium text-[#351D35]">Potential impact: </span>
          {entry.potentialImpact}
        </p>
        <p className="text-[12.5px] text-[#77716E]">{entry.evidenceNote}</p>
      </Card>
    );
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={backendConfigured ? 'Insights · Scope diff' : 'Insights · Demo preview'}
        title="Scope comparison"
        description="Compare a revised client request against your baseline project brief. Proposed changes stay separate from approved decisions."
        actions={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              persist(DEMO_SCOPE_COMPARISON);
              setCompareNotice(null);
            }}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset demo comparison</span>
          </Button>
        }
      />

      {!backendConfigured ? (
        <SectionNotice tone="warning" title="Demo fixture · Pending /scope/compare backend">
          Entries below are illustrative examples so you can review the comparison layout
          and manual review controls. Configure{' '}
          <code className="font-mono text-[12.5px]">VITE_API_BASE_URL</code> to compare
          real requests.
        </SectionNotice>
      ) : null}

      <Card padding="lg">
        <form onSubmit={handleRunComparison} className="space-y-4">
          <div className="space-y-1">
            <h2 className="font-editorial text-[21px] font-medium text-[#292329]">
              Compare a revised client request
            </h2>
            <p className="text-[13.5px] text-[#66605D]">
              Compares your pasted revision text against the current project brief in
              local storage. Every detected change starts as <strong>Proposed</strong>.
            </p>
          </div>

          <textarea
            rows={4}
            value={proposedText}
            onChange={(event) => setProposedText(event.target.value)}
            placeholder="Paste a client follow-up message or revised scope request (at least 15 characters)…"
            aria-label="Revised client request text"
            className="w-full resize-y rounded-xl border border-[#DDD3C5] bg-[#FFFEFC] px-3.5 py-2.5 text-[14px] leading-[1.6] text-[#292329] placeholder:text-[#968E88] focus:border-[#542846] focus:bg-white focus:outline-none"
          />

          <div className="flex justify-end">
            <Button type="submit" disabled={isComparing || !proposedText.trim()}>
              {isComparing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Comparing…</span>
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

      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="font-editorial text-[22px] font-medium text-[#292329]">
            Proposed changes (awaiting decision)
          </h2>
          <p className="text-[14px] text-[#66605D]">
            Never automatically approved into baseline scope.
          </p>
        </div>

        {proposedEntries.length > 0 ? (
          <div className="space-y-4">{proposedEntries.map(renderEntryCard)}</div>
        ) : (
          <Card tone="ivory" padding="md">
            <p className="text-[14px] text-[#66605D]">
              No proposed changes awaiting review.
            </p>
          </Card>
        )}
      </section>

      <section className="space-y-4 border-t border-[#E6DDD0] pt-6">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-[#5C6C4F]" aria-hidden="true" />
          <h2 className="font-editorial text-[22px] font-medium text-[#292329]">
            Reviewed decisions
          </h2>
        </div>

        {reviewedEntries.length > 0 ? (
          <div className="space-y-4">{reviewedEntries.map(renderEntryCard)}</div>
        ) : (
          <Card tone="ivory" padding="md">
            <p className="text-[14px] text-[#66605D]">
              No changes have been explicitly approved or declined yet.
            </p>
          </Card>
        )}
      </section>
    </div>
  );
}