import {
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  HelpCircle,
  RotateCcw,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { SectionNotice } from '../../components/SectionNotice';
import type {
  AnalysisFinding,
  BriefSectionKey,
  ClarificationQuestion,
  DeliverablesChecklistItem,
  EditableBriefFields,
  TraceabilityCoverageStatus,
  TraceabilityOverride,
} from '../../types';
import { BRIEF_SECTION_LABELS } from '../../utils/exportFormat';
import {
  buildTraceabilityMatrix,
  validateTraceabilityOverride,
} from '../../utils/traceability';

interface TraceabilityPanelProps {
  findings: readonly AnalysisFinding[];
  briefFields: EditableBriefFields;
  checklist: readonly DeliverablesChecklistItem[];
  clarifications: readonly ClarificationQuestion[];
  overrides: readonly TraceabilityOverride[];
  onSaveOverride: (override: TraceabilityOverride) => void;
  onResetOverrides: () => void;
  sourceLabel: string;
}

type CoverageFilter = 'all' | TraceabilityCoverageStatus;

const COVERAGE_META: Record<
  TraceabilityCoverageStatus,
  {
    label: string;
    badgeClass: string;
    icon: typeof CheckCircle2;
  }
> = {
  covered: {
    label: 'Covered',
    badgeClass: 'bg-success-container text-on-success-container',
    icon: CheckCircle2,
  },
  partial: {
    label: 'Partially covered',
    badgeClass: 'bg-warning-container text-on-warning-container',
    icon: AlertTriangle,
  },
  missing_mapping: {
    label: 'Missing mapping',
    badgeClass: 'bg-light-error-container text-light-on-error-container',
    icon: HelpCircle,
  },
};

export function TraceabilityPanel({
  findings,
  briefFields,
  checklist,
  clarifications,
  overrides,
  onSaveOverride,
  onResetOverrides,
  sourceLabel,
}: TraceabilityPanelProps) {
  const [filter, setFilter] = useState<CoverageFilter>('all');
  const [overrideError, setOverrideError] = useState<string | null>(null);

  const { rows, summary } = useMemo(
    () =>
      buildTraceabilityMatrix({
        findings,
        briefFields,
        checklist,
        clarifications,
        overrides,
      }),
    [findings, briefFields, checklist, clarifications, overrides]
  );

  const visibleRows = useMemo(
    () => rows.filter((r) => filter === 'all' || r.coverageStatus === filter),
    [rows, filter]
  );

  const handleMappingChange = (
    findingId: string,
    briefSection: BriefSectionKey | 'unmapped',
    deliverableId: string | null,
    clarificationId: string | null
  ) => {
    const candidate: TraceabilityOverride = {
      findingId,
      briefSection,
      deliverableId,
      clarificationId,
      updatedAt: new Date().toISOString(),
    };
    const check = validateTraceabilityOverride(
      candidate,
      findings,
      checklist,
      clarifications
    );
    if (!check.valid) {
      setOverrideError(check.reason);
      return;
    }
    setOverrideError(null);
    onSaveOverride(candidate);
  };

  if (summary.totalRequirements === 0) {
    return (
      <EmptyState
        icon={GitBranch}
        title="No requirements available to trace yet"
        description="Run an analysis in Analyse Request (or load the interactive demo) first. BriefReady never invents traceability percentages without actual extracted requirements, brief sections, deliverables, and clarifications."
        action={
          <Link
            to="/analyse"
            className="inline-flex min-h-[40px] items-center rounded bg-light-primary px-gutter-lg py-gutter-sm font-label text-label-lg text-light-on-primary transition-colors hover:bg-light-primary-container"
          >
            Analyse a Request
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-gutter-xl">
      {/* Honest 3-Column Coverage Summary */}
      <Card tone="ivory" padding="lg" className="space-y-gutter-md">
        <div className="flex flex-col gap-gutter-sm border-b border-light-outline-variant pb-gutter-md sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <p className="font-mono text-mono-sm text-light-primary">
              {sourceLabel}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Calculated strictly from verified requirements reflected in actual
              brief content, deliverables, and confirmed clarifications (Covered ÷
              Total × 100). Manual overrides never inflate coverage.
            </p>
          </div>
          {overrides.length > 0 ? (
            <Button variant="secondary" size="sm" onClick={onResetOverrides}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset overrides ({overrides.length})</span>
            </Button>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-3">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
              COVERED ({summary.coveredCount} OF {summary.totalRequirements})
            </span>
            <span className="font-title text-title-md text-light-on-surface tabular-nums">
              {summary.coveragePercentage !== null
                ? `${summary.coveragePercentage}% Full Coverage`
                : '—'}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Source quote, brief representation, and deliverables verified.
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs md:border-l md:border-light-outline-variant md:pl-gutter-md">
            <span className="font-mono text-mono-sm text-warning tabular-nums">
              PARTIALLY COVERED ({summary.partialCount} OF{' '}
              {summary.totalRequirements})
            </span>
            <span className="font-title text-title-md text-light-on-surface tabular-nums">
              {summary.clarificationsLinkedCount} Clarifications Linked (
              {summary.unresolvedClarificationsCount} Open)
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Awaiting clarification resolution or missing deliverable/brief link.
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs md:border-l md:border-light-outline-variant md:pl-gutter-md">
            <span className="font-mono text-mono-sm text-light-error tabular-nums">
              MISSING MAPPING ({summary.missingMappingCount} OF{' '}
              {summary.totalRequirements})
            </span>
            <span className="font-title text-title-md text-light-on-surface">
              Cannot Verify Relationship
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Unverified, missing, or unmapped items excluded from confirmed scope.
            </span>
          </div>
        </div>
      </Card>

      {overrideError ? (
        <SectionNotice tone="error" title="Invalid mapping override">
          {overrideError}
        </SectionNotice>
      ) : null}

      {summary.gapCount > 0 ? (
        <SectionNotice
          tone="warning"
          title={`${summary.gapCount} traceability gap${summary.gapCount === 1 ? '' : 's'} identified`}
        >
          Unresolved, unverified, or mismatched items stay visibly flagged below so
          nothing enters delivery without verified evidence and actual brief or
          deliverable representation.
        </SectionNotice>
      ) : (
        <SectionNotice tone="success" title="All requirements traced end to end">
          Every requirement in this session maps cleanly from source quotation
          through brief content, deliverables, and resolved clarifications.
        </SectionNotice>
      )}

      {/* Underline Filter Bar */}
      <div className="border-b border-light-outline-variant">
        <div
          className="flex flex-wrap items-center gap-gutter-lg"
          role="tablist"
          aria-label="Filter traceability rows"
        >
          {(
            [
              { key: 'all', label: 'All', count: rows.length },
              { key: 'covered', label: 'Covered', count: summary.coveredCount },
              {
                key: 'partial',
                label: 'Partially covered',
                count: summary.partialCount,
              },
              {
                key: 'missing_mapping',
                label: 'Missing mapping',
                count: summary.missingMappingCount,
              },
            ] as const
          ).map((btn) => {
            const active = filter === btn.key;
            return (
              <button
                key={btn.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(btn.key)}
                className={`border-b-2 pb-gutter-sm font-label text-label-md whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'border-light-primary text-light-primary'
                    : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {btn.label}{' '}
                <span className="font-mono text-mono-sm tabular-nums opacity-80">
                  ({btn.count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Traceability Chains */}
      <div className="space-y-gutter-lg">
        {visibleRows.map((row) => {
          const meta = COVERAGE_META[row.coverageStatus];
          const Icon = meta.icon;

          const briefCellStyle = row.briefSectionCovered
            ? 'border-light-outline-variant bg-light-surface-container-low'
            : 'border-dashed border-light-outline bg-light-surface';

          const delivCellStyle =
            row.requiresDeliverableMapping && !row.deliverableCovered
              ? 'border-dashed border-light-outline bg-light-surface'
              : 'border-light-outline-variant bg-light-surface-container-low';

          const clarifyCellStyle =
            row.requiresClarification && !row.clarificationCovered
              ? 'border-warning bg-light-surface-container-low'
              : 'border-light-outline-variant bg-light-surface-container-low';

          return (
            <Card key={row.findingId} padding="md" className="space-y-gutter-md">
              <div className="flex flex-col gap-gutter-sm border-b border-light-outline-variant pb-gutter-sm sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-gutter-sm font-mono text-mono-sm text-light-on-surface-variant">
                    <span className="font-medium text-light-primary">
                      {row.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>status: {row.requirementStatus}</span>
                    {row.isOverridden ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-light-tertiary">
                          Mapping overridden
                        </span>
                      </>
                    ) : null}
                  </div>
                  <h3 className="font-title text-title-md text-light-on-surface">
                    {row.requirementStatement}
                  </h3>
                </div>

                <span
                  role="status"
                  className={`inline-flex shrink-0 items-center gap-1 rounded-sm px-2 py-0.5 font-label text-label-sm ${meta.badgeClass}`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{meta.label}</span>
                </span>
              </div>

              <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2 lg:grid-cols-4">
                {/* 1. Source Requirement */}
                <div
                  className={`flex flex-col gap-gutter-xs rounded border p-gutter-md ${
                    row.evidenceQuote || row.clientReplyQuote
                      ? 'border-light-outline-variant bg-light-surface-container-low'
                      : 'border-dashed border-light-outline bg-light-surface'
                  }`}
                >
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    1. Source Requirement
                  </span>
                  {row.evidenceOffset ? (
                    <span className="font-mono text-mono-sm text-light-tertiary tabular-nums">
                      chars {row.evidenceOffset.start}–{row.evidenceOffset.end}
                    </span>
                  ) : null}
                  {row.evidenceQuote ? (
                    <p className="font-body text-body-sm italic text-light-on-surface">
                      “{row.evidenceQuote}”
                    </p>
                  ) : (
                    <p className="font-mono text-mono-sm text-light-error">
                      No original request quote
                    </p>
                  )}
                  {row.clientReplyQuote ? (
                    <p className="mt-1 rounded bg-success-container/60 px-2 py-1 font-body text-body-sm text-on-success-container">
                      Reply quote: “{row.clientReplyQuote}”
                    </p>
                  ) : null}
                </div>

                {/* 2. Brief Section */}
                <div
                  className={`flex flex-col gap-gutter-xs rounded border p-gutter-md ${briefCellStyle}`}
                >
                  <label
                    htmlFor={`trace-sec-${row.findingId}`}
                    className="font-label text-label-sm text-light-on-surface-variant"
                  >
                    2. Brief Section
                  </label>
                  <select
                    id={`trace-sec-${row.findingId}`}
                    value={row.mappedBriefSection}
                    onChange={(event) =>
                      handleMappingChange(
                        row.findingId,
                        event.target.value as BriefSectionKey | 'unmapped',
                        row.mappedDeliverableId,
                        row.mappedClarificationId
                      )
                    }
                    className="min-h-[34px] w-full rounded border border-light-outline bg-light-surface-container-lowest px-2.5 py-1 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                  >
                    <option value="unmapped">Unmapped</option>
                    {BRIEF_SECTION_LABELS.map((sec) => (
                      <option key={sec.key} value={sec.key}>
                        {sec.label}
                      </option>
                    ))}
                  </select>
                  <p
                    className={`font-body text-body-sm ${
                      row.briefSectionCovered
                        ? 'text-light-secondary'
                        : 'text-light-error'
                    }`}
                  >
                    {row.briefSectionCovered
                      ? 'Reflected in brief content'
                      : row.mappedBriefSection === 'unmapped'
                        ? 'No brief section mapped'
                        : 'Brief text does not yet cover requirement'}
                  </p>
                </div>

                {/* 3. Deliverable Checklist */}
                <div
                  className={`flex flex-col gap-gutter-xs rounded border p-gutter-md ${delivCellStyle}`}
                >
                  <label
                    htmlFor={`trace-del-${row.findingId}`}
                    className="font-label text-label-sm text-light-on-surface-variant"
                  >
                    3. Deliverable Checklist
                  </label>
                  <select
                    id={`trace-del-${row.findingId}`}
                    value={row.mappedDeliverableId ?? ''}
                    onChange={(event) =>
                      handleMappingChange(
                        row.findingId,
                        row.mappedBriefSection,
                        event.target.value || null,
                        row.mappedClarificationId
                      )
                    }
                    className="min-h-[34px] w-full rounded border border-light-outline bg-light-surface-container-lowest px-2.5 py-1 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                  >
                    <option value="">
                      {row.requiresDeliverableMapping
                        ? 'None linked (gap)'
                        : 'Not required'}
                    </option>
                    {checklist.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                  <p
                    className={`font-body text-body-sm ${
                      row.deliverableCovered
                        ? 'text-light-secondary'
                        : row.requiresDeliverableMapping
                          ? 'text-warning'
                          : 'text-light-on-surface-variant'
                    }`}
                  >
                    {row.deliverableCovered
                      ? 'Linked deliverable active'
                      : row.requiresDeliverableMapping
                        ? 'Missing deliverable link'
                        : 'Non-deliverable section'}
                  </p>
                </div>

                {/* 4. Clarification */}
                <div
                  className={`flex flex-col gap-gutter-xs rounded border p-gutter-md ${clarifyCellStyle}`}
                >
                  <label
                    htmlFor={`trace-cl-${row.findingId}`}
                    className="font-label text-label-sm text-light-on-surface-variant"
                  >
                    4. Clarification
                  </label>
                  <select
                    id={`trace-cl-${row.findingId}`}
                    value={row.mappedClarificationId ?? ''}
                    onChange={(event) =>
                      handleMappingChange(
                        row.findingId,
                        row.mappedBriefSection,
                        row.mappedDeliverableId,
                        event.target.value || null
                      )
                    }
                    className="min-h-[34px] w-full rounded border border-light-outline bg-light-surface-container-lowest px-2.5 py-1 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                  >
                    <option value="">
                      {row.requiresClarification
                        ? 'None linked'
                        : 'Not applicable'}
                    </option>
                    {clarifications.map((q) => (
                      <option key={q.id} value={q.id}>
                        [{q.resolutionStatus}] {q.topic}: {q.question.slice(0, 48)}
                        {q.question.length > 48 ? '…' : ''}
                      </option>
                    ))}
                  </select>
                  <p
                    className={`font-mono text-mono-sm ${
                      row.clarificationCovered
                        ? 'text-light-secondary'
                        : 'text-warning'
                    }`}
                  >
                    {row.mappedClarificationId
                      ? `${row.clarificationStatus}`
                      : row.requiresClarification
                        ? 'No clarification linked'
                        : 'Clear in original request'}
                  </p>
                </div>
              </div>

              {row.gapReason ? (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-light-outline-variant pt-gutter-sm">
                  <p className="font-body text-body-sm text-light-error">
                    <strong className="font-medium">Gap: </strong>
                    {row.gapReason}
                  </p>
                  {row.mappedClarificationId &&
                  row.clarificationStatus !== 'decision_confirmed' ? (
                    <Link
                      to="/clarifications"
                      className="font-label text-label-sm text-light-primary hover:underline whitespace-nowrap"
                    >
                      Resolve in Clarifications →
                    </Link>
                  ) : null}
                </div>
              ) : null}
            </Card>
          );
        })}
      </div>
    </div>
  );
}