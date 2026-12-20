import type {
  AnalysisFinding,
  ClarificationQuestion,
  FindingCategory,
  VagueTermFinding,
} from '../types';

export const DEFAULT_QUESTION_CAP = 8;

/**
 * Deterministic blocker weight: does work stop or fork without this answer?
 * Scope (Deliverable/Feature), Timeline, Responsibility, and Definition of done weigh highest.
 */
const CATEGORY_BLOCKER_WEIGHT: Record<FindingCategory, number> = {
  Deliverable: 5,
  Feature: 4,
  Timeline: 5,
  Responsibility: 4,
  'Definition of done': 4,
  Constraint: 3,
  'Decision gap': 3,
  Ambiguity: 2,
};

/**
 * Effort/cost impact weight per category.
 */
const CATEGORY_IMPACT_WEIGHT: Record<FindingCategory, number> = {
  Deliverable: 4,
  Feature: 4,
  Constraint: 4,
  Timeline: 3,
  'Decision gap': 3,
  Ambiguity: 3,
  Responsibility: 2,
  'Definition of done': 2,
};

export interface RankedClarificationItem {
  findingId: string;
  category: FindingCategory;
  status: 'unclear' | 'missing';
  question: string;
  reason: string;
  evidenceQuote?: string;
  score: number;
  priority: 'High' | 'Medium' | 'Low';
  scoreReasons: string[];
}

export interface RankFindingsResult {
  items: RankedClarificationItem[];
  totalEligible: number;
  hasMore: boolean;
}

function overlapsVagueTerm(
  finding: AnalysisFinding,
  vagueTerms: readonly VagueTermFinding[]
): boolean {
  if (vagueTerms.length === 0) return false;
  if (!finding.evidenceOffset) return false;
  const { start, end } = finding.evidenceOffset;
  return vagueTerms.some((term) => term.start < end && term.end > start);
}

/**
 * Deterministic clarification scoring rule (PDF p. 9):
 *   score = blocker weight + effort/cost impact weight + missing status boost + vagueness flag
 */
export function scoreFindingForClarification(
  finding: AnalysisFinding,
  hasVagueOverlap = false
): {
  score: number;
  priority: 'High' | 'Medium' | 'Low';
  scoreReasons: string[];
} {
  const blocker = CATEGORY_BLOCKER_WEIGHT[finding.category] ?? 2;
  const impact = CATEGORY_IMPACT_WEIGHT[finding.category] ?? 2;
  const missingBoost = finding.status === 'missing' ? 2 : 0;
  const vaguenessFlag =
    hasVagueOverlap || finding.category === 'Ambiguity' ? 2 : 0;

  const score = blocker + impact + missingBoost + vaguenessFlag;
  const scoreReasons: string[] = [
    `blocker:${blocker}`,
    `impact:${impact}`,
  ];
  if (missingBoost > 0) scoreReasons.push(`missing:+${missingBoost}`);
  if (vaguenessFlag > 0) scoreReasons.push(`vague:+${vaguenessFlag}`);

  const priority: 'High' | 'Medium' | 'Low' =
    score >= 9 ? 'High' : score >= 7 ? 'Medium' : 'Low';

  return { score, priority, scoreReasons };
}

/**
 * Ranks Missing and Unclear findings deterministically for client clarification.
 * Confirmed findings are always excluded.
 * Default cap is 8 items (PDF p. 9) unless `limit: null` / `showAll: true` is passed.
 */
export function rankClarificationFindings(
  findings: readonly AnalysisFinding[],
  options?: {
    limit?: number | null;
    vagueTerms?: readonly VagueTermFinding[];
  }
): RankFindingsResult {
  const vagueTerms = options?.vagueTerms ?? [];
  const cap = options?.limit === undefined ? DEFAULT_QUESTION_CAP : options.limit;

  const eligible: RankedClarificationItem[] = findings
    .filter(
      (finding): finding is AnalysisFinding & { status: 'unclear' | 'missing' } =>
        finding.status === 'unclear' || finding.status === 'missing'
    )
    .map((finding) => {
      const hasVague = overlapsVagueTerm(finding, vagueTerms);
      const scored = scoreFindingForClarification(finding, hasVague);
      return {
        findingId: finding.id,
        category: finding.category,
        status: finding.status,
        question:
          finding.relatedQuestion?.trim() ||
          `Please clarify ${finding.category.toLowerCase()}: ${finding.statement}`,
        reason: finding.explanation,
        evidenceQuote: finding.evidenceQuote,
        score: scored.score,
        priority: scored.priority,
        scoreReasons: scored.scoreReasons,
      };
    });

  eligible.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.status !== b.status) return a.status === 'missing' ? -1 : 1;
    if (a.category !== b.category) return a.category.localeCompare(b.category);
    return a.findingId.localeCompare(b.findingId);
  });

  const totalEligible = eligible.length;
  const items = cap === null ? eligible : eligible.slice(0, Math.max(cap, 0));

  return {
    items,
    totalEligible,
    hasMore: totalEligible > items.length,
  };
}

const PRIORITY_RANK: Record<'High' | 'Medium' | 'Low', number> = {
  High: 3,
  Medium: 2,
  Low: 1,
};

const RESOLUTION_RANK: Record<'unresolved' | 'follow_up' | 'resolved', number> = {
  unresolved: 3,
  follow_up: 2,
  resolved: 1,
};

/**
 * Non-destructively sorts existing ClarificationQuestion lists:
 * open items before resolved, then High -> Medium -> Low priority.
 */
export function rankExistingQuestions(
  questions: readonly ClarificationQuestion[]
): ClarificationQuestion[] {
  return [...questions].sort((a, b) => {
    const resDiff =
      RESOLUTION_RANK[b.resolutionStatus] - RESOLUTION_RANK[a.resolutionStatus];
    if (resDiff !== 0) return resDiff;
    return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
  });
}
