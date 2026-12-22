import { AlertCircle, BarChart3, Info, ShieldCheck, X } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Card } from '../Card';
import type {
  AnalysisFinding,
  FindingCategory,
  RequirementStatus,
  VerificationTrustSummary,
} from '../../types';
import {
  computeCategoryDistribution,
  formatChartPercentage,
  getChartDataSourceInfo,
  STATUS_CHART_LABELS,
  type ChartDataSourceKind,
} from '../../utils/chartMetrics';

interface RequirementDistributionChartProps {
  findings: readonly AnalysisFinding[];
  totalFindingsCount: number;
  activeStatusFilter: 'all' | RequirementStatus;
  selectedCategory?: FindingCategory | null;
  onSelectCategory?: (category: FindingCategory | null) => void;
  isDemoFixture?: boolean;
  trustSummary?: VerificationTrustSummary | null;
}

const SOURCE_STYLE_MAP: Record<ChartDataSourceKind, string> = {
  demo_fixture: 'text-light-primary',
  verified_backend: 'text-success',
  local_heuristic: 'text-warning',
  mixed: 'text-light-tertiary',
  none: 'text-light-on-surface-variant',
};

export function RequirementDistributionChart({
  findings,
  totalFindingsCount,
  activeStatusFilter,
  selectedCategory = null,
  onSelectCategory,
  isDemoFixture = false,
  trustSummary = null,
}: RequirementDistributionChartProps) {
  const titleId = useId();
  const [hoveredCategory, setHoveredCategory] = useState<FindingCategory | null>(null);

  const metrics = useMemo(() => computeCategoryDistribution(findings), [findings]);
  const sourceInfo = useMemo(
    () => getChartDataSourceInfo(findings, { isDemoFixture, trustSummary }),
    [findings, isDemoFixture, trustSummary]
  );

  const isFilteredByStatus = activeStatusFilter !== 'all';
  const activeDatum = hoveredCategory
    ? metrics.items.find((item) => item.category === hoveredCategory) ?? null
    : selectedCategory
      ? metrics.items.find((item) => item.category === selectedCategory) ?? null
      : null;

  const SourceIcon =
    sourceInfo.kind === 'verified_backend'
      ? ShieldCheck
      : sourceInfo.kind === 'demo_fixture'
        ? AlertCircle
        : Info;

  const scopeNote = isFilteredByStatus
    ? `Showing ${metrics.total} of ${totalFindingsCount} findings (${STATUS_CHART_LABELS[activeStatusFilter]} filter active)`
    : `Showing all ${metrics.total} ${metrics.total === 1 ? 'finding' : 'findings'}`;

  const summarySentence = `${scopeNote}. Covered ${metrics.coveredCategories} of ${metrics.items.length} categories. ${metrics.items
    .map((item) => `${item.label}: ${item.count}`)
    .join(', ')}.`;

  return (
    <Card padding="md" className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h4
            id={titleId}
            className="font-headline text-title-lg font-semibold text-light-on-surface"
          >
            Requirement Distribution
          </h4>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Understand which areas of the project are covered by the client&apos;s request.
          </p>
        </div>

        <p
          className={`inline-flex shrink-0 items-center gap-1.5 font-mono text-mono-sm ${SOURCE_STYLE_MAP[sourceInfo.kind]}`}
          title={sourceInfo.detail}
        >
          <SourceIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{sourceInfo.label}</span>
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-3 font-mono text-mono-sm text-light-on-surface-variant">
        <p className="tabular-nums">{scopeNote}</p>
        {selectedCategory && onSelectCategory ? (
          <button
            type="button"
            onClick={() => onSelectCategory(null)}
            className="inline-flex items-center gap-1 rounded px-2 py-1 font-label text-label-sm text-light-primary transition-colors hover:bg-light-surface-container-low cursor-pointer"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            <span>Clear category filter</span>
          </button>
        ) : null}
      </div>

      {metrics.total === 0 ? (
        <div className="flex flex-col items-center justify-center rounded border border-dashed border-light-outline bg-light-surface-container-low px-5 py-7 text-center">
          <BarChart3 className="h-5 w-5 text-light-on-surface-variant" aria-hidden="true" />
          <p className="mt-2 font-title text-title-md text-light-on-surface">
            {isFilteredByStatus
              ? `No ${STATUS_CHART_LABELS[activeStatusFilter].toLowerCase()} findings across categories`
              : 'No category data available yet'}
          </p>
          <p className="mt-1 max-w-[44ch] font-body text-body-sm text-light-on-surface-variant">
            {isFilteredByStatus
              ? 'Switch back to All to inspect the full category breakdown.'
              : 'Categories with zero findings are not inferred as confirmed.'}
          </p>
        </div>
      ) : (
        <figure aria-labelledby={titleId} className="space-y-3">
          <ul className="space-y-2" aria-label="Findings count by category">
            {metrics.items.map((item) => {
              const barPercent =
                metrics.maxCount > 0 ? (item.count / metrics.maxCount) * 100 : 0;
              const isZero = item.count === 0;
              const isSelected = selectedCategory === item.category;
              const isHovered = hoveredCategory === item.category;
              const canFilter = Boolean(onSelectCategory);

              const content = (
                <>
                  <span className="w-[126px] shrink-0 truncate text-left font-label text-label-md text-light-on-surface sm:w-[146px]">
                    {item.label}
                  </span>

                  <span
                    className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-light-surface-container"
                    aria-hidden="true"
                  >
                    <span
                      className={`block h-full rounded-full transition-[width,background-color] duration-200 ease-out ${
                        isSelected
                          ? 'bg-light-tertiary'
                          : isHovered
                            ? 'bg-light-primary-container'
                            : 'bg-light-primary'
                      }`}
                      style={{ width: isZero ? '0%' : `${Math.max(barPercent, 5)}%` }}
                    />
                  </span>

                  <span
                    className={`w-7 shrink-0 text-right font-mono text-mono-sm tabular-nums ${
                      isZero
                        ? 'text-light-on-surface-variant/60'
                        : 'font-medium text-light-on-surface'
                    }`}
                  >
                    {item.count}
                  </span>
                </>
              );

              return (
                <li key={item.category}>
                  {canFilter ? (
                    <button
                      type="button"
                      onClick={() =>
                        onSelectCategory?.(isSelected ? null : item.category)
                      }
                      onMouseEnter={() => setHoveredCategory(item.category)}
                      onMouseLeave={() => setHoveredCategory(null)}
                      onFocus={() => setHoveredCategory(item.category)}
                      onBlur={() => setHoveredCategory(null)}
                      aria-pressed={isSelected}
                      aria-label={`${item.label}: ${item.count} ${
                        item.count === 1 ? 'finding' : 'findings'
                      } (${formatChartPercentage(item.percentage)}). ${
                        isSelected ? 'Click to clear filter.' : 'Click to filter findings.'
                      }`}
                      className={`flex min-h-[34px] w-full items-center gap-3 rounded px-2 py-1 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-light-surface-variant/60 ring-1 ring-light-primary/40'
                          : 'hover:bg-light-surface-container-low'
                      }`}
                    >
                      {content}
                    </button>
                  ) : (
                    <div
                      tabIndex={0}
                      onMouseEnter={() => setHoveredCategory(item.category)}
                      onMouseLeave={() => setHoveredCategory(null)}
                      onFocus={() => setHoveredCategory(item.category)}
                      onBlur={() => setHoveredCategory(null)}
                      className="flex min-h-[32px] w-full items-center gap-3 rounded px-2 py-1 outline-none hover:bg-light-surface-container-low focus-visible:bg-light-surface-container-low"
                    >
                      {content}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-2 rounded border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 font-body text-body-sm text-light-on-surface-variant"
          >
            {activeDatum ? (
              <p>
                <span className="font-semibold text-light-on-surface">
                  {activeDatum.label}:
                </span>{' '}
                {activeDatum.count} {activeDatum.count === 1 ? 'finding' : 'findings'} (
                {formatChartPercentage(activeDatum.percentage)} of shown findings)
                {activeDatum.count === 0
                  ? ' — not inferred as confirmed.'
                  : onSelectCategory
                    ? selectedCategory === activeDatum.category
                      ? ' — filter active.'
                      : ' — click bar to filter.'
                    : ''}
              </p>
            ) : (
              <p>
                {metrics.coveredCategories} of {metrics.items.length} categories
                covered · {metrics.emptyCategories} with zero findings.
                {onSelectCategory ? ' Select a category to narrow the list below.' : ''}
              </p>
            )}
          </div>

          <figcaption className="sr-only">{summarySentence}</figcaption>
        </figure>
      )}
    </Card>
  );
}