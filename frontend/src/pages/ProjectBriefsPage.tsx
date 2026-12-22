import {
  ArrowRight,
  Check,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';
import { RequirementStatusBadge } from '../components/RequirementStatusBadge';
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
  loadClarifications,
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
  buildConfirmedOnlyBrief,
  buildDeliverablesChecklist,
  TBC_PLACEHOLDER,
} from '../utils/briefBuilder';
import {
  BRIEF_SECTION_LABELS,
  formatBriefAsMarkdown,
  formatBriefAsPlainText,
} from '../utils/exportFormat';

type EvidenceFilter = 'all' | 'confirmed' | 'unclear' | 'missing';

export function ProjectBriefsPage() {
  const { sessions, analysisDraft } = useWorkspace();
  const sample = SAMPLE_BRIEFS[0];
  const latestAnalysed = sessions.find((s) => Boolean(s.analysis)) ?? null;
  const activeAnalysis =
    analysisDraft.backendAnalysis ?? latestAnalysed?.analysis ?? null;

  const baselineFields = activeAnalysis
    ? buildConfirmedOnlyBrief(activeAnalysis.findings, { includeQuotes: true })
    : DEMO_ORIGINAL_BRIEF_FIELDS;

  const baselineChecklist = activeAnalysis
    ? buildDeliverablesChecklist(activeAnalysis.findings, activeAnalysis.checklist)
    : DEMO_CONFIRMED_CHECKLIST;

  const briefTitle =
    analysisDraft.savedResult?.session.title ??
    latestAnalysed?.title ??
    sample.title;
  const briefProjectType =
    activeAnalysis?.projectType ?? latestAnalysed?.projectType ?? sample.projectType;

  const [filter, setFilter] = useState<EvidenceFilter>('all');
  const [fields, setFields] = useState<EditableBriefFields>(
    () => loadEditableBrief() ?? baselineFields
  );
  const [checklist, setChecklist] = useState<DeliverablesChecklistItem[]>(
    () => loadChecklist() ?? baselineChecklist
  );
  const [isEditing, setIsEditing] = useState(true);
  const [showOriginalMap, setShowOriginalMap] = useState<Record<string, boolean>>({});
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [saveStateLabel, setSaveStateLabel] = useState<'saved' | 'saving'>('saved');
  const [exportNotice, setExportNotice] = useState<{
    tone: 'success' | 'info' | 'error';
    title: string;
    message: string;
  } | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setFields(loadEditableBrief() ?? baselineFields);
    setChecklist(loadChecklist() ?? baselineChecklist);
  }, [latestAnalysed?.updatedAt, analysisDraft.backendAnalysis]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const linkedQuotes = useMemo(() => {
    if (activeAnalysis) {
      return activeAnalysis.findings
        .filter((f) => Boolean(f.evidenceQuote?.trim()))
        .map((f) => ({
          id: f.id,
          label: `${f.category}${
            f.evidenceOffset
              ? ` · chars ${f.evidenceOffset.start}–${f.evidenceOffset.end}`
              : ''
          }`,
          quote: f.evidenceQuote!,
          status: f.status,
        }));
    }
    return sample.items
      .filter((item) => Boolean(item.evidenceQuote))
      .map((item) => ({
        id: item.id,
        label: `Sample · ${item.category}`,
        quote: item.evidenceQuote!,
        status: item.category,
      }));
  }, [activeAnalysis, sample.items]);

  const openClarificationCount = useMemo(() => {
    const clarifications =
      loadClarifications() ?? activeAnalysis?.clarifications ?? [];
    return clarifications.filter(
      (q) => q.resolutionStatus !== 'decision_confirmed'
    ).length;
  }, [activeAnalysis]);

  const visibleItems = sample.items.filter(
    (item) => filter === 'all' || item.category === filter
  );

  const filterButtons: { key: EvidenceFilter; label: string }[] = [
    { key: 'all', label: 'All findings' },
    { key: 'confirmed', label: 'Confirmed' },
    { key: 'unclear', label: 'Unclear' },
    { key: 'missing', label: 'Missing decisions' },
  ];

  const markSavedFeedback = () => {
    setSaveStateLabel('saving');
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      setSaveStateLabel('saved');
    }, 350);
  };

  const handleFieldChange = (key: BriefSectionKey, value: string) => {
    const next = { ...fields, [key]: value };
    setFields(next);
    try {
      saveEditableBrief(next);
      markSavedFeedback();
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
      markSavedFeedback();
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

  const overviewSection = BRIEF_SECTION_LABELS[0];
  const scopeSections = BRIEF_SECTION_LABELS.slice(1);

  return (
    <div className="space-y-gutter-xl">
      <PageHeader
        eyebrow={
          activeAnalysis
            ? `Stage III · Working Brief · ${briefProjectType}`
            : 'Stage III · Demo Preview · Website'
        }
        title="Project Brief"
        description="Edit factual project scope safely with original verified evidence preserved separately. Unresolved sections remain visibly “To be confirmed”."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={handleDownloadMarkdown}>
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export Markdown</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={pdfBusy}
              onClick={handleExportPdf}
            >
              <span>{pdfBusy ? 'Generating PDF…' : 'Export PDF'}</span>
            </Button>
            <Link
              to="/clarifications"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface transition-colors hover:bg-light-surface-container-low"
            >
              <span>Clarifications</span>
              {openClarificationCount > 0 ? (
                <span className="rounded-sm bg-warning-container px-1.5 py-0.5 font-mono text-[11px] text-on-warning-container tabular-nums">
                  {openClarificationCount}
                </span>
              ) : null}
            </Link>
          </>
        }
      />

      {activeAnalysis ? (
        <SectionNotice tone="info" title={`Active brief: ${briefTitle}`}>
          Built strictly from confirmed, evidence-verified requirements. Changes to
          finding statuses or confirmed client replies automatically keep this brief and
          checklist synchronised.
        </SectionNotice>
      ) : (
        <SectionNotice tone="warning" title="Illustrative sample preview only">
          {sample.preparedNote} Your edits and checklist changes are saved strictly
          inside this browser’s local storage.
        </SectionNotice>
      )}

      {exportNotice ? (
        <SectionNotice tone={exportNotice.tone} title={exportNotice.title}>
          {exportNotice.message}
        </SectionNotice>
      ) : null}

      {/* Main 12-Column Tactile Working Document Workspace */}
      <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
        {/* Left 8 Cols: Tactile Working Document Sheet */}
        <article className="flex flex-col rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-[var(--shadow-card)] lg:col-span-8">
          {/* Document Control Bar */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-light-outline-variant bg-light-surface-container-low px-gutter-lg py-gutter-md sm:px-gutter-xl">
            <div className="flex items-center gap-gutter-md">
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                {activeAnalysis ? 'WORKING BRIEF' : 'SAMPLE BRIEF'}
              </span>
              <span className="inline-flex items-center gap-1 font-body text-body-sm text-light-secondary">
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>
                  {saveStateLabel === 'saving' ? 'Saving locally…' : 'Saved locally'}
                </span>
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              aria-pressed={isEditing}
              className="inline-flex items-center gap-1.5 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-1 font-label text-label-sm text-light-on-surface transition-colors hover:bg-light-surface-container cursor-pointer"
            >
              {isEditing ? (
                <>
                  <Edit3 className="h-3.5 w-3.5 text-light-primary" aria-hidden="true" />
                  <span>Editing Enabled</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5 text-light-on-surface-variant" aria-hidden="true" />
                  <span>Read-Only Preview</span>
                </>
              )}
            </button>
          </div>

          {/* Document Body */}
          <div className="flex flex-col gap-gutter-xl p-gutter-lg sm:p-gutter-xl">
            {/* Section 01: Project Overview */}
            <section className="space-y-gutter-md border-b border-light-outline-variant pb-gutter-xl">
              <span className="font-mono text-mono-sm text-light-primary">
                SECTION 01 · PROJECT OVERVIEW
              </span>
              <h2 className="font-headline text-display-md-mobile font-semibold text-light-on-surface md:text-headline-lg">
                {briefTitle}
              </h2>
              <div className="flex flex-wrap items-center gap-x-gutter-lg gap-y-1 font-body text-body-sm text-light-on-surface-variant">
                <span>
                  Source:{' '}
                  <strong className="font-medium text-light-on-surface">
                    {activeAnalysis ? 'Verified Local Session' : sample.clientLabel}
                  </strong>
                </span>
                <span>
                  Category:{' '}
                  <strong className="font-medium text-light-on-surface">
                    {briefProjectType}
                  </strong>
                </span>
                {openClarificationCount > 0 ? (
                  <span>
                    Status:{' '}
                    <strong className="font-medium text-warning">
                      {openClarificationCount} Open Clarification
                      {openClarificationCount === 1 ? '' : 's'}
                    </strong>
                  </span>
                ) : null}
              </div>

              {(() => {
                const val = fields[overviewSection.key];
                const orig = baselineFields[overviewSection.key];
                const isModified = val !== orig;
                const showingOriginal = Boolean(showOriginalMap[overviewSection.key]);
                const isTbc = val.trim() === TBC_PLACEHOLDER;

                return (
                  <div className="space-y-2 pt-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor={`brief-${overviewSection.key}`}
                        className="font-label text-label-md text-light-on-surface"
                      >
                        {overviewSection.label}
                        {isModified ? (
                          <span className="ml-2 font-mono text-mono-sm text-light-primary">
                            · Edited
                          </span>
                        ) : null}
                      </label>
                      <div className="flex items-center gap-3">
                        {isTbc ? (
                          <span className="rounded-sm bg-warning-container px-2 py-0.5 font-label text-label-sm text-on-warning-container">
                            To be confirmed
                          </span>
                        ) : null}
                        {isModified ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setShowOriginalMap((prev) => ({
                                  ...prev,
                                  [overviewSection.key]: !prev[overviewSection.key],
                                }))
                              }
                              className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface hover:underline cursor-pointer"
                            >
                              {showingOriginal ? 'Hide original' : 'Compare original'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleResetSection(overviewSection.key)}
                              className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary hover:underline cursor-pointer"
                            >
                              <RotateCcw className="h-3 w-3" aria-hidden="true" />
                              Reset
                            </button>
                          </>
                        ) : null}
                      </div>
                    </div>

                    <textarea
                      id={`brief-${overviewSection.key}`}
                      rows={3}
                      readOnly={!isEditing}
                      value={val}
                      onChange={(event) =>
                        handleFieldChange(overviewSection.key, event.target.value)
                      }
                      className={`w-full resize-y rounded border px-3.5 py-2.5 font-body text-body-md leading-relaxed text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none ${
                        !isEditing
                          ? 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant'
                          : isTbc
                            ? 'border-warning/50 bg-warning-container/20'
                            : 'border-light-outline bg-light-surface-container-lowest'
                      }`}
                    />

                    {showingOriginal ? (
                      <div className="rounded border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 font-body text-body-sm text-light-on-surface-variant">
                        <span className="font-medium text-light-on-surface">
                          Original snapshot:{' '}
                        </span>
                        {orig}
                      </div>
                    ) : null}
                  </div>
                );
              })()}
            </section>

            {/* Section 02: Scope & Confirmed Requirements */}
            <section className="space-y-gutter-lg border-b border-light-outline-variant pb-gutter-xl">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-mono-sm text-light-primary">
                  SECTION 02 · SCOPE &amp; REQUIREMENTS
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {isEditing
                    ? 'Controlled fields · edits persist locally'
                    : 'Read-only preview mode'}
                </span>
              </div>

              <div className="space-y-gutter-lg">
                {scopeSections.map((section) => {
                  const currentValue = fields[section.key];
                  const originalValue = baselineFields[section.key];
                  const isModified = currentValue !== originalValue;
                  const showingOriginal = Boolean(showOriginalMap[section.key]);
                  const isTbc = currentValue.trim() === TBC_PLACEHOLDER;

                  return (
                    <div key={section.key} className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <label
                            htmlFor={`brief-${section.key}`}
                            className="font-title text-title-md text-light-on-surface"
                          >
                            {section.label}
                          </label>
                          {isModified ? (
                            <span className="font-mono text-mono-sm text-light-primary">
                              · Edited
                            </span>
                          ) : null}
                        </div>

                        <div className="flex items-center gap-3">
                          {isTbc ? (
                            <span className="rounded-sm bg-warning-container px-2 py-0.5 font-label text-label-sm text-on-warning-container">
                              To be confirmed
                            </span>
                          ) : (
                            <span className="rounded-sm bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container">
                              Verified scope
                            </span>
                          )}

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
                                className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface hover:underline cursor-pointer"
                              >
                                {showingOriginal ? 'Hide original' : 'Compare original'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleResetSection(section.key)}
                                className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary hover:underline cursor-pointer"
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
                        rows={section.key === 'features' ? 3 : 2}
                        readOnly={!isEditing}
                        value={currentValue}
                        onChange={(event) =>
                          handleFieldChange(section.key, event.target.value)
                        }
                        className={`w-full resize-y rounded border px-3.5 py-2.5 font-body text-body-md leading-relaxed text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none ${
                          !isEditing
                            ? 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant'
                            : isTbc
                              ? 'border-warning/50 bg-warning-container/20'
                              : 'border-light-outline bg-light-surface-container-lowest'
                        }`}
                      />

                      {showingOriginal ? (
                        <div className="rounded border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 font-body text-body-sm text-light-on-surface-variant">
                          <span className="font-medium text-light-on-surface">
                            Original snapshot:{' '}
                          </span>
                          {originalValue}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Section 03: Deliverables Checklist */}
            <DeliverablesChecklist
              items={checklist}
              onChange={handleChecklistChange}
              readOnly={!isEditing}
            />
          </div>
        </article>

        {/* Right 4 Cols: Linked Evidence Margin & Export Actions */}
        <aside className="flex flex-col gap-gutter-lg lg:col-span-4">
          {/* Linked Evidence Margin */}
          <Card tone="ivory" padding="md" className="space-y-gutter-md">
            <div className="flex items-center justify-between border-b border-light-outline-variant pb-gutter-sm">
              <h2 className="font-title text-title-md text-light-on-surface">
                Linked Evidence
              </h2>
              <Link
                to="/evidence"
                className="font-label text-label-sm text-light-primary hover:underline"
              >
                Inspect All
              </Link>
            </div>

            {linkedQuotes.length > 0 ? (
              <div className="flex flex-col gap-gutter-sm">
                {linkedQuotes.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="space-y-1 rounded border border-light-outline-variant bg-light-surface-container-lowest p-3"
                  >
                    <span className="block font-mono text-mono-sm text-light-tertiary">
                      {item.label}
                    </span>
                    <p className="font-body text-body-sm italic text-light-on-surface-variant">
                      “{item.quote}”
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                No verified source quotations linked yet.
              </p>
            )}
          </Card>

          {/* Export & Hand-off */}
          <Card padding="md" className="space-y-gutter-md">
            <div className="space-y-1">
              <h2 className="font-title text-title-md text-light-on-surface">
                Export &amp; Hand-off
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Export this brief with “To be confirmed” placeholders intact, or
                resolve open questions first.
              </p>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleCopyBrief}
                className="w-full"
              >
                {copiedBrief ? (
                  <>
                    <Check className="h-4 w-4 text-success" aria-hidden="true" />
                    <span>Copied Brief</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Copy Brief with Citations</span>
                  </>
                )}
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={handleDownloadMarkdown}
                className="w-full"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download Markdown (.md)</span>
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={handleDownloadText}
                className="w-full"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>Download Plain Text (.txt)</span>
              </Button>

              <Button
                variant="primary"
                size="sm"
                disabled={pdfBusy}
                onClick={handleExportPdf}
                className="w-full"
              >
                <span>{pdfBusy ? 'Generating PDF…' : 'Export PDF (Backend)'}</span>
              </Button>
            </div>

            <div className="border-t border-light-outline-variant pt-gutter-sm">
              <Link
                to="/clarifications"
                className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:underline"
              >
                <span>Review open clarifications</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Card>
        </aside>
      </div>

      {/* Preserved Sample Evidence Reference View */}
      {!activeAnalysis ? (
        <Card padding="lg" className="space-y-gutter-lg">
          <div className="space-y-1.5 border-b border-light-outline-variant pb-gutter-md">
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              READ-ONLY SNAPSHOT
            </span>
            <h2 className="font-headline text-headline-md font-semibold text-light-on-surface">
              Source evidence reference
            </h2>
            <p className="max-w-[66ch] font-body text-body-md text-light-on-surface-variant">
              Preserved separately from your edits above so original sample quotes stay
              intact.
            </p>
          </div>

          <div className="space-y-2 rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
            <p className="font-label text-label-md text-light-primary">
              Source request excerpt (sample text)
            </p>
            <p className="font-headline text-body-lg italic text-light-on-surface">
              {sample.sourceExcerpt}
            </p>
          </div>

          <div
            className="flex flex-wrap gap-gutter-sm"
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
                  className={`min-h-[36px] rounded border px-3.5 py-1.5 font-label text-label-md whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'border-light-primary bg-light-primary text-light-on-primary'
                      : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:border-light-outline hover:text-light-on-surface'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          <div className="divide-y divide-light-outline-variant border-t border-light-outline-variant">
            {visibleItems.map((item) => (
              <article key={item.id} className="space-y-2.5 py-5">
                <RequirementStatusBadge status={item.category} />
                <h3 className="font-title text-title-md text-light-on-surface">
                  {item.statement}
                </h3>
                {item.evidenceQuote ? (
                  <p className="rounded border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 font-body text-body-sm italic text-light-on-surface-variant">
                    “{item.evidenceQuote}”
                  </p>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    No supporting quotation found in the sample source text.
                  </p>
                )}
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {item.note}
                </p>
              </article>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}