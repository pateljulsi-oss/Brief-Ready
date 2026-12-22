import { RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/Card';
import { RequirementDistributionChart } from '../../components/charts/RequirementDistributionChart';
import { RequirementStatusBadge } from '../../components/RequirementStatusBadge';
import { SectionNotice } from '../../components/SectionNotice';
import type {
  AnalysisFinding,
  BackendAnalysisMode,
  FindingCategory,
  MissingDecisionItem,
  ProjectType,
  RequirementStatus,
  VagueTermFinding,
  VerificationTrustSummary,
} from '../../types';
import { hasVerifiableEvidence } from '../../utils/briefBuilder';
import { detectMissingDecisions, detectVagueTerms } from '../../utils/textAnalysis';
import {
  SourceEvidenceViewer,
  type SourceHighlightSpan,
} from './SourceEvidenceViewer';
import { TrustPanel } from './TrustPanel';

type WorkspaceTab = 'findings' | 'vague_terms' | 'missing_decisions';
type StatusFilter = 'all' | RequirementStatus;

interface AnalysisWorkspacePanelProps {
  requestText: string;
  projectType: ProjectType;
  findings: AnalysisFinding[];
  onUpdateFindingStatus: (id: string, nextStatus: RequirementStatus) => void;
  onResetFindingStatuses?: () => void;
  statusGuardError?: string | null;
  isDemoFixture?: boolean;
  trustSummary?: VerificationTrustSummary | null;
  analysisMode?: BackendAnalysisMode;
  fallbackReason?: string | null;
  backendVagueTerms?: VagueTermFinding[];
  backendMissingDecisions?: MissingDecisionItem[];
}

export function AnalysisWorkspacePanel({
  requestText,
  projectType,
  findings,
  onUpdateFindingStatus,
  onResetFindingStatuses,
  statusGuardError = null,
  isDemoFixture = false,
  trustSummary = null,
  analysisMode,
  fallbackReason = null,
  backendVagueTerms,
  backendMissingDecisions,
}: AnalysisWorkspacePanelProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('findings');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedCategory, setSelectedCategory] = useState<FindingCategory | null>(
    null
  );
  const [selectedSpanId, setSelectedSpanId] = useState<string | null>(null);

  useEffect(() => {
    if (findings.length === 0 && selectedCategory !== null) {
      setSelectedCategory(null);
    }
  }, [findings.length, selectedCategory]);

  useEffect(() => {
    setSelectedSpanId(null);
  }, [requestText]);

  const vagueTerms = useMemo(
    () => backendVagueTerms ?? detectVagueTerms(requestText),
    [backendVagueTerms, requestText]
  );
  const missingDecisions = useMemo(
    () => backendMissingDecisions ?? detectMissingDecisions(requestText, projectType),
    [backendMissingDecisions, requestText, projectType]
  );

  const statusCounts = useMemo(
    () => ({
      all: findings.length,
      confirmed: findings.filter((f) => f.status === 'confirmed').length,
      unclear: findings.filter((f) => f.status === 'unclear').length,
      missing: findings.filter((f) => f.status === 'missing').length,
    }),
    [findings]
  );

  const statusFilteredFindings = useMemo(
    () =>
      findings.filter(
        (item) => statusFilter === 'all' || item.status === statusFilter
      ),
    [findings, statusFilter]
  );

  const visibleFindings = useMemo(
    () =>
      selectedCategory
        ? statusFilteredFindings.filter((item) => item.category === selectedCategory)
        : statusFilteredFindings,
    [statusFilteredFindings, selectedCategory]
  );

  const highlightSpans = useMemo<SourceHighlightSpan[]>(() => {
    const evidenceSpans: SourceHighlightSpan[] = findings
      .filter((item) => Boolean(item.evidenceOffset))
      .map((item) => ({
        id: item.id,
        start: item.evidenceOffset!.start,
        end: item.evidenceOffset!.end,
        kind: 'evidence',
      }));

    const vagueSpans: SourceHighlightSpan[] = vagueTerms.map((term) => ({
      id: term.id,
      start: term.start,
      end: term.end,
      kind: 'vague',
    }));

    if (activeTab === 'vague_terms') return [...vagueSpans, ...evidenceSpans];
    return [...evidenceSpans, ...vagueSpans];
  }, [findings, vagueTerms, activeTab]);

  const statusChangedCount = findings.filter(
    (item) => item.status !== item.originalStatus
  ).length;

  const missingCount = missingDecisions.filter((d) => d.status === 'missing').length;

  const tabs: { key: WorkspaceTab; label: string; count: number }[] = [
    { key: 'findings', label: 'Findings', count: findings.length },
    { key: 'vague_terms', label: 'Vague terms', count: vagueTerms.length },
    {
      key: 'missing_decisions',
      label: 'Missing decisions',
      count: missingCount,
    },
  ];

  const statusFilters: { key: StatusFilter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: statusCounts.all },
    { key: 'confirmed', label: 'Confirmed', count: statusCounts.confirmed },
    { key: 'unclear', label: 'Unclear', count: statusCounts.unclear },
    { key: 'missing', label: 'Missing', count: statusCounts.missing },
  ];

  const renderBanner = () => {
    if (isDemoFixture) {
      return (
        <SectionNotice
          tone="warning"
          title="Interactive demo fixture + client-side heuristics"
        >
          Structured findings below come from the static Alder Street Bakery demo
          fixture with genuine verbatim offsets. Vague-term and missing-decision scans
          run locally in your browser. Not produced by live AI or Python verification.
        </SectionNotice>
      );
    }
    if (analysisMode === 'ai_verified') {
      return (
        <SectionNotice tone="success" title="AI extraction verified by Python">
          Gemini extracted candidate requirements and the Python verifier checked every
          quotation against your source text, resolved offsets, and applied deterministic
          vague-term and missing-decision downgrades.
        </SectionNotice>
      );
    }
    if (analysisMode === 'rules_only_fallback') {
      return (
        <SectionNotice
          tone="warning"
          title="Rules-only fallback active (AI unavailable)"
        >
          {fallbackReason ||
            'AI extraction was unavailable; deterministic Python rules ran instead.'}{' '}
          No assumptions have been elevated to confirmed requirements.
        </SectionNotice>
      );
    }
    return (
      <SectionNotice
        tone="info"
        title="Client-side preview checks only (backend pending)"
      >
        Live AI extraction and Python verification are not connected yet. Vague-term
        highlighting and {projectType} decision-gap checks below run locally with
        deterministic browser rules and never turn assumptions into confirmed facts.
      </SectionNotice>
    );
  };

  return (
    <div className="space-y-gutter-lg">
      {renderBanner()}

      {statusGuardError ? (
        <SectionNotice tone="error" title="Verification required before confirming">
          {statusGuardError}
        </SectionNotice>
      ) : null}

      <TrustPanel summary={trustSummary} />

      <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
        {/* Left Pane (5 Cols): Sticky Source Evidence Viewer */}
        <div className="lg:col-span-5">
          <SourceEvidenceViewer
            sourceText={requestText}
            spans={highlightSpans}
            activeSpanId={selectedSpanId}
            onSelectSpan={(id) => {
              setSelectedSpanId(id);
              if (id.startsWith('vague_')) {
                setActiveTab('vague_terms');
              } else {
                setActiveTab('findings');
              }
            }}
          />
        </div>

        {/* Right Pane (7 Cols): Extraction Ledger & Tabs */}
        <div className="space-y-gutter-md lg:col-span-7">
          {/* Underline Tab Bar */}
          <div className="flex flex-col gap-gutter-sm border-b border-light-outline-variant sm:flex-row sm:items-center sm:justify-between">
            <div
              className="flex flex-wrap items-center gap-gutter-lg"
              role="tablist"
              aria-label="Analysis review panels"
            >
              {tabs.map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.key)}
                    className={`border-b-2 pb-gutter-sm font-label text-label-lg whitespace-nowrap transition-colors duration-[120ms] cursor-pointer ${
                      active
                        ? 'border-light-primary text-light-primary'
                        : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="ml-1.5 font-mono text-mono-sm tabular-nums opacity-80">
                      ({tab.count})
                    </span>
                  </button>
                );
              })}
            </div>

            {activeTab === 'findings' &&
            statusChangedCount > 0 &&
            onResetFindingStatuses ? (
              <button
                type="button"
                onClick={onResetFindingStatuses}
                className="mb-1 inline-flex items-center gap-1.5 self-start rounded px-2 py-1 font-label text-label-sm text-light-primary transition-colors hover:bg-light-surface-container-low sm:self-auto cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset status edits</span>
              </button>
            ) : null}
          </div>

          {activeTab === 'findings' ? (
            <div className="space-y-gutter-md">
              {findings.length > 0 ? (
                <>
                  {/* Status Filter Strip */}
                  <div
                    className="flex flex-wrap items-center gap-gutter-sm"
                    role="group"
                    aria-label="Filter findings by status"
                  >
                    {statusFilters.map((btn) => {
                      const active = statusFilter === btn.key;
                      return (
                        <button
                          key={btn.key}
                          type="button"
                          onClick={() => setStatusFilter(btn.key)}
                          className={`min-h-[34px] rounded border px-3 py-1 font-label text-label-md whitespace-nowrap transition-colors duration-[120ms] cursor-pointer ${
                            active
                              ? 'border-light-primary bg-light-primary text-light-on-primary'
                              : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:border-light-outline hover:text-light-on-surface'
                          }`}
                        >
                          {btn.label} ({btn.count})
                        </button>
                      );
                    })}
                  </div>

                  <RequirementDistributionChart
                    findings={statusFilteredFindings}
                    totalFindingsCount={findings.length}
                    activeStatusFilter={statusFilter}
                    selectedCategory={selectedCategory}
                    onSelectCategory={setSelectedCategory}
                    isDemoFixture={isDemoFixture}
                    trustSummary={trustSummary}
                  />

                  {visibleFindings.length > 0 ? (
                    <div className="space-y-gutter-md">
                      {visibleFindings.map((finding) => {
                        const selected = selectedSpanId === finding.id;
                        const wasChanged =
                          finding.status !== finding.originalStatus;
                        const canConfirm = hasVerifiableEvidence(finding);

                        return (
                          <article
                            key={finding.id}
                            onClick={() => {
                              if (finding.evidenceOffset) {
                                setSelectedSpanId(finding.id);
                              }
                            }}
                            className={`space-y-gutter-md rounded-md bg-light-surface-container-lowest p-gutter-lg transition-colors duration-[120ms] ${
                              finding.evidenceOffset ? 'cursor-pointer' : ''
                            } ${
                              selected
                                ? 'border-2 border-light-primary shadow-sm'
                                : 'border border-light-outline-variant hover:border-light-outline'
                            }`}
                          >
                            <div className="flex flex-col gap-gutter-sm sm:flex-row sm:items-start sm:justify-between">
                              <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-x-gutter-sm gap-y-1 font-mono text-mono-sm text-light-on-surface-variant">
                                  <span className="font-medium text-light-primary">
                                    {finding.category}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    {finding.sourceKind === 'demo_fixture'
                                      ? 'Demo fixture'
                                      : finding.sourceKind === 'verified_backend'
                                        ? 'Backend verified'
                                        : 'Deterministic rule'}
                                  </span>
                                  {finding.evidenceOffset ? (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-light-tertiary tabular-nums">
                                        chars {finding.evidenceOffset.start}–
                                        {finding.evidenceOffset.end}
                                      </span>
                                    </>
                                  ) : null}
                                  {wasChanged ? (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-light-primary">
                                        Changed from {finding.originalStatus}
                                      </span>
                                    </>
                                  ) : null}
                                </div>

                                <RequirementStatusBadge
                                  status={finding.status}
                                  showExplanation
                                />
                              </div>

                              <div
                                className="flex shrink-0 flex-col items-start gap-1 sm:items-end"
                                onClick={(event) => event.stopPropagation()}
                              >
                                <label className="flex items-center gap-2">
                                  <span className="sr-only">Change status</span>
                                  <select
                                    value={finding.status}
                                    onChange={(event) =>
                                      onUpdateFindingStatus(
                                        finding.id,
                                        event.target.value as RequirementStatus
                                      )
                                    }
                                    className="min-h-[36px] rounded border border-light-outline bg-light-surface-container-lowest px-2.5 py-1 font-label text-label-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                                  >
                                    <option
                                      value="confirmed"
                                      disabled={!canConfirm}
                                    >
                                      Confirmed
                                      {!canConfirm ? ' (needs verified quote)' : ''}
                                    </option>
                                    <option value="unclear">Unclear</option>
                                    <option value="missing">Missing</option>
                                  </select>
                                </label>
                                {!canConfirm ? (
                                  <span className="font-body text-[11px] text-light-on-surface-variant">
                                    Needs verified source evidence to confirm
                                  </span>
                                ) : null}
                              </div>
                            </div>

                            <h4 className="font-title text-title-lg text-light-on-surface">
                              {finding.statement}
                            </h4>

                            {finding.evidenceQuote ? (
                              <div className="space-y-1.5 rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
                                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                                  <p className="font-label text-label-sm text-light-on-surface-variant">
                                    Original Request Quotation
                                  </p>
                                  {finding.evidenceOffset ? (
                                    <button
                                      type="button"
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        setSelectedSpanId(finding.id);
                                      }}
                                      className="font-label text-label-sm text-light-primary hover:underline cursor-pointer"
                                    >
                                      Highlight in source
                                    </button>
                                  ) : (
                                    <span className="font-mono text-mono-sm text-warning">
                                      Offset unmatched
                                    </span>
                                  )}
                                </div>
                                <blockquote className="border-l-2 border-light-tertiary pl-gutter-md font-body text-body-sm italic text-light-on-surface">
                                  “{finding.evidenceQuote}”
                                </blockquote>
                              </div>
                            ) : (
                              <p className="font-body text-body-sm text-light-on-surface-variant">
                                No supporting quotation found in the original request.
                              </p>
                            )}

                            {finding.clientReplyEvidence ? (
                              <div className="space-y-1 rounded border border-success/35 bg-success-container/45 p-gutter-md">
                                <p className="font-label text-label-sm text-on-success-container">
                                  Verified Client Reply Evidence (
                                  {finding.decisionAuthority === 'client_confirmed'
                                    ? 'client confirmed'
                                    : 'internal review'}
                                  )
                                </p>
                                <p className="font-body text-body-sm italic text-on-success-container">
                                  “{finding.clientReplyEvidence.quote}”
                                </p>
                                <p className="font-mono text-mono-sm text-on-success-container/80 tabular-nums">
                                  Reply offsets: {finding.clientReplyEvidence.start}–
                                  {finding.clientReplyEvidence.end}
                                </p>
                              </div>
                            ) : null}

                            <div className="space-y-1.5 border-t border-light-outline-variant pt-gutter-sm">
                              <p className="font-body text-body-sm text-light-on-surface-variant">
                                {finding.explanation}
                              </p>
                              {finding.relatedQuestion ? (
                                <p className="font-body text-body-sm text-light-primary">
                                  <span className="font-medium">
                                    Clarification:{' '}
                                  </span>
                                  {finding.relatedQuestion}
                                </p>
                              ) : null}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <Card
                      padding="md"
                      className="flex flex-wrap items-center justify-between gap-3"
                    >
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        {selectedCategory
                          ? 'No findings match the selected status and category filters.'
                          : 'No findings match the selected status filter.'}
                      </p>
                      {selectedCategory ? (
                        <button
                          type="button"
                          onClick={() => setSelectedCategory(null)}
                          className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
                        >
                          Clear category filter
                        </button>
                      ) : null}
                    </Card>
                  )}
                </>
              ) : (
                <Card padding="md" className="space-y-2">
                  <h4 className="font-title text-title-md text-light-on-surface">
                    Structured requirement findings await backend verification
                  </h4>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    BriefReady does not invent extracted requirements for custom client
                    text without a verified backend. Switch to{' '}
                    <span className="font-medium text-light-on-surface">
                      Vague terms
                    </span>{' '}
                    or{' '}
                    <span className="font-medium text-light-on-surface">
                      Missing decisions
                    </span>{' '}
                    for deterministic client-side checks on your pasted request.
                  </p>
                </Card>
              )}
            </div>
          ) : null}

          {activeTab === 'vague_terms' ? (
            <div className="space-y-gutter-md">
              {vagueTerms.length > 0 ? (
                vagueTerms.map((term) => {
                  const selected = selectedSpanId === term.id;
                  return (
                    <article
                      key={term.id}
                      onClick={() => setSelectedSpanId(term.id)}
                      className={`space-y-gutter-sm rounded-md bg-light-surface-container-lowest p-gutter-lg transition-colors duration-[120ms] cursor-pointer ${
                        selected
                          ? 'border-2 border-light-primary shadow-sm'
                          : 'border border-light-outline-variant hover:border-light-outline'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-title text-title-md text-light-on-surface">
                            “{term.matchedText}”
                          </span>
                          <span className="font-mono text-mono-sm text-light-tertiary tabular-nums">
                            chars {term.start}–{term.end}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedSpanId(term.id);
                            }}
                            className="font-label text-label-sm text-light-primary hover:underline cursor-pointer"
                          >
                            Highlight in source
                          </button>
                          <RequirementStatusBadge status="unclear" />
                        </div>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {term.reason}
                      </p>
                      <p className="rounded border border-warning/30 bg-warning-container/45 px-3 py-2 font-body text-body-sm text-on-warning-container">
                        <span className="font-medium">Suggested question: </span>
                        {term.clarificationQuestion}
                      </p>
                    </article>
                  );
                })
              ) : (
                <Card padding="md" className="space-y-1.5">
                  <p className="font-title text-title-md text-light-on-surface">
                    No common vague terms detected
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Checked locally for: Modern, Simple, Clean, Fast, ASAP, Soon,
                    User-friendly, Professional, Nice, Intuitive, and Scalable.
                  </p>
                </Card>
              )}
            </div>
          ) : null}

          {activeTab === 'missing_decisions' ? (
            <div className="space-y-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm">
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Decision-area checklist for{' '}
                  <strong className="text-light-on-surface">{projectType}</strong>{' '}
                  requests. Mentioned cues are never elevated to confirmed scope.
                </p>
                <Link
                  to="/clarifications"
                  className="font-label text-label-sm text-light-primary hover:underline whitespace-nowrap"
                >
                  Open Clarifications →
                </Link>
              </div>
              {missingDecisions.map((item) => (
                <Card key={item.id} padding="md" className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-title text-title-md text-light-on-surface">
                      {item.area}
                    </h4>
                    <RequirementStatusBadge
                      status={item.status === 'missing' ? 'missing' : 'unclear'}
                    />
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {item.reason}
                  </p>
                  <p className="font-body text-body-sm text-light-primary">
                    <span className="font-medium">Ask client: </span>
                    {item.clarificationQuestion}
                  </p>
                </Card>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}