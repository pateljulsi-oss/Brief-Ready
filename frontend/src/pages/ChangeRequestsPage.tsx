import {
  CheckCircle2,
  FileDown,
  FilePenLine,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { SectionNotice } from '../components/SectionNotice';
import {
  createSampleChangeRequest,
  DEMO_CONFIRMED_CHECKLIST,
  DEMO_ORIGINAL_BRIEF_FIELDS,
} from '../data/demoFixtures';
import { useWorkspace } from '../hooks/useWorkspaceContext';
import { briefReadyApi } from '../services/apiService';
import {
  downloadPdfFromResponse,
  requestChangeRequestPdfExport,
} from '../services/exportService';
import {
  loadChangeRequests,
  loadChecklist,
  loadEditableBrief,
  saveChangeRequests,
  saveChecklist,
  saveEditableBrief,
} from '../services/storageService';
import type {
  ApprovalStage,
  BriefSectionKey,
  ChangeRequestRecord,
  ChangeRequestStatus,
} from '../types';
import { BRIEF_SECTION_LABELS } from '../utils/exportFormat';
import { formatTimestamp } from '../utils/format';
import { createLocalId } from '../utils/id';
import { decideChangeRequest } from '../utils/scopeSync';

type ChangeFilter = 'all' | 'awaiting_client' | 'client_confirmed' | 'declined';

export function ChangeRequestsPage() {
  const { sessions, analysisDraft, updateAnalysisDraft, addSession } =
    useWorkspace();
  const latestAnalysed = sessions.find((s) => Boolean(s.analysis)) ?? null;
  const activeBackend =
    analysisDraft.backendAnalysis ?? latestAnalysed?.analysis ?? null;

  const [records, setRecords] = useState<ChangeRequestRecord[]>(() =>
    loadChangeRequests()
  );
  const [filter, setFilter] = useState<ChangeFilter>('all');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [relatedScopeItem, setRelatedScopeItem] = useState('');
  const [targetSection, setTargetSection] = useState<BriefSectionKey>('features');
  const [impactSummary, setImpactSummary] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{
    tone: 'info' | 'success' | 'error';
    title: string;
    message: string;
  } | null>(null);
  const [pendingDelete, setPendingDelete] =
    useState<ChangeRequestRecord | null>(null);
  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);

  const backendConfigured = briefReadyApi.isConfigured();

  const counts = useMemo(
    () => ({
      all: records.length,
      awaiting_client: records.filter(
        (r) => r.status !== 'declined' && r.approvalStage !== 'client_confirmed'
      ).length,
      client_confirmed: records.filter(
        (r) => r.status === 'approved' && r.approvalStage === 'client_confirmed'
      ).length,
      declined: records.filter((r) => r.status === 'declined').length,
    }),
    [records]
  );

  const visibleRecords = useMemo(() => {
    return records.filter((r) => {
      if (filter === 'all') return true;
      if (filter === 'awaiting_client') {
        return r.status !== 'declined' && r.approvalStage !== 'client_confirmed';
      }
      if (filter === 'client_confirmed') {
        return r.status === 'approved' && r.approvalStage === 'client_confirmed';
      }
      return r.status === 'declined';
    });
  }, [records, filter]);

  const combinedApprovalHistory = useMemo(() => {
    const events: {
      id: string;
      title: string;
      timestamp: string;
      action: string;
      isClientConfirmed: boolean;
    }[] = [];
    for (const r of records) {
      for (const ev of r.history) {
        events.push({
          id: ev.id,
          title: r.title,
          timestamp: ev.timestamp,
          action: ev.action,
          isClientConfirmed: ev.action.toLowerCase().includes('client confirmation'),
        });
      }
    }
    return events
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
      .slice(0, 8);
  }, [records]);

  const persist = (next: ChangeRequestRecord[]) => {
    setRecords(next);
    try {
      saveChangeRequests(next);
    } catch {
      setExportNotice({
        tone: 'error',
        title: 'Local save unavailable',
        message: 'Could not save change requests to browser storage.',
      });
    }
  };

  const handleCreate = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !description.trim()) {
      setFormError('Please provide both a change title and description.');
      return;
    }

    const now = new Date().toISOString();
    const record: ChangeRequestRecord = {
      id: createLocalId('cr'),
      title: title.trim(),
      description: description.trim(),
      relatedScopeItem: relatedScopeItem.trim() || 'To be confirmed',
      targetBriefSection: targetSection,
      impactSummary: impactSummary.trim() || 'To be confirmed before quoting',
      status: 'proposed',
      approvalStage: 'approval_requested',
      appliedToBaseline: false,
      createdAt: now,
      updatedAt: now,
      history: [
        {
          id: createLocalId('ev'),
          timestamp: now,
          action: 'Created as Proposed (approval requested)',
        },
      ],
    };

    persist([record, ...records]);
    setTitle('');
    setDescription('');
    setRelatedScopeItem('');
    setImpactSummary('');
    setFormError(null);
  };

  const handleDecision = (
    recordId: string,
    nextStatus: ChangeRequestStatus,
    approvalStage: ApprovalStage
  ) => {
    const currentBrief =
      loadEditableBrief() ??
      activeBackend?.briefFields ??
      DEMO_ORIGINAL_BRIEF_FIELDS;
    const currentChecklist =
      loadChecklist() ?? activeBackend?.checklist ?? DEMO_CONFIRMED_CHECKLIST;

    const result = decideChangeRequest({
      records,
      currentBrief,
      currentChecklist,
      recordId,
      nextStatus,
      approvalStage,
    });

    persist(result.records);

    if (result.baselineUpdated) {
      try {
        saveEditableBrief(result.briefFields);
        saveChecklist(result.checklist);
      } catch {
        setExportNotice({
          tone: 'error',
          title: 'Local save unavailable',
          message: 'Could not update baseline brief in browser storage.',
        });
      }

      if (activeBackend) {
        const updatedAnalysis = {
          ...activeBackend,
          briefFields: result.briefFields,
          checklist: result.checklist,
        };
        updateAnalysisDraft({ backendAnalysis: updatedAnalysis });
        const targetSession = analysisDraft.savedResult?.session ?? latestAnalysed;
        if (targetSession) {
          const updatedSession = {
            ...targetSession,
            updatedAt: new Date().toISOString(),
            analysis: updatedAnalysis,
          };
          addSession(updatedSession);
        }
      }
    }

    setExportNotice({
      tone:
        nextStatus === 'approved' && approvalStage === 'client_confirmed'
          ? 'success'
          : 'info',
      title: 'Change request updated',
      message: result.notice,
    });
  };

  const handleLoadDemo = () => {
    const sample = {
      ...createSampleChangeRequest(new Date().toISOString()),
      targetBriefSection: 'features' as const,
      approvalStage: 'approval_requested' as const,
      appliedToBaseline: false,
    };
    if (records.some((item) => item.id === sample.id)) {
      setExportNotice({
        tone: 'info',
        title: 'Sample request already loaded',
        message: 'The illustrative demo change request is already in your list below.',
      });
      return;
    }
    setExportNotice(null);
    persist([sample, ...records]);
  };

  const handleExportPdf = async (record: ChangeRequestRecord) => {
    setPdfBusyId(record.id);
    setExportNotice(null);
    try {
      const result = await requestChangeRequestPdfExport({
        ...record,
        approvalStage: record.approvalStage ?? 'approval_requested',
      });
      if (!result.ok) {
        setExportNotice({
          tone: 'info',
          title: 'PDF export unavailable',
          message: result.message,
        });
        return;
      }
      const downloaded = await downloadPdfFromResponse(
        result.response,
        `${record.id}-change-request.pdf`
      );
      setExportNotice(
        downloaded
          ? {
              tone: 'success',
              title: 'Change request PDF exported',
              message:
                'PDF downloaded. Remember: generating a PDF does not indicate client approval.',
            }
          : {
              tone: 'error',
              title: 'PDF download failed',
              message:
                'The PDF was generated but the browser blocked saving the file.',
            }
      );
    } finally {
      setPdfBusyId(null);
    }
  };

  return (
    <div className="space-y-gutter-xl">
      <PageHeader
        eyebrow="Scope Governance · Change Requests"
        title="Change Requests"
        description="Log post-baseline scope additions, review impact summaries, distinguish internal reviews from actual client confirmation, and export change-request PDFs."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={handleLoadDemo}>
              Load sample request
            </Button>
            <Link
              to="/insights/comparison"
              className="inline-flex min-h-[36px] items-center rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface transition-colors hover:bg-light-surface-container-low"
            >
              Scope Comparison
            </Link>
          </>
        }
      />

      <SectionNotice
        tone="info"
        title={
          backendConfigured
            ? 'Stored locally · Backend PDF export connected'
            : 'Stored locally · PDF export pending backend'
        }
      >
        Change requests persist in your browser. Only changes marked{' '}
        <strong>Client confirmed</strong> update your baseline project brief.
      </SectionNotice>

      {exportNotice ? (
        <SectionNotice tone={exportNotice.tone} title={exportNotice.title}>
          {exportNotice.message}
        </SectionNotice>
      ) : null}

      {/* Underline Filter Bar */}
      {records.length > 0 ? (
        <div className="border-b border-light-outline-variant">
          <div
            className="flex flex-wrap items-center gap-gutter-lg"
            role="tablist"
            aria-label="Filter change requests"
          >
            {(
              [
                { key: 'all', label: 'All', count: counts.all },
                {
                  key: 'awaiting_client',
                  label: 'Awaiting Client',
                  count: counts.awaiting_client,
                },
                {
                  key: 'client_confirmed',
                  label: 'Client Confirmed',
                  count: counts.client_confirmed,
                },
                { key: 'declined', label: 'Declined', count: counts.declined },
              ] as const
            ).map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.key)}
                  className={`border-b-2 pb-gutter-sm font-label text-label-md whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'border-light-primary text-light-primary'
                      : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {tab.label}{' '}
                  <span className="font-mono text-mono-sm tabular-nums opacity-80">
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
        {/* Left 8 Cols: New Change Request Form + Change Request Ledger */}
        <div className="space-y-gutter-lg lg:col-span-8">
          <Card padding="lg">
            <form onSubmit={handleCreate} className="space-y-gutter-md">
              <div className="border-b border-light-outline-variant pb-gutter-sm">
                <h2 className="font-headline text-headline-md font-semibold text-light-on-surface">
                  Log New Change Request
                </h2>
              </div>

              {formError ? (
                <SectionNotice tone="error" title="Missing details">
                  {formError}
                </SectionNotice>
              ) : null}

              <div className="grid gap-gutter-md sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="cr-title"
                    className="block font-label text-label-md text-light-on-surface"
                  >
                    Change title
                  </label>
                  <input
                    id="cr-title"
                    type="text"
                    value={title}
                    onChange={(event) => {
                      setTitle(event.target.value);
                      setFormError(null);
                    }}
                    placeholder="e.g. Add multilingual menu switcher"
                    className="min-h-[40px] w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="cr-scope-item"
                    className="block font-label text-label-md text-light-on-surface"
                  >
                    Related scope item
                  </label>
                  <input
                    id="cr-scope-item"
                    type="text"
                    value={relatedScopeItem}
                    onChange={(event) => setRelatedScopeItem(event.target.value)}
                    placeholder="e.g. Deliverable: Seasonal menu"
                    className="min-h-[40px] w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="cr-target-section"
                    className="block font-label text-label-md text-light-on-surface"
                  >
                    Target brief section
                  </label>
                  <select
                    id="cr-target-section"
                    value={targetSection}
                    onChange={(event) =>
                      setTargetSection(event.target.value as BriefSectionKey)
                    }
                    className="min-h-[40px] w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  >
                    {BRIEF_SECTION_LABELS.map((sec) => (
                      <option key={sec.key} value={sec.key}>
                        {sec.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="cr-description"
                  className="block font-label text-label-md text-light-on-surface"
                >
                  Change description
                </label>
                <textarea
                  id="cr-description"
                  rows={3}
                  value={description}
                  onChange={(event) => {
                    setDescription(event.target.value);
                    setFormError(null);
                  }}
                  placeholder="Describe what the client asked to add, remove, or revise…"
                  className="w-full resize-y rounded border border-light-outline bg-light-surface-container-lowest p-3 font-body text-body-md leading-relaxed text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="cr-impact"
                  className="block font-label text-label-md text-light-on-surface"
                >
                  Impact summary (timeline, effort, cost)
                </label>
                <textarea
                  id="cr-impact"
                  rows={2}
                  value={impactSummary}
                  onChange={(event) => setImpactSummary(event.target.value)}
                  placeholder="Optional impact notes — defaults to “To be confirmed before quoting”."
                  className="w-full resize-y rounded border border-light-outline bg-light-surface-container-lowest p-3 font-body text-body-md leading-relaxed text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </div>

              <div className="flex justify-end pt-1">
                <Button type="submit">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Save as proposed</span>
                </Button>
              </div>
            </form>
          </Card>

          {visibleRecords.length > 0 ? (
            <div className="space-y-gutter-md">
              {visibleRecords.map((record) => {
                const stage = record.approvalStage ?? 'approval_requested';
                const isClientConfirmed =
                  record.status === 'approved' && stage === 'client_confirmed';
                const isInternalRecorded =
                  record.status === 'approved' && stage === 'internal_recorded';

                return (
                  <Card
                    key={record.id}
                    padding="md"
                    className="space-y-gutter-md"
                  >
                    <div className="flex flex-col gap-gutter-sm border-b border-light-outline-variant pb-gutter-md sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-gutter-sm font-mono text-mono-sm text-light-on-surface-variant">
                          <span>{record.id}</span>
                          {record.targetBriefSection ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-light-tertiary">
                                section: {record.targetBriefSection}
                              </span>
                            </>
                          ) : null}
                        </div>
                        <h3 className="font-title text-title-lg text-light-on-surface">
                          {record.title}
                        </h3>
                      </div>

                      <div className="flex flex-col gap-gutter-xs sm:items-end">
                        <span className="rounded-sm border border-light-outline-variant bg-light-surface-container px-2 py-0.5 font-label text-label-sm text-light-on-surface">
                          {isInternalRecorded || isClientConfirmed
                            ? 'Internal Review: Recorded'
                            : record.status === 'needs_discussion'
                              ? 'Internal Review: Needs Discussion'
                              : record.status === 'declined'
                                ? 'Internal Review: Declined'
                                : 'Internal Review: Pending'}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 font-label text-label-sm ${
                            isClientConfirmed
                              ? 'bg-success-container text-on-success-container'
                              : record.status === 'declined'
                                ? 'bg-light-error-container text-light-on-error-container'
                                : 'bg-warning-container text-on-warning-container'
                          }`}
                        >
                          {isClientConfirmed ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Client Approval: Confirmed</span>
                            </>
                          ) : record.status === 'declined' ? (
                            <span>Status: Declined</span>
                          ) : (
                            <>
                              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Client Approval: Awaiting Sign-off</span>
                            </>
                          )}
                        </span>
                      </div>
                    </div>

                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {record.description}
                    </p>

                    <div className="grid grid-cols-1 gap-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md sm:grid-cols-3">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Related Scope Item
                        </span>
                        <span className="font-body text-body-sm font-medium text-light-on-surface">
                          {record.relatedScopeItem}
                        </span>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Target Section
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface">
                          {record.targetBriefSection ?? 'Auto-inferred'}
                        </span>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Impact Summary
                        </span>
                        <span className="font-body text-body-sm text-light-on-surface">
                          {record.impactSummary}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-t border-light-outline-variant pt-gutter-sm">
                      <div className="flex flex-wrap items-center gap-gutter-xs">
                        {record.status === 'proposed' ||
                        record.status === 'needs_discussion' ? (
                          <>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                handleDecision(
                                  record.id,
                                  'approved',
                                  'internal_recorded'
                                )
                              }
                            >
                              Record internal approval
                            </Button>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() =>
                                handleDecision(
                                  record.id,
                                  'approved',
                                  'client_confirmed'
                                )
                              }
                            >
                              Confirm client approval &amp; update brief
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                handleDecision(
                                  record.id,
                                  'needs_discussion',
                                  'approval_requested'
                                )
                              }
                            >
                              Needs discussion
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() =>
                                handleDecision(
                                  record.id,
                                  'declined',
                                  'approval_requested'
                                )
                              }
                            >
                              Decline
                            </Button>
                          </>
                        ) : (
                          <>
                            {record.status === 'approved' && !isClientConfirmed ? (
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() =>
                                  handleDecision(
                                    record.id,
                                    'approved',
                                    'client_confirmed'
                                  )
                                }
                              >
                                Confirm client approval &amp; update brief
                              </Button>
                            ) : null}
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                handleDecision(
                                  record.id,
                                  'proposed',
                                  'approval_requested'
                                )
                              }
                            >
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Reopen / Revise</span>
                            </Button>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-gutter-xs">
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={pdfBusyId === record.id}
                          onClick={() => handleExportPdf(record)}
                        >
                          <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {pdfBusyId === record.id ? 'Exporting…' : 'PDF'}
                          </span>
                        </Button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(record)}
                          aria-label={`Delete change request ${record.title}`}
                          className="inline-flex h-[36px] w-[36px] items-center justify-center rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant transition-colors hover:border-light-error hover:bg-light-error-container hover:text-light-error cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="border-t border-light-outline-variant pt-gutter-sm">
                      <p className="mb-1 font-mono text-mono-sm text-light-on-surface-variant">
                        Change History
                      </p>
                      <ul className="space-y-1 font-body text-body-sm text-light-on-surface-variant">
                        {record.history.map((event) => (
                          <li key={event.id} className="flex flex-wrap gap-x-2">
                            <span className="font-mono text-mono-sm tabular-nums">
                              {formatTimestamp(event.timestamp)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{event.action}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={FilePenLine}
              title={
                records.length === 0
                  ? 'No change requests logged yet'
                  : 'No change requests match this filter'
              }
              description={
                records.length === 0
                  ? 'Create a proposed change request above, or load a clearly labelled sample entry to explore manual review states and history tracking.'
                  : 'Switch to All or another status tab to inspect your remaining change requests.'
              }
              action={
                records.length > 0 ? (
                  <Button variant="secondary" onClick={() => setFilter('all')}>
                    Show all ({records.length})
                  </Button>
                ) : undefined
              }
            />
          )}
        </div>

        {/* Right 4 Cols: Approval History & Governance Rules */}
        <aside className="flex flex-col gap-gutter-lg lg:col-span-4">
          <Card tone="ivory" padding="md" className="space-y-gutter-md">
            <h2 className="font-title text-title-md text-light-on-surface">
              Approval History
            </h2>
            {combinedApprovalHistory.length > 0 ? (
              <ul className="flex flex-col gap-gutter-md font-body text-body-sm">
                {combinedApprovalHistory.map((ev) => (
                  <li
                    key={ev.id}
                    className={`flex flex-col gap-0.5 border-l-2 pl-gutter-sm ${
                      ev.isClientConfirmed
                        ? 'border-light-secondary'
                        : 'border-light-outline-variant'
                    }`}
                  >
                    <span className="text-light-on-surface">
                      <strong>{ev.title}</strong>
                    </span>
                    <span className="text-light-on-surface-variant">
                      {ev.action}
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {formatTimestamp(ev.timestamp)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                No approval events recorded yet. Create or update a change request
                to build a local audit trail.
              </p>
            )}
          </Card>

          <Card padding="md" className="space-y-gutter-xs">
            <h2 className="font-title text-title-md text-light-on-surface">
              Governance Rule
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Generating a change-request PDF does not constitute client approval.
              Baseline brief sections update only when you explicitly confirm client
              approval.
            </p>
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this change request?"
        description={
          pendingDelete
            ? `Remove “${pendingDelete.title}” and its local history from this browser.`
            : ''
        }
        confirmLabel="Delete"
        tone="danger"
        onConfirm={() => {
          if (pendingDelete) {
            persist(records.filter((r) => r.id !== pendingDelete.id));
          }
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}