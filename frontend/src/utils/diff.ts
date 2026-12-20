import type {
  AnalysisFinding,
  BriefSectionKey,
  EditableBriefFields,
  RequirementStatus,
  ScopeComparisonEntry,
} from '../types';
import { BRIEF_SECTION_LABELS } from './exportFormat';

export type FindingChangeKind =
  | 'status_changed'
  | 'added'
  | 'removed'
  | 'statement_updated';

export interface FindingChangeEntry {
  id: string;
  findingId: string;
  kind: FindingChangeKind;
  timestamp: string;
  summary: string;
  previousStatus?: RequirementStatus;
  nextStatus?: RequirementStatus;
  previousText?: string;
  nextText?: string;
  origin: 'manual_review';
}

export interface BriefFieldDiffEntry {
  section: BriefSectionKey;
  label: string;
  before: string;
  after: string;
}

export interface ScopeComparisonSummary {
  total: number;
  added: number;
  removed: number;
  modified: number;
  proposed: number;
  approved: number;
  declined: number;
}

/**
 * Pure deterministic diff between two AnalysisFinding snapshots (PDF pp. 5, 11, 12).
 * Never mutates either array and never claims automatic approval.
 */
export function computeFindingChangeLog(
  previous: readonly AnalysisFinding[],
  next: readonly AnalysisFinding[],
  timestampIso: string
): FindingChangeEntry[] {
  const prevById = new Map(previous.map((item) => [item.id, item]));
  const nextById = new Map(next.map((item) => [item.id, item]));
  const entries: FindingChangeEntry[] = [];

  for (const nextItem of next) {
    const prevItem = prevById.get(nextItem.id);
    if (!prevItem) {
      entries.push({
        id: `chg-add-${nextItem.id}`,
        findingId: nextItem.id,
        kind: 'added',
        timestamp: timestampIso,
        summary: `Added finding (${nextItem.status}): ${nextItem.statement}`,
        nextStatus: nextItem.status,
        nextText: nextItem.statement,
        origin: 'manual_review',
      });
      continue;
    }

    if (prevItem.status !== nextItem.status) {
      entries.push({
        id: `chg-status-${nextItem.id}`,
        findingId: nextItem.id,
        kind: 'status_changed',
        timestamp: timestampIso,
        summary: `Status changed from ${prevItem.status} to ${nextItem.status}: ${nextItem.statement}`,
        previousStatus: prevItem.status,
        nextStatus: nextItem.status,
        origin: 'manual_review',
      });
    }

    if (prevItem.statement !== nextItem.statement) {
      entries.push({
        id: `chg-stmt-${nextItem.id}`,
        findingId: nextItem.id,
        kind: 'statement_updated',
        timestamp: timestampIso,
        summary: `Updated wording for ${nextItem.category.toLowerCase()} item.`,
        previousText: prevItem.statement,
        nextText: nextItem.statement,
        origin: 'manual_review',
      });
    }
  }

  for (const prevItem of previous) {
    if (!nextById.has(prevItem.id)) {
      entries.push({
        id: `chg-rem-${prevItem.id}`,
        findingId: prevItem.id,
        kind: 'removed',
        timestamp: timestampIso,
        summary: `Removed finding (${prevItem.status}): ${prevItem.statement}`,
        previousStatus: prevItem.status,
        previousText: prevItem.statement,
        origin: 'manual_review',
      });
    }
  }

  return entries;
}

/**
 * Computes exact section-level diffs between an original brief snapshot and user edits.
 */
export function summarizeBriefFieldDiff(
  original: EditableBriefFields,
  edited: EditableBriefFields
): BriefFieldDiffEntry[] {
  const diffs: BriefFieldDiffEntry[] = [];
  for (const { key, label } of BRIEF_SECTION_LABELS) {
    if (original[key] !== edited[key]) {
      diffs.push({
        section: key,
        label,
        before: original[key],
        after: edited[key],
      });
    }
  }
  return diffs;
}

/**
 * Pure summary counter for scope comparison entries.
 * Keeps proposed vs approved vs declined counts strictly separate.
 */
export function summarizeScopeChanges(
  entries: readonly ScopeComparisonEntry[]
): ScopeComparisonSummary {
  const summary: ScopeComparisonSummary = {
    total: entries.length,
    added: 0,
    removed: 0,
    modified: 0,
    proposed: 0,
    approved: 0,
    declined: 0,
  };

  for (const entry of entries) {
    summary[entry.kind] += 1;
    summary[entry.reviewState] += 1;
  }

  return summary;
}
