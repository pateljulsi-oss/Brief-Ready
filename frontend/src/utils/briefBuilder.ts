import type {
  AnalysisFinding,
  BriefSectionKey,
  ClarificationQuestion,
  DeliverablesChecklistItem,
  EditableBriefFields,
  FindingCategory,
  RequirementStatus,
} from '../types';

export const TBC_PLACEHOLDER = 'To be confirmed';

const BRIEF_SECTION_KEYS: readonly BriefSectionKey[] = [
  'overview',
  'deliverables',
  'features',
  'constraints',
  'timeline',
  'responsibilities',
  'definitionOfDone',
];

const CATEGORY_TO_BRIEF_SECTION: Partial<Record<FindingCategory, BriefSectionKey>> = {
  Deliverable: 'deliverables',
  Feature: 'features',
  Constraint: 'constraints',
  Timeline: 'timeline',
  Responsibility: 'responsibilities',
  'Definition of done': 'definitionOfDone',
};

export function hasOriginalRequestEvidence(finding: AnalysisFinding): boolean {
  if (finding.sourceKind === 'local_heuristic') {
    return false;
  }
  if (!finding.evidenceQuote || !finding.evidenceQuote.trim()) {
    return false;
  }
  if (!finding.evidenceOffset) {
    return false;
  }
  return (
    Number.isInteger(finding.evidenceOffset.start) &&
    Number.isInteger(finding.evidenceOffset.end) &&
    finding.evidenceOffset.start >= 0 &&
    finding.evidenceOffset.end > finding.evidenceOffset.start &&
    finding.evidenceOffset.quote.trim().length > 0
  );
}

export function hasVerifiedClientReplyEvidence(finding: AnalysisFinding): boolean {
  if (finding.decisionAuthority !== 'client_confirmed') {
    return false;
  }
  const ev = finding.clientReplyEvidence;
  if (!ev) return false;
  if (!ev.replyText.trim() || !ev.quote.trim()) return false;
  return (
    Number.isInteger(ev.start) &&
    Number.isInteger(ev.end) &&
    ev.start >= 0 &&
    ev.end > ev.start &&
    ev.replyText.slice(ev.start, ev.end) === ev.quote
  );
}

/**
 * Returns true ONLY when a finding has either:
 * 1) Non-heuristic verbatim original request evidence, OR
 * 2) Client-confirmed verbatim evidence verified against the client reply.
 */
export function hasVerifiableEvidence(finding: AnalysisFinding): boolean {
  return (
    hasOriginalRequestEvidence(finding) ||
    hasVerifiedClientReplyEvidence(finding)
  );
}

export function applyFindingStatusChange(
  findings: readonly AnalysisFinding[],
  findingId: string,
  nextStatus: RequirementStatus
): {
  updatedFindings: AnalysisFinding[];
  rejectedReason: string | null;
} {
  const target = findings.find((item) => item.id === findingId);
  if (!target) {
    return {
      updatedFindings: [...findings],
      rejectedReason: 'Could not find the selected requirement.',
    };
  }

  if (nextStatus === 'confirmed' && !hasVerifiableEvidence(target)) {
    return {
      updatedFindings: [...findings],
      rejectedReason:
        'Cannot confirm a requirement without verified verbatim source evidence. Obtain and verify a client response first.',
    };
  }

  const updatedFindings = findings.map((item) =>
    item.id === findingId ? { ...item, status: nextStatus } : item
  );

  return { updatedFindings, rejectedReason: null };
}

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

  for (const finding of findings) {
    if (finding.status !== 'confirmed' || !hasVerifiableEvidence(finding)) {
      continue;
    }
    const section = CATEGORY_TO_BRIEF_SECTION[finding.category];
    if (!section) continue;

    let line = finding.statement;
    if (options?.includeQuotes) {
      if (finding.evidenceSource === 'client_reply' && finding.clientReplyEvidence) {
        line = `${finding.statement} [Client reply: “${finding.clientReplyEvidence.quote}”]`;
      } else if (finding.evidenceQuote?.trim()) {
        line = `${finding.statement} (“${finding.evidenceQuote.trim()}”)`;
      }
    }
    buckets[section].push(line);
  }

  if (options?.confirmedOverview?.trim()) {
    buckets.overview.push(options.confirmedOverview.trim());
  } else if (buckets.deliverables.length > 0 || buckets.features.length > 0) {
    const summaryParts = [
      ...buckets.deliverables.slice(0, 2),
      ...buckets.features.slice(0, 1),
    ].map((part) => part.split(' (“')[0].split(' [Client reply:')[0]);
    buckets.overview.push(`Confirmed scope items: ${summaryParts.join('; ')}`);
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

export function reconcileBriefWithFindings(params: {
  previousFindings: readonly AnalysisFinding[];
  nextFindings: readonly AnalysisFinding[];
  currentBrief: EditableBriefFields;
  includeQuotes?: boolean;
}): EditableBriefFields {
  const previousAuto = buildConfirmedOnlyBrief(params.previousFindings, {
    includeQuotes: params.includeQuotes,
  });
  const nextAuto = buildConfirmedOnlyBrief(params.nextFindings, {
    includeQuotes: params.includeQuotes,
  });

  const reconciled = { ...params.currentBrief };

  for (const key of BRIEF_SECTION_KEYS) {
    if (nextAuto[key] === TBC_PLACEHOLDER) {
      reconciled[key] = TBC_PLACEHOLDER;
      continue;
    }

    const userEditedSection = params.currentBrief[key] !== previousAuto[key];
    const autoSectionUnchanged = previousAuto[key] === nextAuto[key];

    if (userEditedSection && autoSectionUnchanged) {
      reconciled[key] = params.currentBrief[key];
    } else {
      reconciled[key] = nextAuto[key];
    }
  }

  return reconciled;
}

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
        hasVerifiableEvidence(finding) &&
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

export function syncClarificationsWithFindings(
  findings: readonly AnalysisFinding[],
  existingQuestions: readonly ClarificationQuestion[]
): ClarificationQuestion[] {
  const findingsById = new Map(findings.map((f) => [f.id, f]));
  const keptQuestions: ClarificationQuestion[] = [];
  const coveredFindingIds = new Set<string>();

  for (const q of existingQuestions) {
    if (!q.relatedFindingId) {
      keptQuestions.push(q);
      continue;
    }
    const linked = findingsById.get(q.relatedFindingId);
    if (!linked) {
      keptQuestions.push(q);
      continue;
    }
    if (linked.status === 'confirmed' && q.resolutionStatus !== 'decision_confirmed') {
      continue;
    }
    coveredFindingIds.add(linked.id);
    keptQuestions.push(q);
  }

  for (const finding of findings) {
    if (
      (finding.status === 'unclear' || finding.status === 'missing') &&
      !coveredFindingIds.has(finding.id)
    ) {
      keptQuestions.push({
        id: `cl-${finding.id}`,
        topic: finding.category,
        question:
          finding.relatedQuestion?.trim() ||
          `Please clarify ${finding.category.toLowerCase()}: ${finding.statement}`,
        reason: finding.explanation,
        relatedFindingId: finding.id,
        relatedQuote: finding.evidenceQuote,
        priority: finding.status === 'missing' ? 'High' : 'Medium',
        resolutionStatus: 'awaiting_answer',
        humanReviewed: false,
        resolutionHistory: [],
      });
    }
  }

  return keptQuestions;
}