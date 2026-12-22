import assert from 'node:assert/strict';
import {
  buildDemoBakeryFindings,
  DEMO_CLARIFICATION_QUESTIONS,
} from '../data/demoFixtures.ts';
import type {
  ClarificationQuestion,
  TraceabilityOverride,
} from '../types/index.ts';
import {
  applyFindingStatusChange,
  buildConfirmedOnlyBrief,
  buildDeliverablesChecklist,
} from '../utils/briefBuilder.ts';
import { applyClarificationDecision } from '../utils/clarificationSync.ts';
import {
  buildTraceabilityMatrix,
  validateTraceabilityOverride,
} from '../utils/traceability.ts';

function runTraceabilityTests() {
  const findings = buildDemoBakeryFindings();
  const briefFields = buildConfirmedOnlyBrief(findings, { includeQuotes: true });
  const checklist = buildDeliverablesChecklist(findings);
  const clarifications: ClarificationQuestion[] = DEMO_CLARIFICATION_QUESTIONS.map(
    (q) => ({ ...q })
  );

  // 1 & 4 & 6 & 10. Valid source->brief->deliverable mapping, linked clarifications, and mixed coverage math
  const initial = buildTraceabilityMatrix({
    findings,
    briefFields,
    checklist,
    clarifications,
  });
  assert.equal(initial.summary.totalRequirements, 9);
  assert.equal(initial.summary.coveredCount, 3); // demo-f1, demo-f2, demo-f3
  assert.equal(initial.summary.partialCount, 3); // demo-f4, demo-f5, demo-f6 (unclear with quotes)
  assert.equal(initial.summary.missingMappingCount, 3); // demo-f7, demo-f8, demo-f9 (missing)
  assert.equal(initial.summary.coveragePercentage, 33.3);
  assert.equal(initial.summary.clarificationsLinkedCount, 4); // cl-1..cl-4
  assert.equal(initial.summary.unresolvedClarificationsCount, 6); // 4 linked open + 2 unlinked unresolved findings

  // Confirmed requirement without a clarification does NOT fabricate one
  const f1Row = initial.rows.find((r) => r.findingId === 'demo-f1')!;
  assert.equal(f1Row.mappedClarificationId, null);
  assert.equal(f1Row.requiresClarification, false);
  assert.equal(f1Row.coverageStatus, 'covered');

  // Unclear requirement links to its real clarification question
  const f4Row = initial.rows.find((r) => r.findingId === 'demo-f4')!;
  assert.equal(f4Row.mappedClarificationId, 'cl-1');
  assert.equal(f4Row.clarificationStatus, 'awaiting_answer');
  assert.equal(f4Row.coverageStatus, 'partial');

  // 2 & 8 & 9. CRITICAL: Manual mapping override to an UNRELATED section MUST NOT inflate coverage
  const unrelatedOverride: TraceabilityOverride = {
    findingId: 'demo-f1', // Five core website pages
    briefSection: 'constraints',
    updatedAt: '2026-12-21T10:00:00Z',
  };
  const matrixWithBadOverride = buildTraceabilityMatrix({
    findings,
    briefFields: {
      ...briefFields,
      constraints: 'Budget capped at $6,500 USD.',
    },
    checklist,
    clarifications,
    overrides: [unrelatedOverride],
  });
  const f1Overridden = matrixWithBadOverride.rows.find(
    (r) => r.findingId === 'demo-f1'
  )!;
  assert.equal(f1Overridden.isOverridden, true);
  assert.equal(f1Overridden.mappedBriefSection, 'constraints');
  assert.equal(f1Overridden.briefSectionCovered, false);
  assert.notEqual(f1Overridden.coverageStatus, 'covered');
  assert.ok(f1Overridden.gapReason?.includes('does not reflect'));
  assert.equal(matrixWithBadOverride.summary.coveredCount, 2);
  assert.equal(matrixWithBadOverride.summary.coveragePercentage, 22.2);

  // 8 (valid override): Manual override to a section that ACTUALLY reflects the requirement succeeds
  const validOverride: TraceabilityOverride = {
    findingId: 'demo-f1',
    briefSection: 'overview',
    updatedAt: '2026-12-21T10:00:00Z',
  };
  const matrixWithValidOverride = buildTraceabilityMatrix({
    findings,
    briefFields,
    checklist,
    clarifications,
    overrides: [validOverride],
  });
  assert.equal(
    matrixWithValidOverride.rows.find((r) => r.findingId === 'demo-f1')?.coverageStatus,
    'covered'
  );

  // 3. Missing brief mapping (unmapped)
  const unmappedOverride: TraceabilityOverride = {
    findingId: 'demo-f1',
    briefSection: 'unmapped',
    updatedAt: '2026-12-21T10:00:00Z',
  };
  const unmappedMatrix = buildTraceabilityMatrix({
    findings,
    briefFields,
    checklist,
    clarifications,
    overrides: [unmappedOverride],
  });
  assert.equal(
    unmappedMatrix.rows.find((r) => r.findingId === 'demo-f1')?.briefSectionCovered,
    false
  );
  assert.equal(
    unmappedMatrix.rows.find((r) => r.findingId === 'demo-f1')?.coverageStatus,
    'partial'
  );

  // 5. Missing deliverable checklist item marks Deliverable finding partial
  const withoutF1Checklist = checklist.filter((c) => c.sourceFindingId !== 'demo-f1');
  const missingDeliverable = buildTraceabilityMatrix({
    findings,
    briefFields,
    checklist: withoutF1Checklist,
    clarifications,
  });
  assert.equal(
    missingDeliverable.rows.find((r) => r.findingId === 'demo-f1')?.deliverableCovered,
    false
  );
  assert.equal(
    missingDeliverable.rows.find((r) => r.findingId === 'demo-f1')?.coverageStatus,
    'partial'
  );

  // 7. Resolving a clarification with client confirmation turns linked Timeline finding into covered
  const dateReply = 'Target website launch is 2026-10-08.';
  const resolved = applyClarificationDecision({
    questions: clarifications,
    findings,
    currentBrief: briefFields,
    currentChecklist: checklist,
    questionId: 'cl-2',
    clientReply: dateReply,
    selectedStatus: 'decision_confirmed',
    decisionAuthority: 'client_confirmed',
    evaluationNote: 'Client supplied exact launch date.',
    verifiedQuoteCandidate: dateReply,
    includeQuotesInBrief: true,
  });
  const afterClarify = buildTraceabilityMatrix({
    findings: resolved.findings,
    briefFields: resolved.briefFields,
    checklist: resolved.checklist,
    clarifications: resolved.questions,
  });
  const f7Resolved = afterClarify.rows.find((r) => r.findingId === 'demo-f7')!;
  assert.equal(f7Resolved.clarificationStatus, 'decision_confirmed');
  assert.equal(f7Resolved.clarificationCovered, true);
  assert.equal(f7Resolved.coverageStatus, 'covered');
  assert.equal(afterClarify.summary.coveredCount, 4);
  assert.equal(afterClarify.summary.unresolvedClarificationsCount, 5);

  // Invalid override checks
  assert.equal(
    validateTraceabilityOverride(
      { findingId: 'bad', briefSection: 'deliverables', updatedAt: 'now' },
      findings,
      checklist,
      clarifications
    ).valid,
    false
  );
  assert.equal(
    validateTraceabilityOverride(
      {
        findingId: 'demo-f1',
        briefSection: 'deliverables',
        clarificationId: 'cl-missing',
        updatedAt: 'now',
      },
      findings,
      checklist,
      clarifications
    ).valid,
    false
  );

  // Scope change (Confirmed -> Unclear) updates coverage immediately
  const downgraded = applyFindingStatusChange(findings, 'demo-f1', 'unclear').updatedFindings;
  const afterDowngrade = buildTraceabilityMatrix({
    findings: downgraded,
    briefFields: buildConfirmedOnlyBrief(downgraded, { includeQuotes: true }),
    checklist: buildDeliverablesChecklist(downgraded, checklist),
    clarifications,
  });
  assert.equal(afterDowngrade.summary.coveredCount, 2);

  console.log('All BriefReady Batch 4 requirement traceability tests passed (10/10).');
}

runTraceabilityTests();