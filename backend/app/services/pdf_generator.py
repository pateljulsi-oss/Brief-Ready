import re
from fpdf import FPDF
from app.schemas.models import (
    BriefPdfExportRequest,
    ChangeRequestPdfExportRequest,
)

TBC_PLACEHOLDER = "To be confirmed"

UNICODE_REPLACEMENTS = {
    "\u2018": "'",
    "\u2019": "'",
    "\u201c": '"',
    "\u201d": '"',
    "\u2013": "-",
    "\u2014": "-",
    "\u2026": "...",
    "\u2022": "*",
    "\u00a0": " ",
    "\u20ac": "EUR ",
    "\u00a3": "GBP ",
    "\u20b9": "INR ",
}


def _safe_pdf_text(text: str) -> str:
    """Normalises common punctuation/currency symbols and ensures latin-1 safety for core PDF fonts."""
    out = text
    for src, dst in UNICODE_REPLACEMENTS.items():
        out = out.replace(src, dst)
    return out.encode("latin-1", errors="replace").decode("latin-1")


def sanitise_filename(raw_title: str, suffix: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "-", raw_title.strip().lower()).strip("-")
    if not slug:
        slug = "briefready-export"
    return f"{slug[:50]}-{suffix}.pdf"


class _BriefReadyPDF(FPDF):
    def header(self) -> None:
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "B", 9)
        self.set_text_color(84, 40, 70)
        self.cell(
            self.epw,
            6,
            "BriefReady - Evidence-Based Scope Workspace",
            new_x="LMARGIN",
            new_y="NEXT",
        )
        self.set_draw_color(230, 221, 208)
        self.line(self.l_margin, self.get_y(), self.w - self.r_margin, self.get_y())
        self.ln(4)

    def footer(self) -> None:
        self.set_y(-14)
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "I", 8)
        self.set_text_color(119, 113, 110)
        self.cell(
            self.epw,
            8,
            f"AI extracts. Python verifies. The client decides.   |   Page {self.page_no()}",
            align="C",
        )


def _new_pdf() -> _BriefReadyPDF:
    pdf = _BriefReadyPDF()
    pdf.set_auto_page_break(auto=True, margin=18)
    pdf.add_page()
    return pdf


def _write_wrapped(pdf: _BriefReadyPDF, line_height: float, text: str) -> None:
    pdf.set_x(pdf.l_margin)
    pdf.multi_cell(
        pdf.epw,
        line_height,
        _safe_pdf_text(text),
        new_x="LMARGIN",
        new_y="NEXT",
    )


def render_brief_pdf(payload: BriefPdfExportRequest) -> bytes:
    pdf = _new_pdf()

    pdf.set_font("Helvetica", "B", 16)
    pdf.set_text_color(41, 35, 41)
    _write_wrapped(pdf, 8, payload.title)
    pdf.ln(2)

    if payload.note and payload.note.strip():
        pdf.set_font("Helvetica", "I", 10)
        pdf.set_text_color(102, 96, 93)
        _write_wrapped(pdf, 5.5, payload.note.strip())
        pdf.ln(3)

    sections = [
        ("Overview", payload.fields.overview),
        ("Deliverables", payload.fields.deliverables),
        ("Features", payload.fields.features),
        ("Constraints", payload.fields.constraints),
        ("Timeline", payload.fields.timeline),
        ("Responsibilities", payload.fields.responsibilities),
        ("Definition of done", payload.fields.definitionOfDone),
    ]

    for heading, raw_body in sections:
        body = raw_body.strip() if raw_body and raw_body.strip() else TBC_PLACEHOLDER
        pdf.set_x(pdf.l_margin)
        pdf.set_font("Helvetica", "B", 11.5)
        pdf.set_text_color(84, 40, 70)
        pdf.cell(pdf.epw, 7, _safe_pdf_text(heading), new_x="LMARGIN", new_y="NEXT")

        pdf.set_font("Helvetica", "", 10.5)
        if body == TBC_PLACEHOLDER:
            pdf.set_text_color(140, 110, 44)
        else:
            pdf.set_text_color(41, 35, 41)
        _write_wrapped(pdf, 5.5, body)
        pdf.ln(3)

    if payload.checklist:
        pdf.set_x(pdf.l_margin)
        pdf.set_font("Helvetica", "B", 12)
        pdf.set_text_color(84, 40, 70)
        pdf.cell(
            pdf.epw,
            7,
            "Confirmed Deliverables Checklist",
            new_x="LMARGIN",
            new_y="NEXT",
        )
        pdf.set_font("Helvetica", "", 10.5)
        pdf.set_text_color(41, 35, 41)
        for item in payload.checklist:
            box = "[x]" if item.checked else "[ ]"
            origin_note = " (added by user)" if item.origin == "user_created" else ""
            _write_wrapped(pdf, 5.5, f"{box} {item.label}{origin_note}")
        pdf.ln(2)

    return bytes(pdf.output())


def render_change_request_pdf(payload: ChangeRequestPdfExportRequest) -> bytes:
    pdf = _new_pdf()

    pdf.set_font("Helvetica", "B", 16)
    pdf.set_text_color(41, 35, 41)
    _write_wrapped(pdf, 8, f"Change Request: {payload.title}")
    pdf.ln(2)

    status_labels = {
        "proposed": "Proposed (pending review)",
        "needs_discussion": "Needs discussion",
        "approved": "Approved",
        "declined": "Declined",
    }
    stage_labels = {
        "approval_requested": "Approval requested (awaiting review and client sign-off)",
        "internal_recorded": "Internal team decision recorded (awaiting actual client confirmation)",
        "client_confirmed": "Client confirmation received",
    }

    readable_status = status_labels.get(payload.status, payload.status)
    effective_stage = payload.approvalStage or (
        "client_confirmed" if payload.status == "approved" else "approval_requested"
    )
    readable_stage = stage_labels.get(effective_stage, effective_stage)

    pdf.set_font("Helvetica", "B", 10.5)
    if effective_stage == "client_confirmed" and payload.status == "approved":
        pdf.set_text_color(77, 94, 65)
    else:
        pdf.set_text_color(168, 81, 52)
    _write_wrapped(
        pdf,
        5.5,
        f"Status: {readable_status} | Stage: {readable_stage}. Generating this PDF does not by itself constitute client approval.",
    )
    pdf.ln(3)

    rows = [
        ("Change ID", payload.id),
        ("Related Scope Item", payload.relatedScopeItem or TBC_PLACEHOLDER),
        ("Description", payload.description),
        ("Impact Summary", payload.impactSummary or "To be confirmed before quoting"),
        ("Created At", payload.createdAt),
        ("Updated At", payload.updatedAt),
    ]

    for label, value in rows:
        pdf.set_x(pdf.l_margin)
        pdf.set_font("Helvetica", "B", 11)
        pdf.set_text_color(84, 40, 70)
        pdf.cell(pdf.epw, 6.5, _safe_pdf_text(label), new_x="LMARGIN", new_y="NEXT")
        pdf.set_font("Helvetica", "", 10.5)
        pdf.set_text_color(41, 35, 41)
        _write_wrapped(pdf, 5.5, value)
        pdf.ln(2.5)

    if payload.history:
        pdf.set_x(pdf.l_margin)
        pdf.set_font("Helvetica", "B", 11.5)
        pdf.set_text_color(84, 40, 70)
        pdf.cell(pdf.epw, 7, "Change History", new_x="LMARGIN", new_y="NEXT")
        pdf.set_font("Helvetica", "", 9.5)
        pdf.set_text_color(75, 69, 67)
        for ev in payload.history:
            note_part = f" ({ev.note})" if ev.note else ""
            _write_wrapped(pdf, 5, f"- {ev.timestamp} | {ev.action}{note_part}")

    return bytes(pdf.output())