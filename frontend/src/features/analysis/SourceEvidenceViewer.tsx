import { FileText } from 'lucide-react';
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
  title = 'Original Client Request',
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
    <div className="flex h-full flex-col rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-[var(--shadow-card)] lg:sticky lg:top-24">
      <div aria-live="polite" className="sr-only">
        {activeSpan
          ? `Highlighted ${
              activeSpan.kind === 'evidence' ? 'evidence quotation' : 'vague term'
            } from character ${activeSpan.start} to ${activeSpan.end}.`
          : ''}
      </div>

      <div className="border-b border-light-outline-variant bg-light-surface-container-low px-gutter-lg py-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <FileText
              className="h-[18px] w-[18px] text-light-tertiary"
              aria-hidden="true"
            />
            <h3 className="font-title text-title-md text-light-on-surface">
              {title}
            </h3>
          </div>
          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            {sourceText.length.toLocaleString()} chars
          </span>
        </div>

        <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
          {subtitle}
        </p>

        <div className="mt-gutter-sm flex flex-wrap items-center gap-x-gutter-md gap-y-1 font-label text-label-sm text-light-on-surface-variant">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm border border-success/40 bg-success-container"
              aria-hidden="true"
            />
            Source evidence quote
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm border border-warning/40 bg-warning-container"
              aria-hidden="true"
            />
            Vague term
          </span>
        </div>
      </div>

      <div
        ref={containerRef}
        className="max-h-[580px] flex-1 overflow-y-auto px-gutter-lg py-gutter-lg font-body text-body-md leading-relaxed whitespace-pre-wrap break-words text-light-on-surface"
      >
        {segments.map((segment, index) => {
          if (!segment.highlight) {
            return <span key={`plain-${index}`}>{segment.text}</span>;
          }

          const { id, kind, active } = segment.highlight;
          const colorClasses =
            kind === 'evidence'
              ? active
                ? 'bg-success-container text-on-success-container ring-2 ring-light-primary'
                : 'bg-success-container/75 text-on-success-container hover:bg-success-container'
              : active
                ? 'bg-warning-container text-on-warning-container ring-2 ring-light-primary'
                : 'bg-warning-container/75 text-on-warning-container hover:bg-warning-container';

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
              className={`rounded-sm px-1 transition-all duration-[120ms] cursor-pointer ${colorClasses}`}
            >
              {segment.text}
            </mark>
          );
        })}
      </div>
    </div>
  );
}