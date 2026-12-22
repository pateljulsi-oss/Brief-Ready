import assert from 'node:assert/strict';
import {
  buildDemoBakeryFindings,
  DEMO_CLARIFICATION_QUESTIONS,
} from '../data/demoFixtures.ts';
import type { ClarificationQuestion } from '../types/index.ts';
import {
  buildConfirmedOnlyBrief,
  buildDeliverablesChecklist,
  TBC_PLACEHOLDER,
} from '../utils/briefBuilder.ts';
import {
  applyClarificationDecision,
  reopenClarificationQuestion,
} from '../utils/clarificationSync.ts';

function runClarificationSyncTests() {
  const baseFindings = buildDemoBakeryFindings();
  const baseBrief = buildConfirmedOnlyBrief(baseFindings);
  const baseChecklist = buildDeliverablesChecklist(baseFindings);
  const baseQuestions: ClarificationQuestion[] = DEMO_CLARIFICATION_QUESTIONS.map(
    (q) => ({
      ...q,
      resolutionStatus: 'awaiting_answer',
      resolutionHistory: [],
    })
  );

  // 1. CRITICAL: Unclear original finding WITH valid original quote + inconclusive reply MUST NOT confirm
  const inconclusiveReply = 'Maybe something modern. We will decide later.';
  const blockedInconclusive = applyClarificationDecision({
    questions: baseQuestions,
    findings: baseFindings,
    currentBrief: baseBrief,
    currentChecklist: baseChecklist,
    questionId: 'cl-1', // linked to demo-f4 (which HAS valid original evidenceOffset)
    clientReply: inconclusiveReply,
    selectedStatus: 'decision_confirmed',
    decisionAuthority: 'client_confirmed',
    evaluationNote: 'Attempted confirm on inconclusive reply.',
    verifiedQuoteCandidate: 'Maybe something modern.',
  });
  assert.equal(blockedInconclusive.findingUpdated, false);
  assert.equal(
    blockedInconclusive.findings.find((f) => f.id === 'demo-f4')?.status,
    'unclear'
  );
  assert.equal(
    blockedInconclusive.questions.find((q) => q.id === 'cl-1')?.resolutionStatus,
    'needs_clarification'
  );

  // 2. CRITICAL: Unclear/unresolved finding with NO client-reply quote MUST NOT confirm via original evidence
  const noReplyQuote = applyClarificationDecision({
    questions: baseQuestions,
    findings: baseFindings,
    currentBrief: baseBrief,
    currentChecklist: baseChecklist,
    questionId: 'cl-1',
    clientReply: 'We discussed this on the phone.',
    selectedStatus: 'decision_confirmed',
    decisionAuthority: 'client_confirmed',
    evaluationNote: 'No verified quote supplied.',
    verifiedQuoteCandidate: null,
  });
  assert.equal(noReplyQuote.findingUpdated, false);
  assert.equal(
    noReplyQuote.findings.find((f) => f.id === 'demo-f4')?.status,
    'unclear'
  );

  // 3. Valid verified client-reply quote updates linked finding, preserves original quote separately, and updates brief/history
  const validReply =
    'Use a celebration-cake inquiry form with date and guest count, no online checkout.';
  const validResult = applyClarificationDecision({
    questions: baseQuestions,
    findings: baseFindings,
    currentBrief: baseBrief,
    currentChecklist: baseChecklist,
    questionId: 'cl-1',
    clientReply: validReply,
    selectedStatus: 'decision_confirmed',
    decisionAuthority: 'client_confirmed',
    evaluationNote: 'Verified client choice.',
    aiSuggestedStatus: 'decision_confirmed',
    verifiedQuoteCandidate: validReply,
    includeQuotesInBrief: true,
    timestamp: '2026-12-21T10:00:00Z',
  });

  assert.equal(validResult.findingUpdated, true);
  const updatedF4 = validResult.findings.find((f) => f.id === 'demo-f4')!;
  assert.equal(updatedF4.status, 'confirmed');
  assert.equal(updatedF4.evidenceSource, 'client_reply');
  assert.equal(updatedF4.decisionAuthority, 'client_confirmed');
  assert.ok(updatedF4.evidenceQuote?.includes('celebration cakes online'));
  assert.equal(updatedF4.clientReplyEvidence?.quote, validReply);

  const cl1 = validResult.questions.find((q) => q.id === 'cl-1')!;
  assert.equal(cl1.resolutionStatus, 'decision_confirmed');
  assert.equal(cl1.resolutionHistory?.length, 1);
  assert.equal(cl1.resolutionHistory?.[0].verifiedQuote, validReply);

  // 4. Missing Timeline finding (cl-2 -> demo-f7) confirmed via client reply updates Brief Timeline
  const dateReply =
    'Second shop opens 2026-10-15 and target website launch is 2026-10-08.';
  const timelineResult = applyClarificationDecision({
    questions: validResult.questions,
    findings: validResult.findings,
    currentBrief: validResult.briefFields,
    currentChecklist: validResult.checklist,
    questionId: 'cl-2',
    clientReply: dateReply,
    selectedStatus: 'decision_confirmed',
    decisionAuthority: 'client_confirmed',
    evaluationNote: 'Exact launch date supplied by client.',
    aiSuggestedStatus: 'decision_confirmed',
    verifiedQuoteCandidate: 'target website launch is 2026-10-08',
    includeQuotesInBrief: true,
    timestamp: '2026-12-21T10:05:00Z',
  });
  assert.equal(timelineResult.findingUpdated, true);
  assert.ok(
    timelineResult.briefFields.timeline.includes(
      'Client reply: “target website launch is 2026-10-08”'
    )
  );
  assert.equal(
    timelineResult.findings.find((f) => f.id === 'demo-f7')?.evidenceQuote,
    undefined
  );

  // 5. Internal team decision MUST NOT promote item to client_confirmed scope
  const internalAttempt = applyClarificationDecision({
    questions: baseQuestions,
    findings: baseFindings,
    currentBrief: baseBrief,
    currentChecklist: baseChecklist,
    questionId: 'cl-2',
    clientReply: 'Team assumes launch is mid October 2026.',
    selectedStatus: 'decision_confirmed',
    decisionAuthority: 'internal_review',
    evaluationNote: 'Internal estimate.',
    verifiedQuoteCandidate: 'Team assumes launch is mid October 2026.',
  });
  assert.equal(internalAttempt.findingUpdated, false);
  assert.equal(internalAttempt.briefFields.timeline, TBC_PLACEHOLDER);
  assert.equal(
    internalAttempt.questions.find((q) => q.id === 'cl-2')?.resolutionStatus,
    'needs_clarification'
  );

  // 6. Invalid or mismatched reply quotation MUST NOT confirm finding
  const mismatchedQuote = applyClarificationDecision({
    questions: baseQuestions,
    findings: baseFindings,
    currentBrief: baseBrief,
    currentChecklist: baseChecklist,
    questionId: 'cl-2',
    clientReply: 'We will share dates next week.',
    selectedStatus: 'decision_confirmed',
    decisionAuthority: 'client_confirmed',
    evaluationNote: 'Mismatched quote test.',
    verifiedQuoteCandidate: 'Launch on 2026-10-01', // Not in clientReply!
  });
  assert.equal(mismatchedQuote.findingUpdated, false);
  assert.equal(mismatchedQuote.briefFields.timeline, TBC_PLACEHOLDER);

  // 7. Reopening a previously resolved clarification clears confirmation wording & updates brief
  const reopened = reopenClarificationQuestion({
    questions: timelineResult.questions,
    findings: timelineResult.findings,
    currentBrief: timelineResult.briefFields,
    currentChecklist: timelineResult.checklist,
    questionId: 'cl-2',
    reason: 'Client asked to revisit launch date.',
    includeQuotesInBrief: true,
    timestamp: '2026-12-21T11:00:00Z',
  });
  assert.equal(reopened.findingUpdated, true);
  assert.equal(reopened.briefFields.timeline, TBC_PLACEHOLDER);
  const reopenedF7 = reopened.findings.find((f) => f.id === 'demo-f7')!;
  assert.equal(reopenedF7.status, 'missing');
  assert.equal(reopenedF7.clientReplyEvidence, undefined);
  assert.ok(!reopenedF7.explanation.includes('Confirmed via verified client reply'));
  const reopenedCl2 = reopened.questions.find((q) => q.id === 'cl-2')!;
  assert.equal(reopenedCl2.resolutionStatus, 'needs_clarification');
  assert.equal(reopenedCl2.resolutionHistory?.length, 2);
  assert.equal(reopenedCl2.resolutionHistory?.[0].action, 'reopened');

  // Unrelated confirmed findings (demo-f1, demo-f2, demo-f3) remain intact
  assert.equal(
    reopened.findings.filter((f) => f.status === 'confirmed').length,
    4 // demo-f1, demo-f2, demo-f3 + demo-f4 which stayed confirmed
  );

  console.log('All BriefReady Batch 2 clarification evidence verification tests passed (7/7).');
}

runClarificationSyncTests();