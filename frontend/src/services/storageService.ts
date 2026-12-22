import {
  MAX_LOCAL_SESSIONS,
  type ChangeRequestRecord,
  type ClarificationQuestion,
  type DeliverablesChecklistItem,
  type EditableBriefFields,
  type LocalAnalysisSession,
  type ScopeChangeHistoryEvent,
  type ScopeComparisonEntry,
  type TraceabilityOverride,
  type WorkspaceSettings,
} from '../types';
import { isPlainObject } from '../utils/apiResponseGuard';
import {
  isValidProjectType,
  normaliseClarificationStatus,
  validateChangeRequestRecord,
  validateClarificationQuestion,
  validateDeliverablesChecklistItem,
  validateEditableBriefFields,
  validateLocalAnalysisSession,
  validateScopeChangeHistoryEvent,
  validateScopeComparisonEntry,
  validateTraceabilityOverride,
} from '../utils/domainValidators';

export { normaliseClarificationStatus };

const SESSIONS_STORAGE_KEY = 'briefready.localSessions.v1';
const SETTINGS_STORAGE_KEY = 'briefready.settings.v1';
const BRIEF_STORAGE_KEY = 'briefready.editableBrief.v2';
const CHECKLIST_STORAGE_KEY = 'briefready.checklist.v2';
const CLARIFICATIONS_STORAGE_KEY = 'briefready.clarifications.v2';
const COMPARISON_STORAGE_KEY = 'briefready.comparison.v2';
const SCOPE_HISTORY_STORAGE_KEY = 'briefready.scopeHistory.v2';
const CHANGE_REQUESTS_STORAGE_KEY = 'briefready.changeRequests.v2';
const TRACEABILITY_OVERRIDES_KEY = 'briefready.traceabilityOverrides.v2';

export const DEFAULT_SETTINGS: WorkspaceSettings = {
  displayName: '',
  defaultProjectType: 'Website',
  confirmBeforeClear: true,
  relaxedEditorFont: false,
};

function canUseStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

function safeParseJson(key: string): unknown {
  if (!canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  if (!canUseStorage()) {
    throw new Error('Browser storage is unavailable in this environment.');
  }
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function loadLocalSessions(): LocalAnalysisSession[] {
  const parsed = safeParseJson(SESSIONS_STORAGE_KEY);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map((item) => validateLocalAnalysisSession(item))
    .filter((item): item is LocalAnalysisSession => item !== null)
    .slice(0, MAX_LOCAL_SESSIONS);
}

export function saveLocalSessions(sessions: LocalAnalysisSession[]): {
  saved: LocalAnalysisSession[];
  trimmedCount: number;
} {
  if (!canUseStorage()) {
    throw new Error('Browser storage is unavailable in this environment.');
  }
  const capped = sessions.slice(0, MAX_LOCAL_SESSIONS);
  const trimmedCount = Math.max(0, sessions.length - capped.length);
  window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(capped));
  return { saved: capped, trimmedCount };
}

export function clearLocalSessionsStorage(): void {
  if (!canUseStorage()) return;
  window.localStorage.removeItem(SESSIONS_STORAGE_KEY);
}

export function loadWorkspaceSettings(): WorkspaceSettings {
  const parsed = safeParseJson(SETTINGS_STORAGE_KEY);
  if (!isPlainObject(parsed)) return DEFAULT_SETTINGS;
  return {
    displayName: typeof parsed.displayName === 'string' ? parsed.displayName : '',
    defaultProjectType: isValidProjectType(parsed.defaultProjectType)
      ? parsed.defaultProjectType
      : DEFAULT_SETTINGS.defaultProjectType,
    confirmBeforeClear:
      typeof parsed.confirmBeforeClear === 'boolean'
        ? parsed.confirmBeforeClear
        : DEFAULT_SETTINGS.confirmBeforeClear,
    relaxedEditorFont:
      typeof parsed.relaxedEditorFont === 'boolean'
        ? parsed.relaxedEditorFont
        : DEFAULT_SETTINGS.relaxedEditorFont,
  };
}

export function saveWorkspaceSettings(settings: WorkspaceSettings): void {
  safeWriteJson(SETTINGS_STORAGE_KEY, settings);
}

export function loadEditableBrief(): EditableBriefFields | null {
  const parsed = safeParseJson(BRIEF_STORAGE_KEY);
  return validateEditableBriefFields(parsed);
}

export function saveEditableBrief(fields: EditableBriefFields): void {
  safeWriteJson(BRIEF_STORAGE_KEY, fields);
}

export function loadChecklist(): DeliverablesChecklistItem[] | null {
  const parsed = safeParseJson(CHECKLIST_STORAGE_KEY);
  if (!Array.isArray(parsed)) return null;
  return parsed
    .map((item) => validateDeliverablesChecklistItem(item, false))
    .filter((item): item is DeliverablesChecklistItem => item !== null);
}

export function saveChecklist(items: DeliverablesChecklistItem[]): void {
  safeWriteJson(CHECKLIST_STORAGE_KEY, items);
}

export function loadClarifications(): ClarificationQuestion[] | null {
  const parsed = safeParseJson(CLARIFICATIONS_STORAGE_KEY);
  if (!Array.isArray(parsed)) return null;
  return parsed
    .map((item) => validateClarificationQuestion(item))
    .filter((item): item is ClarificationQuestion => item !== null);
}

export function saveClarifications(items: ClarificationQuestion[]): void {
  safeWriteJson(CLARIFICATIONS_STORAGE_KEY, items);
}

export function loadScopeComparison(): ScopeComparisonEntry[] | null {
  const parsed = safeParseJson(COMPARISON_STORAGE_KEY);
  if (!Array.isArray(parsed)) return null;
  return parsed
    .map((item) => validateScopeComparisonEntry(item))
    .filter((item): item is ScopeComparisonEntry => item !== null);
}

export function saveScopeComparison(items: ScopeComparisonEntry[]): void {
  safeWriteJson(COMPARISON_STORAGE_KEY, items);
}

export function loadScopeHistory(): ScopeChangeHistoryEvent[] {
  const parsed = safeParseJson(SCOPE_HISTORY_STORAGE_KEY);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map((item) => validateScopeChangeHistoryEvent(item))
    .filter((item): item is ScopeChangeHistoryEvent => item !== null);
}

export function saveScopeHistory(events: ScopeChangeHistoryEvent[]): void {
  safeWriteJson(SCOPE_HISTORY_STORAGE_KEY, events);
}

export function loadChangeRequests(): ChangeRequestRecord[] {
  const parsed = safeParseJson(CHANGE_REQUESTS_STORAGE_KEY);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map((item) => validateChangeRequestRecord(item))
    .filter((item): item is ChangeRequestRecord => item !== null);
}

export function saveChangeRequests(records: ChangeRequestRecord[]): void {
  safeWriteJson(CHANGE_REQUESTS_STORAGE_KEY, records);
}

export function loadTraceabilityOverrides(): TraceabilityOverride[] {
  const parsed = safeParseJson(TRACEABILITY_OVERRIDES_KEY);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map((item) => validateTraceabilityOverride(item))
    .filter((item): item is TraceabilityOverride => item !== null);
}

export function saveTraceabilityOverrides(overrides: TraceabilityOverride[]): void {
  safeWriteJson(TRACEABILITY_OVERRIDES_KEY, overrides);
}

export function clearAllBriefReadyLocalData(): void {
  if (!canUseStorage()) return;
  window.localStorage.removeItem(SESSIONS_STORAGE_KEY);
  window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
  window.localStorage.removeItem(BRIEF_STORAGE_KEY);
  window.localStorage.removeItem(CHECKLIST_STORAGE_KEY);
  window.localStorage.removeItem(CLARIFICATIONS_STORAGE_KEY);
  window.localStorage.removeItem(COMPARISON_STORAGE_KEY);
  window.localStorage.removeItem(SCOPE_HISTORY_STORAGE_KEY);
  window.localStorage.removeItem(CHANGE_REQUESTS_STORAGE_KEY);
  window.localStorage.removeItem(TRACEABILITY_OVERRIDES_KEY);
}