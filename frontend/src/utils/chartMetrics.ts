import type {
  AnalysisFinding,
  FindingCategory,
  RequirementStatus,
  VerificationTrustSummary,
} from '../types';

export const STATUS_CHART_COLORS: Record<RequirementStatus, string> = {
  confirmed: '#516445', // Deep Olive
  unclear: '#8F4F00', // Copper Amber
  missing: '#BA1A1A', // Archival Crimson
};

export const STATUS_CHART_LABELS: Record<RequirementStatus, string> = {
  confirmed: 'Confirmed',
  unclear: 'Unclear',
  missing: 'Missing',
};

export const STATUS_CHART_DESCRIPTIONS: Record<RequirementStatus, string> = {
  confirmed: 'Explicitly stated requirements supported by the source text.',
  unclear: 'Mentioned loosely or conditionally; needs client clarification.',
  missing: 'Key project decisions not stated in the request.',
};

export const STATUS_ORDER: readonly RequirementStatus[] = [
  'confirmed',
  'unclear',
  'missing',
];

export const FINDING_CATEGORY_ORDER: readonly FindingCategory[] = [
  'Deliverable',
  'Feature',
  'Constraint',
  'Timeline',
  'Responsibility',
  'Definition of done',
  'Ambiguity',
  'Decision gap',
];

export const FINDING_CATEGORY_LABELS: Record<FindingCategory, string> = {
  Deliverable: 'Deliverables',
  Feature: 'Features',
  Constraint: 'Constraints',
  Timeline: 'Timeline',
  Responsibility: 'Responsibilities',
  'Definition of done': 'Definition of Done',
  Ambiguity: 'Ambiguity',
  'Decision gap': 'Decision Gaps',
};

export type ChartDataSourceKind =
  | 'none'
  | 'demo_fixture'
  | 'verified_backend'
  | 'local_heuristic'
  | 'mixed';

export interface ChartDataSourceInfo {
  kind: ChartDataSourceKind;
  label: string;
  detail: string;
}

export interface ScopeStatusDatum {
  status: RequirementStatus;
  label: string;
  count: number;
  percentage: number;
  color: string;
  description: string;
}

export interface ScopeClarityMetrics {
  total: number;
  confirmed: number;
  unclear: number;
  missing: number;
  items: ScopeStatusDatum[];
}

export interface CategoryDistributionDatum {
  category: FindingCategory;
  label: string;
  count: number;
  percentage: number;
}

export interface CategoryDistributionMetrics {
  total: number;
  maxCount: number;
  coveredCategories: number;
  emptyCategories: number;
  items: CategoryDistributionDatum[];
}

export interface ScopeReadinessMetrics {
  total: number;
  confirmed: number;
  unclear: number;
  missing: number;
  unresolved: number;
  /**
   * Requirement-clarity indicator formula:
   *   (Confirmed findings / Total findings) * 100
   * Returns null when total === 0 so no misleading 0% is fabricated.
   * Never represents client approval or project completion.
   */
  readinessPercentage: number | null;
  segments: ScopeStatusDatum[];
}

/**
 * Formats a percentage cleanly: shows integer when whole (e.g. "50%"),
 * otherwise one decimal place (e.g. "33.3%").
 */
export function formatChartPercentage(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0%';
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}

/**
 * Determines an honest source classification for chart labelling.
 * Never labels local heuristic or demo data as backend-verified.
 */
export function getChartDataSourceInfo(
  findings: readonly AnalysisFinding[],
  options?: {
    isDemoFixture?: boolean;
    trustSummary?: VerificationTrustSummary | null;
  }
): ChartDataSourceInfo {
  const isDemoFlag = Boolean(options?.isDemoFixture);
  const hasVerifiedTrust = options?.trustSummary?.source === 'verified_backend';

  if (findings.length === 0) {
    if (hasVerifiedTrust) {
      return {
        kind: 'verified_backend',
        label: 'Backend Verified',
        detail: 'Verified backend run returned zero structured findings.',
      };
    }
    if (isDemoFlag) {
      return {
        kind: 'demo_fixture',
        label: 'Illustrative Demo Data',
        detail: 'No findings present in the active demo fixture.',
      };
    }
    return {
      kind: 'none',
      label: 'Awaiting Backend Analysis',
      detail: 'No structured requirement findings are attached yet.',
    };
  }

  const kinds = new Set(findings.map((finding) => finding.sourceKind));
  if (isDemoFlag && kinds.size === 1 && kinds.has('demo_fixture')) {
    return {
      kind: 'demo_fixture',
      label: 'Illustrative Demo Data',
      detail:
        'Calculated from static demo fixture findings with verbatim offsets. Not live AI or Python verification.',
    };
  }

  if (kinds.size === 1 && kinds.has('verified_backend')) {
    return {
      kind: 'verified_backend',
      label: 'Backend Verified',
      detail: hasVerifiedTrust
        ? 'Calculated from backend-verified findings with quotation checks.'
        : 'Calculated from findings marked verified by the backend.',
    };
  }

  if (kinds.size === 1 && kinds.has('demo_fixture')) {
    return {
      kind: 'demo_fixture',
      label: 'Illustrative Demo Data',
      detail:
        'Calculated from static demo fixture findings. Not live AI or Python verification.',
    };
  }

  if (kinds.size === 1 && kinds.has('local_heuristic')) {
    return {
      kind: 'local_heuristic',
      label: 'Local Client-Side Check',
      detail:
        'Calculated from browser heuristic checks only. Not backend-verified.',
    };
  }

  return {
    kind: 'mixed',
    label: 'Mixed Data Sources',
    detail:
      'Findings combine multiple source kinds; check individual finding labels before quoting.',
  };
}

/**
 * Counts each finding once by its current status (confirmed / unclear / missing).
 */
export function computeScopeClarityMetrics(
  findings: readonly AnalysisFinding[]
): ScopeClarityMetrics {
  const counts: Record<RequirementStatus, number> = {
    confirmed: 0,
    unclear: 0,
    missing: 0,
  };

  for (const finding of findings) {
    if (
      finding.status === 'confirmed' ||
      finding.status === 'unclear' ||
      finding.status === 'missing'
    ) {
      counts[finding.status] += 1;
    }
  }

  const total = counts.confirmed + counts.unclear + counts.missing;

  const items: ScopeStatusDatum[] = STATUS_ORDER.map((status) => ({
    status,
    label: STATUS_CHART_LABELS[status],
    count: counts[status],
    percentage: total > 0 ? (counts[status] / total) * 100 : 0,
    color: STATUS_CHART_COLORS[status],
    description: STATUS_CHART_DESCRIPTIONS[status],
  }));

  return {
    total,
    confirmed: counts.confirmed,
    unclear: counts.unclear,
    missing: counts.missing,
    items,
  };
}

/**
 * Counts each finding exactly once across the 8 canonical FindingCategory values.
 * Zero-count categories are preserved in consistent order.
 */
export function computeCategoryDistribution(
  findings: readonly AnalysisFinding[]
): CategoryDistributionMetrics {
  const counts = new Map<FindingCategory, number>();
  for (const category of FINDING_CATEGORY_ORDER) {
    counts.set(category, 0);
  }

  for (const finding of findings) {
    if (counts.has(finding.category)) {
      counts.set(finding.category, (counts.get(finding.category) ?? 0) + 1);
    }
  }

  let total = 0;
  let maxCount = 0;
  let coveredCategories = 0;

  for (const category of FINDING_CATEGORY_ORDER) {
    const count = counts.get(category) ?? 0;
    total += count;
    if (count > maxCount) maxCount = count;
    if (count > 0) coveredCategories += 1;
  }

  const items: CategoryDistributionDatum[] = FINDING_CATEGORY_ORDER.map(
    (category) => {
      const count = counts.get(category) ?? 0;
      return {
        category,
        label: FINDING_CATEGORY_LABELS[category],
        count,
        percentage: total > 0 ? (count / total) * 100 : 0,
      };
    }
  );

  return {
    total,
    maxCount,
    coveredCategories,
    emptyCategories: FINDING_CATEGORY_ORDER.length - coveredCategories,
    items,
  };
}

/**
 * Computes requirement-clarity readiness metrics using the documented formula:
 *   readinessPercentage = (Confirmed findings / Total findings) * 100
 *
 * Returns null readinessPercentage when total === 0.
 * Never represents client approval or project completion.
 */
export function computeScopeReadinessMetrics(
  findings: readonly AnalysisFinding[]
): ScopeReadinessMetrics {
  const clarity = computeScopeClarityMetrics(findings);
  const unresolved = clarity.unclear + clarity.missing;
  const readinessPercentage =
    clarity.total > 0 ? (clarity.confirmed / clarity.total) * 100 : null;

  return {
    total: clarity.total,
    confirmed: clarity.confirmed,
    unclear: clarity.unclear,
    missing: clarity.missing,
    unresolved,
    readinessPercentage,
    segments: clarity.items,
  };
}