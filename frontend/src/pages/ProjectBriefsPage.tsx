import { Check, Copy, Download, FileText, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';
import { SectionNotice } from '../components/SectionNotice';
import {
  DEMO_CONFIRMED_CHECKLIST,
  DEMO_ORIGINAL_BRIEF_FIELDS,
} from '../data/demoFixtures';
import { SAMPLE_BRIEFS } from '../data/sampleBriefs';
import { DeliverablesChecklist } from '../features/brief/DeliverablesChecklist';
import { useWorkspace } from '../hooks/useWorkspaceContext';
import {
  copyTextToClipboard,
  downloadPdfFromResponse,
  downloadTextFile,
  requestBriefPdfExport,
} from '../services/exportService';
import {
  loadChecklist,
  loadEditableBrief,
  saveChecklist,
  saveEditableBrief,
} from '../services/storageService';
import type {
  BriefSectionKey,
  DeliverablesChecklistItem,
  EditableBriefFields,
} from '../types';
import {
  BRIEF_SECTION_LABELS,
  formatBriefAsMarkdown,
  formatBriefAsPlainText,
} from '../utils/exportFormat';

type EvidenceFilter = 'all' | 'confirmed' | 'unclear' | 'missing';

const CATEGORY_META = {
  confirmed: {
    label: 'Confirmed requirement',
    textColor: 'text-[#4D5E41]',
  },
  unclear: {
    label: 'Unclear requirement',
    textColor: 'text-[#A85134]',
  },
  missing: {
    label: 'Missing decision',
    textColor: 'text-[#7C6024]',
  },
} as const;

export function ProjectBriefsPage() {
  const { sessions } = useWorkspace();
  const sample = SAMPLE_BRIEFS[0];
  const latestAnalysed = sessions.find((s) => Boolean(s.analysis)) ?? null;
  const baselineFields =
    latestAnalysed?.analysis?.briefFields ?? DEMO_ORIGINAL_BRIEF_FIELDS;
  const briefTitle = latestAnalysed ? latestAnalysed.title : sample.title;
  const briefProjectType = latestAnalysed
    ? latestAnalysed.projectType
    : sample.projectType;

  const [filter, setFilter] = useState<EvidenceFilter>('all');
  const [fields, setFields] = useState<EditableBriefFields>(
    () => loadEditableBrief() ?? baselineFields
  );
  const [checklist, setChecklist] = useState<DeliverablesChecklistItem[]>(
    () => loadChecklist() ?? latestAnalysed?.analysis?.checklist ?? DEMO_CONFIRMED_CHECKLIST
  );
  const [showOriginalMap, setShowOriginalMap] = useState<Record<string, boolean>>({});
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [exportNotice, setExportNotice] = useState<{
    tone: 'success' | 'info' | 'error';
    title: string;
    message: string;
  } | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const visibleItems = sample.items.filter(
    (item) => filter === 'all' || item.category === filter
  );

  const filterButtons: { key: EvidenceFilter; label: string }[] = [
    { key: 'all', label: 'All findings' },
    { key: 'confirmed', label: 'Confirmed' },
    { key: 'unclear', label: 'Unclear' },
    { key: 'missing', label: 'Missing decisions' },
  ];

  const handleFieldChange = (key: BriefSectionKey, value: string) => {
    const next = { ...fields, [key]: value };
    setFields(next);
    try {
      saveEditableBrief(next);
    } catch {
      setExportNotice({
        tone: 'error',
        title: 'Local save unavailable',
        message: 'Could not persist brief edits to browser storage.',
      });
    }
  };

  const handleResetSection = (key: BriefSectionKey) => {
    handleFieldChange(key, baselineFields[key]);
  };

  const handleChecklistChange = (next: DeliverablesChecklistItem[]) => {
    setChecklist(next);
    try {
      saveChecklist(next);
    } catch {
      setExportNotice({
        tone: 'error',
        title: 'Local save unavailable',
        message: 'Could not persist checklist changes to browser storage.',
      });
    }
  };

  const handleCopyBrief = async () => {
    const text = formatBriefAsPlainText(
      briefTitle,
      fields,
      checklist,
      'Unresolved fields remain marked To be confirmed.'
    );
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedBrief(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedBrief(false), 1800);
    } else {
      setExportNotice({
        tone: 'error',
        title: 'Clipboard unavailable',
        message:
          'Your browser blocked clipboard access. Use Markdown or plain-text export instead.',
      });
    }
  };

  const handleDownloadMarkdown = () => {
    const md = formatBriefAsMarkdown(
      briefTitle,
      fields,
      checklist,
      'Unresolved fields remain marked To be confirmed.'
    );
    const ok = downloadTextFile(
      'briefready-brief.md',
      md,
      'text/markdown;charset=utf-8'
    );
    setExportNotice(
      ok
        ? {
            tone: 'success',
            title: 'Markdown exported',
            message: 'Downloaded briefready-brief.md to your device.',
          }
        : {
            tone: 'error',
            title: 'Export failed',
            message: 'Your browser blocked the Markdown file download.',
          }
    );
  };

  const handleDownloadText = () => {
    const txt = formatBriefAsPlainText(
      briefTitle,
      fields,
      checklist,
      'Unresolved fields remain marked To be confirmed.'
    );
    const ok = downloadTextFile(
      'briefready-brief.txt',
      txt,
      'text/plain;charset=utf-8'
    );
    setExportNotice(
      ok
        ? {
            tone: 'success',
            title: 'Plain text exported',
            message: 'Downloaded briefready-brief.txt to your device.',
          }
        : {
            tone: 'error',
            title: 'Export failed',
            message: 'Your browser blocked the text file download.',
          }
    );
  };

  const handleExportPdf = async () => {
    setPdfBusy(true);
    setExportNotice(null);
    try {
      const result = await requestBriefPdfExport({
        title: briefTitle,
        fields,
        checklist,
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
        'briefready-brief.pdf'
      );
      setExportNotice(
        downloaded
          ? {
              tone: 'success',
              title: 'PDF exported',
              message: 'Downloaded the project brief PDF to your device.',
            }
          : {
              tone: 'error',
              title: 'PDF download failed',
              message: 'The PDF was generated but the browser blocked saving the file.',
            }
      );
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={latestAnalysed ? 'Workspace · Analysed brief' : 'Workspace · Demo preview'}
        title="Project briefs"
        description="Edit factual project scope safely with original analysis preserved separately. Unresolved sections default strictly to “To be confirmed”."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={handleCopyBrief}>
              {copiedBrief ? (
                <>
                  <Check className="h-4 w-4 text-[#5C6C4F]" aria-hidden="true" />
                  <span>Copied brief</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-[#542846]" aria-hidden="true" />
                  <span>Copy brief</span>
                </>
              )}
            </Button>
            <Button variant="secondary" size="sm" onClick={handleDownloadMarkdown}>
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Markdown</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={handleDownloadText}>
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>Text</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={pdfBusy}
              onClick={handleExportPdf}
            >
              <span>{pdfBusy ? 'Generating PDF…' : 'Export PDF'}</span>
            </Button>
          </>
        }
      />

      {latestAnalysed ? (
        <SectionNotice tone="info" title={`Active brief: ${briefTitle}`}>
          Built strictly from confirmed items in your latest backend analysis. Your edits
          and checklist changes are stored locally in this browser.
        </SectionNotice>
      ) : (
        <SectionNotice tone="warning" title="Illustrative sample preview only">
          {sample.preparedNote} Your edits and checklist changes are saved strictly inside
          this browser’s local storage.
        </SectionNotice>
      )}

      {exportNotice ? (
        <SectionNotice tone={exportNotice.tone} title={exportNotice.title}>
          {exportNotice.message}
        </SectionNotice>
      ) : null}

      {/* Editable Brief Sections */}
      <Card padding="lg" className="space-y-6">
        <div className="space-y-1 border-b border-[#EDE6DB] pb-4">
          <p className="text-[12.5px] font-medium text-[#8C5B4A]">
            {latestAnalysed ? 'Verified local workspace brief' : sample.clientLabel}
            <span className="mx-2 text-[#C8BEB3]" aria-hidden="true">
              ·
            </span>
            {briefProjectType}
          </p>
          <h2 className="font-editorial text-[24px] font-medium text-[#292329]">
            Editable brief draft
          </h2>
          <p className="text-[14px] leading-[1.6] text-[#66605D]">
            Only confirmed items populate the baseline draft. Leave unresolved fields as{' '}
            <span className="font-medium text-[#292329]">To be confirmed</span> until the
            client responds in writing.
          </p>
        </div>

        <div className="space-y-5">
          {BRIEF_SECTION_LABELS.map((section) => {
            const currentValue = fields[section.key];
            const originalValue = baselineFields[section.key];
            const isModified = currentValue !== originalValue;
            const showingOriginal = Boolean(showOriginalMap[section.key]);

            return (
              <div key={section.key} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`brief-${section.key}`}
                      className="text-[14px] font-semibold text-[#292329]"
                    >
                      {section.label}
                    </label>
                    {isModified ? (
                      <span className="text-[12px] text-[#542846]">Edited</span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    {isModified ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setShowOriginalMap((prev) => ({
                              ...prev,
                              [section.key]: !prev[section.key],
                            }))
                          }
                          className="text-[12px] font-medium text-[#66605D] hover:text-[#292329] hover:underline cursor-pointer"
                        >
                          {showingOriginal ? 'Hide original' : 'Compare original'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResetSection(section.key)}
                          className="inline-flex items-center gap-1 text-[12px] font-medium text-[#542846] hover:underline cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          Reset
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>

                <textarea
                  id={`brief-${section.key}`}
                  rows={section.key === 'overview' || section.key === 'features' ? 3 : 2}
                  value={currentValue}
                  onChange={(event) => handleFieldChange(section.key, event.target.value)}
                  className="w-full resize-y rounded-xl border border-[#DDD3C5] bg-[#FFFEFC] px-3.5 py-2.5 text-[14px] leading-[1.6] text-[#292329] focus:border-[#542846] focus:bg-white focus:outline-none"
                />

                {showingOriginal ? (
                  <div className="rounded-xl border border-[#EDE6DB] bg-[#FAF7F2] px-3.5 py-2.5 text-[13px] text-[#5B5350]">
                    <span className="font-medium text-[#351D35]">Original snapshot: </span>
                    {originalValue}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Deliverables Checklist (Confirmed scope only) */}
      <DeliverablesChecklist items={checklist} onChange={handleChecklistChange} />

      {/* Preserved Sample Evidence Reference View */}
      {!latestAnalysed ? (
        <Card padding="lg" className="space-y-6">
          <div className="space-y-1.5 border-b border-[#EDE6DB] pb-5">
            <h2 className="font-editorial text-[22px] font-medium leading-[1.25] text-[#292329]">
              Source evidence reference (read-only snapshot)
            </h2>
            <p className="max-w-[66ch] text-[14px] leading-[1.6] text-[#66605D]">
              Preserved separately from your edits above so original quotes stay intact.
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-[#EDE6DB] bg-[#FAF7F2] p-4">
            <p className="text-[12.5px] font-medium text-[#542846]">
              Source request excerpt (sample text)
            </p>
            <p className="font-editorial text-[15px] italic leading-[1.6] text-[#453F3D]">
              {sample.sourceExcerpt}
            </p>
          </div>

          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Filter sample brief items"
          >
            {filterButtons.map((btn) => {
              const active = filter === btn.key;
              return (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => setFilter(btn.key)}
                  className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'border-[#542846] bg-[#542846] text-white'
                      : 'border-[#E6DDD0] bg-[#FAF7F2] text-[#4B4543] hover:bg-[#F1EADE]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          <div className="divide-y divide-[#EDE6DB] border-t border-[#EDE6DB]">
            {visibleItems.map((item) => {
              const meta = CATEGORY_META[item.category];
              return (
                <article key={item.id} className="space-y-2.5 py-5">
                  <p className={`text-[12.5px] font-semibold ${meta.textColor}`}>
                    {meta.label}
                  </p>
                  <h3 className="text-[15.5px] font-medium leading-[1.45] text-[#292329]">
                    {item.statement}
                  </h3>
                  {item.evidenceQuote ? (
                    <p className="rounded-lg bg-[#F7F2E9] px-3.5 py-2.5 text-[13.5px] italic leading-[1.55] text-[#4F4845]">
                      “{item.evidenceQuote}”
                    </p>
                  ) : (
                    <p className="text-[13px] text-[#77716E]">
                      No supporting quotation found in the sample source text.
                    </p>
                  )}
                  <p className="text-[13.5px] leading-[1.55] text-[#66605D]">{item.note}</p>
                </article>
              );
            })}
          </div>
        </Card>
      ) : null}
    </div>
  );
}