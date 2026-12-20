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
  demo_fixture: 'text-[#8C5B4A]',
  verified_backend: 'text-[#4D5E41]',
  local_heuristic: 'text-[#7C6024]',
  mixed: 'text-[#542846]',
  none: 'text-[#77716E]',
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
            className="font-editorial text-[19px] font-medium tracking-[-0.01em] text-[#292329]"
          >
            Requirement Distribution
          </h4>
          <p className="text-[13px] leading-[1.5] text-[#66605D]">
            Understand which areas of the project are covered by the client&apos;s request.
          </p>
        </div>

        <p
          className={`inline-flex shrink-0 items-center gap-1.5 text-[11.5px] font-semibold ${SOURCE_STYLE_MAP[sourceInfo.kind]}`}
          title={sourceInfo.detail}
        >
          <SourceIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{sourceInfo.label}</span>
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDE6DB] pb-3 text-[12px] text-[#66605D]">
        <p className="tabular-nums">{scopeNote}</p>
        {selectedCategory && onSelectCategory ? (
          <button
            type="button"
            onClick={() => onSelectCategory(null)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-[#542846] transition-colors hover:bg-[#F3E9EE] cursor-pointer"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            <span>Clear category filter</span>
          </button>
        ) : null}
      </div>

      {metrics.total === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DDD3C5] bg-[#FAF7F2] px-5 py-7 text-center">
          <BarChart3 className="h-5 w-5 text-[#8C847E]" aria-hidden="true" />
          <p className="mt-2 text-[14px] font-medium text-[#292329]">
            {isFilteredByStatus
              ? `No ${STATUS_CHART_LABELS[activeStatusFilter].toLowerCase()} findings across categories`
              : 'No category data available yet'}
          </p>
          <p className="mt-1 max-w-[44ch] text-[12.5px] leading-[1.5] text-[#66605D]">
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
                  <span className="w-[126px] shrink-0 truncate text-left text-[12.5px] font-medium text-[#3C3538] sm:w-[146px]">
                    {item.label}
                  </span>

                  <span
                    className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-[#F2EDE3]"
                    aria-hidden="true"
                  >
                    <span
                      className={`block h-full rounded-full transition-[width,background-color] duration-300 ease-out ${
                        isSelected
                          ? 'bg-[#351D35]'
                          : isHovered
                            ? 'bg-[#431F37]'
                            : 'bg-[#542846]'
                      }`}
                      style={{ width: isZero ? '0%' : `${Math.max(barPercent, 5)}%` }}
                    />
                  </span>

                  <span
                    className={`w-7 shrink-0 text-right font-mono text-[12.5px] tabular-nums ${
                      isZero ? 'text-[#9B938D]' : 'font-medium text-[#292329]'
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
                      className={`flex min-h-[34px] w-full items-center gap-3 rounded-lg px-2 py-1 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#F3E9EE] ring-1 ring-[#542846]/30'
                          : 'hover:bg-[#FAF7F2]'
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
                      className="flex min-h-[32px] w-full items-center gap-3 rounded-lg px-2 py-1 outline-none hover:bg-[#FAF7F2] focus-visible:bg-[#FAF7F2]"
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
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F7F2E9] px-3.5 py-2 text-[12px] text-[#5F5855]"
          >
            {activeDatum ? (
              <p>
                <span className="font-semibold text-[#292329]">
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
