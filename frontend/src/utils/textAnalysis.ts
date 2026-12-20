import type {
  MissingDecisionItem,
  ProjectType,
  VagueTermFinding,
} from '../types';

export interface VagueTermRule {
  term: string;
  pattern: RegExp;
  reason: string;
  question: string;
}

export const VAGUE_TERM_RULES: VagueTermRule[] = [
  {
    term: 'Modern',
    pattern: /\bmodern\b/gi,
    reason: 'Visual taste varies widely between clients and teams.',
    question:
      'What visual references or qualities define “modern” for your audience (e.g., typography, layout density, colour tone)?',
  },
  {
    term: 'Simple',
    pattern: /\bsimple\b/gi,
    reason: 'May mean minimal design, fewer features, or lower engineering effort.',
    question:
      'When you describe it as “simple”, which features are essential for version one and which can wait?',
  },
  {
    term: 'Clean',
    pattern: /\bclean\b/gi,
    reason: 'Subjective aesthetic adjective without concrete design criteria.',
    question:
      'Can you share 1–2 examples of layouts that feel “clean” to you so we align on spacing and visual weight?',
  },
  {
    term: 'Fast',
    pattern: /\bfast\b/gi,
    reason: 'Could describe page load performance, delivery turnaround, or checkout speed.',
    question:
      'Does “fast” refer to launch turnaround, runtime speed targets, or a streamlined user workflow?',
  },
  {
    term: 'ASAP',
    pattern: /\basap\b/gi,
    reason: 'Provides no enforceable deadline or milestone date.',
    question: 'What exact calendar date or event drives the “ASAP” launch goal?',
  },
  {
    term: 'Soon',
    pattern: /\bsoon\b/gi,
    reason: 'Open-ended timeframe that cannot be scheduled reliably.',
    question: 'What specific week or date do you mean by “soon” for delivery or decisions?',
  },
  {
    term: 'User-friendly',
    pattern: /\buser[- ]friendly\b/gi,
    reason: 'Usability depends on who the audience is and what tasks they perform most.',
    question:
      'Who are the primary users, and what top 2–3 actions must feel effortless for them?',
  },
  {
    term: 'Professional',
    pattern: /\bprofessional\b/gi,
    reason: 'Tone and polish differ across industries (e.g., editorial, corporate, playful).',
    question:
      'What tone or industry benchmark should guide the “professional” feel of this project?',
  },
  {
    term: 'Nice',
    pattern: /\bnice\b/gi,
    reason: 'Non-specific descriptor that cannot be tested against acceptance criteria.',
    question:
      'Which specific details would make the finished outcome feel right for your team?',
  },
  {
    term: 'Intuitive',
    pattern: /\bintuitive\b/gi,
    reason: 'What feels obvious depends on user familiarity and onboarding context.',
    question:
      'Are there any workflows your audience already knows that we should mirror to keep things intuitive?',
  },
  {
    term: 'Scalable',
    pattern: /\bscalable\b/gi,
    reason: 'Architecture and cost differ drastically depending on actual growth targets.',
    question:
      'What realistic traffic, content volume, or user count should version one be designed to handle?',
  },
];

/**
 * Deterministic, client-side vague-term scan using genuine character offsets in `text`.
 * Clearly labelled as local heuristic assistance — NOT AI verification.
 */
export function detectVagueTerms(text: string): VagueTermFinding[] {
  if (!text.trim()) return [];
  const findings: VagueTermFinding[] = [];

  for (const rule of VAGUE_TERM_RULES) {
    const matcher = new RegExp(rule.pattern.source, rule.pattern.flags);
    let match: RegExpExecArray | null = matcher.exec(text);
    while (match !== null) {
      findings.push({
        id: `vague_${rule.term.toLowerCase().replace(/\W+/g, '_')}_${match.index}`,
        term: rule.term,
        matchedText: match[0],
        start: match.index,
        end: match.index + match[0].length,
        reason: rule.reason,
        clarificationQuestion: rule.question,
        status: 'unclear',
      });
      match = matcher.exec(text);
    }
  }

  return findings.sort((a, b) => a.start - b.start);
}

interface DecisionAreaRule {
  area: string;
  cuePattern: RegExp;
  reason: string;
  question: string;
}

const DECISION_RULES_BY_TYPE: Record<ProjectType, DecisionAreaRule[]> = {
  Website: [
    {
      area: 'Page count',
      cuePattern: /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+pages?\b/i,
      reason: 'No explicit total page count was stated.',
      question: 'How many total pages are expected in the initial launch?',
    },
    {
      area: 'Page list',
      cuePattern: /\b(home|about|menu|catering|contact|pricing|services|visit us|blog)\b/i,
      reason: 'Specific page names or sitemap items should be confirmed.',
      question: 'Please confirm the exact list of pages included in phase one.',
    },
    {
      area: 'Features',
      cuePattern: /\b(form|booking|checkout|order|search|login|cms|map|newsletter|portal)\b/i,
      reason: 'Interactive website capabilities affect build effort and testing.',
      question: 'Which interactive features are required at launch versus optional later?',
    },
    {
      area: 'Content provider',
      cuePattern: /\b(copy|text|photos?|images?|content provider|we will write|already have)\b/i,
      reason: 'Unclear who supplies final written copy and visual assets.',
      question: 'Who is responsible for delivering final copy, images, and approvals?',
    },
    {
      area: 'Hosting / domain',
      cuePattern: /\b(host|hosting|domain|dns|server|ssl|vercel|netlify|wordpress|webflow|shopify)\b/i,
      reason: 'Platform, hosting account, and domain ownership are not defined.',
      question: 'Which platform or host will be used, and who owns the domain credentials?',
    },
    {
      area: 'Deadline',
      cuePattern: /\b(deadline|launch date|by\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|\d{4}-\d{2}-\d{2})\b/i,
      reason: 'No firm calendar launch date was confirmed.',
      question: 'What is the target launch date and any fixed external milestone?',
    },
    {
      area: 'Revisions',
      cuePattern: /\b(revision|revisions|feedback rounds?|rounds? of edits?)\b/i,
      reason: 'Number of included design or build revision rounds is unspecified.',
      question: 'How many structured revision rounds should be included in the quote?',
    },
    {
      area: 'Definition of done',
      cuePattern: /\b(definition of done|acceptance criteria|sign[- ]off|handover|qa)\b/i,
      reason: 'Completion criteria and final handover expectations are unstated.',
      question: 'What confirms the site is complete and ready for final sign-off?',
    },
  ],
  'Mobile App': [
    {
      area: 'Platforms',
      cuePattern: /\b(ios|android|iphone|ipad|cross[- ]platform|react native|flutter|swift|kotlin)\b/i,
      reason: 'Target operating systems (iOS, Android, or both) are not specified.',
      question: 'Should version one target iOS, Android, or both platforms?',
    },
    {
      area: 'Core functionality',
      cuePattern: /\b(watch|track|reminder|routine|notify|booking|feed|chat|offline|tick off)\b/i,
      reason: 'Primary v1 user journeys need explicit boundaries.',
      question: 'Which 3–5 core flows define version one of the app?',
    },
    {
      area: 'User roles',
      cuePattern: /\b(admin|therapist|patient|staff|customer|role|permission|manager|teacher|student)\b/i,
      reason: 'Different user roles affect authentication and screen scope.',
      question: 'Which distinct user roles need access in version one?',
    },
    {
      area: 'Data requirements',
      cuePattern: /\b(privacy|hipaa|gdpr|notes?|records?|database|sync|storage|encrypt|backup)\b/i,
      reason: 'Sensitivity, retention, and storage rules are not yet confirmed.',
      question: 'What data is stored, and are there compliance or privacy requirements?',
    },
    {
      area: 'Integrations',
      cuePattern: /\b(api|integration|calendar|stripe|payment|ehr|crm|push|email|sso|oauth)\b/i,
      reason: 'Third-party integrations frequently drive schedule and risk.',
      question: 'Which external systems or APIs must the app connect to?',
    },
    {
      area: 'Timeline',
      cuePattern: /\b(deadline|quarter|launch|by\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|beta|testflight)\b/i,
      reason: 'No concrete release or store-submission date is confirmed.',
      question: 'When do you need beta testing and app store submission completed?',
    },
  ],
  'Design / Branding': [
    {
      area: 'Deliverables',
      cuePattern: /\b(logo|mark|packaging|business card|pdf|lookbook|brand guide|guidelines|kit|template)\b/i,
      reason: 'Final design asset list should be explicitly enumerated.',
      question: 'Please confirm every deliverable required in this identity package.',
    },
    {
      area: 'Brand assets',
      cuePattern: /\b(existing logo|current palette|already have|brand assets|old logo|fonts?)\b/i,
      reason: 'Unclear which existing brand elements must be preserved vs replaced.',
      question: 'Are there existing logos, fonts, or colours that must be retained?',
    },
    {
      area: 'Design direction',
      cuePattern: /\b(warm|tactile|editorial|minimal|bold|playful|industrial|references?|moodboard|tone)\b/i,
      reason: 'Creative direction benefits from concrete visual anchors.',
      question: 'Can you share reference brands or adjectives to avoid?',
    },
    {
      area: 'Concepts',
      cuePattern: /\b(concepts?|directions?|options?|explorations?)\b/i,
      reason: 'Number of initial creative concepts is not stated.',
      question: 'How many initial creative directions do you expect to review?',
    },
    {
      area: 'Revisions',
      cuePattern: /\b(revision|revisions|rounds?|feedback)\b/i,
      reason: 'Revision limit and stakeholder consolidation rules are open.',
      question: 'How many revision rounds are included, and who consolidates feedback?',
    },
    {
      area: 'File formats',
      cuePattern: /\b(svg|png|pdf|eps|ai|figma|cmyk|pantone|print[- ]ready|vector)\b/i,
      reason: 'Print vs digital handover formats are not confirmed.',
      question: 'Which source and export file formats do you and your printer require?',
    },
  ],
  Content: [
    {
      area: 'Content type',
      cuePattern: /\b(copy|articles?|guides?|blog|email|landing page|docs?|documentation|script|case study)\b/i,
      reason: 'Format mix should be confirmed before estimating.',
      question: 'What exact content formats are included in this engagement?',
    },
    {
      area: 'Quantity',
      cuePattern: /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(short\s+)?(guides?|articles?|pages?|posts?|emails?)\b/i,
      reason: 'Total piece count or word-count range is missing.',
      question: 'How many pieces and approximate word count per piece are needed?',
    },
    {
      area: 'Topics',
      cuePattern: /\b(covering|topics?|setup|calendar|reminders?|cancellations?|pricing|features)\b/i,
      reason: 'Exact subject list determines research and interview effort.',
      question: 'Please confirm the final list of topics or outline for each piece.',
    },
    {
      area: 'Tone',
      cuePattern: /\b(tone|voice|calm|practical|formal|friendly|technical|audience|written for)\b/i,
      reason: 'Voice and target reader sophistication shape every draft.',
      question: 'What voice guidelines and primary reader level should we follow?',
    },
    {
      area: 'Publishing responsibility',
      cuePattern: /\b(publish|upload|cms|format|screenshots?|annotated|designer|review|approvals?)\b/i,
      reason: 'Unclear who handles formatting, imagery, and CMS publishing.',
      question: 'Who uploads, formats, and publishes the approved copy?',
    },
    {
      area: 'Deadline',
      cuePattern: /\b(deadline|launch|due|by\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|week|date)\b/i,
      reason: 'Draft review and final delivery dates are unspecified.',
      question: 'What are the draft submission and final publishing deadlines?',
    },
  ],
  Other: [
    {
      area: 'Deliverables',
      cuePattern: /\b(deliverable|output|file|document|build|design|report)\b/i,
      reason: 'Concrete outputs are not yet specified.',
      question: 'What tangible deliverables are expected at the end of this project?',
    },
    {
      area: 'Deadline',
      cuePattern: /\b(deadline|date|launch|due|week|month|quarter)\b/i,
      reason: 'No target completion date is stated.',
      question: 'What deadline or key milestone drives this request?',
    },
    {
      area: 'Definition of done',
      cuePattern: /\b(sign[- ]off|approval|acceptance|complete|handover|done)\b/i,
      reason: 'Acceptance criteria are missing.',
      question: 'How will both sides agree the project is complete?',
    },
  ],
};

/**
 * Checks project-type-specific decision areas conservatively.
 * Only flags cues mentioned in the raw text — never elevates a cue to a confirmed fact.
 */
export function detectMissingDecisions(
  text: string,
  projectType: ProjectType
): MissingDecisionItem[] {
  const rules = DECISION_RULES_BY_TYPE[projectType] ?? DECISION_RULES_BY_TYPE.Other;
  return rules.map((rule) => {
    const match = text.match(rule.cuePattern);
    return {
      id: `decision_${projectType.toLowerCase().replace(/\W+/g, '_')}_${rule.area
        .toLowerCase()
        .replace(/\W+/g, '_')}`,
      area: rule.area,
      status: match ? 'mentioned' : 'missing',
      reason: match
        ? `Cue found in text (“${match[0]}”) — still requires human confirmation before treating as final scope.`
        : rule.reason,
      matchedExcerpt: match ? match[0] : undefined,
      clarificationQuestion: rule.question,
    };
  });
}

export interface TextHighlightSegment {
  text: string;
  highlight?: {
    id: string;
    kind: 'evidence' | 'vague';
    active: boolean;
  };
}

/**
 * Safely splits plain source text into React-renderable segments using genuine
 * character offsets. Never injects raw HTML or fabricates indices.
 */
export function buildSafeHighlightSegments(
  sourceText: string,
  spans: { id: string; start: number; end: number; kind: 'evidence' | 'vague'; active: boolean }[]
): TextHighlightSegment[] {
  if (!sourceText) return [];
  const validSpans = spans
    .filter(
      (span) =>
        Number.isInteger(span.start) &&
        Number.isInteger(span.end) &&
        span.start >= 0 &&
        span.end > span.start &&
        span.end <= sourceText.length
    )
    .sort((a, b) => (a.active === b.active ? a.start - b.start : a.active ? -1 : 1));

  // Prioritize active span first, then non-overlapping spans in reading order
  const selected: typeof validSpans = [];
  for (const candidate of validSpans) {
    const overlaps = selected.some(
      (existing) => candidate.start < existing.end && candidate.end > existing.start
    );
    if (!overlaps) {
      selected.push(candidate);
    }
  }
  selected.sort((a, b) => a.start - b.start);

  const segments: TextHighlightSegment[] = [];
  let cursor = 0;

  for (const span of selected) {
    if (span.start > cursor) {
      segments.push({ text: sourceText.slice(cursor, span.start) });
    }
    segments.push({
      text: sourceText.slice(span.start, span.end),
      highlight: {
        id: span.id,
        kind: span.kind,
        active: span.active,
      },
    });
    cursor = span.end;
  }

  if (cursor < sourceText.length) {
    segments.push({ text: sourceText.slice(cursor) });
  }

  return segments;
}

/**
 * Finds the genuine character offset of an exact substring inside source text,
 * or returns undefined if the quotation is not present verbatim.
 */
export function findVerbatimOffset(
  sourceText: string,
  quote: string
): { start: number; end: number; quote: string } | undefined {
  if (!sourceText || !quote) return undefined;
  const index = sourceText.indexOf(quote);
  if (index === -1) return undefined;
  return {
    start: index,
    end: index + quote.length,
    quote,
  };
}
