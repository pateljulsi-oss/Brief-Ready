import { AlertCircle, CheckCircle2, HelpCircle, Info, ShieldCheck } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Card } from '../Card';
import type {
  AnalysisFinding,
  RequirementStatus,
  VerificationTrustSummary,
} from '../../types';
import {
  computeScopeClarityMetrics,
  formatChartPercentage,
  getChartDataSourceInfo,
  type ChartDataSourceKind,
} from '../../utils/chartMetrics';

interface ScopeClarityChartProps {
  findings: readonly AnalysisFinding[];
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

const TEXT_COLOR_MAP: Record<RequirementStatus, string> = {
  confirmed: 'text-success',
  unclear: 'text-warning',
  missing: 'text-light-error',
};

const RADIUS = 74;
const STROKE_WIDTH = 22;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ScopeClarityChart({
  findings,
  isDemoFixture = false,
  trustSummary = null,
}: ScopeClarityChartProps) {
  const titleId = useId();
  const svgTitleId = useId();
  const svgDescId = useId();
  const [hoveredStatus, setHoveredStatus] = useState<RequirementStatus | null>(null);

  const metrics = useMemo(() => computeScopeClarityMetrics(findings), [findings]);
  const sourceInfo = useMemo(
    () => getChartDataSourceInfo(findings, { isDemoFixture, trustSummary }),
    [findings, isDemoFixture, trustSummary]
  );

  const segments = useMemo(() => {
    if (metrics.total === 0) return [];
    const nonZeroCount = metrics.items.filter((item) => item.count > 0).length;
    const gap = nonZeroCount > 1 ? 2.5 : 0;
    let offset = 0;

    return metrics.items
      .filter((item) => item.count > 0)
      .map((item) => {
        const rawLength = (item.count / metrics.total) * CIRCUMFERENCE;
        const visibleLength = Math.max(rawLength - gap, 0);
        const startOffset = -offset;
        offset += rawLength;
        return {
          ...item,
          dashArray: `${visibleLength} ${CIRCUMFERENCE - visibleLength}`,
          dashOffset: startOffset,
        };
      });
  }, [metrics]);

  const activeDatum = hoveredStatus
    ? metrics.items.find((item) => item.status === hoveredStatus) ?? null
    : null;

  const summarySentence =
    metrics.total > 0
      ? `${metrics.total} analysed findings: ${metrics.confirmed} confirmed (${formatChartPercentage(
          metrics.items[0].percentage
        )}), ${metrics.unclear} unclear (${formatChartPercentage(
          metrics.items[1].percentage
        )}), and ${metrics.missing} missing (${formatChartPercentage(
          metrics.items[2].percentage
        )}). Source: ${sourceInfo.label}.`
      : 'No structured requirement findings are available yet for this request.';

  const SourceIcon =
    sourceInfo.kind === 'verified_backend'
      ? ShieldCheck
      : sourceInfo.kind === 'demo_fixture'
        ? AlertCircle
        : Info;

  return (
    <Card padding="md" className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h3
            id={titleId}
            className="font-headline text-headline-md font-semibold text-light-on-surface"
          >
            Scope Clarity
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            See how clearly the client&apos;s requirements are defined.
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

      {metrics.total === 0 ? (
        <div className="flex flex-col items-center justify-center rounded border border-dashed border-light-outline bg-light-surface-container-low px-gutter-lg py-9 text-center">
          <HelpCircle className="h-6 w-6 text-light-on-surface-variant" aria-hidden="true" />
          <p className="mt-2.5 font-title text-title-md text-light-on-surface">
            No structured findings to chart yet
          </p>
          <p className="mt-1 max-w-[46ch] font-body text-body-sm text-light-on-surface-variant">
            BriefReady never invents requirement counts for custom text without a
            connected backend verifier. Use the local Vague terms and Missing
            decisions tabs below, or load the interactive demo to preview the chart.
          </p>
        </div>
      ) : (
        <figure aria-labelledby={titleId} className="grid items-center gap-6 md:grid-cols-12">
          <div className="flex justify-center md:col-span-5">
            <div className="relative h-[204px] w-[204px]">
              <svg
                viewBox="0 0 200 200"
                className="h-full w-full -rotate-90"
                role="img"
                aria-labelledby={`${svgTitleId} ${svgDescId}`}
              >
                <title id={svgTitleId}>Scope Clarity donut chart</title>
                <desc id={svgDescId}>{summarySentence}</desc>

                <circle
                  cx="100"
                  cy="100"
                  r={RADIUS}
                  fill="none"
                  stroke="#EDEEEC"
                  strokeWidth={STROKE_WIDTH}
                />

                {segments.map((segment) => {
                  const isDimmed =
                    hoveredStatus !== null && hoveredStatus !== segment.status;
                  return (
                    <circle
                      key={segment.status}
                      cx="100"
                      cy="100"
                      r={RADIUS}
                      fill="none"
                      stroke={segment.color}
                      strokeWidth={
                        hoveredStatus === segment.status ? STROKE_WIDTH + 3 : STROKE_WIDTH
                      }
                      strokeDasharray={segment.dashArray}
                      strokeDashoffset={segment.dashOffset}
                      strokeLinecap="butt"
                      tabIndex={0}
                      role="button"
                      aria-label={`${segment.label}: ${segment.count} findings (${formatChartPercentage(
                        segment.percentage
                      )})`}
                      onMouseEnter={() => setHoveredStatus(segment.status)}
                      onMouseLeave={() => setHoveredStatus(null)}
                      onFocus={() => setHoveredStatus(segment.status)}
                      onBlur={() => setHoveredStatus(null)}
                      className={`cursor-pointer outline-none transition-[stroke-width,stroke-dashoffset,opacity] duration-200 ease-out focus-visible:opacity-100 ${
                        isDimmed ? 'opacity-40' : 'opacity-100'
                      }`}
                    />
                  );
                })}
              </svg>

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                {activeDatum ? (
                  <>
                    <span
                      className={`font-headline text-[34px] leading-none font-semibold tabular-nums ${
                        TEXT_COLOR_MAP[activeDatum.status]
                      }`}
                    >
                      {activeDatum.count}
                    </span>
                    <span className="mt-1 font-label text-label-md text-light-on-surface">
                      {activeDatum.label}
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {formatChartPercentage(activeDatum.percentage)}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-headline text-[36px] leading-none font-semibold text-light-on-surface tabular-nums">
                      {metrics.total}
                    </span>
                    <span className="mt-1 font-label text-label-md text-light-on-surface-variant">
                      {metrics.total === 1 ? 'finding' : 'findings'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4 md:col-span-7">
            <ul className="space-y-2.5" aria-label="Scope Clarity legend">
              {metrics.items.map((item) => {
                const isActive = hoveredStatus === item.status;
                const StatusIcon =
                  item.status === 'confirmed'
                    ? CheckCircle2
                    : item.status === 'unclear'
                      ? HelpCircle
                      : AlertCircle;
                return (
                  <li key={item.status}>
                    <button
                      type="button"
                      onMouseEnter={() => setHoveredStatus(item.status)}
                      onMouseLeave={() => setHoveredStatus(null)}
                      onFocus={() => setHoveredStatus(item.status)}
                      onBlur={() => setHoveredStatus(null)}
                      className={`flex w-full items-center justify-between gap-4 rounded border px-3.5 py-2.5 text-left transition-colors duration-[120ms] cursor-pointer ${
                        isActive
                          ? 'border-light-primary bg-light-surface-container-low'
                          : 'border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                          aria-hidden="true"
                        />
                        <StatusIcon
                          className={`h-3.5 w-3.5 shrink-0 ${TEXT_COLOR_MAP[item.status]}`}
                          aria-hidden="true"
                        />
                        <span className="font-label text-label-lg text-light-on-surface">
                          {item.label}
                        </span>
                      </span>

                      <span className="flex shrink-0 items-baseline gap-3 font-mono tabular-nums">
                        <span className="text-mono-md text-light-on-surface">
                          {item.count}
                        </span>
                        <span className="w-[46px] text-right text-mono-sm text-light-on-surface-variant">
                          {formatChartPercentage(item.percentage)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div
              role="status"
              aria-live="polite"
              className="rounded border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 font-body text-body-sm text-light-on-surface-variant"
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
                <p>{sourceInfo.detail} Hover or focus a segment to inspect details.</p>
              )}
            </div>
          </div>

          <figcaption className="sr-only">{summarySentence}</figcaption>
        </figure>
      )}
    </Card>
  );
}