import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { ScopeClarityChart } from '../components/charts/ScopeClarityChart';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageHeader } from '../components/PageHeader';
import { SectionNotice } from '../components/SectionNotice';
import { buildDemoBakeryFindings, DEMO_BAKERY_REQUEST } from '../data/demoFixtures';
import { AnalysisWorkspacePanel } from '../features/analysis/AnalysisWorkspacePanel';
import { RequestComposer } from '../features/analysis/RequestComposer';
import { SessionResultPreview } from '../features/analysis/SessionResultPreview';
import { useWorkspace } from '../hooks/useWorkspaceContext';
import { submitRequestDraft } from '../services/analysisClient';
import { briefReadyApi } from '../services/apiService';
import type {
  RequirementStatus,
  SampleRequestTemplate,
} from '../types';
import { validateClientRequest } from '../utils/validation';

export function AnalyseRequestPage() {
  const {
    sessions,
    addSession,
    storageError,
    storageWarning,
    settings,
    analysisDraft,
    updateAnalysisDraft,
    resetAnalysisDraft,
  } = useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();

  const {
    projectType,
    requestText,
    source,
    demoModeActive,
    demoFindings,
    backendAnalysis,
    savedResult,
  } = analysisDraft;

  const [showValidationError, setShowValidationError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [progressMessage, setProgressMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const lastLoadedSessionIdRef = useRef<string | null>(null);
  const isMountedRef = useRef(true);

  const backendConfigured = briefReadyApi.isConfigured();

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const sessionParam = searchParams.get('session');

  useEffect(() => {
    if (!sessionParam) {
      lastLoadedSessionIdRef.current = null;
      return;
    }
    if (lastLoadedSessionIdRef.current === sessionParam) return;
    const found = sessions.find((item) => item.id === sessionParam);
    if (found) {
      lastLoadedSessionIdRef.current = sessionParam;
      const isBakeryDemo =
        !found.analysis && found.requestText === DEMO_BAKERY_REQUEST.text;
      updateAnalysisDraft({
        projectType: found.projectType,
        requestText: found.requestText,
        source: found.source,
        demoModeActive: isBakeryDemo,
        backendAnalysis: found.analysis ?? null,
        ...(isBakeryDemo ? { demoFindings: buildDemoBakeryFindings() } : {}),
        savedResult: {
          session: found,
          message: found.analysis
            ? 'Loaded saved analysis session from browser history.'
            : 'Loaded saved request from your browser history.',
        },
      });
      setShowValidationError(false);
      setSubmitError(null);
    }
  }, [sessionParam, sessions, updateAnalysisDraft]);

  const validation = useMemo(
    () => validateClientRequest(requestText),
    [requestText]
  );

  const handleLoadSample = (sample: SampleRequestTemplate) => {
    const isBakeryDemo = !backendConfigured && sample.id === DEMO_BAKERY_REQUEST.id;
    updateAnalysisDraft({
      projectType: sample.projectType,
      requestText: sample.text,
      source: 'sample',
      savedResult: null,
      backendAnalysis: null,
      demoModeActive: isBakeryDemo,
      ...(isBakeryDemo ? { demoFindings: buildDemoBakeryFindings() } : {}),
    });
    setShowValidationError(false);
    setSubmitError(null);
    if (sessionParam) {
      setSearchParams({}, { replace: true });
    }
  };

  const executeClear = () => {
    resetAnalysisDraft(projectType);
    setShowValidationError(false);
    setSubmitError(null);
    setProgressMessage(null);
    setConfirmClearOpen(false);
    setLiveAnnouncement('Request editor cleared.');
    if (sessionParam) {
      setSearchParams({}, { replace: true });
    }
  };

  const handleClearClick = () => {
    if (!requestText) return;
    if (settings.confirmBeforeClear) {
      setConfirmClearOpen(true);
    } else {
      executeClear();
    }
  };

  const handleSubmit = async () => {
    setSubmitError(null);
    setProgressMessage(null);
    updateAnalysisDraft({ savedResult: null, backendAnalysis: null });

    if (!validation.valid) {
      setShowValidationError(true);
      setLiveAnnouncement(
        validation.error ?? 'Validation failed. Please review the client request.'
      );
      return;
    }

    setShowValidationError(false);
    setIsSubmitting(true);
    setLiveAnnouncement(
      backendConfigured
        ? 'Sending client request to BriefReady backend for extraction and verification.'
        : 'Validating and saving client request locally.'
    );

    try {
      const response = await submitRequestDraft(
        {
          projectType,
          requestText,
          source,
        },
        (msg) => {
          if (isMountedRef.current) {
            setProgressMessage(msg);
          }
        }
      );

      const saved = addSession(response.session);
      if (!saved) {
        const storageMsg =
          'Analysis completed, but browser storage refused to save the history entry.';
        if (isMountedRef.current) {
          setSubmitError(storageMsg);
          setLiveAnnouncement(storageMsg);
        }
        return;
      }

      updateAnalysisDraft({
        demoModeActive: false,
        backendAnalysis: response.analysis ?? null,
        savedResult: {
          session: response.session,
          message: response.message,
        },
      });
      if (isMountedRef.current) {
        setLiveAnnouncement(
          response.backendConnected
            ? `Analysis complete for ${response.session.title}. Brief, checklist, and clarification questions updated.`
            : `Request saved locally as ${response.session.title}.`
        );
        if (sessionParam) {
          setSearchParams({}, { replace: true });
        }
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'An unexpected issue prevented this request from being analysed.';
      if (isMountedRef.current) {
        setSubmitError(message);
        setLiveAnnouncement(message);
      }
    } finally {
      if (isMountedRef.current) {
        setIsSubmitting(false);
        setProgressMessage(null);
      }
    }
  };

  const handleLoadInteractiveDemo = () => {
    updateAnalysisDraft({
      projectType: DEMO_BAKERY_REQUEST.projectType,
      requestText: DEMO_BAKERY_REQUEST.text,
      source: 'sample',
      savedResult: null,
      backendAnalysis: null,
      demoFindings: buildDemoBakeryFindings(),
      demoModeActive: true,
    });
    setShowValidationError(false);
    setSubmitError(null);
    setLiveAnnouncement(
      'Loaded Alder Street Bakery interactive demo fixture with 9 structured findings and local checks.'
    );
    if (sessionParam) {
      setSearchParams({}, { replace: true });
    }
  };

  const handleUpdateFindingStatus = (id: string, nextStatus: RequirementStatus) => {
    if (backendAnalysis) {
      const updatedAnalysis = {
        ...backendAnalysis,
        findings: backendAnalysis.findings.map((item) =>
          item.id === id ? { ...item, status: nextStatus } : item
        ),
      };
      updateAnalysisDraft({ backendAnalysis: updatedAnalysis });
      if (savedResult) {
        const updatedSession = {
          ...savedResult.session,
          updatedAt: new Date().toISOString(),
          analysis: updatedAnalysis,
        };
        addSession(updatedSession);
        updateAnalysisDraft({
          savedResult: { ...savedResult, session: updatedSession },
        });
      }
      return;
    }

    updateAnalysisDraft({
      demoFindings: demoFindings.map((item) =>
        item.id === id ? { ...item, status: nextStatus } : item
      ),
    });
  };

  const handleResetFindingStatuses = () => {
    if (backendAnalysis) {
      const resetAnalysis = {
        ...backendAnalysis,
        findings: backendAnalysis.findings.map((item) => ({
          ...item,
          status: item.originalStatus,
        })),
      };
      updateAnalysisDraft({ backendAnalysis: resetAnalysis });
      return;
    }
    updateAnalysisDraft({
      demoFindings: demoFindings.map((item) => ({
        ...item,
        status: item.originalStatus,
      })),
    });
  };

  const activeIsDemoFixture =
    demoModeActive && !backendAnalysis && requestText === DEMO_BAKERY_REQUEST.text;
  const activeFindings = backendAnalysis
    ? backendAnalysis.findings
    : activeIsDemoFixture
      ? demoFindings
      : [];
  const shouldShowAnalysisPanel =
    Boolean(backendAnalysis) || Boolean(savedResult) || activeIsDemoFixture;

  return (
    <div className="space-y-7">
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {liveAnnouncement}
      </div>
      <PageHeader
        eyebrow="Analysis workspace"
        title="Analyse a client request"
        description="Paste an email, inquiry form message, or brief summary to extract requirements, verify quotations, and inspect evidence side by side."
        actions={
          <Button variant="secondary" size="sm" onClick={handleLoadInteractiveDemo}>
            Load interactive demo
          </Button>
        }
      />

      {!backendConfigured ? (
        <SectionNotice tone="info" title="Frontend-only mode (no backend connected)">
          BriefReady validates your input and saves up to 10 sessions inside your
          browser. Set <code className="font-mono text-[12.5px]">VITE_API_BASE_URL</code>{' '}
          to enable live backend extraction and verification.
        </SectionNotice>
      ) : (
        <SectionNotice tone="success" title="Backend API connected">
          Connected to{' '}
          <code className="font-mono text-[12.5px]">{briefReadyApi.getBaseUrl()}</code>.
          Requests are verified by Python before appearing as confirmed scope.
        </SectionNotice>
      )}

      {storageError ? (
        <SectionNotice tone="error" title="Local storage unavailable">
          {storageError}
        </SectionNotice>
      ) : null}

      {storageWarning ? (
        <SectionNotice tone="warning" title="History limit reached">
          {storageWarning}
        </SectionNotice>
      ) : null}

      <RequestComposer
        projectType={projectType}
        onProjectTypeChange={(type) => {
          updateAnalysisDraft({ projectType: type, savedResult: null });
        }}
        requestText={requestText}
        onRequestTextChange={(text) => {
          updateAnalysisDraft({
            requestText: text,
            ...(source === 'sample' && text.trim().length === 0
              ? { source: 'user' as const }
              : {}),
            ...(demoModeActive && text !== DEMO_BAKERY_REQUEST.text
              ? { demoModeActive: false }
              : {}),
            ...(savedResult ? { savedResult: null } : {}),
            ...(backendAnalysis ? { backendAnalysis: null } : {}),
          });
          setSubmitError(null);
        }}
        source={source}
        onLoadSample={handleLoadSample}
        onClear={handleClearClick}
        onSubmit={handleSubmit}
        validation={validation}
        showValidationError={showValidationError}
        isSubmitting={isSubmitting}
        submitError={submitError}
        relaxedFont={settings.relaxedEditorFont}
      />

      {isSubmitting && progressMessage ? (
        <SectionNotice tone="info" title="Analysing request">
          {progressMessage}
        </SectionNotice>
      ) : null}

      {savedResult && !backendAnalysis ? (
        <SessionResultPreview
          session={savedResult.session}
          message={savedResult.message}
        />
      ) : null}

      {shouldShowAnalysisPanel && requestText.trim().length > 0 ? (
        <section aria-label="Analysis results review" className="space-y-4 pt-2">
          <h2 className="font-editorial text-[24px] font-medium tracking-[-0.01em] text-[#292329]">
            Request review &amp; evidence highlighting
          </h2>
          <ScopeClarityChart
            findings={activeFindings}
            isDemoFixture={activeIsDemoFixture}
            trustSummary={backendAnalysis?.trustSummary ?? null}
          />
          <AnalysisWorkspacePanel
            requestText={requestText}
            projectType={backendAnalysis?.projectType ?? projectType}
            findings={activeFindings}
            onUpdateFindingStatus={handleUpdateFindingStatus}
            onResetFindingStatuses={
              activeFindings.length > 0 ? handleResetFindingStatuses : undefined
            }
            isDemoFixture={activeIsDemoFixture}
            trustSummary={backendAnalysis?.trustSummary ?? null}
            analysisMode={backendAnalysis?.analysisMode}
            fallbackReason={backendAnalysis?.fallbackReason}
            backendVagueTerms={backendAnalysis?.vagueTerms}
            backendMissingDecisions={backendAnalysis?.missingDecisions}
          />
        </section>
      ) : null}

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear the current request?"
        description="This removes the unsaved text from the editor. Already-saved sessions remain in Analysis History."
        confirmLabel="Clear editor"
        tone="danger"
        onConfirm={executeClear}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}