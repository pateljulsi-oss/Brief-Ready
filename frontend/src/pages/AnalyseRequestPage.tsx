import { ArrowRight, FlaskConical } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageHeader } from '../components/PageHeader';
import { SectionNotice } from '../components/SectionNotice';
import {
  buildDemoBakeryFindings,
  DEMO_BAKERY_REQUEST,
  DEMO_CLARIFICATION_QUESTIONS,
  DEMO_CONFIRMED_CHECKLIST,
  DEMO_ORIGINAL_BRIEF_FIELDS,
} from '../data/demoFixtures';
import { RequestComposer } from '../features/analysis/RequestComposer';
import { useWorkspace } from '../hooks/useWorkspaceContext';
import { briefReadyApi } from '../services/apiService';
import {
  saveChecklist,
  saveClarifications,
  saveEditableBrief,
} from '../services/storageService';
import type { SampleRequestTemplate } from '../types';
import { validateClientRequest } from '../utils/validation';

export function AnalyseRequestPage() {
  const {
    sessions,
    storageError,
    storageWarning,
    settings,
    analysisDraft,
    updateAnalysisDraft,
    resetAnalysisDraft,
    isAnalyzing,
    startAnalysis,
    clearAnalysisError,
  } = useWorkspace();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const {
    projectType,
    requestText,
    source,
    demoModeActive,
    backendAnalysis,
    savedResult,
  } = analysisDraft;

  const [showValidationError, setShowValidationError] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const lastLoadedSessionIdRef = useRef<string | null>(null);

  const backendConfigured = briefReadyApi.isConfigured();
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

      if (found.analysis) {
        try {
          saveEditableBrief(found.analysis.briefFields);
          saveChecklist(found.analysis.checklist);
          saveClarifications(found.analysis.clarifications);
        } catch {
          // Non-fatal if storage is blocked
        }
      }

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
      clearAnalysisError();
    }
  }, [sessionParam, sessions, updateAnalysisDraft, clearAnalysisError]);

  const validation = useMemo(
    () => validateClientRequest(requestText),
    [requestText]
  );

  const handleLoadSample = (sample: SampleRequestTemplate) => {
    updateAnalysisDraft({
      projectType: sample.projectType,
      requestText: sample.text,
      source: 'sample',
      savedResult: null,
      backendAnalysis: null,
      demoModeActive: false,
    });
    setShowValidationError(false);
    clearAnalysisError();
    if (sessionParam) {
      setSearchParams({}, { replace: true });
    }
  };

  const executeClear = () => {
    resetAnalysisDraft(projectType);
    setShowValidationError(false);
    clearAnalysisError();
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

  const handleSubmit = () => {
    clearAnalysisError();

    if (!validation.valid) {
      setShowValidationError(true);
      setLiveAnnouncement(
        validation.error ?? 'Validation failed. Please review the client request.'
      );
      return;
    }

    setShowValidationError(false);
    setLiveAnnouncement(
      backendConfigured
        ? 'Starting analysis and navigating to Evidence Review.'
        : 'Saving request locally and navigating to Evidence Review.'
    );

    if (sessionParam) {
      setSearchParams({}, { replace: true });
    }

    void startAnalysis({
      projectType,
      requestText,
      source,
    });
    navigate('/evidence');
  };

  const handleLoadInteractiveDemo = () => {
    const initialDemoFindings = buildDemoBakeryFindings();
    try {
      saveEditableBrief(DEMO_ORIGINAL_BRIEF_FIELDS);
      saveChecklist(DEMO_CONFIRMED_CHECKLIST);
      saveClarifications(DEMO_CLARIFICATION_QUESTIONS);
    } catch {
      // Non-fatal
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
    setShowValidationError(false);
    clearAnalysisError();
    setLiveAnnouncement(
      'Loaded Alder Street Bakery interactive demo fixture and opened Evidence Review.'
    );
    if (sessionParam) {
      setSearchParams({}, { replace: true });
    }
    navigate('/evidence');
  };

  const hasExistingResults =
    Boolean(backendAnalysis) ||
    Boolean(savedResult?.session.analysis) ||
    (demoModeActive && requestText === DEMO_BAKERY_REQUEST.text) ||
    sessions.some((s) => Boolean(s.analysis));

  return (
    <div className="space-y-gutter-xl">
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {liveAnnouncement}
      </div>

      <PageHeader
        eyebrow="Stage I · Request Intake"
        title="Analyse a Client Request"
        description="Paste an email thread, inquiry message, or discovery summary. Submitting runs extraction and Python verification on the dedicated Analysis & Evidence Review page."
        actions={
          <Button variant="secondary" size="sm" onClick={handleLoadInteractiveDemo}>
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
            <span>Load interactive demo</span>
          </Button>
        }
      />

      {!backendConfigured ? (
        <SectionNotice tone="info" title="Frontend-only mode (no backend connected)">
          BriefReady validates your input and saves up to 10 sessions inside your
          browser. Set <code className="font-mono text-mono-sm">VITE_API_BASE_URL</code>{' '}
          to enable live backend extraction and verification.
        </SectionNotice>
      ) : (
        <SectionNotice tone="success" title="Backend API connected">
          Connected to{' '}
          <code className="font-mono text-mono-sm">{briefReadyApi.getBaseUrl()}</code>.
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

      {/* Asymmetric 12-Column Intake Layout */}
      <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
        <div className="lg:col-span-8">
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
              clearAnalysisError();
            }}
            source={source}
            onLoadSample={handleLoadSample}
            onClear={handleClearClick}
            onSubmit={handleSubmit}
            validation={validation}
            showValidationError={showValidationError}
            isSubmitting={isAnalyzing}
            submitError={null}
            relaxedFont={settings.relaxedEditorFont}
          />
        </div>

        {/* Right 4 Cols: Intake Guidance, Demo Action & Active Session Link */}
        <aside className="flex flex-col gap-gutter-lg lg:col-span-4">
          <Card tone="ivory" padding="md" className="space-y-gutter-md">
            <h2 className="font-title text-title-md text-light-on-surface">
              What happens next
            </h2>
            <ol className="flex flex-col gap-gutter-md font-body text-body-sm text-light-on-surface-variant">
              <li className="flex items-start gap-gutter-sm">
                <span className="font-mono text-mono-sm text-light-primary">1.</span>
                <span>
                  AI isolates candidate requirements, deliverables, and constraints
                  from your raw text.
                </span>
              </li>
              <li className="flex items-start gap-gutter-sm">
                <span className="font-mono text-mono-sm text-light-secondary">2.</span>
                <span>
                  Python verifies exact source quotes and flags hedging words like{' '}
                  <em>“modern”</em> or <em>“probably”</em>.
                </span>
              </li>
              <li className="flex items-start gap-gutter-sm">
                <span className="font-mono text-mono-sm text-light-tertiary">3.</span>
                <span>
                  BriefReady opens the dedicated Evidence Review stage so you inspect
                  every quote before building a Project Brief.
                </span>
              </li>
            </ol>
          </Card>

          <Card padding="md" className="space-y-gutter-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-light-on-surface">
                Sample Demo Fixture
              </h2>
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                Bakery RFP
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Want to preview verbatim quote highlighting immediately? Load the
              Alder Street Bakery inquiry and open Evidence Review.
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleLoadInteractiveDemo}
              className="mt-1 w-full"
            >
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              <span>Load Bakery Demo</span>
            </Button>
          </Card>

          {hasExistingResults ? (
            <Card padding="md" className="space-y-gutter-sm">
              <h2 className="font-title text-title-md text-light-on-surface">
                Existing Review Available
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Your previously saved analysis results remain preserved and ready on
                the Evidence Review page.
              </p>
              <Link
                to="/evidence"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface transition-colors hover:bg-light-surface-container-low"
              >
                <span>Open Evidence Review</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Card>
          ) : null}
        </aside>
      </div>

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