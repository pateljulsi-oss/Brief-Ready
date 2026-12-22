import re
from typing import Optional
from app.schemas.models import (
    AnalysisFinding,
    CandidateExtractedItem,
    ClarificationQuestion,
    DeliverablesChecklistItem,
    EditableBriefFields,
    FindingCategory,
    MissingDecisionItem,
    ProjectType,
    RequirementStatus,
    SourceKind,
    VagueTermFinding,
    VerificationTrustSummary,
)
from app.services.rules import (
    DECISION_RULES_BY_TYPE,
    detect_flexible_budget_cues,
    detect_relative_date_cues,
)
from app.services.verifier import verify_quote

TBC_PLACEHOLDER = "To be confirmed"

CATEGORY_NORMALISATION: dict[str, FindingCategory] = {
    "deliverable": "Deliverable",
    "deliverables": "Deliverable",
    "feature": "Feature",
    "features": "Feature",
    "constraint": "Constraint",
    "constraints": "Constraint",
    "budget": "Constraint",
    "timeline": "Timeline",
    "date": "Timeline",
    "dates": "Timeline",
    "deadline": "Timeline",
    "responsibility": "Responsibility",
    "responsibilities": "Responsibility",
    "definition of done": "Definition of done",
    "definition_of_done": "Definition of done",
    "acceptance": "Definition of done",
    "ambiguity": "Ambiguity",
    "decision gap": "Decision gap",
    "decision_gap": "Decision gap",
    "other": "Ambiguity",
}

CATEGORY_TO_BRIEF_FIELD: dict[FindingCategory, str] = {
    "Deliverable": "deliverables",
    "Feature": "features",
    "Constraint": "constraints",
    "Timeline": "timeline",
    "Responsibility": "responsibilities",
    "Definition of done": "definitionOfDone",
}

BLOCKER_WEIGHT: dict[FindingCategory, int] = {
    "Deliverable": 5,
    "Feature": 4,
    "Timeline": 5,
    "Responsibility": 4,
    "Definition of done": 4,
    "Constraint": 3,
    "Decision gap": 3,
    "Ambiguity": 2,
}

IMPACT_WEIGHT: dict[FindingCategory, int] = {
    "Deliverable": 4,
    "Feature": 4,
    "Constraint": 4,
    "Timeline": 3,
    "Decision gap": 3,
    "Ambiguity": 3,
    "Responsibility": 2,
    "Definition of done": 2,
}


def normalise_category(raw_category: str) -> FindingCategory:
    cleaned = re.sub(r"\s+", " ", raw_category.strip().lower())
    return CATEGORY_NORMALISATION.get(cleaned, "Ambiguity")


def normalise_status(raw_status: str) -> RequirementStatus:
    cleaned = raw_status.strip().lower()
    if cleaned in ("confirmed", "unclear", "missing"):
        return cleaned  # type: ignore[return-value]
    return "unclear"


def _spans_overlap(a_start: int, a_end: int, b_start: int, b_end: int) -> bool:
    return a_start < b_end and a_end > b_start


def merge_and_verify_analysis(
    source_text: str,
    project_type: ProjectType,
    candidates: list[CandidateExtractedItem],
    vague_terms: list[VagueTermFinding],
    missing_decisions: list[MissingDecisionItem],
    *,
    is_rules_only: bool,
) -> tuple[list[AnalysisFinding], Optional[VerificationTrustSummary]]:
    """
    Combines candidate extracted items with deterministic verification and rules.
    Rules may only downgrade Confirmed -> Unclear, never upgrade.
    """
    findings: list[AnalysisFinding] = []
    verified_count = 0
    downgraded_count = 0
    dropped_count = 0

    relative_cues = detect_relative_date_cues(source_text)
    flexible_cues = detect_flexible_budget_cues(source_text)
    source_kind: SourceKind = "local_heuristic" if is_rules_only else "verified_backend"

    for idx, candidate in enumerate(candidates, start=1):
        statement = candidate.statement.strip()
        if not statement:
            dropped_count += 1
            continue

        category = normalise_category(candidate.category)
        proposed_status = normalise_status(candidate.status)
        item_id = (candidate.id or f"finding_{idx}").strip()
        explanation_parts = [candidate.reason.strip() or "Extracted from client request."]
        related_question = candidate.relatedQuestion.strip() if candidate.relatedQuestion else None

        if proposed_status == "missing" and not (candidate.quote and candidate.quote.strip()):
            findings.append(
                AnalysisFinding(
                    id=item_id,
                    category=category,
                    statement=statement,
                    originalStatus="missing",
                    status="missing",
                    explanation=" ".join(explanation_parts),
                    evidenceQuote=None,
                    evidenceOffset=None,
                    evidenceSource="original_request",
                    relatedQuestion=related_question,
                    sourceKind=source_kind,
                )
            )
            continue

        verification = verify_quote(source_text, candidate.quote)

        if not verification.verified:
            if len(statement) < 6:
                dropped_count += 1
                continue
            final_status: RequirementStatus = "missing" if proposed_status == "missing" else "unclear"
            if proposed_status == "confirmed":
                downgraded_count += 1
            explanation_parts.append(
                f"Downgraded by Python verifier: {verification.note}"
            )
            findings.append(
                AnalysisFinding(
                    id=item_id,
                    category=category,
                    statement=statement,
                    originalStatus=final_status,
                    status=final_status,
                    explanation=" ".join(explanation_parts),
                    evidenceQuote=None,
                    evidenceOffset=None,
                    evidenceSource="original_request",
                    relatedQuestion=related_question
                    or f"Please confirm {category.lower()}: {statement}",
                    sourceKind=source_kind,
                )
            )
            continue

        verified_count += 1
        span = verification.evidence_offset
        assert span is not None
        final_status = proposed_status
        downgrade_reasons: list[str] = []

        if final_status == "confirmed":
            overlapping_vague = [
                vt
                for vt in vague_terms
                if _spans_overlap(span.start, span.end, vt.start, vt.end)
            ]
            if overlapping_vague:
                terms_text = ", ".join(sorted({f"“{vt.term}”" for vt in overlapping_vague}))
                downgrade_reasons.append(
                    f"Downgraded by vague-term rule ({terms_text} requires concrete definition)."
                )
                if not related_question:
                    related_question = overlapping_vague[0].clarificationQuestion

            if category == "Timeline" and any(
                _spans_overlap(span.start, span.end, cs, ce) for cs, ce, _ in relative_cues
            ):
                downgrade_reasons.append(
                    "Downgraded by date rule: relative deadline lacks an exact calendar date."
                )
                if not related_question:
                    related_question = "What exact calendar date applies to this milestone?"

            if category == "Constraint" and any(
                _spans_overlap(span.start, span.end, cs, ce) for cs, ce, _ in flexible_cues
            ):
                downgrade_reasons.append(
                    "Downgraded by budget rule: “flexible” provides no workable budget limit."
                )
                if not related_question:
                    related_question = "What approximate budget range is comfortable for phase one?"

            if downgrade_reasons:
                final_status = "unclear"
                downgraded_count += 1
                explanation_parts.extend(downgrade_reasons)

        findings.append(
            AnalysisFinding(
                id=item_id,
                category=category,
                statement=statement,
                originalStatus=final_status,
                status=final_status,
                explanation=" ".join(explanation_parts),
                evidenceQuote=verification.matched_quote,
                evidenceOffset=span,
                evidenceSource="original_request",
                relatedQuestion=related_question,
                sourceKind=source_kind,
            )
        )

    rule_defs = DECISION_RULES_BY_TYPE.get(project_type, DECISION_RULES_BY_TYPE["Other"])
    rule_cat_by_area = {rule.area: normalise_category(rule.category) for rule in rule_defs}
    existing_statements_lower = " ".join(f.statement.lower() for f in findings)

    for decision in missing_decisions:
        if decision.status == "missing":
            area_lower = decision.area.lower()
            if area_lower in existing_statements_lower:
                continue
            findings.append(
                AnalysisFinding(
                    id=decision.id,
                    category=rule_cat_by_area.get(decision.area, "Decision gap"),
                    statement=f"{decision.area} not specified in client request.",
                    originalStatus="missing",
                    status="missing",
                    explanation=decision.reason,
                    evidenceQuote=None,
                    evidenceOffset=None,
                    evidenceSource="original_request",
                    relatedQuestion=decision.clarificationQuestion,
                    sourceKind=source_kind,
                )
            )

    requires_review = sum(1 for f in findings if f.status in ("unclear", "missing"))

    trust_summary: Optional[VerificationTrustSummary] = None
    if not is_rules_only:
        trust_summary = VerificationTrustSummary(
            source="verified_backend",
            verifiedCount=verified_count,
            downgradedCount=downgraded_count,
            droppedCount=dropped_count,
            requiresReviewCount=requires_review,
        )

    return findings, trust_summary


def build_rules_only_candidates(
    source_text: str,
    vague_terms: list[VagueTermFinding],
    missing_decisions: list[MissingDecisionItem],
) -> list[CandidateExtractedItem]:
    """
    Deterministic fallback candidates when Gemini is unavailable.
    Never invents confirmed requirements from guesses.
    """
    candidates: list[CandidateExtractedItem] = []

    seen_spans: set[tuple[int, int]] = set()
    for vt in vague_terms:
        key = (vt.start, vt.end)
        if key in seen_spans:
            continue
        seen_spans.add(key)
        candidates.append(
            CandidateExtractedItem(
                id=f"rule_{vt.id}",
                category="Ambiguity",
                status="unclear",
                statement=f"Vague requirement wording: “{vt.matchedText}”.",
                quote=vt.matchedText,
                reason=f"Rules-only check: {vt.reason}",
                relatedQuestion=vt.clarificationQuestion,
            )
        )

    for decision in missing_decisions:
        if decision.status == "mentioned" and decision.matchedExcerpt:
            candidates.append(
                CandidateExtractedItem(
                    id=f"rule_{decision.id}",
                    category="Decision gap",
                    status="unclear",
                    statement=f"{decision.area} mentioned (“{decision.matchedExcerpt}”) — needs confirmation.",
                    quote=decision.matchedExcerpt,
                    reason=decision.reason,
                    relatedQuestion=decision.clarificationQuestion,
                )
            )

    for idx, (_s, _e, cue_text) in enumerate(detect_relative_date_cues(source_text), start=1):
        candidates.append(
            CandidateExtractedItem(
                id=f"rule_rel_date_{idx}",
                category="Timeline",
                status="unclear",
                statement=f"Relative timeline cue (“{cue_text}”) lacks a fixed calendar date.",
                quote=cue_text,
                reason="Rules-only check: relative timeframes cannot be scheduled reliably.",
                relatedQuestion="What exact calendar date applies to this deadline?",
            )
        )

    return candidates


def build_confirmed_only_brief(findings: list[AnalysisFinding]) -> EditableBriefFields:
    buckets: dict[str, list[str]] = {
        "overview": [],
        "deliverables": [],
        "features": [],
        "constraints": [],
        "timeline": [],
        "responsibilities": [],
        "definitionOfDone": [],
    }

    for finding in findings:
        if finding.status != "confirmed":
            continue
        field_name = CATEGORY_TO_BRIEF_FIELD.get(finding.category)
        if not field_name:
            continue
        if finding.evidenceQuote:
            buckets[field_name].append(f"{finding.statement} (“{finding.evidenceQuote}”)")
        else:
            buckets[field_name].append(finding.statement)

    if buckets["deliverables"] or buckets["features"]:
        confirmed_summary_parts = buckets["deliverables"][:2] + buckets["features"][:1]
        buckets["overview"].append(
            "Confirmed scope items: " + "; ".join(part.split(" (“")[0] for part in confirmed_summary_parts)
        )

    return EditableBriefFields(
        overview="\n".join(buckets["overview"]) if buckets["overview"] else TBC_PLACEHOLDER,
        deliverables="\n".join(buckets["deliverables"]) if buckets["deliverables"] else TBC_PLACEHOLDER,
        features="\n".join(buckets["features"]) if buckets["features"] else TBC_PLACEHOLDER,
        constraints="\n".join(buckets["constraints"]) if buckets["constraints"] else TBC_PLACEHOLDER,
        timeline="\n".join(buckets["timeline"]) if buckets["timeline"] else TBC_PLACEHOLDER,
        responsibilities="\n".join(buckets["responsibilities"]) if buckets["responsibilities"] else TBC_PLACEHOLDER,
        definitionOfDone="\n".join(buckets["definitionOfDone"]) if buckets["definitionOfDone"] else TBC_PLACEHOLDER,
    )


def build_deliverables_checklist(
    findings: list[AnalysisFinding],
) -> list[DeliverablesChecklistItem]:
    items: list[DeliverablesChecklistItem] = []
    for finding in findings:
        if finding.status == "confirmed" and finding.category in ("Deliverable", "Feature"):
            items.append(
                DeliverablesChecklistItem(
                    id=f"chk-{finding.id}",
                    label=finding.statement,
                    checked=False,
                    origin="confirmed_scope",
                    sourceFindingId=finding.id,
                )
            )
    return items


def build_prioritised_clarifications(
    findings: list[AnalysisFinding],
    vague_terms: list[VagueTermFinding],
    limit: int = 8,
) -> list[ClarificationQuestion]:
    scored: list[tuple[int, int, str, ClarificationQuestion]] = []

    for finding in findings:
        if finding.status not in ("unclear", "missing"):
            continue
        blocker = BLOCKER_WEIGHT.get(finding.category, 2)
        impact = IMPACT_WEIGHT.get(finding.category, 2)
        missing_boost = 2 if finding.status == "missing" else 0
        has_vague = finding.category == "Ambiguity" or (
            finding.evidenceOffset is not None
            and any(
                _spans_overlap(
                    finding.evidenceOffset.start,
                    finding.evidenceOffset.end,
                    vt.start,
                    vt.end,
                )
                for vt in vague_terms
            )
        )
        vague_boost = 2 if has_vague else 0
        total_score = blocker + impact + missing_boost + vague_boost
        priority = "High" if total_score >= 9 else "Medium" if total_score >= 7 else "Low"
        question_text = (
            finding.relatedQuestion
            or f"Please clarify {finding.category.lower()}: {finding.statement}"
        )

        scored.append(
            (
                total_score,
                1 if finding.status == "missing" else 0,
                finding.id,
                ClarificationQuestion(
                    id=f"cl-{finding.id}",
                    topic=finding.category,
                    question=question_text,
                    reason=finding.explanation,
                    relatedFindingId=finding.id,
                    relatedQuote=finding.evidenceQuote,
                    priority=priority,
                    resolutionStatus="awaiting_answer",
                    humanReviewed=False,
                    resolutionHistory=[],
                ),
            )
        )

    scored.sort(key=lambda row: (-row[0], -row[1], row[2]))
    return [row[3] for row in scored[:limit]]