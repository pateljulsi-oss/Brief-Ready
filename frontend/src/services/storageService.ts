import {
  MAX_LOCAL_SESSIONS,
  PROJECT_TYPES,
  type ChangeRequestRecord,
  type ClarificationQuestion,
  type DeliverablesChecklistItem,
  type EditableBriefFields,
  type LocalAnalysisSession,
  type ProjectType,
  type ScopeComparisonEntry,
  type WorkspaceSettings,
} from '../types';

function isValidProjectType(value: unknown): value is ProjectType {
  return typeof value === 'string' && PROJECT_TYPES.includes(value as ProjectType);
}

const BRIEF_KEYS: (keyof EditableBriefFields)[] = [
  'overview',
  'deliverables',
  'features',
  'constraints',
  'timeline',
  'responsibilities',
  'definitionOfDone',
];

const SESSIONS_STORAGE_KEY = 'briefready.localSessions.v1';
const SETTINGS_STORAGE_KEY = 'briefready.settings.v1';
const BRIEF_STORAGE_KEY = 'briefready.editableBrief.v2';
const CHECKLIST_STORAGE_KEY = 'briefready.checklist.v2';
const CLARIFICATIONS_STORAGE_KEY = 'briefready.clarifications.v2';
const COMPARISON_STORAGE_KEY = 'briefready.comparison.v2';
const CHANGE_REQUESTS_STORAGE_KEY = 'briefready.changeRequests.v2';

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

function safeParseJson<T>(key: string): T | null {
  if (!canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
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
  const parsed = safeParseJson<unknown>(SESSIONS_STORAGE_KEY);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter(
      (item): item is LocalAnalysisSession =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as LocalAnalysisSession).id === 'string' &&
        typeof (item as LocalAnalysisSession).title === 'string' &&
        typeof (item as LocalAnalysisSession).requestText === 'string' &&
        typeof (item as LocalAnalysisSession).characterCount === 'number' &&
        Number.isFinite((item as LocalAnalysisSession).characterCount) &&
        typeof (item as LocalAnalysisSession).wordCount === 'number' &&
        Number.isFinite((item as LocalAnalysisSession).wordCount) &&
        isValidProjectType((item as LocalAnalysisSession).projectType) &&
        typeof (item as LocalAnalysisSession).createdAt === 'string'
    )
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
  const parsed = safeParseJson<Partial<WorkspaceSettings>>(SETTINGS_STORAGE_KEY);
  if (!parsed || typeof parsed !== 'object') return DEFAULT_SETTINGS;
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
  const parsed = safeParseJson<Record<string, unknown>>(BRIEF_STORAGE_KEY);
  if (!parsed || typeof parsed !== 'object') return null;
  for (const key of BRIEF_KEYS) {
    if (typeof parsed[key] !== 'string') return null;
  }
  return parsed as EditableBriefFields;
}

export function saveEditableBrief(fields: EditableBriefFields): void {
  safeWriteJson(BRIEF_STORAGE_KEY, fields);
}

export function loadChecklist(): DeliverablesChecklistItem[] | null {
  const parsed = safeParseJson<unknown>(CHECKLIST_STORAGE_KEY);
  if (!Array.isArray(parsed)) return null;
  return parsed.filter(
    (item): item is DeliverablesChecklistItem =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as DeliverablesChecklistItem).id === 'string' &&
      typeof (item as DeliverablesChecklistItem).label === 'string' &&
      typeof (item as DeliverablesChecklistItem).checked === 'boolean'
  );
}

export function saveChecklist(items: DeliverablesChecklistItem[]): void {
  safeWriteJson(CHECKLIST_STORAGE_KEY, items);
}

const VALID_CLARIFICATION_STATUSES = ['unresolved', 'follow_up', 'resolved'];
const VALID_COMPARISON_KINDS = ['added', 'removed', 'modified'];
const VALID_REVIEW_STATES = ['proposed', 'approved', 'declined'];
const VALID_CHANGE_REQUEST_STATUSES = [
  'proposed',
  'needs_discussion',
  'approved',
  'declined',
];

export function loadClarifications(): ClarificationQuestion[] | null {
  const parsed = safeParseJson<unknown>(CLARIFICATIONS_STORAGE_KEY);
  if (!Array.isArray(parsed)) return null;
  return parsed.filter(
    (item): item is ClarificationQuestion =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as ClarificationQuestion).id === 'string' &&
      typeof (item as ClarificationQuestion).question === 'string' &&
      VALID_CLARIFICATION_STATUSES.includes(
        (item as ClarificationQuestion).resolutionStatus
      )
  );
}

export function saveClarifications(items: ClarificationQuestion[]): void {
  safeWriteJson(CLARIFICATIONS_STORAGE_KEY, items);
}

export function loadScopeComparison(): ScopeComparisonEntry[] | null {
  const parsed = safeParseJson<unknown>(COMPARISON_STORAGE_KEY);
  if (!Array.isArray(parsed)) return null;
  return parsed.filter(
    (item): item is ScopeComparisonEntry =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as ScopeComparisonEntry).id === 'string' &&
      typeof (item as ScopeComparisonEntry).area === 'string' &&
      VALID_COMPARISON_KINDS.includes((item as ScopeComparisonEntry).kind) &&
      VALID_REVIEW_STATES.includes((item as ScopeComparisonEntry).reviewState)
  );
}

export function saveScopeComparison(items: ScopeComparisonEntry[]): void {
  safeWriteJson(COMPARISON_STORAGE_KEY, items);
}

export function loadChangeRequests(): ChangeRequestRecord[] {
  const parsed = safeParseJson<unknown>(CHANGE_REQUESTS_STORAGE_KEY);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (item): item is ChangeRequestRecord =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as ChangeRequestRecord).id === 'string' &&
      typeof (item as ChangeRequestRecord).title === 'string' &&
      VALID_CHANGE_REQUEST_STATUSES.includes((item as ChangeRequestRecord).status) &&
      Array.isArray((item as ChangeRequestRecord).history)
  );
}

export function saveChangeRequests(records: ChangeRequestRecord[]): void {
  safeWriteJson(CHANGE_REQUESTS_STORAGE_KEY, records);
}

export function clearAllBriefReadyLocalData(): void {
  if (!canUseStorage()) return;
  window.localStorage.removeItem(SESSIONS_STORAGE_KEY);
  window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
  window.localStorage.removeItem(BRIEF_STORAGE_KEY);
  window.localStorage.removeItem(CHECKLIST_STORAGE_KEY);
  window.localStorage.removeItem(CLARIFICATIONS_STORAGE_KEY);
  window.localStorage.removeItem(COMPARISON_STORAGE_KEY);
  window.localStorage.removeItem(CHANGE_REQUESTS_STORAGE_KEY);
}

