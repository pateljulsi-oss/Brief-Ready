import { RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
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
  isDemoFixture = false,
  trustSummary = null,
  analysisMode,
  fallbackReason = null,
  backendVagueTerms,
  backendMissingDecisions,
}: AnalysisWorkspacePanelProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('findings');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedCategory, setSelectedCategory] = useState<FindingCategory | null>(null);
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

  const tabs: { key: WorkspaceTab; label: string; count?: number }[] = [
    { key: 'findings', label: 'Findings', count: findings.length },
    { key: 'vague_terms', label: 'Vague terms', count: vagueTerms.length },
    {
      key: 'missing_decisions',
      label: 'Missing decisions',
      count: missingDecisions.filter((d) => d.status === 'missing').length,
    },
  ];

  const statusFilters: { key: StatusFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'confirmed', label: 'Confirmed' },
    { key: 'unclear', label: 'Unclear' },
    { key: 'missing', label: 'Missing' },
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
        <SectionNotice
          tone="success"
          title="AI extraction verified by Python"
        >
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
    <div className="space-y-6">
      {renderBanner()}

      <TrustPanel summary={trustSummary} />

      <div className="grid gap-6 lg:grid-cols-12">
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

        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-col gap-3 rounded-2xl border border-[#E6DDD0] bg-white p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Analysis review panels">
              {tabs.map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.key)}
                    className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'border-[#542846] bg-[#542846] text-white'
                        : 'border-[#E6DDD0] bg-[#FAF7F2] text-[#4B4543] hover:bg-[#F1EADE]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {typeof tab.count === 'number' ? (
                      <span
                        className={`ml-1.5 font-mono text-[12px] tabular-nums ${
                          active ? 'text-[#EFB49A]' : 'text-[#77716E]'
                        }`}
                      >
                        {tab.count}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {activeTab === 'findings' && statusChangedCount > 0 && onResetFindingStatuses ? (
              <button
                type="button"
                onClick={onResetFindingStatuses}
                className="inline-flex min-h-[36px] items-center gap-1.5 self-start rounded-lg px-2.5 text-[12.5px] font-medium text-[#542846] hover:bg-[#F3E9EE] sm:self-auto cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset status edits</span>
              </button>
            ) : null}
          </div>

          {activeTab === 'findings' ? (
            <div className="space-y-3">
              {findings.length > 0 ? (
                <>
                  <div
                    className="flex flex-wrap items-center gap-1.5"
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
                          className={`min-h-[34px] rounded-lg border px-3 py-1 text-[12.5px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                            active
                              ? 'border-[#351D35] bg-[#351D35] text-white'
                              : 'border-[#E6DDD0] bg-white text-[#57504D] hover:bg-[#F7F2E9]'
                          }`}
                        >
                          {btn.label}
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
                    <div className="space-y-3">
                      {visibleFindings.map((finding) => {
                        const selected = selectedSpanId === finding.id;
                        const wasChanged = finding.status !== finding.originalStatus;
                        return (
                          <article
                            key={finding.id}
                            onClick={() => {
                              if (finding.evidenceOffset) {
                                setSelectedSpanId(finding.id);
                              }
                            }}
                            className={`space-y-3 rounded-2xl border bg-white p-5 shadow-[var(--shadow-card)] transition-colors ${
                              finding.evidenceOffset ? 'cursor-pointer' : ''
                            } ${
                              selected
                                ? 'border-[#542846] ring-1 ring-[#542846]/30'
                                : 'border-[#E6DDD0] hover:border-[#D3C6B6]'
                            }`}
                          >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[#77716E]">
                                  <span className="font-medium text-[#8C5B4A]">
                                    {finding.category}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    {finding.sourceKind === 'demo_fixture'
                                      ? 'Demo fixture'
                                      : finding.sourceKind === 'verified_backend'
                                        ? 'Backend verified'
                                        : 'Deterministic rule check'}
                                  </span>
                                  {wasChanged ? (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-[#542846]">
                                        Manually changed from {finding.originalStatus}
                                      </span>
                                    </>
                                  ) : null}
                                </div>
                                <RequirementStatusBadge
                                  status={finding.status}
                                  showExplanation
                                />
                              </div>

                              <label
                                className="flex shrink-0 items-center gap-2 text-[12px] text-[#66605D]"
                                onClick={(event) => event.stopPropagation()}
                              >
                                <span className="sr-only">Change status</span>
                                <select
                                  value={finding.status}
                                  onChange={(event) =>
                                    onUpdateFindingStatus(
                                      finding.id,
                                      event.target.value as RequirementStatus
                                    )
                                  }
                                  className="min-h-[34px] rounded-lg border border-[#DDD3C5] bg-[#FAF7F2] px-2.5 py-1 text-[12.5px] font-medium text-[#292329] focus:border-[#542846] focus:bg-white focus:outline-none"
                                >
                                  <option value="confirmed">Confirmed</option>
                                  <option value="unclear">Unclear</option>
                                  <option value="missing">Missing</option>
                                </select>
                              </label>
                            </div>

                            <h4 className="text-[15px] font-medium leading-[1.45] text-[#292329]">
                              {finding.statement}
                            </h4>

                            {finding.evidenceQuote ? (
                              <div className="space-y-1 rounded-xl bg-[#F7F2E9] px-3.5 py-2.5">
                                <p className="text-[13.5px] italic leading-[1.55] text-[#453F3D]">
                                  “{finding.evidenceQuote}”
                                </p>
                                {finding.evidenceOffset ? (
                                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                    <p className="font-mono text-[11.5px] text-[#77716E] tabular-nums">
                                      Source offsets: {finding.evidenceOffset.start}–
                                      {finding.evidenceOffset.end}
                                    </p>
                                    <button
                                      type="button"
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        setSelectedSpanId(finding.id);
                                      }}
                                      className="text-[12px] font-medium text-[#542846] hover:underline cursor-pointer"
                                    >
                                      Highlight in source
                                    </button>
                                  </div>
                                ) : (
                                  <p className="text-[11.5px] text-[#A85134]">
                                    Quotation offset not matched in current source text.
                                  </p>
                                )}
                              </div>
                            ) : (
                              <p className="text-[13px] text-[#77716E]">
                                No supporting quotation found in the source request.
                              </p>
                            )}

                            <p className="text-[13.5px] leading-[1.55] text-[#66605D]">
                              {finding.explanation}
                            </p>

                            {finding.relatedQuestion ? (
                              <p className="border-t border-[#EDE6DB] pt-2.5 text-[13px] text-[#542846]">
                                <span className="font-medium">Clarification: </span>
                                {finding.relatedQuestion}
                              </p>
                            ) : null}
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <Card padding="md" className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-[14px] text-[#66605D]">
                        {selectedCategory
                          ? 'No findings match the selected status and category filters.'
                          : 'No findings match the selected status filter.'}
                      </p>
                      {selectedCategory ? (
                        <button
                          type="button"
                          onClick={() => setSelectedCategory(null)}
                          className="text-[13px] font-medium text-[#542846] hover:underline cursor-pointer"
                        >
                          Clear category filter
                        </button>
                      ) : null}
                    </Card>
                  )}
                </>
              ) : (
                <Card padding="md" className="space-y-2">
                  <h4 className="font-editorial text-[18px] font-medium text-[#292329]">
                    Structured requirement findings await backend verification
                  </h4>
                  <p className="text-[14px] leading-[1.6] text-[#66605D]">
                    BriefReady does not invent extracted requirements for custom client
                    text without a verified backend. Switch to{' '}
                    <span className="font-medium text-[#292329]">Vague terms</span> or{' '}
                    <span className="font-medium text-[#292329]">
                      Missing decisions
                    </span>{' '}
                    for deterministic client-side checks on your pasted request.
                  </p>
                </Card>
              )}
            </div>
          ) : null}

          {activeTab === 'vague_terms' ? (
            <div className="space-y-3">
              {vagueTerms.length > 0 ? (
                vagueTerms.map((term) => {
                  const selected = selectedSpanId === term.id;
                  return (
                    <article
                      key={term.id}
                      onClick={() => setSelectedSpanId(term.id)}
                      className={`space-y-2.5 rounded-2xl border bg-white p-5 shadow-[var(--shadow-card)] transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#C76545] ring-1 ring-[#C76545]/35'
                          : 'border-[#E6DDD0] hover:border-[#D3C6B6]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-editorial text-[17px] font-medium text-[#292329]">
                            “{term.matchedText}”
                          </span>
                          <span className="font-mono text-[11.5px] text-[#77716E] tabular-nums">
                            {term.start}–{term.end}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedSpanId(term.id);
                            }}
                            className="text-[12px] font-medium text-[#542846] hover:underline cursor-pointer"
                          >
                            Highlight
                          </button>
                          <RequirementStatusBadge status="unclear" />
                        </div>
                      </div>
                      <p className="text-[13.5px] leading-[1.55] text-[#66605D]">
                        {term.reason}
                      </p>
                      <p className="rounded-lg bg-[#F8EBE5]/65 px-3 py-2 text-[13px] text-[#4F2417]">
                        <span className="font-medium">Suggested question: </span>
                        {term.clarificationQuestion}
                      </p>
                    </article>
                  );
                })
              ) : (
                <Card padding="md" className="space-y-1.5">
                  <p className="text-[14.5px] font-medium text-[#292329]">
                    No common vague terms detected
                  </p>
                  <p className="text-[13.5px] leading-[1.55] text-[#66605D]">
                    Checked locally for: Modern, Simple, Clean, Fast, Quickly, ASAP, Soon,
                    User-friendly, Professional, Nice, Intuitive, and Scalable.
                  </p>
                </Card>
              )}
            </div>
          ) : null}

          {activeTab === 'missing_decisions' ? (
            <div className="space-y-3">
              <p className="text-[13px] text-[#66605D]">
                Decision-area checklist for <strong className="text-[#292329]">{projectType}</strong>{' '}
                requests. Mentioned cues are never elevated to confirmed facts.
              </p>
              {missingDecisions.map((item) => (
                <Card key={item.id} padding="md" className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-[15px] font-medium text-[#292329]">
                      {item.area}
                    </h4>
                    <RequirementStatusBadge
                      status={item.status === 'missing' ? 'missing' : 'unclear'}
                    />
                  </div>
                  <p className="text-[13.5px] leading-[1.55] text-[#66605D]">
                    {item.reason}
                  </p>
                  <p className="text-[13px] text-[#542846]">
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