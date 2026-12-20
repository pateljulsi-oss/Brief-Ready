import assert from 'node:assert/strict';
import {
  buildDemoBakeryFindings,
  DEMO_CLARIFICATION_QUESTIONS,
  DEMO_CONFIRMED_CHECKLIST,
  DEMO_ORIGINAL_BRIEF_FIELDS,
} from '../data/demoFixtures.ts';
import {
  clearAllBriefReadyLocalData,
  loadEditableBrief,
  loadLocalSessions,
  loadWorkspaceSettings,
  saveEditableBrief,
  saveLocalSessions,
} from '../services/storageService.ts';
import { submitRequestDraft } from '../services/analysisClient.ts';
import {
  MAX_LOCAL_SESSIONS,
  type LocalAnalysisSession,
  type ProjectType,
} from '../types/index.ts';
import { buildSafeHighlightSegments } from '../utils/textAnalysis.ts';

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
  return { store, mockStorage };
}

async function runRegressionTests() {
  const { store } = installMockLocalStorage();

  // 1. Confirmed-only brief & checklist invariants
  const findings = buildDemoBakeryFindings();
  const confirmedIds = new Set(
    findings.filter((f) => f.originalStatus === 'confirmed').map((f) => f.id)
  );
  for (const item of DEMO_CONFIRMED_CHECKLIST) {
    assert.equal(item.origin, 'confirmed_scope');
    assert.ok(item.sourceFindingId && confirmedIds.has(item.sourceFindingId));
  }
  assert.equal(DEMO_ORIGINAL_BRIEF_FIELDS.constraints, 'To be confirmed');
  assert.equal(DEMO_ORIGINAL_BRIEF_FIELDS.timeline, 'To be confirmed');
  assert.equal(DEMO_ORIGINAL_BRIEF_FIELDS.responsibilities, 'To be confirmed');
  assert.equal(DEMO_ORIGINAL_BRIEF_FIELDS.definitionOfDone, 'To be confirmed');

  // 2. Status filtering across findings
  assert.equal(findings.filter((f) => f.status === 'confirmed').length, 3);
  assert.equal(findings.filter((f) => f.status === 'unclear').length, 3);
  assert.equal(findings.filter((f) => f.status === 'missing').length, 3);

  // 3. Evidence highlighting empty & missing-offset resilience
  assert.deepEqual(buildSafeHighlightSegments('', []), []);
  const plainOnly = buildSafeHighlightSegments('Simple request', [
    { id: 'x', start: 99, end: 120, kind: 'evidence', active: true },
  ]);
  assert.equal(plainOnly.length, 1);
  assert.equal(plainOnly[0].highlight, undefined);
  assert.equal(plainOnly[0].text, 'Simple request');

  // 4. Clarification question ordering immutability
  const ordered = [...DEMO_CLARIFICATION_QUESTIONS];
  const [moved] = ordered.splice(1, 1);
  ordered.splice(0, 0, moved);
  assert.equal(ordered[0].id, DEMO_CLARIFICATION_QUESTIONS[1].id);
  assert.equal(ordered.length, DEMO_CLARIFICATION_QUESTIONS.length);
  assert.notEqual(DEMO_CLARIFICATION_QUESTIONS[0].id, ordered[0].id);

  // 5. Local history persistence cap (max 10) and malformed storage guards
  const twelveSessions: LocalAnalysisSession[] = Array.from(
    { length: 12 },
    (_, i) => ({
      id: `sess_${i}`,
      title: `Draft ${i}`,
      projectType: 'Website',
      requestText: 'We need a clean bakery website with five clear pages.',
      characterCount: 52,
      wordCount: 10,
      createdAt: new Date(2026, 11, i + 1).toISOString(),
      updatedAt: new Date(2026, 11, i + 1).toISOString(),
      status: 'awaiting_backend',
      source: 'user',
    })
  );
  const { saved, trimmedCount } = saveLocalSessions(twelveSessions);
  assert.equal(saved.length, MAX_LOCAL_SESSIONS);
  assert.equal(trimmedCount, 2);
  assert.equal(loadLocalSessions().length, MAX_LOCAL_SESSIONS);

  // Corrupted JSON and invalid projectType must never crash
  store.set('briefready.localSessions.v1', '{broken json');
  assert.deepEqual(loadLocalSessions(), []);
  store.set(
    'briefready.localSessions.v1',
    JSON.stringify([
      { id: 'bad', requestText: 'text', projectType: 'Spaceship', createdAt: 'now' },
      twelveSessions[0],
    ])
  );
  assert.equal(loadLocalSessions().length, 1);

  store.set(
    'briefready.settings.v1',
    JSON.stringify({ defaultProjectType: 'InvalidType', displayName: 'Alex' })
  );
  assert.equal(loadWorkspaceSettings().defaultProjectType, 'Website');
  assert.equal(loadWorkspaceSettings().displayName, 'Alex');

  // 6. Editable brief persistence rejects partial malformed records, preserves full edits
  store.set('briefready.editableBrief.v2', JSON.stringify({ overview: 'Only one key' }));
  assert.equal(loadEditableBrief(), null);
  const edited = { ...DEMO_ORIGINAL_BRIEF_FIELDS, timeline: 'Launch Nov 15, 2026' };
  saveEditableBrief(edited);
  assert.equal(loadEditableBrief()?.timeline, 'Launch Nov 15, 2026');
  assert.equal(DEMO_ORIGINAL_BRIEF_FIELDS.timeline, 'To be confirmed');

  // 7. submitRequestDraft rejects invalid project type cleanly
  await assert.rejects(
    () =>
      submitRequestDraft({
        projectType: 'UnknownType' as ProjectType,
        requestText: 'Valid text with plenty of details for a project request.',
        source: 'user',
      }),
    /valid project type/i
  );

  // Cleanup check
  clearAllBriefReadyLocalData();
  assert.deepEqual(loadLocalSessions(), []);
  assert.equal(loadEditableBrief(), null);

  console.log('All BriefReady Part 3 regression tests passed (7/7).');
}

runRegressionTests().catch((error) => {
  console.error(error);
  process.exit(1);
});
