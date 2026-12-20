import type {
  FindingCategory,
  ProjectType,
  RequirementStatus,
} from '../types';
import { SAMPLE_REQUESTS } from './sampleRequests';

export type FixtureCoverageTag =
  | 'ambiguous'
  | 'detailed'
  | 'mixed_clarity'
  | 'non_english_flavoured'
  | 'too_short'
  | 'missing_decisions'
  | 'vague_terminology'
  | 'conflicting_requirements';

export interface ExpectedFixtureFinding {
  category: FindingCategory;
  expectedStatus: RequirementStatus;
  summary: string;
  /** Must appear verbatim in inputText for confirmed/unclear quote checks. */
  evidenceQuote?: string;
}

export interface EvaluationFixture {
  id: string;
  label: string;
  coverageTags: FixtureCoverageTag[];
  projectType: ProjectType;
  inputText: string;
  /** Expected outcome of client-side validateClientRequest(). */
  expectedValidationValid: boolean;
  expectedFindings: ExpectedFixtureFinding[];
  expectedClarifications: string[];
  notes: string;
}

/**
 * 16 evaluation fixtures aligned with the BriefReady Updated Solution Proposal PDF.
 * These are deterministic reference test cases — NOT measured AI accuracy results.
 */
export const EVALUATION_FIXTURES: EvaluationFixture[] = [
  {
    id: 'fx-01-judge-modern-website',
    label: 'Modern website quickly (Proposal demo scenario)',
    coverageTags: ['ambiguous', 'vague_terminology', 'missing_decisions'],
    projectType: 'Website',
    inputText:
      "Build a modern website quickly. Needs to look simple, and we want it like our competitor's. I'll send the logo. Launch before the end of the month.",
    expectedValidationValid: true,
    expectedFindings: [
      {
        category: 'Responsibility',
        expectedStatus: 'confirmed',
        summary: 'Client will supply the logo.',
        evidenceQuote: "I'll send the logo.",
      },
      {
        category: 'Timeline',
        expectedStatus: 'unclear',
        summary: 'Relative deadline without an exact calendar date.',
        evidenceQuote: 'Launch before the end of the month.',
      },
      {
        category: 'Ambiguity',
        expectedStatus: 'unclear',
        summary: 'Subjective visual descriptors and unnamed competitor reference.',
        evidenceQuote:
          "Build a modern website quickly. Needs to look simple, and we want it like our competitor's.",
      },
      {
        category: 'Deliverable',
        expectedStatus: 'missing',
        summary: 'Page count and list of pages are not specified.',
      },
      {
        category: 'Definition of done',
        expectedStatus: 'missing',
        summary: 'Revision rounds and acceptance criteria are not stated.',
      },
    ],
    expectedClarifications: [
      'How many pages are needed and what are their names?',
      'Which competitor site do you mean, and what specific aspects should we reference?',
      'What exact calendar launch date applies?',
      'Who supplies final copy and photography?',
      'What defines final sign-off and how many revision rounds are included?',
    ],
    notes: 'Matches Section 21 judge demonstration scenario verbatim.',
  },
  {
    id: 'fx-02-detailed-saas-landing',
    label: 'Detailed SaaS launch page with specs',
    coverageTags: ['detailed'],
    projectType: 'Website',
    inputText:
      'We need a responsive 4-page marketing site (Home, Features, Pricing, Contact) built in Webflow. Our copywriter will deliver final text and SVG illustrations by 2026-10-12. Budget is capped at $6,500 USD. We own the domain on Cloudflare and will provide access at kickoff. Include 2 revision rounds. Launch deadline is 2026-11-06. Sign-off happens once Lighthouse accessibility passes 90+ and our founder approves staging.',
    expectedValidationValid: true,
    expectedFindings: [
      {
        category: 'Deliverable',
        expectedStatus: 'confirmed',
        summary: 'Responsive 4-page Webflow site: Home, Features, Pricing, Contact.',
        evidenceQuote:
          'We need a responsive 4-page marketing site (Home, Features, Pricing, Contact) built in Webflow.',
      },
      {
        category: 'Responsibility',
        expectedStatus: 'confirmed',
        summary: 'Client copywriter supplies final text and SVG illustrations by 2026-10-12.',
        evidenceQuote:
          'Our copywriter will deliver final text and SVG illustrations by 2026-10-12.',
      },
      {
        category: 'Constraint',
        expectedStatus: 'confirmed',
        summary: 'Budget capped at $6,500 USD.',
        evidenceQuote: 'Budget is capped at $6,500 USD.',
      },
      {
        category: 'Timeline',
        expectedStatus: 'confirmed',
        summary: 'Launch deadline set to 2026-11-06.',
        evidenceQuote: 'Launch deadline is 2026-11-06.',
      },
      {
        category: 'Definition of done',
        expectedStatus: 'confirmed',
        summary: 'Lighthouse accessibility 90+ and founder staging approval.',
        evidenceQuote:
          'Sign-off happens once Lighthouse accessibility passes 90+ and our founder approves staging.',
      },
    ],
    expectedClarifications: [
      'Please confirm whether the Contact page submits to email or a specific CRM.',
    ],
    notes: 'High-clarity benchmark with explicit dates, budget, owner, and sign-off.',
  },
  {
    id: 'fx-03-bakery-mixed',
    label: 'Alder Street Bakery refresh (mixed clarity)',
    coverageTags: ['mixed_clarity', 'missing_decisions'],
    projectType: 'Website',
    inputText: SAMPLE_REQUESTS[0].text,
    expectedValidationValid: true,
    expectedFindings: [
      {
        category: 'Deliverable',
        expectedStatus: 'confirmed',
        summary: 'Five pages: Home, Menu, Catering, Our Story, Visit Us.',
        evidenceQuote:
          'We need a new website with Home, Menu, Catering, Our Story, and Visit Us pages.',
      },
      {
        category: 'Feature',
        expectedStatus: 'confirmed',
        summary: 'Separate opening hours and map link per location.',
        evidenceQuote: 'Each location needs its own opening hours and map link.',
      },
      {
        category: 'Constraint',
        expectedStatus: 'unclear',
        summary: 'Budget described as flexible with no upper cap.',
        evidenceQuote:
          'budget is flexible as long as it feels right for a small family business.',
      },
      {
        category: 'Timeline',
        expectedStatus: 'missing',
        summary: 'No exact launch calendar date stated.',
      },
      {
        category: 'Responsibility',
        expectedStatus: 'missing',
        summary: 'Domain/hosting owner and revision rounds omitted.',
      },
    ],
    expectedClarifications: [
      'Should celebration cake ordering use an inquiry form or full online checkout?',
      'What exact date does the second location open?',
      'What budget range feels appropriate for phase one?',
    ],
    notes: 'Reuses SAMPLE_REQUESTS[0] (demo bakery fixture).',
  },
  {
    id: 'fx-04-physio-app-mixed',
    label: 'Physiotherapy companion mobile app',
    coverageTags: ['mixed_clarity', 'vague_terminology', 'missing_decisions'],
    projectType: 'Mobile App',
    inputText: SAMPLE_REQUESTS[1].text,
    expectedValidationValid: true,
    expectedFindings: [
      {
        category: 'Feature',
        expectedStatus: 'confirmed',
        summary: 'Exercise clips, daily completion tracking, and gentle reminders.',
        evidenceQuote:
          'Patients should be able to watch short exercise clips, tick off daily sets, and receive gentle reminders.',
      },
      {
        category: 'Ambiguity',
        expectedStatus: 'unclear',
        summary: 'Therapist dashboard scope left uncertain for v1.',
        evidenceQuote:
          'Eventually our therapists might want a way to see who has been keeping up, or swap out exercises remotely, though we are not sure if that belongs in version one.',
      },
      {
        category: 'Constraint',
        expectedStatus: 'missing',
        summary: 'Target platforms (iOS, Android, or both) are not specified.',
      },
      {
        category: 'Definition of done',
        expectedStatus: 'missing',
        summary: 'Beta testing criteria and compliance standards not specified.',
      },
    ],
    expectedClarifications: [
      'Should version one target iOS, Android, or both?',
      'Are therapist monitoring tools included in version one or deferred to phase two?',
      'What privacy or clinical data compliance rules apply?',
    ],
    notes: 'Reuses SAMPLE_REQUESTS[1].',
  },
  {
    id: 'fx-05-roastery-branding-mixed',
    label: 'Coffee roastery brand identity',
    coverageTags: ['mixed_clarity'],
    projectType: 'Design / Branding',
    inputText: SAMPLE_REQUESTS[2].text,
    expectedValidationValid: true,
    expectedFindings: [
      {
        category: 'Deliverable',
        expectedStatus: 'confirmed',
        summary: 'Primary logo, stamp mark, guidelines, and 3 bean-bag packaging templates.',
        evidenceQuote:
          'Deliverables we definitely need include a refreshed primary logo, secondary stamp mark, colour and type guidelines, and packaging templates for our three core 250g bean bags.',
      },
      {
        category: 'Deliverable',
        expectedStatus: 'confirmed',
        summary: 'Business cards and one-page wholesale lookbook PDF.',
        evidenceQuote:
          'We also need business cards and a one-page wholesale lookbook PDF to share with local cafes.',
      },
      {
        category: 'Constraint',
        expectedStatus: 'unclear',
        summary: 'Print dimensions and finishes not yet finalised.',
        evidenceQuote:
          'we will confirm exact bag dimensions and finish options soon.',
      },
      {
        category: 'Decision gap',
        expectedStatus: 'missing',
        summary: 'Number of initial concepts and export file formats omitted.',
      },
    ],
    expectedClarifications: [
      'How many initial logo/packaging concepts do you expect?',
      'What print-ready file formats does your local printer require?',
      'When will final bag dimensions and tasting notes be ready?',
    ],
    notes: 'Reuses SAMPLE_REQUESTS[2].',
  },
  {
    id: 'fx-06-docs-content-mixed',
    label: 'B2B scheduling product copy & onboarding docs',
    coverageTags: ['mixed_clarity', 'missing_decisions'],
    projectType: 'Content',
    inputText: SAMPLE_REQUESTS[3].text,
    expectedValidationValid: true,
    expectedFindings: [
      {
        category: 'Deliverable',
        expectedStatus: 'confirmed',
        summary: 'Homepage, pricing, features copy plus eight short onboarding guides.',
        evidenceQuote:
          'Specifically, we need copy for the homepage, pricing page, features overview, and eight short onboarding guides covering setup, calendar sync, reminders, and cancellations.',
      },
      {
        category: 'Responsibility',
        expectedStatus: 'unclear',
        summary: 'Ownership of annotated screenshots is unresolved.',
        evidenceQuote:
          'We are unsure yet whether the help articles need screenshots annotated by the writer or by our designer',
      },
      {
        category: 'Timeline',
        expectedStatus: 'missing',
        summary: 'Draft and final publication dates are missing.',
      },
    ],
    expectedClarifications: [
      'Who owns capturing and annotating screenshots?',
      'What word-count target applies to each onboarding guide?',
      'How many stakeholder approval rounds are required and by what date?',
    ],
    notes: 'Reuses SAMPLE_REQUESTS[3].',
  },
  {
    id: 'fx-07-hinglish-cafe-site',
    label: 'Hinglish / non-English-flavoured cafe inquiry',
    coverageTags: ['non_english_flavoured', 'ambiguous', 'vague_terminology'],
    projectType: 'Website',
    inputText:
      'Namaste ji, hume apne Surat cafe ke liye ek modern website chahiye jaldi. Home, menu aur WhatsApp order button zaroori hai. Photos hum next week bhej denge, budget thoda flexible hai—please best quote bhejna ASAP.',
    expectedValidationValid: true,
    expectedFindings: [
      {
        category: 'Feature',
        expectedStatus: 'confirmed',
        summary: 'WhatsApp ordering button and cafe menu/home pages mentioned.',
        evidenceQuote: 'Home, menu aur WhatsApp order button zaroori hai.',
      },
      {
        category: 'Ambiguity',
        expectedStatus: 'unclear',
        summary: 'Mixed Hindi-English phrasing with vague timeline/budget cues.',
        evidenceQuote: 'budget thoda flexible hai—please best quote bhejna ASAP.',
      },
      {
        category: 'Constraint',
        expectedStatus: 'missing',
        summary: 'Hosting account, domain ownership, and exact budget cap missing.',
      },
    ],
    expectedClarifications: [
      'Should the website copy be in English, Hindi, Gujarati, or bilingual?',
      'What exact launch date and budget range apply?',
      'Does menu pricing need frequent staff updates?',
    ],
    notes: 'Highlights documented English-only vague-lexicon limitation (PDF p. 17).',
  },
  {
    id: 'fx-08-european-multilingual-brand',
    label: 'European-flavoured atelier branding request',
    coverageTags: ['non_english_flavoured', 'mixed_clarity'],
    projectType: 'Design / Branding',
    inputText:
      'Bonjour — our Zürich & Lyon ceramic atelier needs a clean visual refresh before Noël. We already have a wordmark, so please keep it. Budget approx. €4.200. Need packaging stickers and a bilingual FR/EN lookbook PDF, plus final AI and CMYK print files.',
    expectedValidationValid: true,
    expectedFindings: [
      {
        category: 'Constraint',
        expectedStatus: 'confirmed',
        summary: 'Existing wordmark must be preserved.',
        evidenceQuote: 'We already have a wordmark, so please keep it.',
      },
      {
        category: 'Constraint',
        expectedStatus: 'unclear',
        summary: 'Approximate Euro budget without confirmation of taxes/print costs.',
        evidenceQuote: 'Budget approx. €4.200.',
      },
      {
        category: 'Timeline',
        expectedStatus: 'unclear',
        summary: 'Holiday deadline ("before Noël") lacks exact delivery date.',
        evidenceQuote: 'before Noël.',
      },
      {
        category: 'Decision gap',
        expectedStatus: 'missing',
        summary: 'Revision rounds and French translation provider omitted.',
      },
    ],
    expectedClarifications: [
      'Who provides final French and English copy for the lookbook?',
      'What exact date in November/December must print files be delivered?',
      'How many revision rounds should be included in the €4.200 scope?',
    ],
    notes: 'Tests Unicode accents, Euro currency symbols, and multilingual cues.',
  },
  {
    id: 'fx-09-too-short-rejected',
    label: 'Too short request (expects validation error)',
    coverageTags: ['too_short'],
    projectType: 'Other',
    inputText: 'Need a website ASAP.',
    expectedValidationValid: false,
    expectedFindings: [],
    expectedClarifications: [
      'Ask the client to describe the project goals, deliverables, and deadline.',
    ],
    notes: 'Under REQUEST_MIN_CHARS (30); must fail client validation cleanly.',
  },
  {
    id: 'fx-10-uber-for-plumbers',
    label: 'Short chat inquiry ("Uber for plumbers ASAP")',
    coverageTags: ['too_short', 'ambiguous', 'vague_terminology', 'missing_decisions'],
    projectType: 'Mobile App',
    inputText: 'Need an app like Uber for plumbers ASAP',
    expectedValidationValid: true,
    expectedFindings: [
      {
        category: 'Ambiguity',
        expectedStatus: 'unclear',
        summary: 'Analogy-based scope ("like Uber for plumbers") with ASAP timeline.',
        evidenceQuote: 'Need an app like Uber for plumbers ASAP',
      },
      {
        category: 'Constraint',
        expectedStatus: 'missing',
        summary: 'Platforms, roles, payments, and live tracking rules undefined.',
      },
      {
        category: 'Timeline',
        expectedStatus: 'missing',
        summary: 'No concrete target date provided.',
      },
    ],
    expectedClarifications: [
      'Which platforms (iOS, Android, web) are required for version one?',
      'Do customers and plumbers need separate apps or roles?',
      'Are live map tracking and in-app payments required at launch?',
      'What budget and target launch date do you have in mind?',
    ],
    notes: 'Matches PDF p. 3 target user WhatsApp example (39 chars — passes min length).',
  },
  {
    id: 'fx-11-missing-decisions-heavy',
    label: 'Request omitting nearly all project decisions',
    coverageTags: ['missing_decisions', 'ambiguous'],
    projectType: 'Website',
    inputText:
      'We are launching a new local tutoring service next season and want to put together a website where parents can learn about our classes and reach out to enrol.',
    expectedValidationValid: true,
    expectedFindings: [
      {
        category: 'Feature',
        expectedStatus: 'confirmed',
        summary: 'Parents can read about classes and submit an enrolment inquiry.',
        evidenceQuote:
          'where parents can learn about our classes and reach out to enrol.',
      },
      {
        category: 'Deliverable',
        expectedStatus: 'missing',
        summary: 'No page count or explicit sitemap provided.',
      },
      {
        category: 'Responsibility',
        expectedStatus: 'missing',
        summary: 'Content provider, hosting, and domain ownership missing.',
      },
      {
        category: 'Timeline',
        expectedStatus: 'missing',
        summary: '"Next season" gives no firm launch date.',
      },
      {
        category: 'Definition of done',
        expectedStatus: 'missing',
        summary: 'Revisions and acceptance criteria absent.',
      },
    ],
    expectedClarifications: [
      'What exact pages should be included?',
      'Who will write class descriptions and provide photos?',
      'Where should parent inquiries be sent (email, spreadsheet, CRM)?',
      'What is the firm launch date and budget range?',
    ],
    notes: 'Exercises all 8 Website decision-area gap rules.',
  },
  {
    id: 'fx-12-vague-lexicon-cluster',
    label: 'Dense vague-terminology stress test',
    coverageTags: ['vague_terminology', 'ambiguous'],
    projectType: 'Website',
    inputText:
      'Please build a modern, simple, clean, fast, user-friendly, professional, nice, intuitive, and scalable website. We need it live soon, ideally ASAP, so our team can start sharing it right away.',
    expectedValidationValid: true,
    expectedFindings: [
      {
        category: 'Ambiguity',
        expectedStatus: 'unclear',
        summary: 'All 11 local vague-lexicon terms appear without measurable targets.',
        evidenceQuote:
          'modern, simple, clean, fast, user-friendly, professional, nice, intuitive, and scalable',
      },
      {
        category: 'Timeline',
        expectedStatus: 'unclear',
        summary: 'Open-ended urgency ("soon", "ASAP") without a calendar date.',
        evidenceQuote: 'We need it live soon, ideally ASAP',
      },
    ],
    expectedClarifications: [
      'Which concrete metrics define "fast" and "scalable" for version one?',
      'Can you share 2–3 reference sites matching "modern" and "clean"?',
      'What exact launch date replaces "soon" and "ASAP"?',
    ],
    notes: 'Hits all 11 terms in VAGUE_TERM_RULES.',
  },
  {
    id: 'fx-13-conflicting-budget-scope',
    label: 'Conflicting low budget vs enterprise scope',
    coverageTags: ['conflicting_requirements', 'missing_decisions'],
    projectType: 'Mobile App',
    inputText:
      'Our total budget is strictly under $800 and we want zero ongoing maintenance or servers. At the same time, we need custom iOS and Android apps with real-time GPS dispatch, Stripe split payments, an admin analytics portal, and live customer chat.',
    expectedValidationValid: true,
    expectedFindings: [
      {
        category: 'Constraint',
        expectedStatus: 'confirmed',
        summary: 'Strict budget stated as under $800 with zero ongoing server preference.',
        evidenceQuote:
          'Our total budget is strictly under $800 and we want zero ongoing maintenance or servers.',
      },
      {
        category: 'Feature',
        expectedStatus: 'unclear',
        summary: 'Real-time dispatch, split payments, admin portal, and live chat conflict with budget/no-server constraint.',
        evidenceQuote:
          'custom iOS and Android apps with real-time GPS dispatch, Stripe split payments, an admin analytics portal, and live customer chat.',
      },
    ],
    expectedClarifications: [
      'Which single core workflow is essential for phase one if the budget stays fixed at $800?',
      'Are you open to recurring hosting/payment fees, or using an off-the-shelf booking tool instead of custom apps?',
    ],
    notes: 'Tests feasibility/constraint conflict detection without assuming scope.',
  },
  {
    id: 'fx-14-conflicting-timeline',
    label: 'Conflicting launch deadline and QA window',
    coverageTags: ['conflicting_requirements', 'ambiguous'],
    projectType: 'Website',
    inputText:
      'We have to launch the full redesigned store in 5 days by this Friday for a press release. Before launch, the team also requires two full weeks of beta testing with external customers and three stakeholder approval rounds.',
    expectedValidationValid: true,
    expectedFindings: [
      {
        category: 'Timeline',
        expectedStatus: 'unclear',
        summary: '5-day launch conflicts with 2 weeks of beta testing plus 3 approval rounds.',
        evidenceQuote:
          'launch the full redesigned store in 5 days by this Friday',
      },
      {
        category: 'Definition of done',
        expectedStatus: 'unclear',
        summary: 'Mandatory beta period and three review rounds exceed stated launch window.',
        evidenceQuote:
          'two full weeks of beta testing with external customers and three stakeholder approval rounds.',
      },
    ],
    expectedClarifications: [
      'Should Friday ship a minimal press landing page while the full store completes beta testing?',
      'Which milestone can move: the launch date or the two-week beta period?',
    ],
    notes: 'Demonstrates mutually exclusive timeline requirements.',
  },
  {
    id: 'fx-15-detailed-responsibility-split',
    label: 'Clear responsibilities, GDPR note, and revision cap',
    coverageTags: ['detailed'],
    projectType: 'Content',
    inputText:
      'Deliverable: 6 technical case studies (900–1,100 words each) in Markdown for our developer blog. We will supply SME interview recordings and brand voice guidelines on 2026-10-05. You handle interviewing, drafting, and 2 rounds of edits per article. Our marketing lead publishes into GitHub/CMS and gives final sign-off within 5 business days of delivery. Do not include unpublished customer names.',
    expectedValidationValid: true,
    expectedFindings: [
      {
        category: 'Deliverable',
        expectedStatus: 'confirmed',
        summary: 'Six Markdown case studies of 900–1,100 words each.',
        evidenceQuote:
          'Deliverable: 6 technical case studies (900–1,100 words each) in Markdown for our developer blog.',
      },
      {
        category: 'Responsibility',
        expectedStatus: 'confirmed',
        summary: 'Client supplies recordings/guidelines; writer drafts with 2 edit rounds; marketing lead publishes.',
        evidenceQuote:
          'Our marketing lead publishes into GitHub/CMS and gives final sign-off within 5 business days of delivery.',
      },
      {
        category: 'Constraint',
        expectedStatus: 'confirmed',
        summary: 'Unpublished customer names must be excluded.',
        evidenceQuote: 'Do not include unpublished customer names.',
      },
      {
        category: 'Timeline',
        expectedStatus: 'missing',
        summary: 'Final due date for all 6 articles is not stated.',
      },
    ],
    expectedClarifications: [
      'What are the target delivery dates for the first draft and final batch of six articles?',
    ],
    notes: 'Strong real-world Content engagement fixture with one real missing date.',
  },
  {
    id: 'fx-16-symbols-only-rejected',
    label: 'Punctuation / symbols noise (expects validation error)',
    coverageTags: ['too_short'],
    projectType: 'Other',
    inputText: '??? --- !!! *** /// === ... +++ @@@ ### $$$',
    expectedValidationValid: false,
    expectedFindings: [],
    expectedClarifications: [
      'Ask the user to paste readable project text describing their request.',
    ],
    notes: 'Longer than 30 chars but zero alphanumeric words; must fail validation cleanly.',
  },
];

export const ALL_FIXTURE_COVERAGE_TAGS: readonly FixtureCoverageTag[] = [
  'ambiguous',
  'detailed',
  'mixed_clarity',
  'non_english_flavoured',
  'too_short',
  'missing_decisions',
  'vague_terminology',
  'conflicting_requirements',
];
