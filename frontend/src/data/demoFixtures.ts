import type {
  AnalysisFinding,
  ChangeRequestRecord,
  ClarificationQuestion,
  DeliverablesChecklistItem,
  EditableBriefFields,
  ScopeComparisonEntry,
} from '../types';
import { findVerbatimOffset } from '../utils/textAnalysis';
import { SAMPLE_REQUESTS } from './sampleRequests';

export const DEMO_BAKERY_REQUEST = SAMPLE_REQUESTS[0];

const RAW_DEMO_FINDINGS: Omit<AnalysisFinding, 'evidenceOffset'>[] = [
  {
    id: 'demo-f1',
    category: 'Deliverable',
    statement:
      'Five core website pages: Home, Menu, Catering, Our Story, and Visit Us.',
    originalStatus: 'confirmed',
    status: 'confirmed',
    explanation:
      'Explicitly enumerated in the client inquiry with exact page names.',
    evidenceQuote:
      'We need a new website with Home, Menu, Catering, Our Story, and Visit Us pages.',
    sourceKind: 'demo_fixture',
  },
  {
    id: 'demo-f2',
    category: 'Feature',
    statement: 'Per-location opening hours and map link for both bakery shops.',
    originalStatus: 'confirmed',
    status: 'confirmed',
    explanation: 'Directly stated requirement covering both physical locations.',
    evidenceQuote: 'Each location needs its own opening hours and map link.',
    sourceKind: 'demo_fixture',
  },
  {
    id: 'demo-f3',
    category: 'Feature',
    statement:
      'Self-serve seasonal menu editing so staff can update items without a developer.',
    originalStatus: 'confirmed',
    status: 'confirmed',
    explanation:
      'Clear functional expectation indicating CMS or lightweight menu editing.',
    evidenceQuote:
      'Our team should be able to update seasonal menus ourselves without calling a developer every week.',
    sourceKind: 'demo_fixture',
  },
  {
    id: 'demo-f4',
    category: 'Ambiguity',
    statement: 'Celebration cake online ordering vs. inquiry form only.',
    originalStatus: 'unclear',
    status: 'unclear',
    explanation:
      'Client expressed a tentative wish without committing to online payments, inventory rules, or pickup scheduling.',
    evidenceQuote:
      'We would also like customers to be able to order celebration cakes online if possible, or at least send us an inquiry with date and guest count.',
    relatedQuestion:
      'Should version one use a celebration-cake inquiry form (no payment), or full online checkout with pickup slots?',
    sourceKind: 'demo_fixture',
  },
  {
    id: 'demo-f5',
    category: 'Ambiguity',
    statement: 'Photography readiness and image selection responsibility.',
    originalStatus: 'unclear',
    status: 'unclear',
    explanation:
      'Does not establish whether shooting, editing, or curating photos is inside project scope.',
    evidenceQuote:
      'We have a few photos from last year and can probably shoot more before launch, though we might need help selecting them.',
    relatedQuestion:
      'Will your team provide final edited photography, or should image selection and photography be quoted separately?',
    sourceKind: 'demo_fixture',
  },
  {
    id: 'demo-f6',
    category: 'Constraint',
    statement: 'Budget described as flexible with no agreed upper limit.',
    originalStatus: 'unclear',
    status: 'unclear',
    explanation:
      '“Flexible” gives no workable constraint for choosing between an inquiry form and full e-commerce.',
    evidenceQuote:
      'budget is flexible as long as it feels right for a small family business.',
    relatedQuestion:
      'What approximate budget range feels comfortable for phase one?',
    sourceKind: 'demo_fixture',
  },
  {
    id: 'demo-f7',
    category: 'Timeline',
    statement: 'Target launch date before second shop opens.',
    originalStatus: 'missing',
    status: 'missing',
    explanation:
      'No calendar date is stated; “early autumn” is too broad for milestone planning.',
    relatedQuestion:
      'What is the exact opening date for the second location and target website launch date?',
    sourceKind: 'demo_fixture',
  },
  {
    id: 'demo-f8',
    category: 'Responsibility',
    statement: 'Hosting, domain ownership, copy approval owner, and revision rounds.',
    originalStatus: 'missing',
    status: 'missing',
    explanation:
      'No mention of domain registrar access, copywriting ownership, or number of included revision rounds.',
    relatedQuestion:
      'Who owns the domain/hosting account, who approves final copy, and how many revision rounds should we include?',
    sourceKind: 'demo_fixture',
  },
  {
    id: 'demo-f9',
    category: 'Definition of done',
    statement: 'Launch acceptance criteria and staff handover training.',
    originalStatus: 'missing',
    status: 'missing',
    explanation:
      'Completion criteria and menu-editing training expectations were not stated.',
    relatedQuestion:
      'What confirms the website is ready to sign off and launch?',
    sourceKind: 'demo_fixture',
  },
];

export function buildDemoBakeryFindings(): AnalysisFinding[] {
  return RAW_DEMO_FINDINGS.map((finding) => ({
    ...finding,
    evidenceOffset: finding.evidenceQuote
      ? findVerbatimOffset(DEMO_BAKERY_REQUEST.text, finding.evidenceQuote)
      : undefined,
  }));
}

/**
 * Only confirmed facts populate initial scope fields.
 * Unresolved sections default strictly to "To be confirmed".
 */
export const DEMO_ORIGINAL_BRIEF_FIELDS: EditableBriefFields = {
  overview:
    'Mobile-friendly website refresh for Alder Street Bakery supporting a second neighbourhood location.',
  deliverables:
    'Five core pages: Home, Menu, Catering, Our Story, and Visit Us.',
  features:
    'Separate opening hours and map link per location; self-serve seasonal menu editing for bakery staff.',
  constraints: 'To be confirmed',
  timeline: 'To be confirmed',
  responsibilities: 'To be confirmed',
  definitionOfDone: 'To be confirmed',
};

/**
 * Generated strictly from confirmed deliverable/feature findings only.
 */
export const DEMO_CONFIRMED_CHECKLIST: DeliverablesChecklistItem[] = [
  {
    id: 'chk-1',
    label: 'Responsive pages: Home, Menu, Catering, Our Story, Visit Us',
    checked: false,
    origin: 'confirmed_scope',
    sourceFindingId: 'demo-f1',
  },
  {
    id: 'chk-2',
    label: 'Separate opening hours and map links for both bakery locations',
    checked: false,
    origin: 'confirmed_scope',
    sourceFindingId: 'demo-f2',
  },
  {
    id: 'chk-3',
    label: 'Staff-editable seasonal menu section (CMS workflow)',
    checked: false,
    origin: 'confirmed_scope',
    sourceFindingId: 'demo-f3',
  },
];

export const DEMO_CLARIFICATION_QUESTIONS: ClarificationQuestion[] = [
  {
    id: 'cl-1',
    topic: 'Cake Ordering Scope',
    question:
      'Should version one use a celebration-cake inquiry form (no payment), or do you require full online checkout with pickup slots?',
    reason:
      'Online payments, lead-time rules, and tax handling materially change timeline and budget.',
    relatedFindingId: 'demo-f4',
    relatedQuote:
      'order celebration cakes online if possible, or at least send us an inquiry with date and guest count',
    priority: 'High',
    resolutionStatus: 'unresolved',
    humanReviewed: false,
  },
  {
    id: 'cl-2',
    topic: 'Timeline & Budget',
    question:
      'What is the exact opening date for the second location, and what approximate budget range feels comfortable for phase one?',
    reason:
      'Concrete dates and budget guardrails determine whether optional features fit launch scope.',
    relatedFindingId: 'demo-f7',
    relatedQuote: 'live before the second shop opens, and budget is flexible',
    priority: 'High',
    resolutionStatus: 'unresolved',
    humanReviewed: false,
  },
  {
    id: 'cl-3',
    topic: 'Content & Photography',
    question:
      'Will your team provide final written copy and edited photos for all five pages, or would you like copywriting and image curation scoped separately?',
    reason:
      'Content readiness commonly affects small-business website launch schedules.',
    relatedFindingId: 'demo-f5',
    relatedQuote:
      'can probably shoot more before launch, though we might need help selecting them',
    priority: 'Medium',
    resolutionStatus: 'unresolved',
    humanReviewed: false,
  },
  {
    id: 'cl-4',
    topic: 'Hosting, Revisions & Sign-Off',
    question:
      'Who manages domain/hosting access, how many revision rounds should be included, and what confirms final sign-off?',
    reason:
      'Prevents handover surprises and unbounded revision cycles at launch.',
    relatedFindingId: 'demo-f8',
    priority: 'Medium',
    resolutionStatus: 'unresolved',
    humanReviewed: false,
  },
];

export const DEMO_SCOPE_COMPARISON: ScopeComparisonEntry[] = [
  {
    id: 'sc-1',
    kind: 'added',
    area: 'Online checkout for celebration cakes',
    afterText:
      'Client follow-up asks for full Stripe payment and pickup-window calendar at checkout.',
    potentialImpact:
      'Adds payment setup, order-confirmation emails, pickup scheduling logic, and testing effort.',
    evidenceNote: 'Illustrative demo revision (not from a live backend diff).',
    reviewState: 'proposed',
  },
  {
    id: 'sc-2',
    kind: 'modified',
    area: 'Seasonal menu editing',
    beforeText: 'Shared editable seasonal menu for bakery staff.',
    afterText:
      'Separate menu availability toggles per bakery location (Alder St vs. River Rd).',
    potentialImpact:
      'Changes CMS schema from one shared list to location-scoped menu items.',
    evidenceNote: 'Illustrative demo revision requiring client confirmation.',
    reviewState: 'proposed',
  },
  {
    id: 'sc-3',
    kind: 'removed',
    area: 'Printed catering PDF menu generator',
    beforeText: 'Mentioned during initial discovery note as a nice-to-have export.',
    afterText: 'Dropped from phase-one draft revision to protect autumn launch.',
    potentialImpact: 'Reduces build complexity while preserving web catering page.',
    evidenceNote: 'Previously reviewed in illustrative demo workflow.',
    reviewState: 'approved',
  },
];

export function createSampleChangeRequest(nowIso: string): ChangeRequestRecord {
  return {
    id: 'cr-demo-01',
    title: 'Add allergen filter tags to seasonal menu page (Demo)',
    description:
      'Client requested vegan, gluten-free, and nut-free filter toggles on the Menu page after reviewing the initial layout.',
    relatedScopeItem: 'Deliverable: Menu page & self-serve seasonal menu',
    impactSummary:
      'Adds allergen fields in CMS entries plus client-side filter controls. Estimated impact to be confirmed before quoting.',
    status: 'proposed',
    createdAt: nowIso,
    updatedAt: nowIso,
    history: [
      {
        id: 'ev-demo-1',
        timestamp: nowIso,
        action: 'Sample change request created (awaiting human review)',
        note: 'Never auto-approved; requires explicit client confirmation.',
      },
    ],
  };
}
