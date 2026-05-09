import io
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, HRFlowable
from reportlab.lib.enums import TA_LEFT, TA_CENTER
import docx as python_docx
from docx.shared import Pt, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH


def export_pdf(summary: str, filename: str, title: str = "Document Summary") -> bytes:
    """Export summary as PDF bytes."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4,
                            leftMargin=2*cm, rightMargin=2*cm,
                            topMargin=2*cm, bottomMargin=2*cm)
    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle("CustomTitle", parent=styles["Title"],
                                 fontSize=22, textColor=colors.HexColor("#1D9E75"),
                                 spaceAfter=6, fontName="Helvetica-Bold")
    sub_style = ParagraphStyle("SubTitle", parent=styles["Normal"],
                               fontSize=10, textColor=colors.HexColor("#6B7280"),
                               spaceAfter=20)
    body_style = ParagraphStyle("Body", parent=styles["Normal"],
                                fontSize=11, leading=18,
                                textColor=colors.HexColor("#1F2937"), spaceAfter=10)

    story = [
        Paragraph("InsightAI", title_style),
        Paragraph(f"Summary of: {filename}", sub_style),
        HRFlowable(width="100%", thickness=1, color=colors.HexColor("#E5E7EB")),
        Spacer(1, 0.4*cm),
    ]

    for line in summary.split("\n"):
        line = line.strip()
        if not line:
            story.append(Spacer(1, 0.2*cm))
            continue
        safe_line = line.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        if line.startswith("•") or line.startswith("-"):
            p = Paragraph(f"&nbsp;&nbsp;{safe_line}", body_style)
        else:
            p = Paragraph(safe_line, body_style)
        story.append(p)

    doc.build(story)
    return buffer.getvalue()


def export_docx(summary: str, filename: str, title: str = "Document Summary") -> bytes:
    """Export summary as DOCX bytes."""
    document = python_docx.Document()

    # Title
    t = document.add_heading("InsightAI Summary", 0)
    t.runs[0].font.color.rgb = RGBColor(0x1D, 0x9E, 0x75)

    # Subtitle
    sub = document.add_paragraph(f"Source: {filename}")
    sub.runs[0].font.size = Pt(10)
    sub.runs[0].font.color.rgb = RGBColor(0x6B, 0x72, 0x80)

    document.add_paragraph()

    for line in summary.split("\n"):
        line = line.strip()
        if not line:
            document.add_paragraph()
            continue
        if line.startswith("##"):
            h = document.add_heading(line.replace("##", "").strip(), level=2)
        elif line.startswith("#"):
            h = document.add_heading(line.replace("#", "").strip(), level=1)
        elif line.startswith("•") or line.startswith("-"):
            p = document.add_paragraph(line, style="List Bullet")
            p.runs[0].font.size = Pt(11)
        else:
            p = document.add_paragraph(line)
            p.runs[0].font.size = Pt(11)

    buffer = io.BytesIO()
    document.save(buffer)
    return buffer.getvalue()
