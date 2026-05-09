import io
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.units import inch
from reportlab.lib import colors
from docx import Document
from docx.shared import Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH


def export_pdf(summary: str, title: str = "Document Summary") -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=inch, bottomMargin=inch)
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("T", parent=styles["Title"], fontSize=20, textColor=colors.HexColor("#1D9E75"), spaceAfter=20)
    body_style = ParagraphStyle("B", parent=styles["Normal"], fontSize=11, leading=18, spaceAfter=8)
    story = [Paragraph(title, title_style), Spacer(1, 0.2*inch)]
    for line in summary.split("\n"):
        line = line.strip()
        if not line:
            story.append(Spacer(1, 0.05*inch))
            continue
        if line.startswith("- ") or line.startswith("• "):
            line = "• " + line[2:]
        try:
            story.append(Paragraph(line.replace("&","&amp;").replace("<","&lt;").replace(">","&gt;"), body_style))
        except Exception:
            pass
    doc.build(story)
    return buffer.getvalue()


def export_docx(summary: str, title: str = "Document Summary") -> bytes:
    doc = Document()
    h = doc.add_heading(title, level=1)
    h.alignment = WD_ALIGN_PARAGRAPH.CENTER
    doc.add_heading("Summary", level=2)
    for line in summary.split("\n"):
        line = line.strip()
        if not line:
            continue
        if line.startswith("- ") or line.startswith("• "):
            p = doc.add_paragraph(line[2:], style="List Bullet")
        else:
            p = doc.add_paragraph(line)
        p.paragraph_format.space_after = Pt(6)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()
