import type {
  AnalysisFinding,
  BriefSectionKey,
  DeliverablesChecklistItem,
  EditableBriefFields,
  FindingCategory,
} from '../types';

export const TBC_PLACEHOLDER = 'To be confirmed';

const CATEGORY_TO_BRIEF_SECTION: Partial<Record<FindingCategory, BriefSectionKey>> = {
  Deliverable: 'deliverables',
  Feature: 'features',
  Constraint: 'constraints',
  Timeline: 'timeline',
  Responsibility: 'responsibilities',
  'Definition of done': 'definitionOfDone',
};

/**
 * Pure confirmed-only project brief builder (PDF pp. 4, 9, 12).
 *
 * Rules:
 * - Only findings with `status === 'confirmed'` populate brief sections.
 * - `Ambiguity` and `Decision gap` findings NEVER populate confirmed scope fields.
 * - Any section without a confirmed finding strictly reads "To be confirmed".
 */
export function buildConfirmedOnlyBrief(
  findings: readonly AnalysisFinding[],
  options?: {
    confirmedOverview?: string;
    includeQuotes?: boolean;
  }
): EditableBriefFields {
  const buckets: Record<BriefSectionKey, string[]> = {
    overview: [],
    deliverables: [],
    features: [],
    constraints: [],
    timeline: [],
    responsibilities: [],
    definitionOfDone: [],
  };

  if (options?.confirmedOverview?.trim()) {
    buckets.overview.push(options.confirmedOverview.trim());
  }

  for (const finding of findings) {
    if (finding.status !== 'confirmed') continue;
    const section = CATEGORY_TO_BRIEF_SECTION[finding.category];
    if (!section) continue;

    const line =
      options?.includeQuotes && finding.evidenceQuote?.trim()
        ? `${finding.statement} (“${finding.evidenceQuote.trim()}”)`
        : finding.statement;
    buckets[section].push(line);
  }

  const formatBucket = (lines: string[]): string =>
    lines.length > 0 ? lines.join('\n') : TBC_PLACEHOLDER;

  return {
    overview: formatBucket(buckets.overview),
    deliverables: formatBucket(buckets.deliverables),
    features: formatBucket(buckets.features),
    constraints: formatBucket(buckets.constraints),
    timeline: formatBucket(buckets.timeline),
    responsibilities: formatBucket(buckets.responsibilities),
    definitionOfDone: formatBucket(buckets.definitionOfDone),
  };
}

/**
 * Pure deliverables checklist generator (PDF pp. 4, 12).
 *
 * - Derives generated items strictly from `status === 'confirmed'` findings
 *   of category `'Deliverable'` or `'Feature'`.
 * - Preserves existing `checked` state for matching `sourceFindingId`s.
 * - Preserves all `user_created` items unchanged.
 */
export function buildDeliverablesChecklist(
  findings: readonly AnalysisFinding[],
  existingItems: readonly DeliverablesChecklistItem[] = []
): DeliverablesChecklistItem[] {
  const previousCheckedByFindingId = new Map<string, boolean>();
  const userCreatedItems: DeliverablesChecklistItem[] = [];

  for (const item of existingItems) {
    if (item.origin === 'user_created') {
      userCreatedItems.push(item);
    } else if (item.sourceFindingId) {
      previousCheckedByFindingId.set(item.sourceFindingId, item.checked);
    }
  }

  const confirmedScopeItems: DeliverablesChecklistItem[] = findings
    .filter(
      (finding) =>
        finding.status === 'confirmed' &&
        (finding.category === 'Deliverable' || finding.category === 'Feature')
    )
    .map((finding) => ({
      id: `chk-${finding.id}`,
      label: finding.statement,
      checked: previousCheckedByFindingId.get(finding.id) ?? false,
      origin: 'confirmed_scope' as const,
      sourceFindingId: finding.id,
    }));

  return [...confirmedScopeItems, ...userCreatedItems];
}
