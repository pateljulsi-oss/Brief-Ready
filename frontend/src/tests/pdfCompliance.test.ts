import assert from 'node:assert/strict';
import {
  ALL_FIXTURE_COVERAGE_TAGS,
  EVALUATION_FIXTURES,
} from '../data/evaluationFixtures.ts';
import {
  buildDemoBakeryFindings,
  DEMO_ORIGINAL_BRIEF_FIELDS,
  DEMO_SCOPE_COMPARISON,
} from '../data/demoFixtures.ts';
import { briefReadyApi, BriefReadyApiError } from '../services/apiService.ts';
import type { AnalysisFinding, DeliverablesChecklistItem } from '../types/index.ts';
import {
  extractErrorMessage,
  isPlainObject,
  safeParseJson,
  validateExternalApiUrl,
} from '../utils/apiResponseGuard.ts';
import {
  buildConfirmedOnlyBrief,
  buildDeliverablesChecklist,
  TBC_PLACEHOLDER,
} from '../utils/briefBuilder.ts';
import {
  computeCategoryDistribution,
  computeScopeClarityMetrics,
  computeScopeReadinessMetrics,
} from '../utils/chartMetrics.ts';
import {
  computeFindingChangeLog,
  summarizeBriefFieldDiff,
  summarizeScopeChanges,
} from '../utils/diff.ts';
import {
  formatChecklistAsText,
  formatQuestionsAsText,
} from '../utils/exportFormat.ts';
import {
  DEFAULT_QUESTION_CAP,
  rankClarificationFindings,
  rankExistingQuestions,
  scoreFindingForClarification,
} from '../utils/questionRanker.ts';
import { detectVagueTerms, findVerbatimOffset } from '../utils/textAnalysis.ts';
import { validateClientRequest } from '../utils/validation.ts';

async function runPdfComplianceTests() {
  // 1. At least 15 fixtures covering every PDF-required archetype
  assert.ok(
    EVALUATION_FIXTURES.length >= 15,
    `Expected >= 15 fixtures, found ${EVALUATION_FIXTURES.length}`
  );
  const coveredTags = new Set(EVALUATION_FIXTURES.flatMap((fx) => fx.coverageTags));
  for (const requiredTag of ALL_FIXTURE_COVERAGE_TAGS) {
    assert.ok(
      coveredTags.has(requiredTag),
      `Missing required fixture coverage tag: ${requiredTag}`
    );
  }
  // Unique fixture IDs
  assert.equal(
    new Set(EVALUATION_FIXTURES.map((fx) => fx.id)).size,
    EVALUATION_FIXTURES.length
  );

  // 2. Every fixture passes/fails client validation as declared & verbatim quotes match source
  for (const fx of EVALUATION_FIXTURES) {
    const validation = validateClientRequest(fx.inputText);
    assert.equal(
      validation.valid,
      fx.expectedValidationValid,
      `Fixture ${fx.id} validation mismatch`
    );
    assert.ok(
      fx.expectedClarifications.length > 0,
      `Fixture ${fx.id} should document expected clarifications`
    );
    for (const finding of fx.expectedFindings) {
      if (finding.evidenceQuote) {
        const offset = findVerbatimOffset(fx.inputText, finding.evidenceQuote);
        assert.ok(
          offset,
          `Fixture ${fx.id} quote not verbatim in inputText: "${finding.evidenceQuote}"`
        );
      }
      if (finding.expectedStatus === 'confirmed') {
        assert.ok(
          finding.evidenceQuote && finding.evidenceQuote.trim().length > 0,
          `Fixture ${fx.id} confirmed finding must carry a verbatim quote`
        );
      }
    }
  }

  // 3. Confirmed-only brief builder strictly excludes unclear/missing/ambiguity/decision gaps
  const demoFindings = buildDemoBakeryFindings();
  const generatedBrief = buildConfirmedOnlyBrief(demoFindings, {
    confirmedOverview: 'Confirmed bakery overview.',
    includeQuotes: true,
  });
  assert.equal(generatedBrief.overview, 'Confirmed bakery overview.');
  assert.ok(generatedBrief.deliverables.includes('Five core website pages'));
  assert.ok(generatedBrief.features.includes('Per-location opening hours'));
  assert.equal(generatedBrief.constraints, TBC_PLACEHOLDER);
  assert.equal(generatedBrief.timeline, TBC_PLACEHOLDER);
  assert.equal(generatedBrief.responsibilities, TBC_PLACEHOLDER);
  assert.equal(generatedBrief.definitionOfDone, TBC_PLACEHOLDER);
  assert.ok(!generatedBrief.deliverables.includes('Celebration cake'));

  // Empty findings yield TBC everywhere
  const emptyBrief = buildConfirmedOnlyBrief([]);
  for (const value of Object.values(emptyBrief)) {
    assert.equal(value, TBC_PLACEHOLDER);
  }

  // 4. Deliverables checklist preserves checked states and user-created items
  const existingChecklist: DeliverablesChecklistItem[] = [
    {
      id: 'chk-demo-f1',
      label: 'Old label',
      checked: true,
      origin: 'confirmed_scope',
      sourceFindingId: 'demo-f1',
    },
    {
      id: 'chk-user-1',
      label: 'Verify favicon on iOS',
      checked: false,
      origin: 'user_created',
    },
  ];
  const rebuiltChecklist = buildDeliverablesChecklist(demoFindings, existingChecklist);
  assert.equal(rebuiltChecklist.length, 4); // 3 confirmed Deliverable/Feature + 1 user_created
  assert.equal(
    rebuiltChecklist.find((i) => i.sourceFindingId === 'demo-f1')?.checked,
    true
  );
  assert.ok(rebuiltChecklist.some((i) => i.id === 'chk-user-1'));

  // 5. Question ranker excludes confirmed, applies deterministic scoring, caps at 8
  const rankedDemo = rankClarificationFindings(demoFindings);
  assert.equal(rankedDemo.totalEligible, 6); // 3 unclear + 3 missing
  assert.equal(rankedDemo.hasMore, false);
  assert.ok(rankedDemo.items.every((i) => i.status === 'unclear' || i.status === 'missing'));
  // Timeline (missing) must outrank Ambiguity (unclear)
  const timelineScore = scoreFindingForClarification(
    demoFindings.find((f) => f.id === 'demo-f7')!
  ).score;
  const ambiguityScore = scoreFindingForClarification(
    demoFindings.find((f) => f.id === 'demo-f4')!
  ).score;
  assert.ok(timelineScore > ambiguityScore);

  const manyUnclear: AnalysisFinding[] = Array.from({ length: 12 }, (_, idx) => ({
    id: `u-${idx}`,
    category: idx % 2 === 0 ? 'Timeline' : 'Ambiguity',
    statement: `Item ${idx}`,
    originalStatus: 'missing',
    status: 'missing',
    explanation: 'Missing detail',
    sourceKind: 'verified_backend',
  }));
  const capped = rankClarificationFindings(manyUnclear);
  assert.equal(capped.items.length, DEFAULT_QUESTION_CAP);
  assert.equal(capped.totalEligible, 12);
  assert.equal(capped.hasMore, true);
  assert.equal(rankClarificationFindings(manyUnclear, { limit: null }).items.length, 12);

  const sortedExisting = rankExistingQuestions([
    {
      id: 'q1',
      topic: 'Resolved low',
      question: '?',
      reason: 'r',
      priority: 'High',
      resolutionStatus: 'resolved',
      humanReviewed: true,
    },
    {
      id: 'q2',
      topic: 'Open medium',
      question: '?',
      reason: 'r',
      priority: 'Medium',
      resolutionStatus: 'unresolved',
      humanReviewed: false,
    },
    {
      id: 'q3',
      topic: 'Open high',
      question: '?',
      reason: 'r',
      priority: 'High',
      resolutionStatus: 'unresolved',
      humanReviewed: false,
    },
  ]);
  assert.deepEqual(
    sortedExisting.map((q) => q.id),
    ['q3', 'q2', 'q1']
  );

  // 6. Diff / change log & scope comparison summary
  const modified = demoFindings
    .slice(0, -1)
    .map((item) =>
      item.id === 'demo-f4' ? { ...item, status: 'confirmed' as const } : item
    );
  const added: AnalysisFinding = {
    id: 'demo-f10',
    category: 'Constraint',
    statement: 'Launch must support mobile Safari.',
    originalStatus: 'confirmed',
    status: 'confirmed',
    explanation: 'Client reply confirmation',
    sourceKind: 'verified_backend',
  };
  const changeLog = computeFindingChangeLog(
    demoFindings,
    [...modified, added],
    '2026-12-19T00:00:00.000Z'
  );
  assert.ok(changeLog.some((e) => e.kind === 'status_changed' && e.findingId === 'demo-f4'));
  assert.ok(changeLog.some((e) => e.kind === 'added' && e.findingId === 'demo-f10'));
  assert.ok(changeLog.some((e) => e.kind === 'removed' && e.findingId === 'demo-f9'));
  assert.ok(changeLog.every((e) => e.origin === 'manual_review'));

  const briefDiff = summarizeBriefFieldDiff(DEMO_ORIGINAL_BRIEF_FIELDS, {
    ...DEMO_ORIGINAL_BRIEF_FIELDS,
    timeline: '2026-11-01',
  });
  assert.equal(briefDiff.length, 1);
  assert.equal(briefDiff[0].section, 'timeline');

  const compSummary = summarizeScopeChanges(DEMO_SCOPE_COMPARISON);
  assert.equal(compSummary.total, 3);
  assert.equal(compSummary.added, 1);
  assert.equal(compSummary.modified, 1);
  assert.equal(compSummary.removed, 1);
  assert.equal(compSummary.proposed, 2);
  assert.equal(compSummary.approved, 1);
  assert.equal(compSummary.declined, 0);

  // 7. API response guards & unconfigured backend error contract
  assert.equal(isPlainObject({ a: 1 }), true);
  assert.equal(isPlainObject([1, 2]), false);
  assert.equal(isPlainObject(null), false);
  assert.equal(safeParseJson('').ok, false);
  assert.equal(safeParseJson('{broken').ok, false);
  assert.deepEqual(safeParseJson('{"status":"ok"}'), {
    ok: true,
    data: { status: 'ok' },
  });
  assert.equal(validateExternalApiUrl('https://api.example.com'), true);
  assert.equal(validateExternalApiUrl('http://localhost:8000'), true);
  assert.equal(validateExternalApiUrl('javascript:alert(1)'), false);
  assert.equal(extractErrorMessage({ detail: 'Rate limit hit' }, 'Fallback'), 'Rate limit hit');
  assert.equal(extractErrorMessage(null, 'Fallback'), 'Fallback');

  await assert.rejects(
    () => briefReadyApi.getHealth(),
    (error: unknown) =>
      error instanceof BriefReadyApiError && error.code === 'BACKEND_NOT_CONFIGURED'
  );

  // 8. Export empty fallbacks & chart consistency on Proposal demo scenario
  assert.equal(formatChecklistAsText([]), 'No confirmed deliverable items yet.');
  assert.equal(formatQuestionsAsText([]), 'No clarification questions.');

  const judgeFx = EVALUATION_FIXTURES[0];
  const judgeVague = detectVagueTerms(judgeFx.inputText);
  assert.ok(judgeVague.some((t) => t.term === 'Modern'));
  assert.ok(judgeVague.some((t) => t.term === 'Simple'));
  const judgeFindings: AnalysisFinding[] = judgeFx.expectedFindings.map((ef, i) => ({
    id: `j-${i}`,
    category: ef.category,
    statement: ef.summary,
    originalStatus: ef.expectedStatus,
    status: ef.expectedStatus,
    explanation: 'Reference fixture finding',
    evidenceQuote: ef.evidenceQuote,
    evidenceOffset: ef.evidenceQuote
      ? findVerbatimOffset(judgeFx.inputText, ef.evidenceQuote)
      : undefined,
    sourceKind: 'demo_fixture',
  }));
  const judgeClarity = computeScopeClarityMetrics(judgeFindings);
  const judgeDist = computeCategoryDistribution(judgeFindings);
  const judgeReady = computeScopeReadinessMetrics(judgeFindings);
  assert.equal(judgeClarity.total, 5);
  assert.equal(judgeDist.total, 5);
  assert.equal(judgeReady.confirmed, 1);
  assert.equal(judgeReady.readinessPercentage, 20);

  console.log('All BriefReady PDF compliance tests passed (8/8).');
}

runPdfComplianceTests().catch((error) => {
  console.error(error);
  process.exit(1);
});
