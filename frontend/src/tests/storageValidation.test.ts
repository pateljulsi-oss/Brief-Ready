import assert from 'node:assert/strict';
import {
  clearAllBriefReadyLocalData,
  loadChangeRequests,
  loadChecklist,
  loadClarifications,
  loadEditableBrief,
  loadLocalSessions,
  loadScopeComparison,
  loadScopeHistory,
  loadTraceabilityOverrides,
} from '../services/storageService.ts';
import type { LocalAnalysisSession } from '../types/index.ts';

function installMockLocalStorage() {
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

function makeValidSession(requestText: string): LocalAnalysisSession {
  return {
    id: 'sess-valid-1',
    title: 'Valid bakery brief',
    projectType: 'Website',
    requestText,
    characterCount: requestText.length,
    wordCount: 11,
    createdAt: '2026-12-20T10:00:00.000Z',
    updatedAt: '2026-12-20T10:00:00.000Z',
    status: 'analysed_backend',
    source: 'user',
    analysis: {
      analysisMode: 'ai_verified',
      fallbackReason: null,
      projectType: 'Website',
      inferredProjectType: 'Website',
      findings: [
        {
          id: 'f-valid',
          category: 'Deliverable',
          statement: 'Home and Menu pages',
          originalStatus: 'confirmed',
          status: 'confirmed',
          explanation: 'Verified verbatim in request.',
          evidenceQuote: 'Home and Menu pages',
          evidenceOffset: { start: 23, end: 42, quote: 'Home and Menu pages' },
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
      missingDecisions: [],
      briefFields: {
        overview: 'Bakery site',
        deliverables: 'Home and Menu pages',
        features: 'To be confirmed',
        constraints: 'To be confirmed',
        timeline: 'To be confirmed',
        responsibilities: 'To be confirmed',
        definitionOfDone: 'To be confirmed',
      },
      checklist: [
        {
          id: 'chk-1',
          label: 'Home and Menu pages',
          checked: false,
          origin: 'confirmed_scope',
          sourceFindingId: 'f-valid',
        },
      ],
      clarifications: [],
    },
  };
}

function runStorageValidationTests() {
  const { store } = installMockLocalStorage();
  const sampleText = 'We need a website with Home and Menu pages by next month.';

  // 1. Corrupted JSON across every storage key never throws
  for (const key of [
    'briefready.localSessions.v1',
    'briefready.editableBrief.v2',
    'briefready.checklist.v2',
    'briefready.clarifications.v2',
    'briefready.comparison.v2',
    'briefready.scopeHistory.v2',
    'briefready.changeRequests.v2',
    'briefready.traceabilityOverrides.v2',
  ]) {
    store.set(key, '{not valid json');
  }
  assert.deepEqual(loadLocalSessions(), []);
  assert.equal(loadEditableBrief(), null);
  assert.equal(loadChecklist(), null);
  assert.equal(loadClarifications(), null);
  assert.equal(loadScopeComparison(), null);
  assert.deepEqual(loadScopeHistory(), []);
  assert.deepEqual(loadChangeRequests(), []);
  assert.deepEqual(loadTraceabilityOverrides(), []);

  // 2. Malformed nested findings + invalid evidence offsets never remain confirmed
  const validSession = makeValidSession(sampleText);
  const tamperedSession = {
    ...validSession,
    id: 'sess-tampered',
    analysis: {
      ...validSession.analysis!,
      findings: [
        validSession.analysis!.findings[0],
        // Malformed object (missing statement & id) -> dropped
        { category: 'Feature', status: 'confirmed' },
        // Confirmed finding with out-of-bounds offset -> offset stripped & downgraded to unclear
        {
          id: 'f-bad-offset',
          category: 'Feature',
          statement: 'Online checkout',
          originalStatus: 'confirmed',
          status: 'confirmed',
          explanation: 'Tampered offset.',
          evidenceQuote: 'Online checkout',
          evidenceOffset: { start: 0, end: 9999, quote: 'Online checkout' },
          sourceKind: 'verified_backend',
        },
        // Confirmed local heuristic without verified reply -> downgraded to unclear
        {
          id: 'f-heuristic',
          category: 'Timeline',
          statement: 'Launch soon',
          originalStatus: 'confirmed',
          status: 'confirmed',
          explanation: 'Heuristic.',
          evidenceQuote: 'next month',
          evidenceOffset: { start: 46, end: 56, quote: 'next month' },
          sourceKind: 'local_heuristic',
        },
      ],
    },
  };

  // Sibling with totally corrupted analysis + sibling with missing required fields
  const corruptedAnalysisSession = {
    ...validSession,
    id: 'sess-corrupted-analysis',
    analysis: {
      analysisMode: 'ai_verified',
      projectType: 'Website',
      findings: 'not-an-array',
    },
  };
  const missingFieldsSession = {
    id: 'sess-missing',
    requestText: sampleText,
  };

  store.set(
    'briefready.localSessions.v1',
    JSON.stringify([
      tamperedSession,
      corruptedAnalysisSession,
      missingFieldsSession,
    ])
  );
  const loadedSessions = loadLocalSessions();
  assert.equal(loadedSessions.length, 2);

  const loadedTampered = loadedSessions.find((s) => s.id === 'sess-tampered')!;
  assert.equal(loadedTampered.analysis!.findings.length, 3);
  assert.equal(loadedTampered.analysis!.findings[0].status, 'confirmed');
  const badOffsetFinding = loadedTampered.analysis!.findings.find(
    (f) => f.id === 'f-bad-offset'
  )!;
  assert.equal(badOffsetFinding.status, 'unclear');
  assert.equal(badOffsetFinding.originalStatus, 'unclear');
  assert.equal(badOffsetFinding.evidenceOffset, undefined);

  const heuristicFinding = loadedTampered.analysis!.findings.find(
    (f) => f.id === 'f-heuristic'
  )!;
  assert.equal(heuristicFinding.status, 'unclear');

  const loadedCorrupted = loadedSessions.find(
    (s) => s.id === 'sess-corrupted-analysis'
  )!;
  assert.equal(loadedCorrupted.analysis, undefined);
  assert.equal(loadedCorrupted.status, 'awaiting_backend');

  // 3. Invalid status enums & missing required fields on sessions
  store.set(
    'briefready.localSessions.v1',
    JSON.stringify([
      { ...validSession, id: 'bad-status', status: 'auto_approved' },
      validSession,
    ])
  );
  const enumSessions = loadLocalSessions();
  assert.equal(enumSessions.length, 1);
  assert.equal(enumSessions[0].id, 'sess-valid-1');

  // 4. Malformed clarification history + legacy migration + sibling preservation
  store.set(
    'briefready.clarifications.v2',
    JSON.stringify([
      // Legacy status migration (resolved -> decision_confirmed, unresolved -> awaiting_answer)
      {
        id: 'cl-legacy',
        topic: 'Pages',
        question: 'How many pages?',
        reason: 'Missing count',
        priority: 'High',
        resolutionStatus: 'resolved',
      },
      // Valid question with one malformed history event and one valid history event
      {
        id: 'cl-mixed-hist',
        topic: 'Timeline',
        question: 'Exact launch date?',
        reason: 'Relative timeframe',
        priority: 'Medium',
        resolutionStatus: 'follow_up',
        humanReviewed: true,
        resolutionHistory: [
          {
            id: 'ev-good',
            timestamp: '2026-12-20T12:00:00Z',
            action: 'decision_applied',
            status: 'needs_clarification',
            note: 'Asked for calendar date.',
          },
          { id: 'ev-bad', timestamp: 12345, action: 'invented_action' },
        ],
      },
      // Non-array resolutionHistory -> rejected cleanly
      {
        id: 'cl-bad-hist-type',
        topic: 'Budget',
        question: 'Budget cap?',
        reason: 'Flexible budget',
        priority: 'High',
        resolutionStatus: 'awaiting_answer',
        humanReviewed: false,
        resolutionHistory: 'corrupted-not-array',
      },
      // Invalid priority enum -> rejected
      {
        id: 'cl-bad-prio',
        topic: 'Hosting',
        question: 'Who hosts?',
        reason: 'Missing owner',
        priority: 'Urgent',
        resolutionStatus: 'awaiting_answer',
        humanReviewed: false,
      },
    ])
  );
  const loadedClarifications = loadClarifications()!;
  assert.equal(loadedClarifications.length, 2);
  assert.equal(loadedClarifications[0].resolutionStatus, 'decision_confirmed');
  assert.equal(loadedClarifications[0].humanReviewed, false);
  assert.deepEqual(loadedClarifications[0].resolutionHistory, []);
  assert.equal(loadedClarifications[1].resolutionStatus, 'needs_clarification');
  assert.equal(loadedClarifications[1].resolutionHistory!.length, 1);
  assert.equal(loadedClarifications[1].resolutionHistory![0].id, 'ev-good');

  // 5. Legacy checklist migration & malformed checklist rejection
  store.set(
    'briefready.checklist.v2',
    JSON.stringify([
      { id: 'chk-legacy-scope', label: 'Home page', checked: true, sourceFindingId: 'f1' },
      { id: 'chk-legacy-user', label: 'Manual QA', checked: false },
      { id: 'chk-bad-origin', label: 'Broken', checked: false, origin: 'ai_auto' },
      { id: 'chk-bad-checked', label: 'Broken 2', checked: 'yes' },
    ])
  );
  const loadedChecklist = loadChecklist()!;
  assert.equal(loadedChecklist.length, 2);
  assert.equal(loadedChecklist[0].origin, 'confirmed_scope');
  assert.equal(loadedChecklist[1].origin, 'user_created');

  // 6. Scope comparison & invalid scope history
  store.set(
    'briefready.comparison.v2',
    JSON.stringify([
      {
        id: 'sc-ok',
        kind: 'added',
        area: 'Stripe checkout',
        targetBriefSection: 'features',
        potentialImpact: 'Adds payment logic',
        evidenceNote: 'Verified',
        reviewState: 'proposed',
      },
      {
        id: 'sc-bad-section',
        kind: 'added',
        area: 'Bad section',
        targetBriefSection: 'pricing_table',
        potentialImpact: 'x',
        evidenceNote: 'y',
        reviewState: 'proposed',
      },
    ])
  );
  const loadedComp = loadScopeComparison()!;
  assert.equal(loadedComp.length, 1);
  assert.equal(loadedComp[0].id, 'sc-ok');

  store.set(
    'briefready.scopeHistory.v2',
    JSON.stringify([
      {
        id: 'sch-ok',
        timestamp: '2026-12-20T12:00:00Z',
        entryId: 'sc-ok',
        area: 'Stripe checkout',
        reviewState: 'approved',
        approvalStage: 'client_confirmed',
        baselineUpdated: true,
        note: 'Confirmed.',
      },
      {
        id: 'sch-bad-bool',
        timestamp: '2026-12-20T12:00:00Z',
        entryId: 'sc-ok',
        area: 'Broken',
        reviewState: 'approved',
        approvalStage: 'client_confirmed',
        baselineUpdated: 'yes',
        note: 'Bad type.',
      },
      {
        id: 'sch-bad-stage',
        timestamp: '2026-12-20T12:00:00Z',
        entryId: 'sc-ok',
        area: 'Broken 2',
        reviewState: 'approved',
        approvalStage: 'auto_approved',
        baselineUpdated: false,
        note: 'Bad enum.',
      },
    ])
  );
  const loadedScopeHist = loadScopeHistory();
  assert.equal(loadedScopeHist.length, 1);
  assert.equal(loadedScopeHist[0].id, 'sch-ok');

  // 7. Malformed change request records & nested history filtering
  store.set(
    'briefready.changeRequests.v2',
    JSON.stringify([
      {
        id: 'cr-good',
        title: 'Add allergen filter',
        description: 'Vegan and GF tags.',
        relatedScopeItem: 'Menu page',
        impactSummary: 'To be confirmed',
        status: 'proposed',
        approvalStage: 'approval_requested',
        createdAt: '2026-12-20T10:00:00Z',
        updatedAt: '2026-12-20T10:00:00Z',
        history: [
          {
            id: 'ev-1',
            timestamp: '2026-12-20T10:00:00Z',
            action: 'Created',
          },
          { id: 'ev-broken', timestamp: null, action: 42 },
        ],
      },
      {
        id: 'cr-missing-desc',
        title: 'Missing description',
        relatedScopeItem: 'Menu',
        impactSummary: 'x',
        status: 'proposed',
        createdAt: '2026-12-20T10:00:00Z',
        updatedAt: '2026-12-20T10:00:00Z',
        history: [],
      },
      {
        id: 'cr-bad-stage',
        title: 'Bad stage',
        description: 'Desc',
        relatedScopeItem: 'Menu',
        impactSummary: 'x',
        status: 'approved',
        approvalStage: 'auto_shipped',
        createdAt: '2026-12-20T10:00:00Z',
        updatedAt: '2026-12-20T10:00:00Z',
        history: [],
      },
    ])
  );
  const loadedCrs = loadChangeRequests();
  assert.equal(loadedCrs.length, 1);
  assert.equal(loadedCrs[0].id, 'cr-good');
  assert.equal(loadedCrs[0].history.length, 1);
  assert.equal(loadedCrs[0].history[0].id, 'ev-1');

  // 8. Traceability overrides validation
  store.set(
    'briefready.traceabilityOverrides.v2',
    JSON.stringify([
      {
        findingId: 'f1',
        briefSection: 'deliverables',
        deliverableId: 'chk-1',
        clarificationId: null,
        updatedAt: '2026-12-20T10:00:00Z',
      },
      {
        findingId: 'f2',
        briefSection: 'invalid_section',
        updatedAt: '2026-12-20T10:00:00Z',
      },
      {
        findingId: '',
        briefSection: 'overview',
        updatedAt: '2026-12-20T10:00:00Z',
      },
    ])
  );
  const loadedOverrides = loadTraceabilityOverrides();
  assert.equal(loadedOverrides.length, 1);
  assert.equal(loadedOverrides[0].findingId, 'f1');

  // 9. EditableBriefFields rejects arrays and partial/wrong-type objects
  store.set('briefready.editableBrief.v2', JSON.stringify(['overview']));
  assert.equal(loadEditableBrief(), null);
  store.set(
    'briefready.editableBrief.v2',
    JSON.stringify({
      overview: 'Ok',
      deliverables: 123,
      features: 'Ok',
      constraints: 'Ok',
      timeline: 'Ok',
      responsibilities: 'Ok',
      definitionOfDone: 'Ok',
    })
  );
  assert.equal(loadEditableBrief(), null);

  clearAllBriefReadyLocalData();
  console.log('All BriefReady Batch 5 deep localStorage validation tests passed (9/9).');
}

runStorageValidationTests();