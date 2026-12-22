import {
  ArrowLeft,
  ArrowRight,
  FileSearch,
  FlaskConical,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { SectionNotice } from '../components/SectionNotice';
import { ScopeClarityChart } from '../components/charts/ScopeClarityChart';
import {
  buildDemoBakeryFindings,
  DEMO_BAKERY_REQUEST,
  DEMO_CLARIFICATION_QUESTIONS,
  DEMO_CONFIRMED_CHECKLIST,
  DEMO_ORIGINAL_BRIEF_FIELDS,
} from '../data/demoFixtures';
import { AnalysisWorkspacePanel } from '../features/analysis/AnalysisWorkspacePanel';
import { SessionResultPreview } from '../features/analysis/SessionResultPreview';
import { useWorkspace } from '../hooks/useWorkspaceContext';
import {
  loadChecklist,
  loadClarifications,
  loadEditableBrief,
  saveChecklist,
  saveClarifications,
  saveEditableBrief,
} from '../services/storageService';
import type { RequirementStatus } from '../types';
import {
  applyFindingStatusChange,
  buildConfirmedOnlyBrief,
  buildDeliverablesChecklist,
  reconcileBriefWithFindings,
  syncClarificationsWithFindings,
} from '../utils/briefBuilder';
import { validateClientRequest } from '../utils/validation';

export function EvidenceReviewPage() {
  const {
    sessions,
    addSession,
    analysisDraft,
    updateAnalysisDraft,
    isAnalyzing,
    analysisProgressMessage,
    analysisError,
    startAnalysis,
    clearAnalysisError,
  } = useWorkspace();

  const [searchParams, setSearchParams] = useSearchParams();
  const sessionParam = searchParams.get('session');
  const lastRestoredParamRef = useRef<string | null>(null);

  const [statusGuardError, setStatusGuardError] = useState<string | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const sessionFromParam = sessionParam
    ? sessions.find((s) => s.id === sessionParam) ?? null
    : null;

  useEffect(() => {
    if (!sessionParam) {
      lastRestoredParamRef.current = null;
      return;
    }
    if (lastRestoredParamRef.current === sessionParam) return;
    if (sessionFromParam) {
      lastRestoredParamRef.current = sessionParam;
      const isBakeryDemo =
        !sessionFromParam.analysis &&
        sessionFromParam.requestText === DEMO_BAKERY_REQUEST.text;

      if (sessionFromParam.analysis) {
        try {
          saveEditableBrief(sessionFromParam.analysis.briefFields);
          saveChecklist(sessionFromParam.analysis.checklist);
          saveClarifications(sessionFromParam.analysis.clarifications);
        } catch {
          // Non-fatal
        }
      }

      updateAnalysisDraft({
        projectType: sessionFromParam.projectType,
        requestText: sessionFromParam.requestText,
        source: sessionFromParam.source,
        demoModeActive: isBakeryDemo,
        backendAnalysis: sessionFromParam.analysis ?? null,
        ...(isBakeryDemo ? { demoFindings: buildDemoBakeryFindings() } : {}),
        savedResult: {
          session: sessionFromParam,
          message: sessionFromParam.analysis
            ? 'Loaded saved analysis session from browser history.'
            : 'Loaded saved request draft from browser history.',
        },
      });
      clearAnalysisError();
      setStatusGuardError(null);
    }
  }, [sessionParam, sessionFromParam, updateAnalysisDraft, clearAnalysisError]);

  const activeIsDemoFixture =
    !analysisDraft.backendAnalysis &&
    !analysisDraft.savedResult &&
    analysisDraft.demoModeActive &&
    analysisDraft.requestText === DEMO_BAKERY_REQUEST.text;

  // Resolve the active session/results cleanly without overriding a newly saved local draft
  const latestSavedSession = sessions[0] ?? null;

  const resolvedSession = sessionFromParam
    ? sessionFromParam
    : analysisDraft.savedResult?.session ??
      (!activeIsDemoFixture && !analysisDraft.backendAnalysis
        ? latestSavedSession
        : null);

  const activeBackend = sessionFromParam
    ? sessionFromParam.analysis ?? null
    : analysisDraft.savedResult
      ? analysisDraft.savedResult.session.analysis ?? null
      : analysisDraft.backendAnalysis ??
        (!activeIsDemoFixture ? latestSavedSession?.analysis ?? null : null);

  const activeRequestText = sessionFromParam
    ? sessionFromParam.requestText
    : analysisDraft.savedResult
      ? analysisDraft.savedResult.session.requestText
      : analysisDraft.backendAnalysis
        ? analysisDraft.requestText
        : activeIsDemoFixture
          ? DEMO_BAKERY_REQUEST.text
          : latestSavedSession?.requestText ?? analysisDraft.requestText;

  const activeProjectType =
    activeBackend?.projectType ??
    resolvedSession?.projectType ??
    (activeIsDemoFixture
      ? DEMO_BAKERY_REQUEST.projectType
      : analysisDraft.projectType);

  const activeFindings = activeBackend
    ? activeBackend.findings
    : activeIsDemoFixture
      ? analysisDraft.demoFindings
      : [];

  const activeTitle =
    resolvedSession?.title ??
    (activeIsDemoFixture
      ? DEMO_BAKERY_REQUEST.title
      : 'Analysis & Evidence Review');

  const draftPreviewOnly =
    !isAnalyzing &&
    !analysisError &&
    !activeBackend &&
    !activeIsDemoFixture &&
    Boolean(resolvedSession) &&
    !resolvedSession?.analysis;

  const draftPreviewMessage =
    analysisDraft.savedResult &&
    resolvedSession &&
    analysisDraft.savedResult.session.id === resolvedSession.id
      ? analysisDraft.savedResult.message
      : 'Loaded saved request draft from browser storage. Live AI extraction and Python verification will run once VITE_API_BASE_URL is configured.';

  const hasReviewData =
    !isAnalyzing &&
    !analysisError &&
    activeRequestText.trim().length > 0 &&
    (Boolean(activeBackend) || activeIsDemoFixture || Boolean(resolvedSession));

  const missingRequestedSession =
    Boolean(sessionParam) && !sessionFromParam && !isAnalyzing;

  const handleLoadDemo = () => {
    const initialDemoFindings = buildDemoBakeryFindings();
    try {
      saveEditableBrief(DEMO_ORIGINAL_BRIEF_FIELDS);
      saveChecklist(DEMO_CONFIRMED_CHECKLIST);
      saveClarifications(DEMO_CLARIFICATION_QUESTIONS);
    } catch {
      // Non-fatal
    }
    clearAnalysisError();
    if (sessionParam) {
      setSearchParams({}, { replace: true });
    }
    updateAnalysisDraft({
      projectType: DEMO_BAKERY_REQUEST.projectType,
      requestText: DEMO_BAKERY_REQUEST.text,
      source: 'sample',
      savedResult: null,
      backendAnalysis: null,
      demoFindings: initialDemoFindings,
      demoModeActive: true,
    });
    setStatusGuardError(null);
    setLiveAnnouncement(
      'Loaded Alder Street Bakery interactive demo fixture for evidence review.'
    );
  };

  const handleRetryAnalysis = () => {
    const check = validateClientRequest(analysisDraft.requestText);
    if (!check.valid) return;
    void startAnalysis({
      projectType: analysisDraft.projectType,
      requestText: analysisDraft.requestText,
      source: analysisDraft.source,
    });
  };

  const handleUpdateFindingStatus = (id: string, nextStatus: RequirementStatus) => {
    setStatusGuardError(null);

    if (activeBackend) {
      const result = applyFindingStatusChange(activeBackend.findings, id, nextStatus);
      if (result.rejectedReason) {
        setStatusGuardError(result.rejectedReason);
        setLiveAnnouncement(result.rejectedReason);
        return;
      }

      const currentBrief = loadEditableBrief() ?? activeBackend.briefFields;
      const currentChecklist = loadChecklist() ?? activeBackend.checklist;
      const currentClarifications =
        loadClarifications() ?? activeBackend.clarifications;

      const nextBrief = reconcileBriefWithFindings({
        previousFindings: activeBackend.findings,
        nextFindings: result.updatedFindings,
        currentBrief,
        includeQuotes: true,
      });
      const nextChecklist = buildDeliverablesChecklist(
        result.updatedFindings,
        currentChecklist
      );
      const nextClarifications = syncClarificationsWithFindings(
        result.updatedFindings,
        currentClarifications
      );

      const updatedAnalysis = {
        ...activeBackend,
        findings: result.updatedFindings,
        briefFields: nextBrief,
        checklist: nextChecklist,
        clarifications: nextClarifications,
      };

      try {
        saveEditableBrief(nextBrief);
        saveChecklist(nextChecklist);
        saveClarifications(nextClarifications);
      } catch {
        // Non-fatal
      }

      updateAnalysisDraft({ backendAnalysis: updatedAnalysis });
      if (resolvedSession) {
        const updatedSession = {
          ...resolvedSession,
          updatedAt: new Date().toISOString(),
          analysis: updatedAnalysis,
        };
        addSession(updatedSession);
        if (analysisDraft.savedResult?.session.id === resolvedSession.id) {
          updateAnalysisDraft({
            savedResult: {
              ...analysisDraft.savedResult,
              session: updatedSession,
            },
          });
        }
      }
      setLiveAnnouncement(
        'Updated finding status and synchronised the confirmed brief and checklist.'
      );
      return;
    }

    const result = applyFindingStatusChange(
      analysisDraft.demoFindings,
      id,
      nextStatus
    );
    if (result.rejectedReason) {
      setStatusGuardError(result.rejectedReason);
      setLiveAnnouncement(result.rejectedReason);
      return;
    }

    const currentBrief =
      loadEditableBrief() ?? buildConfirmedOnlyBrief(analysisDraft.demoFindings);
    const currentChecklist = loadChecklist() ?? DEMO_CONFIRMED_CHECKLIST;
    const currentClarifications =
      loadClarifications() ?? DEMO_CLARIFICATION_QUESTIONS;

    const nextBrief = reconcileBriefWithFindings({
      previousFindings: analysisDraft.demoFindings,
      nextFindings: result.updatedFindings,
      currentBrief,
    });
    const nextChecklist = buildDeliverablesChecklist(
      result.updatedFindings,
      currentChecklist
    );
    const nextClarifications = syncClarificationsWithFindings(
      result.updatedFindings,
      currentClarifications
    );

    try {
      saveEditableBrief(nextBrief);
      saveChecklist(nextChecklist);
      saveClarifications(nextClarifications);
    } catch {
      // Non-fatal
    }

    updateAnalysisDraft({ demoFindings: result.updatedFindings });
    setLiveAnnouncement(
      'Updated demo finding status and synchronised the confirmed brief and checklist.'
    );
  };

  const handleResetFindingStatuses = () => {
    setStatusGuardError(null);

    if (activeBackend) {
      const restoredFindings = activeBackend.findings.map((item) => ({
        ...item,
        status: item.originalStatus,
      }));
      const nextBrief = buildConfirmedOnlyBrief(restoredFindings, {
        includeQuotes: true,
      });
      const nextChecklist = buildDeliverablesChecklist(
        restoredFindings,
        loadChecklist() ?? activeBackend.checklist
      );
      const nextClarifications = syncClarificationsWithFindings(
        restoredFindings,
        loadClarifications() ?? activeBackend.clarifications
      );

      const resetAnalysis = {
        ...activeBackend,
        findings: restoredFindings,
        briefFields: nextBrief,
        checklist: nextChecklist,
        clarifications: nextClarifications,
      };

      try {
        saveEditableBrief(nextBrief);
        saveChecklist(nextChecklist);
        saveClarifications(nextClarifications);
      } catch {
        // Non-fatal
      }

      updateAnalysisDraft({ backendAnalysis: resetAnalysis });
      if (resolvedSession) {
        const updatedSession = {
          ...resolvedSession,
          updatedAt: new Date().toISOString(),
          analysis: resetAnalysis,
        };
        addSession(updatedSession);
        if (analysisDraft.savedResult?.session.id === resolvedSession.id) {
          updateAnalysisDraft({
            savedResult: {
              ...analysisDraft.savedResult,
              session: updatedSession,
            },
          });
        }
      }
      setLiveAnnouncement(
        'Reset finding statuses and restored the verified brief and checklist.'
      );
      return;
    }

    const restoredDemo = analysisDraft.demoFindings.map((item) => ({
      ...item,
      status: item.originalStatus,
    }));
    try {
      saveEditableBrief(DEMO_ORIGINAL_BRIEF_FIELDS);
      saveChecklist(DEMO_CONFIRMED_CHECKLIST);
      saveClarifications(DEMO_CLARIFICATION_QUESTIONS);
    } catch {
      // Non-fatal
    }
    updateAnalysisDraft({ demoFindings: restoredDemo });
    setLiveAnnouncement('Reset demo finding statuses and brief.');
  };

  return (
    <div className="space-y-gutter-xl">
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {liveAnnouncement}
      </div>

      <PageHeader
        eyebrow={`Stage II · Analysis & Evidence Review · ${activeProjectType}`}
        title={isAnalyzing ? 'Analysing Client Request…' : activeTitle}
        description="Inspect extracted requirements beside the exact original request, review Python verification details, and manage Confirmed, Unclear, and Missing decisions."
        actions={
          <>
            <Link
              to="/analyse"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface transition-colors hover:bg-light-surface-container-low"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Analyse Request</span>
            </Link>
            <Link
              to="/briefs"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded bg-light-primary px-gutter-md py-gutter-sm font-label text-label-md text-light-on-primary transition-colors hover:bg-light-primary-container"
            >
              <span>Open Project Brief</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </>
        }
      />

      {missingRequestedSession ? (
        <SectionNotice tone="warning" title="Requested session not found">
          The session ID in the URL was not found in your local browser history.
          Showing the latest available session or return to{' '}
          <Link to="/history" className="font-medium underline">
            Analysis History
          </Link>
          .
        </SectionNotice>
      ) : null}

      {/* In-flight Analysis Progress / Loading State */}
      {isAnalyzing ? (
        <Card padding="lg" className="space-y-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <Loader2
                className="h-5 w-5 animate-spin text-light-primary"
                aria-hidden="true"
              />
              <h2 className="font-headline text-headline-md font-semibold text-light-on-surface">
                Running extraction &amp; Python verification…
              </h2>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {analysisDraft.projectType} ·{' '}
              {analysisDraft.requestText.length.toLocaleString()} chars
            </span>
          </div>

          <p
            role="status"
            aria-live="polite"
            className="font-body text-body-md text-light-on-surface-variant"
          >
            {analysisProgressMessage ||
              'Validating request, extracting candidate items, and verifying quotations verbatim…'}
          </p>

          <div className="space-y-2 rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md font-body text-body-sm text-light-on-surface-variant">
            <p className="font-mono text-mono-sm text-light-on-surface">
              Pipeline stages:
            </p>
            <p>1. Input validation &amp; deterministic vague-term / decision-gap scan</p>
            <p>2. Candidate extraction &amp; Python verbatim quotation verification</p>
            <p>3. Confirmed-only brief, deliverables checklist &amp; clarification ranking</p>
          </div>
        </Card>
      ) : null}

      {/* Analysis Error State with Safe Recovery */}
      {!isAnalyzing && analysisError ? (
        <SectionNotice
          tone="error"
          title="Could not complete request analysis"
          action={
            <div className="flex flex-wrap items-center gap-gutter-sm">
              {validateClientRequest(analysisDraft.requestText).valid ? (
                <Button size="sm" onClick={handleRetryAnalysis}>
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry Analysis</span>
                </Button>
              ) : null}
              <Link
                to="/analyse"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface hover:bg-light-surface-container-low"
              >
                <span>Edit Request</span>
              </Link>
            </div>
          }
        >
          {analysisError}
        </SectionNotice>
      ) : null}

      {/* Dedicated Analysis Results Content */}
      {hasReviewData ? (
        <div className="space-y-gutter-lg">
          {draftPreviewOnly && resolvedSession ? (
            <SessionResultPreview
              session={resolvedSession}
              message={draftPreviewMessage}
            />
          ) : null}

          {!draftPreviewOnly ? (
            <ScopeClarityChart
              findings={activeFindings}
              isDemoFixture={activeIsDemoFixture}
              trustSummary={activeBackend?.trustSummary ?? null}
            />
          ) : null}

          <AnalysisWorkspacePanel
            requestText={activeRequestText}
            projectType={activeProjectType}
            findings={activeFindings}
            onUpdateFindingStatus={handleUpdateFindingStatus}
            onResetFindingStatuses={
              activeFindings.length > 0 ? handleResetFindingStatuses : undefined
            }
            statusGuardError={statusGuardError}
            isDemoFixture={activeIsDemoFixture}
            trustSummary={activeBackend?.trustSummary ?? null}
            analysisMode={activeBackend?.analysisMode}
            fallbackReason={activeBackend?.fallbackReason}
            backendVagueTerms={activeBackend?.vagueTerms}
            backendMissingDecisions={activeBackend?.missingDecisions}
          />
        </div>
      ) : !isAnalyzing && !analysisError ? (
        <div className="space-y-gutter-md">
          <SectionNotice tone="info" title="No active analysis loaded">
            Paste and submit a client request on the Analyse Request page, or load
            the interactive Alder Street Bakery demo fixture to inspect split-pane
            evidence highlighting.
          </SectionNotice>
          <EmptyState
            icon={FileSearch}
            title="Ready for evidence review"
            description="Once a request is analysed (or the interactive demo is loaded), extracted requirements, vague terms, and missing decisions appear here beside the original text."
            action={
              <>
                <Link
                  to="/analyse"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded bg-light-primary px-gutter-lg py-gutter-sm font-label text-label-lg text-light-on-primary transition-colors hover:bg-light-primary-container"
                >
                  <span>Go to Analyse Request</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Button variant="secondary" onClick={handleLoadDemo}>
                  <FlaskConical className="h-4 w-4" aria-hidden="true" />
                  <span>Load Interactive Demo</span>
                </Button>
              </>
            }
          />
        </div>
      ) : null}
    </div>
  );
}