from app.schemas.models import CandidateExtractedItem
from app.services.merger import (
    TBC_PLACEHOLDER,
    build_confirmed_only_brief,
    build_deliverables_checklist,
    build_prioritised_clarifications,
    merge_and_verify_analysis,
)
from app.services.rules import detect_missing_decisions, detect_vague_terms
from app.services.verifier import verify_quote


def test_exact_quote_verification_returns_accurate_offsets() -> None:
    source = "We need a five-page website with Home, Menu, and Contact pages."
    quote = "Home, Menu, and Contact pages"
    result = verify_quote(source, quote)

    assert result.verified is True
    assert result.match_type == "exact"
    assert result.matched_quote == quote
    assert result.evidence_offset is not None
    assert source[result.evidence_offset.start : result.evidence_offset.end] == quote


def test_curly_quotes_and_whitespace_normalise_to_verbatim_source_span() -> None:
    source = "Client wrote: “We need  a\nContact page” before launch."
    llm_quote = '"We need a Contact page"'
    result = verify_quote(source, llm_quote)

    assert result.verified is True
    assert result.match_type == "normalised"
    assert result.evidence_offset is not None
    assert result.matched_quote == "“We need  a\nContact page”"
    assert (
        source[result.evidence_offset.start : result.evidence_offset.end]
        == result.matched_quote
    )


def test_fuzzy_snap_replaces_near_quote_with_exact_source_text() -> None:
    source = "Our staff should update seasonal menus without calling a developer."
    near_quote = "Our staff should update seasonal menu without calling a developer."
    result = verify_quote(source, near_quote)

    assert result.verified is True
    assert result.match_type == "fuzzy_snapped"
    assert result.matched_quote == source


def test_hallucinated_quote_is_never_left_confirmed() -> None:
    source = "We need a website with Home and Contact pages."
    candidates = [
        CandidateExtractedItem(
            id="c1",
            category="Constraint",
            status="confirmed",
            statement="Budget is $10,000 USD.",
            quote="Our budget is ten thousand dollars.",
            reason="Extracted from text.",
        )
    ]
    findings, trust = merge_and_verify_analysis(
        source,
        "Website",
        candidates,
        detect_vague_terms(source),
        detect_missing_decisions(source, "Website"),
        is_rules_only=False,
    )
    c1 = next(item for item in findings if item.id == "c1")
    assert c1.status == "unclear"
    assert c1.evidenceQuote is None
    assert c1.evidenceOffset is None
    assert "Unverified quotation" in c1.explanation
    assert trust is not None
    assert trust.downgradedCount == 1


def test_vague_term_rule_downgrades_confirmed_item() -> None:
    source = "Build a modern website quickly and we will send the logo."
    vague = detect_vague_terms(source)
    assert {v.term for v in vague} == {"Modern", "Quickly"}

    candidates = [
        CandidateExtractedItem(
            id="c_modern",
            category="Deliverable",
            status="confirmed",
            statement="Build a modern website.",
            quote="Build a modern website quickly",
            reason="Stated in opening sentence.",
        ),
        CandidateExtractedItem(
            id="c_logo",
            category="Responsibility",
            status="confirmed",
            statement="Client supplies the logo.",
            quote="we will send the logo.",
            reason="Explicit client responsibility.",
        ),
    ]
    findings, trust = merge_and_verify_analysis(
        source,
        "Website",
        candidates,
        vague,
        detect_missing_decisions(source, "Website"),
        is_rules_only=False,
    )

    c_modern = next(f for f in findings if f.id == "c_modern")
    c_logo = next(f for f in findings if f.id == "c_logo")
    assert c_modern.status == "unclear"
    assert "vague-term rule" in c_modern.explanation
    assert c_logo.status == "confirmed"
    assert trust is not None
    assert trust.verifiedCount == 2
    assert trust.downgradedCount == 1


def test_confirmed_only_brief_and_checklist_exclude_unclear_and_missing() -> None:
    source = "We need a modern website with Home and Contact pages. I will send the logo."
    candidates = [
        CandidateExtractedItem(
            id="c1",
            category="Deliverable",
            status="confirmed",
            statement="Home and Contact pages",
            quote="Home and Contact pages",
            reason="Explicitly listed.",
        ),
        CandidateExtractedItem(
            id="c2",
            category="Ambiguity",
            status="unclear",
            statement="Modern visual design",
            quote="modern website",
            reason="Subjective term.",
        ),
    ]
    vague = detect_vague_terms(source)
    missing = detect_missing_decisions(source, "Website")
    findings, _ = merge_and_verify_analysis(
        source, "Website", candidates, vague, missing, is_rules_only=False
    )

    brief = build_confirmed_only_brief(findings)
    checklist = build_deliverables_checklist(findings)
    clarifications = build_prioritised_clarifications(findings, vague)

    assert "Home and Contact pages" in brief.deliverables
    assert "Modern" not in brief.deliverables
    assert brief.timeline == TBC_PLACEHOLDER
    assert brief.definitionOfDone == TBC_PLACEHOLDER
    assert len(checklist) == 1
    assert checklist[0].sourceFindingId == "c1"
    assert all(q.relatedFindingId != "c1" for q in clarifications)
    assert len(clarifications) <= 8