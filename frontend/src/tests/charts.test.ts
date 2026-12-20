import assert from 'node:assert/strict';
import { buildDemoBakeryFindings } from '../data/demoFixtures.ts';
import type { AnalysisFinding, VerificationTrustSummary } from '../types/index.ts';
import {
  computeCategoryDistribution,
  computeScopeClarityMetrics,
  computeScopeReadinessMetrics,
  FINDING_CATEGORY_ORDER,
  formatChartPercentage,
  getChartDataSourceInfo,
} from '../utils/chartMetrics.ts';

function makeFinding(
  overrides: Partial<AnalysisFinding> & Pick<AnalysisFinding, 'id' | 'category' | 'status'>
): AnalysisFinding {
  return {
    statement: `Statement for ${overrides.id}`,
    originalStatus: overrides.status,
    explanation: 'Test finding',
    sourceKind: 'verified_backend',
    ...overrides,
  };
}

function runChartMetricTests() {
  // 1. Scope clarity counts and percentages on demo fixture (3 confirmed, 3 unclear, 3 missing)
  const demoFindings = buildDemoBakeryFindings();
  const demoClarity = computeScopeClarityMetrics(demoFindings);
  assert.equal(demoClarity.total, 9);
  assert.equal(demoClarity.confirmed, 3);
  assert.equal(demoClarity.unclear, 3);
  assert.equal(demoClarity.missing, 3);
  assert.equal(formatChartPercentage(demoClarity.items[0].percentage), '33.3%');
  assert.equal(formatChartPercentage(50), '50%');
  assert.equal(formatChartPercentage(0), '0%');

  // 2. Scope clarity empty input returns zeros and no NaN
  const emptyClarity = computeScopeClarityMetrics([]);
  assert.equal(emptyClarity.total, 0);
  assert.equal(emptyClarity.confirmed, 0);
  assert.equal(emptyClarity.unclear, 0);
  assert.equal(emptyClarity.missing, 0);
  assert.ok(emptyClarity.items.every((item) => item.count === 0 && item.percentage === 0));

  // 3. Status edits immediately recalculate clarity counts
  const updatedDemo = demoFindings.map((item, index) =>
    index === 3 ? { ...item, status: 'confirmed' as const } : item
  );
  const updatedClarity = computeScopeClarityMetrics(updatedDemo);
  assert.equal(updatedClarity.confirmed, 4);
  assert.equal(updatedClarity.unclear, 2);
  assert.equal(updatedClarity.missing, 3);
  assert.equal(updatedClarity.total, 9);

  // 4. Requirement distribution counts each finding once and preserves zero categories
  const demoDistribution = computeCategoryDistribution(demoFindings);
  assert.equal(demoDistribution.items.length, FINDING_CATEGORY_ORDER.length);
  const summedCategoryCounts = demoDistribution.items.reduce(
    (sum, item) => sum + item.count,
    0
  );
  assert.equal(summedCategoryCounts, demoFindings.length);
  assert.equal(
    demoDistribution.items.find((i) => i.category === 'Decision gap')?.count,
    0
  );
  assert.equal(demoDistribution.coveredCategories, 7);
  assert.equal(demoDistribution.emptyCategories, 1);
  assert.equal(demoDistribution.maxCount, 2); // Feature & Ambiguity each have 2

  // 5. Scope readiness formula: Confirmed / Total * 100 (null when empty)
  const emptyReadiness = computeScopeReadinessMetrics([]);
  assert.equal(emptyReadiness.total, 0);
  assert.equal(emptyReadiness.readinessPercentage, null);

  const demoReadiness = computeScopeReadinessMetrics(demoFindings);
  assert.equal(demoReadiness.total, 9);
  assert.equal(demoReadiness.confirmed, 3);
  assert.equal(demoReadiness.unresolved, 6);
  assert.equal(formatChartPercentage(demoReadiness.readinessPercentage!), '33.3%');

  const multiSessionFindings = [
    makeFinding({ id: 'a1', category: 'Deliverable', status: 'confirmed' }),
    makeFinding({ id: 'a2', category: 'Feature', status: 'confirmed' }),
    makeFinding({ id: 'b1', category: 'Timeline', status: 'missing' }),
    makeFinding({ id: 'b2', category: 'Constraint', status: 'unclear' }),
  ];
  const multiReadiness = computeScopeReadinessMetrics(multiSessionFindings);
  assert.equal(multiReadiness.total, 4);
  assert.equal(multiReadiness.confirmed, 2);
  assert.equal(multiReadiness.unresolved, 2);
  assert.equal(multiReadiness.readinessPercentage, 50);

  // 6. Data source labelling strictly distinguishes demo, local heuristic, verified, and mixed
  assert.equal(
    getChartDataSourceInfo(demoFindings, { isDemoFixture: true }).label,
    'Illustrative Demo Data'
  );
  assert.equal(
    getChartDataSourceInfo([], { isDemoFixture: false, trustSummary: null }).kind,
    'none'
  );
  const trustSummary: VerificationTrustSummary = {
    source: 'verified_backend',
    verifiedCount: 4,
    downgradedCount: 0,
    droppedCount: 0,
    requiresReviewCount: 0,
  };
  assert.equal(
    getChartDataSourceInfo(multiSessionFindings, { trustSummary }).label,
    'Backend Verified'
  );
  assert.equal(
    getChartDataSourceInfo([
      makeFinding({ id: 'h1', category: 'Ambiguity', status: 'unclear', sourceKind: 'local_heuristic' }),
    ]).label,
    'Local Client-Side Check'
  );
  assert.equal(
    getChartDataSourceInfo([
      makeFinding({ id: 'm1', category: 'Feature', status: 'confirmed', sourceKind: 'verified_backend' }),
      makeFinding({ id: 'm2', category: 'Ambiguity', status: 'unclear', sourceKind: 'demo_fixture' }),
    ]).kind,
    'mixed'
  );

  // 7. Category distribution on empty input preserves all 8 canonical categories at 0
  const emptyDist = computeCategoryDistribution([]);
  assert.equal(emptyDist.items.length, 8);
  assert.equal(emptyDist.total, 0);
  assert.equal(emptyDist.maxCount, 0);
  assert.equal(emptyDist.coveredCategories, 0);
  assert.equal(emptyDist.emptyCategories, 8);

  console.log('All BriefReady chart metrics tests passed (7/7).');
}

runChartMetricTests();
