import type {
  ApprovalStage,
  BriefSectionKey,
  ChangeRequestRecord,
  ChangeRequestStatus,
  DeliverablesChecklistItem,
  EditableBriefFields,
  ReviewDecisionState,
  ScopeChangeHistoryEvent,
  ScopeComparisonEntry,
  ScopeImpactSummary,
} from '../types';
import { TBC_PLACEHOLDER } from './briefBuilder';
import { createLocalId } from './id';

const SECTION_KEYWORDS: [BriefSectionKey, string[]][] = [
  ['timeline', ['deadline', 'launch', 'date', 'week', 'month', 'milestone']],
  ['constraints', ['budget', 'cost', 'price', 'limit', 'cap', 'compliance']],
  ['responsibilities', ['host', 'hosting', 'domain', 'copy', 'photos', 'provide', 'owner']],
  ['definitionOfDone', ['revision', 'sign-off', 'sign off', 'acceptance', 'handover', 'qa']],
  ['deliverables', ['page', 'pages', 'logo', 'pdf', 'lookbook', 'packaging', 'guide', 'brochure']],
  ['features', ['checkout', 'stripe', 'payment', 'form', 'login', 'menu', 'newsletter', 'loyalty', 'filter', 'cms', 'signup']],
];

export function inferBriefSectionForScopeText(text: string): BriefSectionKey {
  const lowered = text.toLowerCase();
  for (const [section, keywords] of SECTION_KEYWORDS) {
    if (keywords.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(lowered))) {
      return section;
    }
  }
  return 'features';
}

export function calculateScopeImpact(
  entries: readonly ScopeComparisonEntry[]
): ScopeImpactSummary {
  const addedCount = entries.filter((e) => e.kind === 'added').length;
  const removedCount = entries.filter((e) => e.kind === 'removed').length;
  const modifiedCount = entries.filter((e) => e.kind === 'modified').length;

  const affectedSections: BriefSectionKey[] = [];
  for (const entry of entries) {
    const sec =
      entry.targetBriefSection ??
      inferBriefSectionForScopeText(
        `${entry.area} ${entry.beforeText ?? ''} ${entry.afterText ?? ''}`
      );
    if (!affectedSections.includes(sec)) {
      affectedSections.push(sec);
    }
  }

  const total = addedCount + removedCount + modifiedCount;
  if (total === 0) {
    return {
      addedCount: 0,
      removedCount: 0,
      modifiedCount: 0,
      affectedSections: [],
      overallRiskLevel: 'none',
      summaryText: 'No material scope differences detected against the baseline brief.',
    };
  }

  const overallRiskLevel: ScopeImpactSummary['overallRiskLevel'] =
    total >= 3 || (addedCount > 0 && removedCount > 0)
      ? 'high'
      : total === 2 || addedCount > 0 || removedCount > 0
        ? 'medium'
        : 'low';

  const parts: string[] = [];
  if (addedCount > 0) parts.push(`${addedCount} added`);
  if (modifiedCount > 0) parts.push(`${modifiedCount} modified`);
  if (removedCount > 0) parts.push(`${removedCount} removed`);

  return {
    addedCount,
    removedCount,
    modifiedCount,
    affectedSections,
    overallRiskLevel,
    summaryText: `Detected ${total} change(s) (${parts.join(', ')}) affecting ${affectedSections.join(', ')}. Risk level: ${overallRiskLevel}.`,
  };
}

function normaliseLineForMatch(line: string): string {
  return line.trim().replace(/^[-*•]\s*/, '').replace(/\s+/g, ' ').toLowerCase();
}

function appendScopeLine(existing: string, addition: string): {
  nextText: string;
  changed: boolean;
} {
  const cleanAdd = addition.trim();
  if (!cleanAdd) return { nextText: existing, changed: false };
  if (!existing.trim() || existing.trim() === TBC_PLACEHOLDER) {
    return { nextText: cleanAdd, changed: true };
  }
  const lines = existing.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.some((l) => normaliseLineForMatch(l) === normaliseLineForMatch(cleanAdd))) {
    return { nextText: existing, changed: false };
  }
  return { nextText: [...lines, cleanAdd].join('\n'), changed: true };
}

interface RemoveLineResult {
  nextText: string;
  status: 'removed' | 'not_found' | 'ambiguous';
  removedLine: string | null;
  duplicateRemaining: boolean;
  ambiguousMatches: string[];
}

function removeBaselineItem(existing: string, target: string): RemoveLineResult {
  const cleanTarget = target.trim();
  if (!cleanTarget || cleanTarget.includes('\n') || !existing.trim() || existing.trim() === TBC_PLACEHOLDER) {
    return {
      nextText: existing,
      status: 'not_found',
      removedLine: null,
      duplicateRemaining: false,
      ambiguousMatches: [],
    };
  }

  const lines = existing.split('\n').map((l) => l.trim()).filter(Boolean);
  const targetNorm = normaliseLineForMatch(cleanTarget);

  const exactIndices: number[] = [];
  lines.forEach((line, idx) => {
    if (normaliseLineForMatch(line) === targetNorm) {
      exactIndices.push(idx);
    }
  });

  if (exactIndices.length >= 1) {
    const idxToRemove = exactIndices[0];
    const removedLine = lines[idxToRemove];
    const remaining = lines.filter((_, idx) => idx !== idxToRemove);
    return {
      nextText: remaining.length > 0 ? remaining.join('\n') : TBC_PLACEHOLDER,
      status: 'removed',
      removedLine,
      duplicateRemaining: exactIndices.length > 1,
      ambiguousMatches: [],
    };
  }

  const targetTokens: string[] = targetNorm.match(/[a-z0-9]{3,}/g) ?? [];
  if (targetTokens.length === 0) {
    return {
      nextText: existing,
      status: 'not_found',
      removedLine: null,
      duplicateRemaining: false,
      ambiguousMatches: [],
    };
  }

  const matchedIndices: number[] = [];
  lines.forEach((line, idx) => {
    const lineLower = normaliseLineForMatch(line);
    const lineTokens: string[] = lineLower.match(/[a-z0-9]{3,}/g) ?? [];
    const allTokensPresent = targetTokens.every(
      (tok) => lineTokens.includes(tok) || new RegExp(`\\b${tok}\\b`, 'i').test(lineLower)
    );
    if (allTokensPresent) {
      matchedIndices.push(idx);
    }
  });

  if (matchedIndices.length === 0) {
    return {
      nextText: existing,
      status: 'not_found',
      removedLine: null,
      duplicateRemaining: false,
      ambiguousMatches: [],
    };
  }

  const uniqueMatchedTexts = new Set(
    matchedIndices.map((idx) => normaliseLineForMatch(lines[idx]))
  );
  if (uniqueMatchedTexts.size > 1) {
    return {
      nextText: existing,
      status: 'ambiguous',
      removedLine: null,
      duplicateRemaining: false,
      ambiguousMatches: matchedIndices.map((idx) => lines[idx]),
    };
  }

  const idxToRemove = matchedIndices[0];
  const removedLine = lines[idxToRemove];
  const remaining = lines.filter((_, idx) => idx !== idxToRemove);
  return {
    nextText: remaining.length > 0 ? remaining.join('\n') : TBC_PLACEHOLDER,
    status: 'removed',
    removedLine,
    duplicateRemaining: matchedIndices.length > 1,
    ambiguousMatches: [],
  };
}

export function applyScopeEntryToBaseline(
  brief: EditableBriefFields,
  checklist: readonly DeliverablesChecklistItem[],
  entry: ScopeComparisonEntry
): {
  briefFields: EditableBriefFields;
  checklist: DeliverablesChecklistItem[];
  applied: boolean;
  resolvedSection: BriefSectionKey;
  resolvedLine: string | null;
  reason: string;
} {
  const section =
    entry.targetBriefSection ??
    inferBriefSectionForScopeText(
      `${entry.area} ${entry.beforeText ?? ''} ${entry.afterText ?? ''}`
    );

  const nextBrief = { ...brief };
  let nextChecklist = [...checklist];
  const checklistItemId = `chk-scope-${entry.id}`;

  if (entry.kind === 'added') {
    const newText = (entry.afterText ?? entry.area).trim();
    const addedRes = appendScopeLine(nextBrief[section], newText);
    nextBrief[section] = addedRes.nextText;
    let checklistChanged = false;

    if (
      (section === 'deliverables' || section === 'features') &&
      !nextChecklist.some(
        (i) =>
          i.id === checklistItemId ||
          normaliseLineForMatch(i.label) === normaliseLineForMatch(newText)
      )
    ) {
      nextChecklist.push({
        id: checklistItemId,
        label: newText,
        checked: false,
        origin: 'confirmed_scope',
        sourceFindingId: entry.id,
      });
      checklistChanged = true;
    }

    const didApply = addedRes.changed || checklistChanged;
    return {
      briefFields: nextBrief,
      checklist: nextChecklist,
      applied: didApply,
      resolvedSection: section,
      resolvedLine: newText,
      reason: didApply
        ? `Added “${newText}” to ${section}.`
        : `“${newText}” was already present in ${section}; baseline unchanged.`,
    };
  }

  if (entry.kind === 'modified') {
    const afterVal = (entry.afterText ?? entry.area).trim();
    if (!afterVal) {
      return {
        briefFields: brief,
        checklist: [...checklist],
        applied: false,
        resolvedSection: section,
        resolvedLine: null,
        reason: 'Modification is missing replacement text; baseline unchanged.',
      };
    }

    let briefChanged = false;
    if (entry.beforeText?.trim()) {
      const remRes = removeBaselineItem(nextBrief[section], entry.beforeText);
      if (remRes.status === 'ambiguous') {
        return {
          briefFields: brief,
          checklist: [...checklist],
          applied: false,
          resolvedSection: section,
          resolvedLine: null,
          reason: `Ambiguous baseline target (${remRes.ambiguousMatches.join(', ')}); review and edit manually.`,
        };
      }
      if (remRes.status === 'removed') {
        const addRes = appendScopeLine(remRes.nextText, afterVal);
        nextBrief[section] = addRes.nextText;
        briefChanged = nextBrief[section] !== brief[section];
      } else {
        return {
          briefFields: brief,
          checklist: [...checklist],
          applied: false,
          resolvedSection: section,
          resolvedLine: null,
          reason: `Original item “${entry.beforeText}” was not found in ${section}; review manually.`,
        };
      }
    } else {
      const addRes = appendScopeLine(nextBrief[section], afterVal);
      nextBrief[section] = addRes.nextText;
      briefChanged = addRes.changed;
    }

    let checklistChanged = false;
    if (section === 'deliverables' || section === 'features') {
      const beforeNorm = entry.beforeText
        ? normaliseLineForMatch(entry.beforeText)
        : '';
      const existingIdx = nextChecklist.findIndex(
        (i) =>
          i.id === checklistItemId ||
          (beforeNorm && normaliseLineForMatch(i.label) === beforeNorm)
      );
      if (existingIdx >= 0) {
        nextChecklist[existingIdx] = {
          ...nextChecklist[existingIdx],
          label: afterVal,
        };
        checklistChanged = true;
      } else if (
        !nextChecklist.some(
          (i) => normaliseLineForMatch(i.label) === normaliseLineForMatch(afterVal)
        )
      ) {
        nextChecklist.push({
          id: checklistItemId,
          label: afterVal,
          checked: false,
          origin: 'confirmed_scope',
          sourceFindingId: entry.id,
        });
        checklistChanged = true;
      }
    }

    const didApply = briefChanged || checklistChanged;
    return {
      briefFields: nextBrief,
      checklist: nextChecklist,
      applied: didApply,
      resolvedSection: section,
      resolvedLine: afterVal,
      reason: didApply
        ? `Updated ${section} baseline to “${afterVal}”.`
        : 'Baseline already matched the revised wording; no change made.',
    };
  }

  const candidateTarget = entry.beforeText?.trim() || '';
  if (!candidateTarget) {
    return {
      briefFields: brief,
      checklist: [...checklist],
      applied: false,
      resolvedSection: section,
      resolvedLine: null,
      reason:
        'Removal target is not uniquely identified in the baseline brief; manual review required.',
    };
  }

  const remRes = removeBaselineItem(nextBrief[section], candidateTarget);
  if (remRes.status === 'ambiguous') {
    return {
      briefFields: brief,
      checklist: [...checklist],
      applied: false,
      resolvedSection: section,
      resolvedLine: null,
      reason: `Ambiguous removal target matched multiple distinct baseline items (${remRes.ambiguousMatches.join(', ')}); manual review required.`,
    };
  }

  if (remRes.status === 'not_found' || !remRes.removedLine) {
    return {
      briefFields: brief,
      checklist: [...checklist],
      applied: false,
      resolvedSection: section,
      resolvedLine: null,
      reason: `Target “${candidateTarget}” does not exist in ${section}; baseline unchanged.`,
    };
  }

  nextBrief[section] = remRes.nextText;
  const removedNorm = normaliseLineForMatch(remRes.removedLine);

  let checklistIdx = nextChecklist.findIndex((item) => item.id === checklistItemId);
  if (checklistIdx === -1) {
    checklistIdx = nextChecklist.findIndex(
      (item) => normaliseLineForMatch(item.label) === removedNorm
    );
  }
  if (checklistIdx !== -1) {
    nextChecklist = nextChecklist.filter((_, idx) => idx !== checklistIdx);
  }

  const dupNote = remRes.duplicateRemaining
    ? ' (An identical duplicate line remains in the baseline and can be reviewed separately.)'
    : '';

  return {
    briefFields: nextBrief,
    checklist: nextChecklist,
    applied: true,
    resolvedSection: section,
    resolvedLine: remRes.removedLine,
    reason: `Removed “${remRes.removedLine}” from ${section}; neighbouring items preserved.${dupNote}`,
  };
}

export function revertScopeEntryFromBaseline(
  brief: EditableBriefFields,
  checklist: readonly DeliverablesChecklistItem[],
  entry: ScopeComparisonEntry
): {
  briefFields: EditableBriefFields;
  checklist: DeliverablesChecklistItem[];
  reverted: boolean;
} {
  const section =
    entry.targetBriefSection ??
    inferBriefSectionForScopeText(
      `${entry.area} ${entry.beforeText ?? ''} ${entry.afterText ?? ''}`
    );

  const nextBrief = { ...brief };
  let nextChecklist = checklist.filter((i) => i.id !== `chk-scope-${entry.id}`);

  if (entry.kind === 'added') {
    const addedText = (entry.afterText ?? entry.area).trim();
    const remRes = removeBaselineItem(nextBrief[section], addedText);
    if (remRes.status === 'removed') {
      nextBrief[section] = remRes.nextText;
    }
  } else if (entry.kind === 'modified') {
    const afterVal = (entry.afterText ?? entry.area).trim();
    const remRes = removeBaselineItem(nextBrief[section], afterVal);
    const cleaned = remRes.status === 'removed' ? remRes.nextText : nextBrief[section];
    nextBrief[section] = entry.beforeText?.trim()
      ? appendScopeLine(cleaned, entry.beforeText.trim()).nextText
      : cleaned;
  } else if (entry.kind === 'removed' && entry.beforeText?.trim()) {
    const restoredText = entry.beforeText.trim();
    nextBrief[section] = appendScopeLine(nextBrief[section], restoredText).nextText;
    if (
      (section === 'deliverables' || section === 'features') &&
      !nextChecklist.some(
        (i) => normaliseLineForMatch(i.label) === normaliseLineForMatch(restoredText)
      )
    ) {
      nextChecklist = [
        ...nextChecklist,
        {
          id: `chk-scope-${entry.id}`,
          label: restoredText,
          checked: false,
          origin: 'confirmed_scope',
          sourceFindingId: entry.id,
        },
      ];
    }
  }

  const reverted =
    JSON.stringify(nextBrief) !== JSON.stringify(brief) ||
    JSON.stringify(nextChecklist) !== JSON.stringify(checklist);

  return { briefFields: nextBrief, checklist: nextChecklist, reverted };
}

export function decideScopeComparisonEntry(params: {
  entries: readonly ScopeComparisonEntry[];
  history: readonly ScopeChangeHistoryEvent[];
  currentBrief: EditableBriefFields;
  currentChecklist: readonly DeliverablesChecklistItem[];
  entryId: string;
  reviewState: ReviewDecisionState;
  approvalStage: ApprovalStage;
  timestamp?: string;
}): {
  entries: ScopeComparisonEntry[];
  history: ScopeChangeHistoryEvent[];
  briefFields: EditableBriefFields;
  checklist: DeliverablesChecklistItem[];
  baselineUpdated: boolean;
  notice: string;
} {
  const now = params.timestamp ?? new Date().toISOString();
  const target = params.entries.find((e) => e.id === params.entryId);
  if (!target) {
    return {
      entries: [...params.entries],
      history: [...params.history],
      briefFields: params.currentBrief,
      checklist: [...params.currentChecklist],
      baselineUpdated: false,
      notice: 'Scope comparison entry not found.',
    };
  }

  let nextBrief = params.currentBrief;
  let nextChecklist = [...params.currentChecklist];
  let baselineUpdated = false;
  let appliedToBaseline = Boolean(target.appliedToBaseline);
  let effectiveReviewState: ReviewDecisionState = params.reviewState;
  let effectiveStage: ApprovalStage = params.approvalStage;
  let notice = '';

  if (params.reviewState === 'approved') {
    if (params.approvalStage === 'client_confirmed') {
      if (!target.appliedToBaseline) {
        const applied = applyScopeEntryToBaseline(nextBrief, nextChecklist, target);
        if (applied.applied) {
          nextBrief = applied.briefFields;
          nextChecklist = applied.checklist;
          baselineUpdated = true;
          appliedToBaseline = true;
          notice = `Client-confirmed approval applied: ${applied.reason}`;
        } else {
          effectiveReviewState = 'proposed';
          effectiveStage = 'approval_requested';
          appliedToBaseline = false;
          baselineUpdated = false;
          notice = `Could not apply to baseline automatically (${applied.reason}) Entry kept as Proposed for manual review.`;
        }
      } else {
        notice = `“${target.area}” is already applied to the scope baseline.`;
      }
    } else {
      effectiveStage = 'internal_recorded';
      if (target.appliedToBaseline) {
        const reverted = revertScopeEntryFromBaseline(nextBrief, nextChecklist, target);
        nextBrief = reverted.briefFields;
        nextChecklist = reverted.checklist;
        baselineUpdated = reverted.reverted;
        appliedToBaseline = false;
      }
      notice = `Internal approval recorded for “${target.area}”. Baseline brief remains unchanged until actual client confirmation is received.`;
    }
  } else {
    effectiveStage = 'approval_requested';
    if (target.appliedToBaseline) {
      const reverted = revertScopeEntryFromBaseline(nextBrief, nextChecklist, target);
      nextBrief = reverted.briefFields;
      nextChecklist = reverted.checklist;
      baselineUpdated = reverted.reverted;
      appliedToBaseline = false;
    }
    notice =
      params.reviewState === 'declined'
        ? `Declined “${target.area}”. Excluded from the approved project baseline.`
        : `Reopened “${target.area}” as Proposed for re-review.`;
  }

  const updatedEntries = params.entries.map((entry) =>
    entry.id === target.id
      ? {
          ...entry,
          reviewState: effectiveReviewState,
          approvalStage: effectiveStage,
          appliedToBaseline,
        }
      : entry
  );

  const historyEvent: ScopeChangeHistoryEvent = {
    id: createLocalId('sch'),
    timestamp: now,
    entryId: target.id,
    area: target.area,
    reviewState: effectiveReviewState,
    approvalStage: effectiveStage,
    baselineUpdated,
    note: notice,
  };

  return {
    entries: updatedEntries,
    history: [historyEvent, ...params.history],
    briefFields: nextBrief,
    checklist: nextChecklist,
    baselineUpdated,
    notice,
  };
}

export function decideChangeRequest(params: {
  records: readonly ChangeRequestRecord[];
  currentBrief: EditableBriefFields;
  currentChecklist: readonly DeliverablesChecklistItem[];
  recordId: string;
  nextStatus: ChangeRequestStatus;
  approvalStage: ApprovalStage;
  note?: string;
  timestamp?: string;
}): {
  records: ChangeRequestRecord[];
  briefFields: EditableBriefFields;
  checklist: DeliverablesChecklistItem[];
  baselineUpdated: boolean;
  notice: string;
} {
  const now = params.timestamp ?? new Date().toISOString();
  const target = params.records.find((r) => r.id === params.recordId);
  if (!target) {
    return {
      records: [...params.records],
      briefFields: params.currentBrief,
      checklist: [...params.currentChecklist],
      baselineUpdated: false,
      notice: 'Change request record not found.',
    };
  }

  const section: BriefSectionKey =
    target.targetBriefSection ??
    inferBriefSectionForScopeText(
      `${target.title} ${target.relatedScopeItem} ${target.description}`
    );

  const pseudoEntry: ScopeComparisonEntry = {
    id: target.id,
    kind: 'added',
    area: target.title,
    targetBriefSection: section,
    afterText: `${target.title}: ${target.description}`,
    potentialImpact: target.impactSummary,
    evidenceNote: target.relatedScopeItem,
    reviewState: 'proposed',
  };

  let nextBrief = params.currentBrief;
  let nextChecklist = [...params.currentChecklist];
  let baselineUpdated = false;
  let appliedToBaseline = Boolean(target.appliedToBaseline);
  let effectiveStage: ApprovalStage = params.approvalStage;
  let actionLabel = '';
  let notice = '';

  if (params.nextStatus === 'approved') {
    if (params.approvalStage === 'client_confirmed') {
      if (!target.appliedToBaseline) {
        const applied = applyScopeEntryToBaseline(nextBrief, nextChecklist, pseudoEntry);
        if (applied.applied) {
          nextBrief = applied.briefFields;
          nextChecklist = applied.checklist;
          baselineUpdated = true;
          appliedToBaseline = true;
        }
      }
      actionLabel = 'Approved with client confirmation — baseline updated';
      notice = `“${target.title}” confirmed by client and applied to ${section}.`;
    } else {
      effectiveStage = 'internal_recorded';
      if (target.appliedToBaseline) {
        const reverted = revertScopeEntryFromBaseline(nextBrief, nextChecklist, pseudoEntry);
        nextBrief = reverted.briefFields;
        nextChecklist = reverted.checklist;
        baselineUpdated = reverted.reverted;
        appliedToBaseline = false;
      }
      actionLabel = 'Internal approval recorded (awaiting client confirmation)';
      notice = `Internal decision recorded for “${target.title}”. Baseline awaits actual client confirmation.`;
    }
  } else {
    effectiveStage = 'approval_requested';
    if (target.appliedToBaseline) {
      const reverted = revertScopeEntryFromBaseline(nextBrief, nextChecklist, pseudoEntry);
      nextBrief = reverted.briefFields;
      nextChecklist = reverted.checklist;
      baselineUpdated = reverted.reverted;
      appliedToBaseline = false;
    }
    actionLabel =
      params.nextStatus === 'declined'
        ? 'Declined — excluded from baseline scope'
        : params.nextStatus === 'needs_discussion'
          ? 'Marked needs discussion'
          : 'Reopened as Proposed for revision';
    notice = `${actionLabel}: “${target.title}”.`;
  }

  const updatedRecords = params.records.map((rec) => {
    if (rec.id !== target.id) return rec;
    return {
      ...rec,
      status: params.nextStatus,
      approvalStage: effectiveStage,
      appliedToBaseline,
      updatedAt: now,
      history: [
        {
          id: createLocalId('ev'),
          timestamp: now,
          action: actionLabel,
          note: params.note,
        },
        ...rec.history,
      ],
    };
  });

  return {
    records: updatedRecords,
    briefFields: nextBrief,
    checklist: nextChecklist,
    baselineUpdated,
    notice,
  };
}