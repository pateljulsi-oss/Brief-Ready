import { useEffect, useMemo, useRef } from 'react';
import { buildSafeHighlightSegments } from '../../utils/textAnalysis';

export interface SourceHighlightSpan {
  id: string;
  start: number;
  end: number;
  kind: 'evidence' | 'vague';
}

interface SourceEvidenceViewerProps {
  sourceText: string;
  spans: SourceHighlightSpan[];
  activeSpanId: string | null;
  onSelectSpan?: (id: string) => void;
  title?: string;
  subtitle?: string;
}

export function SourceEvidenceViewer({
  sourceText,
  spans,
  activeSpanId,
  onSelectSpan,
  title = 'Original client request',
  subtitle = 'Select any finding or vague term to highlight and scroll to its exact location.',
}: SourceEvidenceViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const segments = useMemo(
    () =>
      buildSafeHighlightSegments(
        sourceText,
        spans.map((span) => ({
          ...span,
          active: span.id === activeSpanId,
        }))
      ),
    [sourceText, spans, activeSpanId]
  );

  useEffect(() => {
    if (!activeSpanId || !containerRef.current) return;
    const escapedId =
      typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? CSS.escape(activeSpanId)
        : activeSpanId.replace(/["\\]/g, '\\$&');
    const target = containerRef.current.querySelector<HTMLElement>(
      `[data-highlight-id="${escapedId}"]`
    );
    if (target) {
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'center',
      });
    }
  }, [activeSpanId]);

  const activeSpan = activeSpanId
    ? spans.find((span) => span.id === activeSpanId) ?? null
    : null;

  return (
    <div className="flex h-full flex-col rounded-2xl border border-[#E6DDD0] bg-white shadow-[var(--shadow-card)]">
      <div aria-live="polite" className="sr-only">
        {activeSpan
          ? `Highlighted ${
              activeSpan.kind === 'evidence' ? 'evidence quotation' : 'vague term'
            } from character ${activeSpan.start} to ${activeSpan.end}.`
          : ''}
      </div>
      <div className="border-b border-[#EDE6DB] px-5 py-4">
        <h3 className="font-editorial text-[18px] font-medium text-[#292329]">
          {title}
        </h3>
        <p className="mt-1 text-[12.5px] leading-[1.5] text-[#77716E]">{subtitle}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#66605D]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs bg-[#D7B66D]/55 border border-[#B89242]/50"
              aria-hidden="true"
            />
            Source evidence quote
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs bg-[#EFB49A]/60 border border-[#C76545]/50"
              aria-hidden="true"
            />
            Vague term
          </span>
        </div>
      </div>

      <div
        ref={containerRef}
        className="max-h-[540px] flex-1 overflow-y-auto px-5 py-5 text-[14.5px] leading-[1.75] whitespace-pre-wrap break-words text-[#342E30]"
      >
        {segments.map((segment, index) => {
          if (!segment.highlight) {
            return <span key={`plain-${index}`}>{segment.text}</span>;
          }

          const { id, kind, active } = segment.highlight;
          const colorClasses =
            kind === 'evidence'
              ? active
                ? 'bg-[#D7B66D]/70 text-[#292329] ring-2 ring-[#542846]/60'
                : 'bg-[#F3E6C3]/80 text-[#292329] hover:bg-[#EBD59D]/80'
              : active
                ? 'bg-[#EFB49A]/85 text-[#3B180E] ring-2 ring-[#C76545]'
                : 'bg-[#F9DDD0]/80 text-[#4F2417] hover:bg-[#F3C5B1]/85';

          return (
            <mark
              key={`hl-${id}-${index}`}
              data-highlight-id={id}
              tabIndex={0}
              role="button"
              onClick={() => onSelectSpan?.(id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelectSpan?.(id);
                }
              }}
              className={`rounded-sm px-0.5 transition-colors cursor-pointer ${colorClasses}`}
            >
              {segment.text}
            </mark>
          );
        })}
      </div>
    </div>
  );
}
