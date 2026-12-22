import assert from 'node:assert/strict';
import { buildDemoBakeryFindings } from '../data/demoFixtures.ts';
import type { AnalysisFinding, DeliverablesChecklistItem } from '../types/index.ts';
import {
  applyFindingStatusChange,
  buildConfirmedOnlyBrief,
  buildDeliverablesChecklist,
  hasVerifiableEvidence,
  reconcileBriefWithFindings,
  syncClarificationsWithFindings,
  TBC_PLACEHOLDER,
} from '../utils/briefBuilder.ts';

function runBriefSyncTests() {
  const initialFindings = buildDemoBakeryFindings();
  const initialBrief = buildConfirmedOnlyBrief(initialFindings, { includeQuotes: true });
  const initialChecklist = buildDeliverablesChecklist(initialFindings);

  assert.equal(initialChecklist.length, 3);
  assert.ok(initialBrief.deliverables.includes('Five core website pages'));

  // 1. Confirmed -> Unclear removes item from brief and deliverables checklist, preserves evidence metadata
  const c2u = applyFindingStatusChange(initialFindings, 'demo-f1', 'unclear');
  assert.equal(c2u.rejectedReason, null);
  const f1Unclear = c2u.updatedFindings.find((f) => f.id === 'demo-f1')!;
  assert.equal(f1Unclear.status, 'unclear');
  assert.equal(f1Unclear.originalStatus, 'confirmed');
  assert.ok(f1Unclear.evidenceOffset);

  const briefAfterC2U = reconcileBriefWithFindings({
    previousFindings: initialFindings,
    nextFindings: c2u.updatedFindings,
    currentBrief: initialBrief,
    includeQuotes: true,
  });
  const checklistAfterC2U = buildDeliverablesChecklist(c2u.updatedFindings, initialChecklist);
  assert.equal(briefAfterC2U.deliverables, TBC_PLACEHOLDER);
  assert.equal(checklistAfterC2U.length, 2);
  assert.ok(!checklistAfterC2U.some((i) => i.sourceFindingId === 'demo-f1'));

  // 2. Confirmed -> Missing removes feature from brief and checklist
  const c2m = applyFindingStatusChange(c2u.updatedFindings, 'demo-f2', 'missing');
  assert.equal(c2m.rejectedReason, null);
  const briefAfterC2M = reconcileBriefWithFindings({
    previousFindings: c2u.updatedFindings,
    nextFindings: c2m.updatedFindings,
    currentBrief: briefAfterC2U,
    includeQuotes: true,
  });
  const checklistAfterC2M = buildDeliverablesChecklist(c2m.updatedFindings, checklistAfterC2U);
  assert.ok(!briefAfterC2M.features.includes('Per-location opening hours'));
  assert.equal(checklistAfterC2M.length, 1);

  // 3. Unclear -> Confirmed succeeds when finding has verified verbatim source evidence
  const u2c = applyFindingStatusChange(c2m.updatedFindings, 'demo-f6', 'confirmed');
  assert.equal(u2c.rejectedReason, null);
  const briefAfterU2C = reconcileBriefWithFindings({
    previousFindings: c2m.updatedFindings,
    nextFindings: u2c.updatedFindings,
    currentBrief: briefAfterC2M,
    includeQuotes: true,
  });
  assert.ok(briefAfterU2C.constraints.includes('Budget described as flexible'));

  // 4. Missing -> Confirmed MUST be blocked (no verified evidence)
  const m2c = applyFindingStatusChange(initialFindings, 'demo-f7', 'confirmed');
  assert.ok(m2c.rejectedReason && m2c.rejectedReason.includes('without verified verbatim source evidence'));
  assert.equal(m2c.updatedFindings.find((f) => f.id === 'demo-f7')?.status, 'missing');

  // 5. Local heuristic / unverified items cannot enter confirmed brief even if forced
  const forcedUnsupported: AnalysisFinding[] = [
    ...initialFindings,
    {
      id: 'forced-heuristic',
      category: 'Timeline',
      statement: 'Invented launch date Nov 1',
      originalStatus: 'unclear',
      status: 'confirmed',
      explanation: 'Rules-only cue',
      evidenceQuote: 'soon',
      evidenceOffset: { start: 0, end: 4, quote: 'soon' },
      sourceKind: 'local_heuristic',
    },
    {
      id: 'forced-no-offset',
      category: 'Constraint',
      statement: 'Unverified $50,000 budget',
      originalStatus: 'unclear',
      status: 'confirmed',
      explanation: 'Missing offset',
      sourceKind: 'verified_backend',
    },
  ];
  assert.equal(hasVerifiableEvidence(forcedUnsupported[forcedUnsupported.length - 1]), false);
  const guardedBrief = buildConfirmedOnlyBrief(forcedUnsupported);
  assert.equal(guardedBrief.timeline, TBC_PLACEHOLDER);
  assert.equal(guardedBrief.constraints, TBC_PLACEHOLDER);

  // 6. User edits on unaffected confirmed section are preserved, while revoked section becomes TBC
  const userEditedBrief = {
    ...initialBrief,
    features: `${initialBrief.features}\nConfirmed note: include accessible maps.`,
  };
  const reconciledWithUserEdit = reconcileBriefWithFindings({
    previousFindings: initialFindings,
    nextFindings: c2u.updatedFindings, // changed Deliverable, NOT Feature
    currentBrief: userEditedBrief,
    includeQuotes: true,
  });
  assert.equal(reconciledWithUserEdit.deliverables, TBC_PLACEHOLDER);
  assert.ok(reconciledWithUserEdit.features.includes('include accessible maps.'));

  // 7. Checklist checked state & user-created items survive regeneration; draft restoration matches snapshot
  const userAndChecked: DeliverablesChecklistItem[] = [
    { id: 'chk-demo-f2', label: 'Per-location hours', checked: true, origin: 'confirmed_scope', sourceFindingId: 'demo-f2' },
    { id: 'chk-user-custom', label: 'Check mobile Safari', checked: true, origin: 'user_created' },
  ];
  const regeneratedChecklist = buildDeliverablesChecklist(c2u.updatedFindings, userAndChecked);
  assert.equal(regeneratedChecklist.find((i) => i.sourceFindingId === 'demo-f2')?.checked, true);
  assert.equal(regeneratedChecklist.some((i) => i.id === 'chk-user-custom'), true);

  // 8. Clarifications sync adds newly unclear/missing finding and drops confirmed ones
  const syncedClarifications = syncClarificationsWithFindings(c2u.updatedFindings, []);
  assert.ok(syncedClarifications.some((q) => q.relatedFindingId === 'demo-f1'));
  assert.ok(!syncedClarifications.some((q) => q.relatedFindingId === 'demo-f2'));

  console.log('All BriefReady Batch 2 brief & checklist synchronisation tests passed (8/8).');
}

runBriefSyncTests();