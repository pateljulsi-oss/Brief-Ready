import type {
  AnalysisFinding,
  BriefSectionKey,
  ClarificationQuestion,
  DeliverablesChecklistItem,
  EditableBriefFields,
  FindingCategory,
  TraceabilityCoverageStatus,
  TraceabilityOverride,
  TraceabilityRow,
  TraceabilitySummary,
} from '../types';
import { hasVerifiableEvidence, TBC_PLACEHOLDER } from './briefBuilder';

const VALID_BRIEF_SECTIONS = new Set<BriefSectionKey>([
  'overview',
  'deliverables',
  'features',
  'constraints',
  'timeline',
  'responsibilities',
  'definitionOfDone',
]);

const DEFAULT_SECTION_BY_CATEGORY: Record<
  FindingCategory,
  BriefSectionKey | 'unmapped'
> = {
  Deliverable: 'deliverables',
  Feature: 'features',
  Constraint: 'constraints',
  Timeline: 'timeline',
  Responsibility: 'responsibilities',
  'Definition of done': 'definitionOfDone',
  Ambiguity: 'unmapped',
  'Decision gap': 'unmapped',
};

const TRACEABILITY_STOPWORDS = new Set([
  'confirmed', 'scope', 'items', 'client', 'reply', 'project', 'page', 'pages',
  'should', 'need', 'needs', 'with', 'from', 'that', 'this', 'have', 'will',
  'able', 'without', 'must', 'their', 'both', 'core', 'only',
]);

export function validateTraceabilityOverride(
  candidate: TraceabilityOverride,
  findings: readonly AnalysisFinding[],
  checklist: readonly DeliverablesChecklistItem[],
  clarifications: readonly ClarificationQuestion[] = []
): { valid: true } | { valid: false; reason: string } {
  const finding = findings.find((f) => f.id === candidate.findingId);
  if (!finding) {
    return { valid: false, reason: 'Referenced requirement finding does not exist.' };
  }

  if (
    candidate.briefSection !== 'unmapped' &&
    !VALID_BRIEF_SECTIONS.has(candidate.briefSection)
  ) {
    return { valid: false, reason: 'Invalid target brief section.' };
  }

  if (candidate.deliverableId) {
    const deliverableExists = checklist.some(
      (item) => item.id === candidate.deliverableId
    );
    if (!deliverableExists) {
      return {
        valid: false,
        reason: 'Selected deliverable checklist item does not exist.',
      };
    }
  }

  if (candidate.clarificationId) {
    const clarificationExists = clarifications.some(
      (q) => q.id === candidate.clarificationId
    );
    if (!clarificationExists) {
      return {
        valid: false,
        reason: 'Selected clarification question does not exist.',
      };
    }
  }

  return { valid: true };
}

/**
 * Checks whether the brief section text genuinely reflects this requirement.
 * Mapping existence (override) NEVER inflates or bypasses content verification.
 */
function briefTextReflectsFinding(
  briefContent: string,
  finding: AnalysisFinding
): boolean {
  const trimmed = briefContent.trim();
  if (!trimmed || trimmed === TBC_PLACEHOLDER) {
    return false;
  }

  const lowerContent = trimmed.toLowerCase();
  const lowerStatement = finding.statement.trim().toLowerCase();
  if (lowerStatement.length >= 4 && lowerContent.includes(lowerStatement)) {
    return true;
  }

  if (
    finding.clientReplyEvidence?.quote &&
    lowerContent.includes(finding.clientReplyEvidence.quote.trim().toLowerCase())
  ) {
    return true;
  }

  if (
    finding.evidenceQuote &&
    finding.evidenceQuote.trim().length >= 8 &&
    lowerContent.includes(finding.evidenceQuote.trim().toLowerCase())
  ) {
    return true;
  }

  const rawTokens: string[] = finding.statement.toLowerCase().match(/[a-z0-9]{4,}/g) ?? [];
  const tokens = rawTokens.filter((tok) => !TRACEABILITY_STOPWORDS.has(tok));
  if (tokens.length === 0) {
    return false;
  }

  const matchingTokens = tokens.filter((tok) => lowerContent.includes(tok));
  const requiredMatches = Math.min(2, tokens.length);
  return (
    matchingTokens.length >= requiredMatches &&
    matchingTokens.length / tokens.length >= 0.5
  );
}

export function buildTraceabilityMatrix(params: {
  findings: readonly AnalysisFinding[];
  briefFields: EditableBriefFields;
  checklist: readonly DeliverablesChecklistItem[];
  clarifications?: readonly ClarificationQuestion[];
  overrides?: readonly TraceabilityOverride[];
}): {
  rows: TraceabilityRow[];
  summary: TraceabilitySummary;
} {
  const clarifications = params.clarifications ?? [];
  const overrideByFindingId = new Map<string, TraceabilityOverride>();
  for (const ov of params.overrides ?? []) {
    overrideByFindingId.set(ov.findingId, ov);
  }

  const rows: TraceabilityRow[] = [];
  const gaps: string[] = [];

  for (const finding of params.findings) {
    const ov = overrideByFindingId.get(finding.id);
    const defaultSection = DEFAULT_SECTION_BY_CATEGORY[finding.category] ?? 'unmapped';
    const mappedBriefSection: BriefSectionKey | 'unmapped' =
      ov && (ov.briefSection === 'unmapped' || VALID_BRIEF_SECTIONS.has(ov.briefSection))
        ? ov.briefSection
        : defaultSection;

    const mappedBriefContent =
      mappedBriefSection === 'unmapped'
        ? TBC_PLACEHOLDER
        : params.briefFields[mappedBriefSection]?.trim() || TBC_PLACEHOLDER;

    const isVerified = hasVerifiableEvidence(finding);
    const isConfirmed = finding.status === 'confirmed' && isVerified;

    // Content verification NEVER uses override existence to fake coverage
    const briefSectionCovered =
      isConfirmed &&
      mappedBriefSection !== 'unmapped' &&
      briefTextReflectsFinding(mappedBriefContent, finding);

    const matchedDeliverable =
      (ov?.deliverableId
        ? params.checklist.find((item) => item.id === ov.deliverableId)
        : undefined) ??
      params.checklist.find((item) => item.sourceFindingId === finding.id) ??
      null;

    const requiresDeliverableMapping =
      finding.category === 'Deliverable' ||
      finding.category === 'Feature' ||
      Boolean(ov?.deliverableId);

    const deliverableCovered = Boolean(matchedDeliverable) && isConfirmed;

    // Link clarification ONLY when explicitly overridden or genuinely linked via relatedFindingId
    const matchedClarification =
      (ov?.clarificationId
        ? clarifications.find((q) => q.id === ov.clarificationId)
        : undefined) ??
      clarifications.find((q) => q.relatedFindingId === finding.id) ??
      null;

    const requiresClarification =
      finding.status === 'unclear' ||
      finding.status === 'missing' ||
      finding.evidenceSource === 'client_reply' ||
      Boolean(matchedClarification);

    const clarificationStatus = matchedClarification?.resolutionStatus ?? null;
    const clarificationCovered =
      !requiresClarification ||
      (Boolean(matchedClarification) &&
        clarificationStatus === 'decision_confirmed' &&
        isConfirmed);

    let coverageStatus: TraceabilityCoverageStatus;
    let gapReason: string | null = null;

    if (!isConfirmed) {
      if (matchedClarification) {
        if (finding.status === 'unclear' || Boolean(finding.evidenceQuote?.trim())) {
          coverageStatus = 'partial';
          gapReason = `Clarification “${matchedClarification.topic}” is ${matchedClarification.resolutionStatus.replace(/_/g, ' ')}; excluded from confirmed brief until client confirms.`;
        } else {
          coverageStatus = 'missing_mapping';
          gapReason = `Missing requirement linked to open clarification (${matchedClarification.resolutionStatus.replace(/_/g, ' ')}); no confirmed brief or deliverable coverage yet.`;
        }
      } else if (finding.status === 'unclear' && Boolean(finding.evidenceQuote?.trim())) {
        coverageStatus = 'partial';
        gapReason =
          'Source wording exists, but requirement is Unclear with no linked clarification question.';
      } else {
        coverageStatus = 'missing_mapping';
        gapReason =
          finding.status === 'missing'
            ? 'Missing client decision — no source quotation, brief section, deliverable, or clarification link exists.'
            : 'Requirement is unverified or unresolved; cannot count as covered scope.';
      }
    } else if (mappedBriefSection === 'unmapped') {
      coverageStatus = deliverableCovered ? 'partial' : 'missing_mapping';
      gapReason =
        'Confirmed requirement is not mapped to any brief section yet. Select a target brief section.';
    } else if (!briefSectionCovered && (!requiresDeliverableMapping || !deliverableCovered)) {
      coverageStatus = 'missing_mapping';
      gapReason = ov
        ? `Mapped to ${mappedBriefSection}, but the brief text in ${mappedBriefSection} does not reflect this requirement.`
        : `Target brief section (${mappedBriefSection}) is still “To be confirmed” or does not include this requirement.`;
    } else if (!briefSectionCovered) {
      coverageStatus = 'partial';
      gapReason = `Deliverable exists, but the brief text in ${mappedBriefSection} does not reflect this requirement.`;
    } else if (requiresDeliverableMapping && !deliverableCovered) {
      coverageStatus = 'partial';
      gapReason =
        'Mapped and reflected in the project brief, but missing from the Deliverables Checklist.';
    } else if (requiresClarification && !clarificationCovered) {
      coverageStatus = 'partial';
      gapReason = matchedClarification
        ? `Linked clarification is still ${matchedClarification.resolutionStatus.replace(/_/g, ' ')}.`
        : 'Confirmed item lacks a matching confirmed clarification record.';
    } else {
      coverageStatus = 'covered';
    }

    if (gapReason) {
      gaps.push(`${finding.category}: ${finding.statement} — ${gapReason}`);
    }

    rows.push({
      findingId: finding.id,
      category: finding.category,
      requirementStatement: finding.statement,
      requirementStatus: finding.status,
      evidenceQuote: finding.evidenceQuote,
      evidenceOffset: finding.evidenceOffset,
      clientReplyQuote: finding.clientReplyEvidence?.quote,
      mappedBriefSection,
      mappedBriefContent,
      briefSectionCovered,
      mappedDeliverableId: matchedDeliverable?.id ?? null,
      mappedDeliverableLabel: matchedDeliverable?.label ?? null,
      requiresDeliverableMapping,
      deliverableCovered,
      mappedClarificationId: matchedClarification?.id ?? null,
      mappedClarificationQuestion: matchedClarification?.question ?? null,
      clarificationStatus,
      requiresClarification,
      clarificationCovered,
      coverageStatus,
      gapReason,
      isOverridden: Boolean(ov),
    });
  }

  const totalRequirements = rows.length;
  const coveredCount = rows.filter((r) => r.coverageStatus === 'covered').length;
  const partialCount = rows.filter((r) => r.coverageStatus === 'partial').length;
  const missingMappingCount = rows.filter(
    (r) => r.coverageStatus === 'missing_mapping'
  ).length;
  const clarificationsLinkedCount = rows.filter(
    (r) => r.mappedClarificationId !== null
  ).length;
  const unresolvedClarificationsCount = rows.filter(
    (r) => r.requiresClarification && !r.clarificationCovered
  ).length;

  const coveragePercentage =
    totalRequirements > 0
      ? Math.round((coveredCount / totalRequirements) * 1000) / 10
      : null;

  return {
    rows,
    summary: {
      totalRequirements,
      coveredCount,
      partialCount,
      missingMappingCount,
      clarificationsLinkedCount,
      unresolvedClarificationsCount,
      coveragePercentage,
      gapCount: gaps.length,
      gaps,
    },
  };
}