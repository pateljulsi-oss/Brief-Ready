import { useCallback, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  loadWorkspaceSettings,
  saveWorkspaceSettings,
} from '../services/storageService';
import type { WorkspaceSettings } from '../types';

export function useLocalSettings() {
  const [settings, setSettings] = useState<WorkspaceSettings>(() =>
    loadWorkspaceSettings()
  );
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const updateSettings = useCallback(
    (partial: Partial<WorkspaceSettings>) => {
      const next: WorkspaceSettings = { ...settings, ...partial };
      try {
        saveWorkspaceSettings(next);
        setSettings(next);
        setErrorMessage(null);
        setSaveMessage('Preferences saved locally in this browser.');
      } catch {
        setErrorMessage('Could not save preferences to browser storage.');
        setSaveMessage(null);
      }
    },
    [settings]
  );

  const resetSettings = useCallback(() => {
    try {
      saveWorkspaceSettings(DEFAULT_SETTINGS);
      setSettings(DEFAULT_SETTINGS);
      setErrorMessage(null);
      setSaveMessage('Preferences restored to defaults.');
    } catch {
      setErrorMessage('Could not reset preferences in browser storage.');
      setSaveMessage(null);
    }
  }, []);

  const clearFeedback = useCallback(() => {
    setSaveMessage(null);
    setErrorMessage(null);
  }, []);

  return {
    settings,
    saveMessage,
    errorMessage,
    updateSettings,
    resetSettings,
    clearFeedback,
  };
}
