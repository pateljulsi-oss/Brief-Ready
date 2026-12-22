import assert from 'node:assert/strict';
import { submitRequestDraft } from '../services/analysisClient.ts';
import { briefReadyApi, BriefReadyApiError } from '../services/apiService.ts';
import { requestBriefPdfExport } from '../services/exportService.ts';
import { loadEditableBrief } from '../services/storageService.ts';
import {
  validateApiAnalyzeResponse,
  validateApiClarifyEvaluateResponse,
  validateApiHealthResponse,
  validateApiScopeCompareResponse,
} from '../utils/domainValidators.ts';

function installMockWindowAndStorage() {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
  };
  Object.defineProperty(globalThis, 'window', {
    value: {
      localStorage: mockStorage,
      setTimeout: globalThis.setTimeout.bind(globalThis),
    },
    configurable: true,
    writable: true,
  });
  return { store };
}

function makeValidAnalyzePayload(sourceText: string) {
  return {
    analysisMode: 'ai_verified',
    fallbackReason: null,
    projectType: 'Website',
    inferredProjectType: 'Website',
    findings: [
      {
        id: 'f-pages',
        category: 'Deliverable',
        statement: 'Home, Menu, and Contact pages',
        originalStatus: 'confirmed',
        status: 'confirmed',
        explanation: 'Explicitly enumerated in request.',
        evidenceQuote: 'Home, Menu, and Contact pages',
        evidenceOffset: {
          start: 30,
          end: 59,
          quote: 'Home, Menu, and Contact pages',
        },
        evidenceSource: 'original_request',
        sourceKind: 'verified_backend',
      },
    ],
    trustSummary: {
      source: 'verified_backend',
      verifiedCount: 1,
      downgradedCount: 0,
      droppedCount: 0,
      requiresReviewCount: 0,
    },
    vagueTerms: [],
    missingDecisions: [
      {
        id: 'decision_website_revisions',
        area: 'Revisions',
        status: 'missing',
        reason: 'Number of revision rounds omitted.',
        clarificationQuestion: 'How many revision rounds should be included?',
      },
    ],
    briefFields: {
      overview: 'Confirmed scope items: Home, Menu, and Contact pages',
      deliverables: 'Home, Menu, and Contact pages',
      features: 'To be confirmed',
      constraints: 'To be confirmed',
      timeline: 'To be confirmed',
      responsibilities: 'To be confirmed',
      definitionOfDone: 'To be confirmed',
    },
    checklist: [
      {
        id: 'chk-f-pages',
        label: 'Home, Menu, and Contact pages',
        checked: false,
        origin: 'confirmed_scope',
        sourceFindingId: 'f-pages',
      },
    ],
    clarifications: [
      {
        id: 'cl-rev',
        topic: 'Revisions',
        question: 'How many revision rounds should be included?',
        reason: 'Number of revision rounds omitted.',
        priority: 'Medium',
        resolutionStatus: 'awaiting_answer',
        humanReviewed: false,
        resolutionHistory: [],
      },
    ],
  };
}

function makeValidScopeComparePayload() {
  return {
    analysisMode: 'ai_verified',
    fallbackReason: null,
    entries: [
      {
        id: 'sc-1',
        kind: 'added',
        area: 'Stripe checkout',
        targetBriefSection: 'features',
        beforeText: null,
        afterText: 'Add Stripe checkout for celebration cakes.',
        potentialImpact: 'Adds payment setup and order testing.',
        evidenceNote: 'Verified in proposed text.',
        reviewState: 'proposed',
      },
    ],
    unchangedAreas: ['Overview'],
    impactSummary: {
      addedCount: 1,
      removedCount: 0,
      modifiedCount: 0,
      affectedSections: ['features'],
      overallRiskLevel: 'medium',
      summaryText: 'Detected 1 proposed change affecting features.',
    },
    humanApprovalRequired: true,
  };
}

async function runApiValidationTests() {
  const { store } = installMockWindowAndStorage();
  const sourceText =
    'We need a bakery website with Home, Menu, and Contact pages by 2026-11-15.';

  // 1. Valid /analyze payload passes
  const validAnalyze = makeValidAnalyzePayload(sourceText);
  assert.equal(validateApiAnalyzeResponse(validAnalyze, sourceText).ok, true);

  // 2. Malformed nested findings (missing id, invalid status, invalid offsets, unverified confirmed) fail
  const missingFindingId = makeValidAnalyzePayload(sourceText);
  (missingFindingId.findings[0] as Record<string, unknown>).id = '';
  assert.equal(validateApiAnalyzeResponse(missingFindingId, sourceText).ok, false);

  const invalidStatus = makeValidAnalyzePayload(sourceText);
  (invalidStatus.findings[0] as Record<string, unknown>).status = 'auto_approved';
  assert.equal(validateApiAnalyzeResponse(invalidStatus, sourceText).ok, false);

  const invalidOffset = makeValidAnalyzePayload(sourceText);
  invalidOffset.findings[0].evidenceOffset = {
    start: 10,
    end: 5,
    quote: 'bad',
  };
  assert.equal(validateApiAnalyzeResponse(invalidOffset, sourceText).ok, false);

  const outOfBoundsOffset = makeValidAnalyzePayload(sourceText);
  outOfBoundsOffset.findings[0].evidenceOffset = {
    start: 30,
    end: 5000,
    quote: 'Home, Menu, and Contact pages',
  };
  assert.equal(
    validateApiAnalyzeResponse(outOfBoundsOffset, sourceText).ok,
    false
  );

  const heuristicConfirmed = makeValidAnalyzePayload(sourceText);
  (heuristicConfirmed.findings[0] as Record<string, unknown>).sourceKind =
    'local_heuristic';
  assert.equal(
    validateApiAnalyzeResponse(heuristicConfirmed, sourceText).ok,
    false
  );

  // 3. Malformed trustSummary, briefFields, checklist, clarifications fail
  const badTrust = makeValidAnalyzePayload(sourceText);
  (badTrust.trustSummary as Record<string, unknown>).verifiedCount = 'one';
  assert.equal(validateApiAnalyzeResponse(badTrust, sourceText).ok, false);

  const badBrief = makeValidAnalyzePayload(sourceText);
  (badBrief.briefFields as Record<string, unknown>).timeline = 42;
  assert.equal(validateApiAnalyzeResponse(badBrief, sourceText).ok, false);

  const badChecklist = makeValidAnalyzePayload(sourceText);
  delete (badChecklist.checklist[0] as Record<string, unknown>).origin;
  assert.equal(validateApiAnalyzeResponse(badChecklist, sourceText).ok, false);

  const badClarification = makeValidAnalyzePayload(sourceText);
  (badClarification.clarifications[0] as Record<string, unknown>).priority =
    'Urgent';
  assert.equal(
    validateApiAnalyzeResponse(badClarification, sourceText).ok,
    false
  );

  // 4. Scope compare validator checks entry IDs, kinds, impact, risk levels, reviewState
  const validScope = makeValidScopeComparePayload();
  assert.equal(validateApiScopeCompareResponse(validScope).ok, true);

  const approvedByBackend = makeValidScopeComparePayload();
  (approvedByBackend.entries[0] as Record<string, unknown>).reviewState =
    'approved';
  assert.equal(validateApiScopeCompareResponse(approvedByBackend).ok, false);

  const badRiskLevel = makeValidScopeComparePayload();
  (badRiskLevel.impactSummary as Record<string, unknown>).overallRiskLevel =
    'catastrophic';
  assert.equal(validateApiScopeCompareResponse(badRiskLevel).ok, false);

  const missingEntryId = makeValidScopeComparePayload();
  missingEntryId.entries[0].id = '   ';
  assert.equal(validateApiScopeCompareResponse(missingEntryId).ok, false);

  const badApprovalFlag = makeValidScopeComparePayload();
  (badApprovalFlag as Record<string, unknown>).humanApprovalRequired = false;
  assert.equal(validateApiScopeCompareResponse(badApprovalFlag).ok, false);

  // 5. Clarify evaluate validator checks offsets against replyText and downgrades missing quotes
  const replyText = 'Use an inquiry form with date and guest count.';
  const validClarify = {
    questionId: 'cl-1',
    suggestedStatus: 'decision_confirmed',
    explanation: 'Concrete choice provided.',
    followUpQuestion: null,
    extractedEvidenceQuote: 'Use an inquiry form',
    evidenceOffset: { start: 0, end: 19, quote: 'Use an inquiry form' },
    evaluationMode: 'ai_verified',
    humanApprovalRequired: true,
  };
  assert.equal(
    validateApiClarifyEvaluateResponse(validClarify, replyText).ok,
    true
  );

  const badClarifyOffset = {
    ...validClarify,
    evidenceOffset: { start: 0, end: 19, quote: 'Wrong quote text' },
  };
  assert.equal(
    validateApiClarifyEvaluateResponse(badClarifyOffset, replyText).ok,
    false
  );

  const missingClarifyQuote = {
    ...validClarify,
    extractedEvidenceQuote: null,
    evidenceOffset: null,
  };
  const downgradedClarify = validateApiClarifyEvaluateResponse(
    missingClarifyQuote,
    replyText
  );
  assert.equal(downgradedClarify.ok, true);
  if (downgradedClarify.ok) {
    assert.equal(downgradedClarify.data.suggestedStatus, 'needs_clarification');
  }

  // 6. Health response validation
  assert.equal(
    validateApiHealthResponse({
      status: 'ok',
      service: 'briefready-backend',
      version: '0.1.0',
      geminiConfigured: false,
      mode: 'rules_only_ready',
    }).ok,
    true
  );
  assert.equal(
    validateApiHealthResponse({ status: 'ok', geminiConfigured: 'yes' }).ok,
    false
  );

  // 7. End-to-end mocked fetch tests for submitRequestDraft, unsafe base URL & PDF export
  const originalFetch = globalThis.fetch;
  const originalBaseUrl = process.env.VITE_API_BASE_URL;

  try {
    // Unsafe URL scheme rejected as BACKEND_NOT_CONFIGURED
    process.env.VITE_API_BASE_URL = 'javascript:alert(1)';
    assert.equal(briefReadyApi.isConfigured(), false);

    process.env.VITE_API_BASE_URL = 'http://127.0.0.1:8000';
    assert.equal(briefReadyApi.isConfigured(), true);

    // A) Valid NDJSON stream completes and persists validated brief
    globalThis.fetch = (async () =>
      new Response(
        `${JSON.stringify({ event: 'progress', stage: 'rules', message: 'Running checks...' })}\n${JSON.stringify({ event: 'complete', result: validAnalyze })}\n`,
        { status: 200, headers: { 'content-type': 'application/x-ndjson' } }
      )) as typeof fetch;

    const okResult = await submitRequestDraft({
      projectType: 'Website',
      requestText: sourceText,
      source: 'user',
    });
    assert.equal(okResult.backendConnected, true);
    assert.equal(okResult.analysis?.findings.length, 1);
    assert.equal(
      loadEditableBrief()?.deliverables,
      'Home, Menu, and Contact pages'
    );

    // B) Malformed nested API response throws INVALID_RESPONSE and does not overwrite storage
    store.clear();
    globalThis.fetch = (async () =>
      new Response(JSON.stringify(invalidOffset), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;

    await assert.rejects(
      () =>
        submitRequestDraft({
          projectType: 'Website',
          requestText: sourceText,
          source: 'user',
        }),
      (err: unknown) =>
        err instanceof BriefReadyApiError &&
        err.code === 'INVALID_RESPONSE' &&
        err.message.includes('evidence offsets')
    );
    assert.equal(loadEditableBrief(), null);

    // C) 422 HTTP validation error from /analyze/stream does not duplicate-call /analyze
    let callCount = 0;
    globalThis.fetch = (async () => {
      callCount += 1;
      return new Response(
        JSON.stringify({ detail: 'Request too short.', code: 'REQUEST_TOO_SHORT' }),
        { status: 422, headers: { 'content-type': 'application/json' } }
      );
    }) as typeof fetch;

    await assert.rejects(
      () =>
        submitRequestDraft({
          projectType: 'Website',
          requestText: sourceText,
          source: 'user',
        }),
      (err: unknown) =>
        err instanceof BriefReadyApiError &&
        err.code === 'HTTP_ERROR' &&
        err.status === 422
    );
    assert.equal(callCount, 1);

    // D) Non-PDF content-type on /export/pdf is rejected safely
    globalThis.fetch = (async () =>
      new Response('<html>Error page</html>', {
        status: 200,
        headers: { 'content-type': 'text/html' },
      })) as typeof fetch;
    const pdfRes = await requestBriefPdfExport({ title: 'Test', fields: validAnalyze.briefFields });
    assert.equal(pdfRes.ok, false);
    if (!pdfRes.ok) {
      assert.ok(pdfRes.message.includes('non-PDF'));
    }
  } finally {
    globalThis.fetch = originalFetch;
    if (originalBaseUrl === undefined) {
      delete process.env.VITE_API_BASE_URL;
    } else {
      process.env.VITE_API_BASE_URL = originalBaseUrl;
    }
  }

  console.log('All BriefReady Batch 6 deep API validation tests passed (7/7).');
}

runApiValidationTests().catch((error) => {
  console.error(error);
  process.exit(1);
});