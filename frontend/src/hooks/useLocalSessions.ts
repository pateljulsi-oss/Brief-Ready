import { useCallback, useEffect, useState } from 'react';
import {
  clearLocalSessionsStorage,
  loadLocalSessions,
  saveLocalSessions,
} from '../services/storageService';
import type { LocalAnalysisSession } from '../types';

export function useLocalSessions() {
  const [sessions, setSessions] = useState<LocalAnalysisSession[]>(() =>
    loadLocalSessions()
  );
  const [storageError, setStorageError] = useState<string | null>(null);

  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const persist = useCallback((next: LocalAnalysisSession[]) => {
    try {
      const { saved, trimmedCount } = saveLocalSessions(next);
      setSessions(saved);
      setStorageError(null);
      setStorageWarning(
        trimmedCount > 0
          ? `Local history keeps up to 10 sessions. The oldest ${trimmedCount} ${
              trimmedCount === 1 ? 'draft was' : 'drafts were'
            } removed.`
          : null
      );
      return true;
    } catch {
      setStorageError(
        'Could not save changes to browser storage. Check available space or browser privacy settings.'
      );
      return false;
    }
  }, []);

  const addSession = useCallback(
    (session: LocalAnalysisSession) => {
      const next = [session, ...sessions.filter((item) => item.id !== session.id)];
      return persist(next);
    },
    [persist, sessions]
  );

  const removeSession = useCallback(
    (id: string) => {
      const next = sessions.filter((item) => item.id !== id);
      return persist(next);
    },
    [persist, sessions]
  );

  const clearSessions = useCallback(() => {
    try {
      clearLocalSessionsStorage();
      setSessions([]);
      setStorageError(null);
      setStorageWarning(null);
      return true;
    } catch {
      setStorageError('Could not clear local sessions from browser storage.');
      return false;
    }
  }, []);

  const refreshSessions = useCallback(() => {
    setSessions(loadLocalSessions());
  }, []);

  useEffect(() => {
    const onStorage = () => {
      setSessions(loadLocalSessions());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return {
    sessions,
    storageError,
    storageWarning,
    addSession,
    removeSession,
    clearSessions,
    refreshSessions,
  };
}
