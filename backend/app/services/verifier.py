from dataclasses import dataclass
from difflib import SequenceMatcher
import re
from typing import Literal, Optional
from app.schemas.models import EvidenceSpan

QUOTE_TRANSLATION = {
    "\u2018": "'",
    "\u2019": "'",
    "\u201a": "'",
    "\u201b": "'",
    "\u201c": '"',
    "\u201d": '"',
    "\u201e": '"',
    "\u2013": "-",
    "\u2014": "-",
    "\u00a0": " ",
}

FUZZY_MATCH_THRESHOLD = 0.90
MIN_FUZZY_QUOTE_CHARS = 12


@dataclass(frozen=True)
class QuoteVerificationResult:
    verified: bool
    match_type: Literal["exact", "normalised", "fuzzy_snapped", "unverified"]
    matched_quote: Optional[str]
    evidence_offset: Optional[EvidenceSpan]
    note: str


def _to_utf16_offset(text: str, py_index: int) -> int:
    """Converts a Python code-point index into a JS-compatible UTF-16 code-unit offset."""
    if py_index <= 0:
        return 0
    return len(text[:py_index].encode("utf-16-le")) // 2


def _make_evidence_span(source_text: str, py_start: int, py_end: int) -> EvidenceSpan:
    actual_quote = source_text[py_start:py_end]
    return EvidenceSpan(
        start=_to_utf16_offset(source_text, py_start),
        end=_to_utf16_offset(source_text, py_end),
        quote=actual_quote,
    )


def _normalise_text_with_map(text: str) -> tuple[str, list[int]]:
    """Normalises whitespace and curly quotes while preserving an index map back to `text`."""
    norm_chars: list[str] = []
    norm_to_orig: list[int] = []
    prev_was_space = False

    for idx, ch in enumerate(text):
        mapped = QUOTE_TRANSLATION.get(ch, ch)
        if mapped.isspace():
            if norm_chars and not prev_was_space:
                norm_chars.append(" ")
                norm_to_orig.append(idx)
                prev_was_space = True
        else:
            norm_chars.append(mapped)
            norm_to_orig.append(idx)
            prev_was_space = False

    if norm_chars and norm_chars[-1] == " ":
        norm_chars.pop()
        norm_to_orig.pop()

    return "".join(norm_chars), norm_to_orig


def _normalise_simple(text: str) -> str:
    translated = "".join(QUOTE_TRANSLATION.get(ch, ch) for ch in text)
    return re.sub(r"\s+", " ", translated).strip()


def _find_case_insensitive_exact(haystack: str, needle: str) -> int:
    if not needle:
        return -1
    idx = haystack.find(needle)
    if idx != -1:
        return idx
    lower_haystack = haystack.lower()
    lower_needle = needle.lower()
    if len(lower_haystack) == len(haystack):
        return lower_haystack.find(lower_needle)
    return -1


def _candidate_sentence_and_word_windows(source_text: str, target_word_count: int) -> list[tuple[int, int]]:
    windows: list[tuple[int, int]] = []

    # 1. Sentence / line segments
    for match in re.finditer(r"[^\n.!?]+(?:[.!?]+|$)", source_text):
        seg = match.group(0).strip()
        if len(seg) >= 8:
            leading_ws = len(match.group(0)) - len(match.group(0).lstrip())
            trailing_ws = len(match.group(0)) - len(match.group(0).rstrip())
            windows.append((match.start() + leading_ws, match.end() - trailing_ws))

    # 2. Word-count windows matching the approximate length of the candidate quote
    word_matches = list(re.finditer(r"\S+", source_text))
    if target_word_count >= 3 and len(word_matches) <= 1500:
        for window_size in {
            max(2, target_word_count - 1),
            target_word_count,
            target_word_count + 1,
        }:
            if window_size > len(word_matches):
                continue
            for i in range(0, len(word_matches) - window_size + 1):
                start = word_matches[i].start()
                end = word_matches[i + window_size - 1].end()
                windows.append((start, end))

    return windows


def verify_quote(source_text: str, candidate_quote: Optional[str]) -> QuoteVerificationResult:
    """
    Independently verifies whether `candidate_quote` appears in `source_text`.
    Never fabricates evidence or offsets.
    """
    if not source_text or not candidate_quote or not candidate_quote.strip():
        return QuoteVerificationResult(
            verified=False,
            match_type="unverified",
            matched_quote=None,
            evidence_offset=None,
            note="No quotation provided for verification.",
        )

    cleaned_quote = candidate_quote.strip()

    # 1. Exact substring match against unmodified source text
    exact_idx = source_text.find(cleaned_quote)
    if exact_idx != -1:
        span = _make_evidence_span(source_text, exact_idx, exact_idx + len(cleaned_quote))
        return QuoteVerificationResult(
            verified=True,
            match_type="exact",
            matched_quote=span.quote,
            evidence_offset=span,
            note="Verified by exact substring match.",
        )

    # 2. Normalised match (whitespace + curly quotes + safe case-insensitive fallback)
    norm_source, norm_to_orig = _normalise_text_with_map(source_text)
    norm_quote = _normalise_simple(cleaned_quote)
    if not norm_quote:
        return QuoteVerificationResult(
            verified=False,
            match_type="unverified",
            matched_quote=None,
            evidence_offset=None,
            note="Quotation contained no verifiable text.",
        )

    norm_idx = _find_case_insensitive_exact(norm_source, norm_quote)
    if norm_idx != -1 and (norm_idx + len(norm_quote) - 1) < len(norm_to_orig):
        orig_start = norm_to_orig[norm_idx]
        orig_end = norm_to_orig[norm_idx + len(norm_quote) - 1] + 1
        span = _make_evidence_span(source_text, orig_start, orig_end)
        return QuoteVerificationResult(
            verified=True,
            match_type="normalised",
            matched_quote=span.quote,
            evidence_offset=span,
            note="Verified after whitespace and quote normalisation.",
        )

    # 3. Conservative fuzzy snap (>= 0.90) for minor punctuation/typo drift
    if len(norm_quote) >= MIN_FUZZY_QUOTE_CHARS:
        quote_words = norm_quote.split()
        best_ratio = 0.0
        best_window: Optional[tuple[int, int]] = None
        norm_quote_lower = norm_quote.lower()

        for win_start, win_end in _candidate_sentence_and_word_windows(
            source_text, len(quote_words)
        ):
            win_norm = _normalise_simple(source_text[win_start:win_end]).lower()
            if not win_norm:
                continue
            len_ratio = min(len(win_norm), len(norm_quote_lower)) / max(
                len(win_norm), len(norm_quote_lower)
            )
            if len_ratio < 0.80:
                continue
            ratio = SequenceMatcher(None, win_norm, norm_quote_lower).ratio()
            if ratio > best_ratio:
                best_ratio = ratio
                best_window = (win_start, win_end)

        if best_window is not None and best_ratio >= FUZZY_MATCH_THRESHOLD:
            span = _make_evidence_span(source_text, best_window[0], best_window[1])
            return QuoteVerificationResult(
                verified=True,
                match_type="fuzzy_snapped",
                matched_quote=span.quote,
                evidence_offset=span,
                note=f"Snapped conservatively to verbatim source span (similarity {best_ratio:.2f}).",
            )

    return QuoteVerificationResult(
        verified=False,
        match_type="unverified",
        matched_quote=None,
        evidence_offset=None,
        note="Unverified quotation: could not be matched verbatim in the source request.",
    )