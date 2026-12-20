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
    savedResult,
  } = analysisDraft;

  const [showValidationError, setShowValidationError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const lastLoadedSessionIdRef = useRef<string | null>(null);
  const isMountedRef = useRef(true);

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
      const isBakeryDemo = found.requestText === DEMO_BAKERY_REQUEST.text;
      updateAnalysisDraft({
        projectType: found.projectType,
        requestText: found.requestText,
        source: found.source,
        demoModeActive: isBakeryDemo,
        ...(isBakeryDemo ? { demoFindings: buildDemoBakeryFindings() } : {}),
        savedResult: {
          session: found,
          message:
            'Loaded saved request from your browser history. Live backend verification is not connected yet.',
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
    const isBakeryDemo = sample.id === DEMO_BAKERY_REQUEST.id;
    updateAnalysisDraft({
      projectType: sample.projectType,
      requestText: sample.text,
      source: 'sample',
      savedResult: null,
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
    updateAnalysisDraft({ savedResult: null });

    if (!validation.valid) {
      setShowValidationError(true);
      setLiveAnnouncement(
        validation.error ?? 'Validation failed. Please review the client request.'
      );
      return;
    }

    setShowValidationError(false);
    setIsSubmitting(true);
    setLiveAnnouncement('Validating and saving client request locally.');

    try {
      const response = await submitRequestDraft({
        projectType,
        requestText,
        source,
      });

      const saved = addSession(response.session);
      if (!saved) {
        const storageMsg =
          'Your request passed validation, but browser storage refused the save. Please free up space and try again.';
        if (isMountedRef.current) {
          setSubmitError(storageMsg);
          setLiveAnnouncement(storageMsg);
        }
        return;
      }

      updateAnalysisDraft({
        savedResult: {
          session: response.session,
          message: response.message,
        },
      });
      if (isMountedRef.current) {
        setLiveAnnouncement(
          `Request saved locally as ${response.session.title}. Local review checks are ready below. Live backend verification is not connected yet.`
        );
        if (sessionParam) {
          setSearchParams({}, { replace: true });
        }
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'An unexpected issue prevented this request from being saved.';
      if (isMountedRef.current) {
        setSubmitError(message);
        setLiveAnnouncement(message);
      }
    } finally {
      if (isMountedRef.current) {
        setIsSubmitting(false);
      }
    }
  };

  const handleLoadInteractiveDemo = () => {
    updateAnalysisDraft({
      projectType: DEMO_BAKERY_REQUEST.projectType,
      requestText: DEMO_BAKERY_REQUEST.text,
      source: 'sample',
      savedResult: null,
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
    updateAnalysisDraft({
      demoFindings: demoFindings.map((item) =>
        item.id === id ? { ...item, status: nextStatus } : item
      ),
    });
  };

  const handleResetFindingStatuses = () => {
    updateAnalysisDraft({
      demoFindings: demoFindings.map((item) => ({
        ...item,
        status: item.originalStatus,
      })),
    });
  };

  const activeIsDemoFixture =
    demoModeActive && requestText === DEMO_BAKERY_REQUEST.text;
  const shouldShowAnalysisPanel =
    Boolean(savedResult) || activeIsDemoFixture;

  return (
    <div className="space-y-7">
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {liveAnnouncement}
      </div>
      <PageHeader
        eyebrow="Analysis workspace"
        title="Analyse a client request"
        description="Paste an email, inquiry form message, or brief summary to validate it, run local ambiguity checks, and inspect evidence side by side."
        actions={
          <Button variant="secondary" size="sm" onClick={handleLoadInteractiveDemo}>
            Load interactive demo
          </Button>
        }
      />

      <SectionNotice tone="info" title="Frontend-only mode (no backend connected)">
        BriefReady validates your input and saves up to 10 sessions inside your
        browser. Live AI extraction and Python quotation verification require the
        future backend service.
      </SectionNotice>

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

      {savedResult ? (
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
            findings={activeIsDemoFixture ? demoFindings : []}
            isDemoFixture={activeIsDemoFixture}
            trustSummary={null}
          />
          <AnalysisWorkspacePanel
            requestText={requestText}
            projectType={projectType}
            findings={activeIsDemoFixture ? demoFindings : []}
            onUpdateFindingStatus={handleUpdateFindingStatus}
            onResetFindingStatuses={
              activeIsDemoFixture ? handleResetFindingStatuses : undefined
            }
            isDemoFixture={activeIsDemoFixture}
            trustSummary={null}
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
