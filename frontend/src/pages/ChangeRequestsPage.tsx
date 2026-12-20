import { FileDown, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { SectionNotice } from '../components/SectionNotice';
import { createSampleChangeRequest } from '../data/demoFixtures';
import { briefReadyApi } from '../services/apiService';
import {
  downloadPdfFromResponse,
  requestChangeRequestPdfExport,
} from '../services/exportService';
import { loadChangeRequests, saveChangeRequests } from '../services/storageService';
import type { ChangeRequestRecord, ChangeRequestStatus } from '../types';
import { formatTimestamp } from '../utils/format';
import { createLocalId } from '../utils/id';

const STATUS_DISPLAY: Record<ChangeRequestStatus, { label: string; color: string }> = {
  proposed: { label: 'Proposed (pending review)', color: 'text-[#8C6E2C]' },
  needs_discussion: { label: 'Needs discussion', color: 'text-[#A85134]' },
  approved: { label: 'Approved by client', color: 'text-[#4D5E41]' },
  declined: { label: 'Declined', color: 'text-[#77716E]' },
};

export function ChangeRequestsPage() {
  const [records, setRecords] = useState<ChangeRequestRecord[]>(() =>
    loadChangeRequests()
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [relatedScopeItem, setRelatedScopeItem] = useState('');
  const [impactSummary, setImpactSummary] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{
    tone: 'info' | 'success' | 'error';
    title: string;
    message: string;
  } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ChangeRequestRecord | null>(null);
  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);

  const backendConfigured = briefReadyApi.isConfigured();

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
      impactSummary: impactSummary.trim() || 'To be confirmed before quoting',
      status: 'proposed',
      createdAt: now,
      updatedAt: now,
      history: [
        {
          id: createLocalId('ev'),
          timestamp: now,
          action: 'Created as Proposed (never auto-approved)',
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

  const handleStatusChange = (id: string, nextStatus: ChangeRequestStatus) => {
    const now = new Date().toISOString();
    persist(
      records.map((record) => {
        if (record.id !== id || record.status === nextStatus) return record;
        return {
          ...record,
          status: nextStatus,
          updatedAt: now,
          history: [
            {
              id: createLocalId('ev'),
              timestamp: now,
              action: `Status updated manually to ${STATUS_DISPLAY[nextStatus].label}`,
            },
            ...record.history,
          ],
        };
      })
    );
  };

  const handleLoadDemo = () => {
    const sample = createSampleChangeRequest(new Date().toISOString());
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
      const result = await requestChangeRequestPdfExport(record);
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
              message: 'The PDF was generated but the browser blocked saving the file.',
            }
      );
    } finally {
      setPdfBusyId(null);
    }
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Insights · Local workspace"
        title="Change requests"
        description="Log scope additions with related brief references, impact summaries, manual review states, and a timestamped history. Changes are never automatically approved."
        actions={
          <Button variant="secondary" size="sm" onClick={handleLoadDemo}>
            Load sample request
          </Button>
        }
      />

      <SectionNotice
        tone={backendConfigured ? 'info' : 'info'}
        title={
          backendConfigured
            ? 'Stored locally · Backend PDF export connected'
            : 'Stored locally · PDF export pending backend'
        }
      >
        Change requests are stored in your browser.{' '}
        {backendConfigured ? (
          <span>
            Click <strong>PDF</strong> on any record to generate a downloadable
            change-request PDF via{' '}
            <code className="font-mono text-[12.5px]">/export/change-request/pdf</code>.
          </span>
        ) : (
          <span>
            Server-side PDF generation (
            <code className="font-mono text-[12.5px]">/export/change-request/pdf</code>)
            will activate once <code className="font-mono text-[12.5px]">VITE_API_BASE_URL</code>{' '}
            is configured.
          </span>
        )}
      </SectionNotice>

      {exportNotice ? (
        <SectionNotice tone={exportNotice.tone} title={exportNotice.title}>
          {exportNotice.message}
        </SectionNotice>
      ) : null}

      <Card padding="lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <h2 className="font-editorial text-[21px] font-medium text-[#292329]">
            New change request
          </h2>

          {formError ? (
            <SectionNotice tone="error" title="Missing details">
              {formError}
            </SectionNotice>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="cr-title"
                className="block text-[13.5px] font-medium text-[#292329]"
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
                className="min-h-[42px] w-full rounded-xl border border-[#DDD3C5] bg-[#FFFEFC] px-3.5 py-2 text-[14px] text-[#292329] placeholder:text-[#968E88] focus:border-[#542846] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cr-scope-item"
                className="block text-[13.5px] font-medium text-[#292329]"
              >
                Related scope item
              </label>
              <input
                id="cr-scope-item"
                type="text"
                value={relatedScopeItem}
                onChange={(event) => setRelatedScopeItem(event.target.value)}
                placeholder="e.g. Deliverable: Seasonal menu page"
                className="min-h-[42px] w-full rounded-xl border border-[#DDD3C5] bg-[#FFFEFC] px-3.5 py-2 text-[14px] text-[#292329] placeholder:text-[#968E88] focus:border-[#542846] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cr-description"
              className="block text-[13.5px] font-medium text-[#292329]"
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
              className="w-full resize-y rounded-xl border border-[#DDD3C5] bg-[#FFFEFC] px-3.5 py-2.5 text-[14px] leading-[1.6] text-[#292329] placeholder:text-[#968E88] focus:border-[#542846] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cr-impact"
              className="block text-[13.5px] font-medium text-[#292329]"
            >
              Impact summary (timeline, effort, cost)
            </label>
            <textarea
              id="cr-impact"
              rows={2}
              value={impactSummary}
              onChange={(event) => setImpactSummary(event.target.value)}
              placeholder="Optional impact notes — defaults to “To be confirmed before quoting”."
              className="w-full resize-y rounded-xl border border-[#DDD3C5] bg-[#FFFEFC] px-3.5 py-2.5 text-[14px] leading-[1.6] text-[#292329] placeholder:text-[#968E88] focus:border-[#542846] focus:bg-white focus:outline-none"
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

      {records.length > 0 ? (
        <div className="space-y-4">
          {records.map((record) => {
            const statusMeta = STATUS_DISPLAY[record.status];
            return (
              <Card key={record.id} padding="lg" className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <p className={`text-[12.5px] font-semibold ${statusMeta.color}`}>
                      {statusMeta.label}
                    </p>
                    <h3 className="font-editorial text-[20px] font-medium text-[#292329]">
                      {record.title}
                    </h3>
                    <p className="text-[12.5px] text-[#77716E]">
                      Related: {record.relatedScopeItem}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Review status for ${record.title}`}
                      value={record.status}
                      onChange={(event) =>
                        handleStatusChange(
                          record.id,
                          event.target.value as ChangeRequestStatus
                        )
                      }
                      className="min-h-[36px] rounded-lg border border-[#DDD3C5] bg-[#FAF7F2] px-2.5 py-1 text-[13px] font-medium text-[#292329] focus:border-[#542846] focus:bg-white focus:outline-none"
                    >
                      <option value="proposed">Proposed</option>
                      <option value="needs_discussion">Needs discussion</option>
                      <option value="approved">Approved by client</option>
                      <option value="declined">Declined</option>
                    </select>

                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={pdfBusyId === record.id}
                      onClick={() => handleExportPdf(record)}
                    >
                      <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{pdfBusyId === record.id ? 'Exporting…' : 'PDF'}</span>
                    </Button>

                    <button
                      type="button"
                      onClick={() => setPendingDelete(record)}
                      aria-label={`Delete change request ${record.title}`}
                      className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-lg border border-[#E6DDD0] bg-white text-[#77716E] hover:border-[#E5C6BE] hover:bg-[#FBF0ED] hover:text-[#A63D28] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <p className="text-[14.5px] leading-[1.6] text-[#4B4543]">
                  {record.description}
                </p>

                <p className="rounded-xl bg-[#F7F2E9] px-3.5 py-2.5 text-[13.5px] text-[#4F4845]">
                  <span className="font-medium text-[#351D35]">Impact summary: </span>
                  {record.impactSummary}
                </p>

                <div className="border-t border-[#EDE6DB] pt-3">
                  <p className="mb-2 text-[12px] font-semibold text-[#77716E]">
                    Change history
                  </p>
                  <ul className="space-y-1.5 text-[12.5px] text-[#66605D]">
                    {record.history.map((event) => (
                      <li key={event.id} className="flex flex-wrap gap-x-2">
                        <span className="font-mono text-[11.5px] text-[#847C77] tabular-nums">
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
          icon={Plus}
          title="No change requests logged yet"
          description="Create a proposed change request above, or load a clearly labelled sample entry to explore manual review states and history tracking."
        />
      )}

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