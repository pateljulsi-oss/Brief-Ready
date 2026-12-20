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
  demo_fixture: 'text-[#8C5B4A]',
  verified_backend: 'text-[#4D5E41]',
  local_heuristic: 'text-[#7C6024]',
  mixed: 'text-[#542846]',
  none: 'text-[#77716E]',
};

const TEXT_COLOR_MAP: Record<RequirementStatus, string> = {
  confirmed: 'text-[#4D5E41]',
  unclear: 'text-[#A85134]',
  missing: 'text-[#7C6024]',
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
            className="font-editorial text-[21px] font-medium tracking-[-0.01em] text-[#292329]"
          >
            Scope Clarity
          </h3>
          <p className="text-[13.5px] leading-[1.55] text-[#66605D]">
            See how clearly the client&apos;s requirements are defined.
          </p>
        </div>

        <p
          className={`inline-flex shrink-0 items-center gap-1.5 text-[12px] font-semibold ${SOURCE_STYLE_MAP[sourceInfo.kind]}`}
          title={sourceInfo.detail}
        >
          <SourceIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{sourceInfo.label}</span>
        </p>
      </div>

      {metrics.total === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DDD3C5] bg-[#FAF7F2] px-6 py-9 text-center">
          <HelpCircle className="h-6 w-6 text-[#8C847E]" aria-hidden="true" />
          <p className="mt-2.5 text-[14.5px] font-medium text-[#292329]">
            No structured findings to chart yet
          </p>
          <p className="mt-1 max-w-[46ch] text-[13px] leading-[1.55] text-[#66605D]">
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
                  stroke="#F2EDE3"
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
                      className={`cursor-pointer outline-none transition-[stroke-width,stroke-dashoffset,opacity] duration-300 ease-out focus-visible:opacity-100 ${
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
                      className={`font-editorial text-[34px] leading-none font-medium tabular-nums ${
                        TEXT_COLOR_MAP[activeDatum.status]
                      }`}
                    >
                      {activeDatum.count}
                    </span>
                    <span className="mt-1 text-[12px] font-semibold text-[#292329]">
                      {activeDatum.label}
                    </span>
                    <span className="font-mono text-[11.5px] text-[#77716E] tabular-nums">
                      {formatChartPercentage(activeDatum.percentage)}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-editorial text-[36px] leading-none font-medium text-[#292329] tabular-nums">
                      {metrics.total}
                    </span>
                    <span className="mt-1 text-[12px] font-medium text-[#66605D]">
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
                      ? AlertCircle
                      : HelpCircle;
                return (
                  <li key={item.status}>
                    <button
                      type="button"
                      onMouseEnter={() => setHoveredStatus(item.status)}
                      onMouseLeave={() => setHoveredStatus(null)}
                      onFocus={() => setHoveredStatus(item.status)}
                      onBlur={() => setHoveredStatus(null)}
                      className={`flex w-full items-center justify-between gap-4 rounded-xl border px-3.5 py-2.5 text-left transition-colors duration-150 cursor-pointer ${
                        isActive
                          ? 'border-[#542846]/35 bg-[#F7F2E9]'
                          : 'border-[#EDE6DB] bg-[#FAF7F2]/60 hover:bg-[#F7F2E9]'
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
                        <span className="text-[14px] font-medium text-[#292329]">
                          {item.label}
                        </span>
                      </span>

                      <span className="flex shrink-0 items-baseline gap-3 font-mono tabular-nums">
                        <span className="text-[14px] font-medium text-[#292329]">
                          {item.count}
                        </span>
                        <span className="w-[46px] text-right text-[12.5px] text-[#77716E]">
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
              className="rounded-xl bg-[#F7F2E9] px-3.5 py-2.5 text-[12.5px] leading-[1.5] text-[#5F5855]"
            >
              {activeDatum ? (
                <p>
                  <span className="font-semibold text-[#292329]">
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
