import { CheckCircle2, MinusCircle, PlusCircle, RefreshCw, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';
import { SectionNotice } from '../components/SectionNotice';
import { DEMO_SCOPE_COMPARISON } from '../data/demoFixtures';
import {
  loadScopeComparison,
  saveScopeComparison,
} from '../services/storageService';
import type { ReviewDecisionState, ScopeComparisonEntry } from '../types';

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

export function ScopeComparisonPage() {
  const [entries, setEntries] = useState<ScopeComparisonEntry[]>(
    () => loadScopeComparison() ?? DEMO_SCOPE_COMPARISON
  );
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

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
        eyebrow="Insights · Demo preview"
        title="Scope comparison"
        description="Review added, removed, and modified requirements between scope revisions. Proposed changes stay separate from approved decisions."
        actions={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => persist(DEMO_SCOPE_COMPARISON)}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset demo comparison</span>
          </Button>
        }
      />

      <SectionNotice tone="warning" title="Demo fixture · Pending /scope/compare backend">
        Entries below are illustrative examples so you can review the comparison layout
        and manual review controls. Live diff verification requires the backend service.
      </SectionNotice>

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
              All demo items have been moved to the reviewed section below.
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
