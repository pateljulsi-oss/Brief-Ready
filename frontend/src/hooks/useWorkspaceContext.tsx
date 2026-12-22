import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { buildDemoBakeryFindings } from '../data/demoFixtures';
import {
  submitRequestDraft,
  type SubmitRequestPayload,
} from '../services/analysisClient';
import { briefReadyApi } from '../services/apiService';
import { clearAllBriefReadyLocalData } from '../services/storageService';
import type {
  AnalysisFinding,
  BackendAnalyzeResponse,
  LocalAnalysisSession,
  ProjectType,
  WorkspaceSettings,
} from '../types';
import { useLocalSessions } from './useLocalSessions';
import { useLocalSettings } from './useLocalSettings';

export interface AnalysisDraftState {
  projectType: ProjectType;
  requestText: string;
  source: 'user' | 'sample';
  demoModeActive: boolean;
  demoFindings: AnalysisFinding[];
  backendAnalysis: BackendAnalyzeResponse | null;
  savedResult: {
    session: LocalAnalysisSession;
    message: string;
  } | null;
}

interface WorkspaceContextValue {
  sessions: LocalAnalysisSession[];
  storageError: string | null;
  storageWarning: string | null;
  addSession: (session: LocalAnalysisSession) => boolean;
  removeSession: (id: string) => boolean;
  clearSessions: () => boolean;
  settings: WorkspaceSettings;
  settingsSaveMessage: string | null;
  settingsErrorMessage: string | null;
  updateSettings: (partial: Partial<WorkspaceSettings>) => void;
  resetSettings: () => void;
  clearSettingsFeedback: () => void;
  clearAllData: () => void;
  analysisDraft: AnalysisDraftState;
  updateAnalysisDraft: (partial: Partial<AnalysisDraftState>) => void;
  resetAnalysisDraft: (defaultProjectType?: ProjectType) => void;
  isAnalyzing: boolean;
  analysisProgressMessage: string | null;
  analysisError: string | null;
  startAnalysis: (payload: SubmitRequestPayload) => Promise<boolean>;
  clearAnalysisError: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const {
    sessions,
    storageError,
    storageWarning,
    addSession,
    removeSession,
    clearSessions,
    refreshSessions,
  } = useLocalSessions();

  const {
    settings,
    saveMessage,
    errorMessage,
    updateSettings,
    resetSettings,
    clearFeedback,
  } = useLocalSettings();

  const [analysisDraft, setAnalysisDraft] = useState<AnalysisDraftState>(() => ({
    projectType: settings.defaultProjectType,
    requestText: '',
    source: 'user',
    demoModeActive: false,
    demoFindings: buildDemoBakeryFindings(),
    backendAnalysis: null,
    savedResult: null,
  }));

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgressMessage, setAnalysisProgressMessage] = useState<
    string | null
  >(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const analysisInFlightRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const updateAnalysisDraft = useCallback(
    (partial: Partial<AnalysisDraftState>) => {
      setAnalysisDraft((prev) => ({ ...prev, ...partial }));
    },
    []
  );

  const resetAnalysisDraft = useCallback(
    (defaultProjectType?: ProjectType) => {
      setAnalysisDraft({
        projectType: defaultProjectType ?? settings.defaultProjectType,
        requestText: '',
        source: 'user',
        demoModeActive: false,
        demoFindings: buildDemoBakeryFindings(),
        backendAnalysis: null,
        savedResult: null,
      });
    },
    [settings.defaultProjectType]
  );

  const clearAnalysisError = useCallback(() => {
    setAnalysisError(null);
  }, []);

  const startAnalysis = useCallback(
    async (payload: SubmitRequestPayload): Promise<boolean> => {
      if (analysisInFlightRef.current) {
        return false;
      }

      analysisInFlightRef.current = true;
      setIsAnalyzing(true);
      setAnalysisError(null);
      setAnalysisProgressMessage(
        briefReadyApi.isConfigured()
          ? 'Sending client request to BriefReady backend for extraction and verification…'
          : 'Validating and saving client request locally…'
      );

      setAnalysisDraft((prev) => ({
        ...prev,
        projectType: payload.projectType,
        requestText: payload.requestText,
        source: payload.source,
        demoModeActive: false,
        backendAnalysis: null,
        savedResult: null,
      }));

      try {
        const response = await submitRequestDraft(payload, (msg) => {
          if (isMountedRef.current) {
            setAnalysisProgressMessage(msg);
          }
        });

        const saved = addSession(response.session);
        if (!saved) {
          if (isMountedRef.current) {
            setAnalysisError(
              'Analysis completed, but browser storage refused to save the history entry.'
            );
          }
          return false;
        }

        if (isMountedRef.current) {
          setAnalysisDraft((prev) => ({
            ...prev,
            projectType: response.session.projectType,
            requestText: response.session.requestText,
            source: response.session.source,
            demoModeActive: false,
            backendAnalysis: response.analysis ?? null,
            savedResult: {
              session: response.session,
              message: response.message,
            },
          }));
        }
        return true;
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'An unexpected issue prevented this request from being analysed.';
        if (isMountedRef.current) {
          setAnalysisError(message);
        }
        return false;
      } finally {
        analysisInFlightRef.current = false;
        if (isMountedRef.current) {
          setIsAnalyzing(false);
          setAnalysisProgressMessage(null);
        }
      }
    },
    [addSession]
  );

  const clearAllData = useCallback(() => {
    clearAllBriefReadyLocalData();
    refreshSessions();
    resetSettings();
    analysisInFlightRef.current = false;
    setIsAnalyzing(false);
    setAnalysisProgressMessage(null);
    setAnalysisError(null);
    setAnalysisDraft({
      projectType: 'Website',
      requestText: '',
      source: 'user',
      demoModeActive: false,
      demoFindings: buildDemoBakeryFindings(),
      backendAnalysis: null,
      savedResult: null,
    });
  }, [refreshSessions, resetSettings]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      sessions,
      storageError,
      storageWarning,
      addSession,
      removeSession,
      clearSessions,
      settings,
      settingsSaveMessage: saveMessage,
      settingsErrorMessage: errorMessage,
      updateSettings,
      resetSettings,
      clearSettingsFeedback: clearFeedback,
      clearAllData,
      analysisDraft,
      updateAnalysisDraft,
      resetAnalysisDraft,
      isAnalyzing,
      analysisProgressMessage,
      analysisError,
      startAnalysis,
      clearAnalysisError,
    }),
    [
      sessions,
      storageError,
      storageWarning,
      addSession,
      removeSession,
      clearSessions,
      settings,
      saveMessage,
      errorMessage,
      updateSettings,
      resetSettings,
      clearFeedback,
      clearAllData,
      analysisDraft,
      updateAnalysisDraft,
      resetAnalysisDraft,
      isAnalyzing,
      analysisProgressMessage,
      analysisError,
      startAnalysis,
      clearAnalysisError,
    ]
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspace must be used inside a WorkspaceProvider.');
  }
  return context;
}