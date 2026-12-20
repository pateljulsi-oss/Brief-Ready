import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { buildDemoBakeryFindings } from '../data/demoFixtures';
import { useLocalSessions } from './useLocalSessions';
import { useLocalSettings } from './useLocalSettings';
import { clearAllBriefReadyLocalData } from '../services/storageService';
import type {
  AnalysisFinding,
  BackendAnalyzeResponse,
  LocalAnalysisSession,
  ProjectType,
  WorkspaceSettings,
} from '../types';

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

  const clearAllData = useCallback(() => {
    clearAllBriefReadyLocalData();
    refreshSessions();
    resetSettings();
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