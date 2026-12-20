from dataclasses import dataclass
import re
from app.schemas.models import (
    MissingDecisionItem,
    ProjectType,
    VagueTermFinding,
)
from app.services.verifier import _to_utf16_offset


@dataclass(frozen=True)
class VagueTermRule:
    term: str
    pattern: re.Pattern[str]
    reason: str
    question: str


VAGUE_TERM_RULES: tuple[VagueTermRule, ...] = (
    VagueTermRule(
        term="Modern",
        pattern=re.compile(r"\bmodern\b", re.IGNORECASE),
        reason="Visual taste varies widely between clients and teams.",
        question="What visual references or qualities define “modern” for your audience (layout density, typography, colour tone)?",
    ),
    VagueTermRule(
        term="Simple",
        pattern=re.compile(r"\bsimple\b", re.IGNORECASE),
        reason="May mean minimal design, fewer features, or lower engineering effort.",
        question="When you describe it as “simple”, which features are essential for version one and which can wait?",
    ),
    VagueTermRule(
        term="Clean",
        pattern=re.compile(r"\bclean\b", re.IGNORECASE),
        reason="Subjective aesthetic adjective without concrete design criteria.",
        question="Can you share 1–2 examples of layouts that feel “clean” to you so we align on spacing and visual weight?",
    ),
    VagueTermRule(
        term="Fast",
        pattern=re.compile(r"\bfast\b", re.IGNORECASE),
        reason="Could describe page load performance, delivery turnaround, or checkout speed.",
        question="Does “fast” refer to launch turnaround, runtime speed targets, or a streamlined user workflow?",
    ),
    VagueTermRule(
        term="Quickly",
        pattern=re.compile(r"\bquickly\b", re.IGNORECASE),
        reason="Relative delivery expectation without a concrete deadline or milestone.",
        question="What exact calendar date or timeframe defines “quickly” for this project?",
    ),
    VagueTermRule(
        term="ASAP",
        pattern=re.compile(r"\basap\b", re.IGNORECASE),
        reason="Provides no enforceable deadline or milestone date.",
        question="What exact calendar date or event drives the “ASAP” launch goal?",
    ),
    VagueTermRule(
        term="Soon",
        pattern=re.compile(r"\bsoon\b", re.IGNORECASE),
        reason="Open-ended timeframe that cannot be scheduled reliably.",
        question="What specific week or date do you mean by “soon” for delivery or decisions?",
    ),
    VagueTermRule(
        term="User-friendly",
        pattern=re.compile(r"\buser[- ]friendly\b", re.IGNORECASE),
        reason="Usability depends on who the audience is and what tasks they perform most.",
        question="Who are the primary users, and what top 2–3 actions must feel effortless for them?",
    ),
    VagueTermRule(
        term="Professional",
        pattern=re.compile(r"\bprofessional\b", re.IGNORECASE),
        reason="Tone and polish differ across industries (editorial, corporate, playful).",
        question="What tone or industry benchmark should guide the “professional” feel of this project?",
    ),
    VagueTermRule(
        term="Nice",
        pattern=re.compile(r"\bnice\b", re.IGNORECASE),
        reason="Non-specific descriptor that cannot be tested against acceptance criteria.",
        question="Which specific details would make the finished outcome feel right for your team?",
    ),
    VagueTermRule(
        term="Intuitive",
        pattern=re.compile(r"\bintuitive\b", re.IGNORECASE),
        reason="What feels obvious depends on user familiarity and onboarding context.",
        question="Are there workflows your audience already knows that we should mirror to keep things intuitive?",
    ),
    VagueTermRule(
        term="Scalable",
        pattern=re.compile(r"\bscalable\b", re.IGNORECASE),
        reason="Architecture and cost differ drastically depending on actual growth targets.",
        question="What realistic traffic, content volume, or user count should version one handle?",
    ),
)


def detect_vague_terms(text: str) -> list[VagueTermFinding]:
    if not text.strip():
        return []
    findings: list[VagueTermFinding] = []
    for rule in VAGUE_TERM_RULES:
        slug = re.sub(r"\W+", "_", rule.term.lower()).strip("_")
        for match in rule.pattern.finditer(text):
            findings.append(
                VagueTermFinding(
                    id=f"vague_{slug}_{match.start()}",
                    term=rule.term,
                    matchedText=match.group(0),
                    start=_to_utf16_offset(text, match.start()),
                    end=_to_utf16_offset(text, match.end()),
                    reason=rule.reason,
                    clarificationQuestion=rule.question,
                    status="unclear",
                )
            )
    findings.sort(key=lambda item: item.start)
    return findings


@dataclass(frozen=True)
class DecisionAreaRule:
    area: str
    cue_pattern: re.Pattern[str]
    reason: str
    question: str
    category: str


DECISION_RULES_BY_TYPE: dict[ProjectType, tuple[DecisionAreaRule, ...]] = {
    "Website": (
        DecisionAreaRule(
            area="Page count",
            cue_pattern=re.compile(r"\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+pages?\b", re.IGNORECASE),
            reason="No explicit total page count was stated.",
            question="How many total pages are expected in the initial launch?",
            category="Deliverable",
        ),
        DecisionAreaRule(
            area="Page list",
            cue_pattern=re.compile(r"\b(home|about|menu|catering|contact|pricing|services|visit us|blog)\b", re.IGNORECASE),
            reason="Specific page names or sitemap items should be confirmed.",
            question="Please confirm the exact list of pages included in phase one.",
            category="Deliverable",
        ),
        DecisionAreaRule(
            area="Features",
            cue_pattern=re.compile(r"\b(form|booking|checkout|order|search|login|cms|map|newsletter|portal)\b", re.IGNORECASE),
            reason="Interactive website capabilities affect build effort and testing.",
            question="Which interactive features are required at launch versus optional later?",
            category="Feature",
        ),
        DecisionAreaRule(
            area="Content provider",
            cue_pattern=re.compile(r"\b(copy|text|photos?|images?|content provider|we will write|already have|send the logo)\b", re.IGNORECASE),
            reason="Unclear who supplies final written copy and visual assets.",
            question="Who is responsible for delivering final copy, images, and approvals?",
            category="Responsibility",
        ),
        DecisionAreaRule(
            area="Hosting / domain",
            cue_pattern=re.compile(r"\b(host|hosting|domain|dns|server|ssl|vercel|netlify|wordpress|webflow|shopify|cloudflare)\b", re.IGNORECASE),
            reason="Platform, hosting account, and domain ownership are not defined.",
            question="Which platform or host will be used, and who owns the domain credentials?",
            category="Responsibility",
        ),
        DecisionAreaRule(
            area="Deadline",
            cue_pattern=re.compile(r"\b(deadline|launch date|by\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|\d{4}-\d{2}-\d{2})\b", re.IGNORECASE),
            reason="No firm calendar launch date was confirmed.",
            question="What is the exact target launch date and any fixed external milestone?",
            category="Timeline",
        ),
        DecisionAreaRule(
            area="Revisions",
            cue_pattern=re.compile(r"\b(revision|revisions|feedback rounds?|rounds? of edits?)\b", re.IGNORECASE),
            reason="Number of included design or build revision rounds is unspecified.",
            question="How many structured revision rounds should be included in the quote?",
            category="Definition of done",
        ),
        DecisionAreaRule(
            area="Definition of done",
            cue_pattern=re.compile(r"\b(definition of done|acceptance criteria|sign[- ]off|handover|qa)\b", re.IGNORECASE),
            reason="Completion criteria and final handover expectations are unstated.",
            question="What confirms the site is complete and ready for final sign-off?",
            category="Definition of done",
        ),
    ),
    "Mobile App": (
        DecisionAreaRule(
            area="Platforms",
            cue_pattern=re.compile(r"\b(ios|android|iphone|ipad|cross[- ]platform|react native|flutter|swift|kotlin)\b", re.IGNORECASE),
            reason="Target operating systems (iOS, Android, or both) are not specified.",
            question="Should version one target iOS, Android, or both platforms?",
            category="Constraint",
        ),
        DecisionAreaRule(
            area="Core functionality",
            cue_pattern=re.compile(r"\b(watch|track|reminder|routine|notify|booking|feed|chat|offline|tick off|dispatch)\b", re.IGNORECASE),
            reason="Primary v1 user journeys need explicit boundaries.",
            question="Which 3–5 core flows define version one of the app?",
            category="Feature",
        ),
        DecisionAreaRule(
            area="User roles",
            cue_pattern=re.compile(r"\b(admin|therapist|patient|staff|customer|role|permission|manager|teacher|student|plumber)\b", re.IGNORECASE),
            reason="Different user roles affect authentication and screen scope.",
            question="Which distinct user roles need access in version one?",
            category="Feature",
        ),
        DecisionAreaRule(
            area="Data requirements",
            cue_pattern=re.compile(r"\b(privacy|hipaa|gdpr|notes?|records?|database|sync|storage|encrypt|backup)\b", re.IGNORECASE),
            reason="Sensitivity, retention, and storage rules are not yet confirmed.",
            question="What data is stored, and are there compliance or privacy requirements?",
            category="Constraint",
        ),
        DecisionAreaRule(
            area="Integrations",
            cue_pattern=re.compile(r"\b(api|integration|calendar|stripe|payment|ehr|crm|push|email|sso|oauth)\b", re.IGNORECASE),
            reason="Third-party integrations frequently drive schedule and risk.",
            question="Which external systems or APIs must the app connect to?",
            category="Feature",
        ),
        DecisionAreaRule(
            area="Timeline",
            cue_pattern=re.compile(r"\b(deadline|quarter|launch|by\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|beta|testflight|\d{4}-\d{2}-\d{2})\b", re.IGNORECASE),
            reason="No concrete release or store-submission date is confirmed.",
            question="When do you need beta testing and app store submission completed?",
            category="Timeline",
        ),
    ),
    "Design / Branding": (
        DecisionAreaRule(
            area="Deliverables",
            cue_pattern=re.compile(r"\b(logo|mark|packaging|business card|pdf|lookbook|brand guide|guidelines|kit|template|stickers?)\b", re.IGNORECASE),
            reason="Final design asset list should be explicitly enumerated.",
            question="Please confirm every deliverable required in this identity package.",
            category="Deliverable",
        ),
        DecisionAreaRule(
            area="Brand assets",
            cue_pattern=re.compile(r"\b(existing logo|current palette|already have|brand assets|old logo|fonts?|wordmark)\b", re.IGNORECASE),
            reason="Unclear which existing brand elements must be preserved vs replaced.",
            question="Are there existing logos, fonts, or colours that must be retained?",
            category="Constraint",
        ),
        DecisionAreaRule(
            area="Design direction",
            cue_pattern=re.compile(r"\b(warm|tactile|editorial|minimal|bold|playful|industrial|references?|moodboard|tone)\b", re.IGNORECASE),
            reason="Creative direction benefits from concrete visual anchors.",
            question="Can you share reference brands or visual traits to avoid?",
            category="Ambiguity",
        ),
        DecisionAreaRule(
            area="Concepts",
            cue_pattern=re.compile(r"\b(concepts?|directions?|options?|explorations?)\b", re.IGNORECASE),
            reason="Number of initial creative concepts is not stated.",
            question="How many initial creative directions do you expect to review?",
            category="Deliverable",
        ),
        DecisionAreaRule(
            area="Revisions",
            cue_pattern=re.compile(r"\b(revision|revisions|rounds?|feedback)\b", re.IGNORECASE),
            reason="Revision limit and stakeholder consolidation rules are open.",
            question="How many revision rounds are included, and who consolidates feedback?",
            category="Definition of done",
        ),
        DecisionAreaRule(
            area="File formats",
            cue_pattern=re.compile(r"\b(svg|png|pdf|eps|ai|figma|cmyk|pantone|print[- ]ready|vector)\b", re.IGNORECASE),
            reason="Print vs digital handover formats are not confirmed.",
            question="Which source and export file formats do you and your printer require?",
            category="Deliverable",
        ),
    ),
    "Content": (
        DecisionAreaRule(
            area="Content type",
            cue_pattern=re.compile(r"\b(copy|articles?|guides?|blog|email|landing page|docs?|documentation|script|case stud(?:y|ies))\b", re.IGNORECASE),
            reason="Format mix should be confirmed before estimating.",
            question="What exact content formats are included in this engagement?",
            category="Deliverable",
        ),
        DecisionAreaRule(
            area="Quantity",
            cue_pattern=re.compile(r"\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:\w+\s+)?(guides?|articles?|pages?|posts?|emails?|case stud(?:y|ies))\b", re.IGNORECASE),
            reason="Total piece count or word-count range is missing.",
            question="How many pieces and approximate word count per piece are needed?",
            category="Deliverable",
        ),
        DecisionAreaRule(
            area="Topics",
            cue_pattern=re.compile(r"\b(covering|topics?|setup|calendar|reminders?|cancellations?|pricing|features)\b", re.IGNORECASE),
            reason="Exact subject list determines research and interview effort.",
            question="Please confirm the final list of topics or outline for each piece.",
            category="Feature",
        ),
        DecisionAreaRule(
            area="Tone",
            cue_pattern=re.compile(r"\b(tone|voice|calm|practical|formal|friendly|technical|audience|written for)\b", re.IGNORECASE),
            reason="Voice and target reader sophistication shape every draft.",
            question="What voice guidelines and primary reader level should we follow?",
            category="Constraint",
        ),
        DecisionAreaRule(
            area="Publishing responsibility",
            cue_pattern=re.compile(r"\b(publish|upload|cms|format|screenshots?|annotated|designer|review|approvals?)\b", re.IGNORECASE),
            reason="Unclear who handles formatting, imagery, and CMS publishing.",
            question="Who uploads, formats, and publishes the approved copy?",
            category="Responsibility",
        ),
        DecisionAreaRule(
            area="Deadline",
            cue_pattern=re.compile(r"\b(deadline|launch|due|by\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|week|date|\d{4}-\d{2}-\d{2})\b", re.IGNORECASE),
            reason="Draft review and final delivery dates are unspecified.",
            question="What are the draft submission and final publishing deadlines?",
            category="Timeline",
        ),
    ),
    "Other": (
        DecisionAreaRule(
            area="Deliverables",
            cue_pattern=re.compile(r"\b(deliverable|output|file|document|build|design|report)\b", re.IGNORECASE),
            reason="Concrete outputs are not yet specified.",
            question="What tangible deliverables are expected at the end of this project?",
            category="Deliverable",
        ),
        DecisionAreaRule(
            area="Deadline",
            cue_pattern=re.compile(r"\b(deadline|date|launch|due|week|month|quarter|\d{4}-\d{2}-\d{2})\b", re.IGNORECASE),
            reason="No target completion date is stated.",
            question="What deadline or key milestone drives this request?",
            category="Timeline",
        ),
        DecisionAreaRule(
            area="Definition of done",
            cue_pattern=re.compile(r"\b(sign[- ]off|approval|acceptance|complete|handover|done)\b", re.IGNORECASE),
            reason="Acceptance criteria are missing.",
            question="How will both sides agree the project is complete?",
            category="Definition of done",
        ),
    ),
}


def detect_missing_decisions(text: str, project_type: ProjectType) -> list[MissingDecisionItem]:
    rules = DECISION_RULES_BY_TYPE.get(project_type, DECISION_RULES_BY_TYPE["Other"])
    type_slug = re.sub(r"\W+", "_", project_type.lower()).strip("_")
    items: list[MissingDecisionItem] = []

    for rule in rules:
        match = rule.cue_pattern.search(text)
        area_slug = re.sub(r"\W+", "_", rule.area.lower()).strip("_")
        items.append(
            MissingDecisionItem(
                id=f"decision_{type_slug}_{area_slug}",
                area=rule.area,
                status="mentioned" if match else "missing",
                reason=(
                    f"Cue found in text (“{match.group(0)}”) — still requires human confirmation before treating as final scope."
                    if match
                    else rule.reason
                ),
                matchedExcerpt=match.group(0) if match else None,
                clarificationQuestion=rule.question,
            )
        )
    return items


PROJECT_TYPE_KEYWORDS: dict[ProjectType, tuple[str, ...]] = {
    "Website": ("website", "web", "pages", "homepage", "landing page", "menu", "shopify", "webflow", "wordpress", "domain"),
    "Mobile App": ("mobile app", "ios", "android", "iphone", "app store", "testflight", "push notification", "app"),
    "Design / Branding": ("logo", "brand", "branding", "packaging", "typography", "colour palette", "color palette", "lookbook", "business card"),
    "Content": ("copy", "copywriting", "articles", "onboarding guides", "blog", "case studies", "documentation", "tone"),
    "Other": (),
}


def infer_project_type(text: str) -> ProjectType:
    lowered = text.lower()
    best_type: ProjectType = "Other"
    best_score = 0
    for ptype, keywords in PROJECT_TYPE_KEYWORDS.items():
        if ptype == "Other":
            continue
        score = sum(1 for kw in keywords if re.search(rf"\b{re.escape(kw)}\b", lowered))
        if score > best_score:
            best_score = score
            best_type = ptype
    return best_type


RELATIVE_DATE_PATTERN = re.compile(
    r"\b(end of (?:the )?(?:month|quarter|week|year)|next (?:week|month|season)|early (?:autumn|spring|summer|winter)|this (?:friday|monday|week)|asap|soon|quickly)\b",
    re.IGNORECASE,
)

FLEXIBLE_BUDGET_PATTERN = re.compile(
    r"\b(budget(?:\s+is)?\s+flexible|flexible\s+budget|best\s+quote)\b",
    re.IGNORECASE,
)


def detect_relative_date_cues(text: str) -> list[tuple[int, int, str]]:
    return [
        (_to_utf16_offset(text, m.start()), _to_utf16_offset(text, m.end()), m.group(0))
        for m in RELATIVE_DATE_PATTERN.finditer(text)
    ]


def detect_flexible_budget_cues(text: str) -> list[tuple[int, int, str]]:
    return [
        (_to_utf16_offset(text, m.start()), _to_utf16_offset(text, m.end()), m.group(0))
        for m in FLEXIBLE_BUDGET_PATTERN.finditer(text)
    ]