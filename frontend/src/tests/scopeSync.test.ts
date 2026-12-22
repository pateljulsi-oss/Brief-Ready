import assert from 'node:assert/strict';
import {
  createSampleChangeRequest,
  DEMO_CONFIRMED_CHECKLIST,
  DEMO_ORIGINAL_BRIEF_FIELDS,
} from '../data/demoFixtures.ts';
import type {
  DeliverablesChecklistItem,
  EditableBriefFields,
  ScopeComparisonEntry,
} from '../types/index.ts';
import { TBC_PLACEHOLDER } from '../utils/briefBuilder.ts';
import {
  calculateScopeImpact,
  decideChangeRequest,
  decideScopeComparisonEntry,
} from '../utils/scopeSync.ts';

function runScopeSyncTests() {
  // 1. Multiline removal removes ONLY target item and preserves neighbouring items
  const multiBrief: EditableBriefFields = {
    ...DEMO_ORIGINAL_BRIEF_FIELDS,
    features: 'Online checkout\nCustomer login\nNewsletter signup',
  };
  const multiChecklist: DeliverablesChecklistItem[] = [
    { id: 'c1', label: 'Online checkout', checked: false, origin: 'confirmed_scope' },
    { id: 'c2', label: 'Customer login', checked: true, origin: 'confirmed_scope' },
    { id: 'c3', label: 'Newsletter signup', checked: false, origin: 'confirmed_scope' },
  ];

  const remCheckoutEntry: ScopeComparisonEntry = {
    id: 'rem-checkout',
    kind: 'removed',
    area: 'Remove Online checkout',
    targetBriefSection: 'features',
    beforeText: 'Online checkout',
    afterText: 'Remove online checkout.',
    potentialImpact: 'Drops checkout.',
    evidenceNote: 'Verified baseline match',
    reviewState: 'proposed',
  };

  // Internal approval MUST NOT alter baseline
  const internalRem = decideScopeComparisonEntry({
    entries: [remCheckoutEntry],
    history: [],
    currentBrief: multiBrief,
    currentChecklist: multiChecklist,
    entryId: 'rem-checkout',
    reviewState: 'approved',
    approvalStage: 'internal_recorded',
  });
  assert.equal(internalRem.baselineUpdated, false);
  assert.equal(internalRem.briefFields.features, multiBrief.features);

  // Client-confirmed removal updates baseline accurately and preserves neighbours
  const clientRem = decideScopeComparisonEntry({
    entries: internalRem.entries,
    history: internalRem.history,
    currentBrief: internalRem.briefFields,
    currentChecklist: internalRem.checklist,
    entryId: 'rem-checkout',
    reviewState: 'approved',
    approvalStage: 'client_confirmed',
  });
  assert.equal(clientRem.baselineUpdated, true);
  assert.equal(clientRem.briefFields.features, 'Customer login\nNewsletter signup');
  assert.equal(clientRem.checklist.length, 2);
  assert.ok(!clientRem.checklist.some((c) => c.label === 'Online checkout'));
  assert.ok(clientRem.checklist.some((c) => c.label === 'Customer login'));

  // 2. Removal of a MISSING item MUST NOT set appliedToBaseline=true or baselineUpdated=true
  const missingRemEntry: ScopeComparisonEntry = {
    id: 'rem-missing',
    kind: 'removed',
    area: 'Remove dark mode',
    targetBriefSection: 'features',
    beforeText: 'Mobile dark mode',
    afterText: 'Remove mobile dark mode.',
    potentialImpact: 'Missing target.',
    evidenceNote: 'Not found',
    reviewState: 'proposed',
  };
  const missingAttempt = decideScopeComparisonEntry({
    entries: [missingRemEntry],
    history: [],
    currentBrief: clientRem.briefFields,
    currentChecklist: clientRem.checklist,
    entryId: 'rem-missing',
    reviewState: 'approved',
    approvalStage: 'client_confirmed',
  });
  assert.equal(missingAttempt.baselineUpdated, false);
  assert.equal(
    missingAttempt.entries.find((e) => e.id === 'rem-missing')?.appliedToBaseline,
    false
  );
  assert.equal(
    missingAttempt.entries.find((e) => e.id === 'rem-missing')?.reviewState,
    'proposed'
  );

  // 3. Ambiguous removal across two distinct items MUST NOT silently delete either
  const loginBrief: EditableBriefFields = {
    ...DEMO_ORIGINAL_BRIEF_FIELDS,
    features: 'Customer login\nAdmin login\nNewsletter signup',
  };
  const ambigRemEntry: ScopeComparisonEntry = {
    id: 'rem-ambig',
    kind: 'removed',
    area: 'Remove login',
    targetBriefSection: 'features',
    beforeText: 'login',
    afterText: 'Remove login.',
    potentialImpact: 'Ambiguous.',
    evidenceNote: 'Multiple matches',
    reviewState: 'proposed',
  };
  const ambigAttempt = decideScopeComparisonEntry({
    entries: [ambigRemEntry],
    history: [],
    currentBrief: loginBrief,
    currentChecklist: [],
    entryId: 'rem-ambig',
    reviewState: 'approved',
    approvalStage: 'client_confirmed',
  });
  assert.equal(ambigAttempt.baselineUpdated, false);
  assert.equal(ambigAttempt.briefFields.features, loginBrief.features);

  // 4. Duplicate item handling removes one occurrence safely without corrupting others
  const dupBrief: EditableBriefFields = {
    ...DEMO_ORIGINAL_BRIEF_FIELDS,
    features: 'Online checkout\nCustomer login\nOnline checkout',
  };
  const dupResult = decideScopeComparisonEntry({
    entries: [remCheckoutEntry],
    history: [],
    currentBrief: dupBrief,
    currentChecklist: [],
    entryId: 'rem-checkout',
    reviewState: 'approved',
    approvalStage: 'client_confirmed',
  });
  assert.equal(dupResult.baselineUpdated, true);
  assert.equal(dupResult.briefFields.features, 'Customer login\nOnline checkout');

  // 5. Multiple simultaneous removals from the same multiline section
  const remNewsletterEntry: ScopeComparisonEntry = {
    id: 'rem-news',
    kind: 'removed',
    area: 'Remove Newsletter signup',
    targetBriefSection: 'features',
    beforeText: 'Newsletter signup',
    afterText: 'Remove newsletter signup.',
    potentialImpact: 'Drops newsletter.',
    evidenceNote: 'Verified baseline match',
    reviewState: 'proposed',
  };
  const afterSecondRemoval = decideScopeComparisonEntry({
    entries: [remNewsletterEntry],
    history: clientRem.history,
    currentBrief: clientRem.briefFields,
    currentChecklist: clientRem.checklist,
    entryId: 'rem-news',
    reviewState: 'approved',
    approvalStage: 'client_confirmed',
  });
  assert.equal(afterSecondRemoval.briefFields.features, 'Customer login');

  // 6. Modification followed by removal removes the modified text cleanly -> TBC
  const modEntry: ScopeComparisonEntry = {
    id: 'mod-pages',
    kind: 'modified',
    area: 'Core pages',
    targetBriefSection: 'deliverables',
    beforeText: 'Five core pages: Home, Menu, Catering, Our Story, and Visit Us.',
    afterText: 'Six core pages including Wholesale.',
    potentialImpact: 'Adds Wholesale page.',
    evidenceNote: 'Verified',
    reviewState: 'proposed',
  };
  const afterMod = decideScopeComparisonEntry({
    entries: [modEntry],
    history: [],
    currentBrief: DEMO_ORIGINAL_BRIEF_FIELDS,
    currentChecklist: DEMO_CONFIRMED_CHECKLIST,
    entryId: 'mod-pages',
    reviewState: 'approved',
    approvalStage: 'client_confirmed',
  });
  assert.equal(afterMod.briefFields.deliverables, 'Six core pages including Wholesale.');

  const remModifiedEntry: ScopeComparisonEntry = {
    id: 'rem-mod-pages',
    kind: 'removed',
    area: 'Remove Six core pages',
    targetBriefSection: 'deliverables',
    beforeText: 'Six core pages including Wholesale.',
    afterText: 'Drop pages.',
    potentialImpact: 'Removes deliverables.',
    evidenceNote: 'Verified',
    reviewState: 'proposed',
  };
  const afterModThenRem = decideScopeComparisonEntry({
    entries: [remModifiedEntry],
    history: afterMod.history,
    currentBrief: afterMod.briefFields,
    currentChecklist: afterMod.checklist,
    entryId: 'rem-mod-pages',
    reviewState: 'approved',
    approvalStage: 'client_confirmed',
  });
  assert.equal(afterModThenRem.briefFields.deliverables, TBC_PLACEHOLDER);

  // 7. Declined removal does not change baseline, and reopening approved removal restores it
  const declinedRem = decideScopeComparisonEntry({
    entries: [remCheckoutEntry],
    history: [],
    currentBrief: multiBrief,
    currentChecklist: multiChecklist,
    entryId: 'rem-checkout',
    reviewState: 'declined',
    approvalStage: 'approval_requested',
  });
  assert.equal(declinedRem.baselineUpdated, false);
  assert.equal(declinedRem.briefFields.features, multiBrief.features);

  const reopenedRem = decideScopeComparisonEntry({
    entries: clientRem.entries,
    history: clientRem.history,
    currentBrief: clientRem.briefFields,
    currentChecklist: clientRem.checklist,
    entryId: 'rem-checkout',
    reviewState: 'proposed',
    approvalStage: 'approval_requested',
  });
  assert.equal(reopenedRem.baselineUpdated, true);
  assert.ok(reopenedRem.briefFields.features.includes('Online checkout'));

  // 8. Impact calculation & ChangeRequest approval/reopen
  const impact = calculateScopeImpact([remCheckoutEntry, modEntry]);
  assert.equal(impact.removedCount, 1);
  assert.equal(impact.modifiedCount, 1);
  assert.equal(impact.overallRiskLevel, 'medium');

  const cr = {
    ...createSampleChangeRequest('2026-12-21T10:00:00Z'),
    targetBriefSection: 'features' as const,
    approvalStage: 'approval_requested' as const,
  };
  const crClient = decideChangeRequest({
    records: [cr],
    currentBrief: DEMO_ORIGINAL_BRIEF_FIELDS,
    currentChecklist: DEMO_CONFIRMED_CHECKLIST,
    recordId: cr.id,
    nextStatus: 'approved',
    approvalStage: 'client_confirmed',
  });
  assert.equal(crClient.baselineUpdated, true);
  assert.ok(crClient.briefFields.features.includes('Add allergen filter tags'));

  console.log('All BriefReady Batch 3 scope removal & sync tests passed (8/8).');
}

runScopeSyncTests();