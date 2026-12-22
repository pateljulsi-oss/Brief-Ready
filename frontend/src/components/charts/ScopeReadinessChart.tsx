import { AlertCircle, ArrowRight, FileSearch, Info, ShieldCheck } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../Card';
import type {
  AnalysisFinding,
  RequirementStatus,
  VerificationTrustSummary,
} from '../../types';
import {
  computeScopeReadinessMetrics,
  formatChartPercentage,
  getChartDataSourceInfo,
  type ChartDataSourceKind,
} from '../../utils/chartMetrics';

interface ScopeReadinessChartProps {
  findings: readonly AnalysisFinding[];
  savedDraftCount: number;
  sessionScopeLabel?: string;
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

const METRIC_COLOR_MAP: Record<RequirementStatus, string> = {
  confirmed: 'text-success',
  unclear: 'text-warning',
  missing: 'text-light-error',
};

export function ScopeReadinessChart({
  findings,
  savedDraftCount,
  sessionScopeLabel,
  isDemoFixture = false,
  trustSummary = null,
}: ScopeReadinessChartProps) {
  const titleId = useId();
  const [hoveredStatus, setHoveredStatus] = useState<RequirementStatus | null>(null);

  const metrics = useMemo(() => computeScopeReadinessMetrics(findings), [findings]);
  const sourceInfo = useMemo(
    () => getChartDataSourceInfo(findings, { isDemoFixture, trustSummary }),
    [findings, isDemoFixture, trustSummary]
  );

  const activeDatum = hoveredStatus
    ? metrics.segments.find((segment) => segment.status === hoveredStatus) ?? null
    : null;

  const SourceIcon =
    sourceInfo.kind === 'verified_backend'
      ? ShieldCheck
      : sourceInfo.kind === 'demo_fixture'
        ? AlertCircle
        : Info;

  const draftSummaryText =
    savedDraftCount === 0
      ? 'No saved request drafts are stored in this browser yet.'
      : `${savedDraftCount} saved request ${
          savedDraftCount === 1 ? 'draft is' : 'drafts are'
        } stored locally (request text only — extracted findings await backend verification).`;

  const summarySentence =
    metrics.total > 0 && metrics.readinessPercentage !== null
      ? `Requirement-clarity indicator: ${formatChartPercentage(
          metrics.readinessPercentage
        )} (${metrics.confirmed} confirmed of ${metrics.total} total findings; ${
          metrics.unclear
        } unclear, ${metrics.missing} missing). This does not indicate client approval or project completion. Source: ${
          sourceInfo.label
        }.`
      : `No saved analysis findings are available yet. ${draftSummaryText}`;

  return (
    <Card padding="lg" className="space-y-gutter-lg">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h2
            id={titleId}
            className="font-headline text-headline-md font-semibold text-light-on-surface"
          >
            Scope Readiness
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            An overview of confirmed and unresolved project decisions.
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

      {metrics.total === 0 || metrics.readinessPercentage === null ? (
        <div className="grid gap-5 rounded border border-dashed border-light-outline bg-light-surface-container-low p-5 sm:p-gutter-lg md:grid-cols-12 md:items-center">
          <div className="space-y-2 md:col-span-8">
            <div className="flex items-center gap-2 text-light-on-surface">
              <FileSearch className="h-4 w-4 text-light-primary" aria-hidden="true" />
              <p className="font-title text-title-md text-light-on-surface">
                Scope insights become available after a supported analysis result is saved
              </p>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {draftSummaryText} BriefReady does not estimate readiness percentages from
              unanalysed request text or display sample numbers as your project data.
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              When structured findings are available, this chart tracks Confirmed ÷ Total
              findings as a requirement-clarity indicator (never client approval or project
              completion).
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 md:col-span-4 md:justify-end">
            <Link
              to="/analyse"
              className="inline-flex min-h-[40px] items-center gap-2 rounded bg-light-primary px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-primary transition-colors duration-[120ms] hover:bg-light-primary-container"
            >
              <span>Analyse Request</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : (
        <figure aria-labelledby={titleId} className="space-y-gutter-lg">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-baseline gap-2.5">
                <span className="font-headline text-[42px] leading-none font-semibold text-light-on-surface tabular-nums">
                  {formatChartPercentage(metrics.readinessPercentage)}
                </span>
                <span className="font-label text-label-lg text-light-secondary">
                  requirements clearly defined
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Requirement-clarity indicator (Confirmed ÷ Total findings × 100) · Not
                client approval or project completion.
              </p>
            </div>

            {sessionScopeLabel ? (
              <Link
                to="/evidence"
                className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:underline whitespace-nowrap"
              >
                <span>{sessionScopeLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : null}
          </div>

          <div className="space-y-2.5">
            <div
              className="flex h-5 w-full overflow-hidden rounded bg-light-surface-container"
              role="group"
              aria-label="Segmented scope clarity bar"
            >
              {metrics.segments.map((segment) => {
                if (segment.count === 0) return null;
                const isActive = hoveredStatus === segment.status;
                const isDimmed = hoveredStatus !== null && !isActive;
                return (
                  <button
                    key={segment.status}
                    type="button"
                    aria-label={`${segment.label}: ${segment.count} of ${metrics.total} findings (${formatChartPercentage(
                      segment.percentage
                    )})`}
                    onMouseEnter={() => setHoveredStatus(segment.status)}
                    onMouseLeave={() => setHoveredStatus(null)}
                    onFocus={() => setHoveredStatus(segment.status)}
                    onBlur={() => setHoveredStatus(null)}
                    style={{
                      width: `${segment.percentage}%`,
                      backgroundColor: segment.color,
                    }}
                    className={`h-full transition-[width,opacity] duration-200 ease-out cursor-pointer first:rounded-l last:rounded-r focus-visible:z-10 ${
                      isDimmed ? 'opacity-45' : 'opacity-100'
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 font-body text-body-sm text-light-on-surface-variant">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {metrics.segments.map((segment) => (
                  <span key={segment.status} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: segment.color }}
                      aria-hidden="true"
                    />
                    <span>{segment.label}</span>
                    <span className="font-mono text-mono-sm tabular-nums">
                      ({formatChartPercentage(segment.percentage)})
                    </span>
                  </span>
                ))}
              </div>
              <span className="font-mono text-mono-sm tabular-nums">
                {metrics.unresolved} unresolved
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-light-outline-variant pt-5 sm:grid-cols-4">
            {metrics.segments.map((segment) => {
              const isActive = hoveredStatus === segment.status;
              return (
                <button
                  key={segment.status}
                  type="button"
                  onMouseEnter={() => setHoveredStatus(segment.status)}
                  onMouseLeave={() => setHoveredStatus(null)}
                  onFocus={() => setHoveredStatus(segment.status)}
                  onBlur={() => setHoveredStatus(null)}
                  className={`rounded px-3 py-2 text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-light-surface-container-low'
                      : 'hover:bg-light-surface-container-low'
                  }`}
                >
                  <p
                    className={`font-headline text-[26px] leading-tight font-semibold tabular-nums ${METRIC_COLOR_MAP[segment.status]}`}
                  >
                    {segment.count}
                  </p>
                  <p className="mt-0.5 font-label text-label-md text-light-on-surface">
                    {segment.label} findings
                  </p>
                </button>
              );
            })}

            <div className="rounded px-3 py-2">
              <p className="font-headline text-[26px] leading-tight font-semibold text-light-on-surface tabular-nums">
                {metrics.total}
              </p>
              <p className="mt-0.5 font-label text-label-md text-light-on-surface">
                Total findings
              </p>
            </div>
          </div>

          <div
            role="status"
            aria-live="polite"
            className="rounded border border-light-outline-variant bg-light-surface-container-low px-4 py-2.5 font-body text-body-sm text-light-on-surface-variant"
          >
            {activeDatum ? (
              <p>
                <span className="font-semibold text-light-on-surface">
                  {activeDatum.label} ({activeDatum.count} of {metrics.total},{' '}
                  {formatChartPercentage(activeDatum.percentage)}):{' '}
                </span>
                {activeDatum.description}
              </p>
            ) : (
              <p>
                {sourceInfo.detail}
                {savedDraftCount > 0 ? ` ${draftSummaryText}` : ''}
              </p>
            )}
          </div>

          <figcaption className="sr-only">{summarySentence}</figcaption>
        </figure>
      )}
    </Card>
  );
}