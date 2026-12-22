import type { SampleProjectBrief } from '../types';

export const SAMPLE_BRIEFS: SampleProjectBrief[] = [
  {
    id: 'sample-brief-bakery',
    title: 'Alder Street Bakery — Illustrative Sample Brief',
    projectType: 'Website',
    clientLabel: 'Demo Client (Illustrative Sample)',
    preparedNote:
      'Static illustrative example demonstrating how BriefReady structures evidence quotations, confirmed scope, and open clarifications. Analyse a request in Analyse Request to generate a brief from your own project text.',
    overview:
      'A mobile-friendly website refresh supporting a second neighbourhood bakery location, editable seasonal menus, and an undecided celebration-cake ordering workflow.',
    sourceExcerpt:
      '“We need a new website with Home, Menu, Catering, Our Story, and Visit Us pages. Each location needs its own opening hours and map link… We would also like customers to be able to order celebration cakes online if possible, or at least send us an inquiry with date and guest count.”',
    items: [
      {
        id: 'ev-1',
        category: 'confirmed',
        statement: 'Five core website pages: Home, Menu, Catering, Our Story, and Visit Us.',
        evidenceQuote:
          'We need a new website with Home, Menu, Catering, Our Story, and Visit Us pages.',
        note: 'Directly quoted from the client email.',
      },
      {
        id: 'ev-2',
        category: 'confirmed',
        statement: 'Separate opening hours and map link for each bakery location.',
        evidenceQuote: 'Each location needs its own opening hours and map link.',
        note: 'Explicitly requested for both locations.',
      },
      {
        id: 'ev-3',
        category: 'confirmed',
        statement: 'Self-serve menu editing capability for non-technical bakery staff.',
        evidenceQuote:
          'Our team should be able to update seasonal menus ourselves without calling a developer every week.',
        note: 'Indicates a CMS or simple editing workflow is required.',
      },
      {
        id: 'ev-4',
        category: 'unclear',
        statement: 'Celebration cake ordering vs. inquiry form only.',
        evidenceQuote:
          'We would also like customers to be able to order celebration cakes online if possible, or at least send us an inquiry with date and guest count.',
        note: 'Client expressed a preference without committing to online payments or pickup scheduling.',
      },
      {
        id: 'ev-5',
        category: 'unclear',
        statement: 'Photography readiness and image curation scope.',
        evidenceQuote:
          'We have a few photos from last year and can probably shoot more before launch, though we might need help selecting them.',
        note: 'Does not specify whether photography or photo editing is included in scope.',
      },
      {
        id: 'ev-6',
        category: 'missing',
        statement: 'Exact launch date, budget range, and domain/hosting ownership.',
        note: 'Client mentions “early autumn” and “budget is flexible” with no concrete figures or technical handover details.',
      },
      {
        id: 'ev-7',
        category: 'missing',
        statement: 'Approval owner and final copy responsibility for the five pages.',
        note: 'No mention of who writes or signs off on Catering and Our Story page copy.',
      },
    ],
    clarifications: [
      {
        id: 'cl-1',
        topic: 'Cake Ordering Scope',
        question:
          'Should version one use a celebration-cake inquiry form (no payment), or do you require full online checkout with pickup slots?',
        whyItMatters:
          'Full e-commerce introduces payment setup, lead-time rules, and tax handling that materially change timeline and cost.',
        relatedQuote:
          'order celebration cakes online if possible, or at least send us an inquiry with date and guest count',
        priority: 'High',
      },
      {
        id: 'cl-2',
        topic: 'Timeline & Budget',
        question:
          'What is the target opening date for the second location, and what approximate budget range would feel comfortable?',
        whyItMatters:
          'Concrete dates and budget guardrails determine whether custom photography or checkout features fit phase one.',
        relatedQuote: 'live before the second shop opens, and budget is flexible',
        priority: 'High',
      },
      {
        id: 'cl-3',
        topic: 'Content & Photography',
        question:
          'Will your team provide final written copy and edited photos for all five pages, or would you like copywriting and image selection scoped separately?',
        whyItMatters:
          'Content readiness is the most common cause of schedule delays during small-business website builds.',
        relatedQuote: 'can probably shoot more before launch, though we might need help selecting them',
        priority: 'Medium',
      },
      {
        id: 'cl-4',
        topic: 'Menu Editing Access',
        question:
          'How many staff members need permission to edit seasonal menus, and do both locations carry identical items?',
        whyItMatters:
          'Confirms whether a single shared menu or per-location item availability is needed inside the CMS.',
        priority: 'Low',
      },
    ],
  },
];