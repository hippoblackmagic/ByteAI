from reportlab.lib.pagesizes import A4
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.units import inch


def create_pdf(title, paragraphs):

    file_path = "files/document.pdf"

    document = SimpleDocTemplate(
        file_path,
        pagesize=A4,
        rightMargin=0.75 * inch,
        leftMargin=0.75 * inch,
        topMargin=0.75 * inch,
        bottomMargin=0.75 * inch
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "CustomTitle",
        parent=styles["Title"],
        fontSize=22,
        leading=28,
        alignment=TA_CENTER,
        spaceAfter=20
    )

    body_style = ParagraphStyle(
        "CustomBody",
        parent=styles["BodyText"],
        fontSize=11,
        leading=17,
        spaceAfter=12
    )

    content = []

    # Document title
    content.append(
        Paragraph(title, title_style)
    )

    content.append(Spacer(1, 10))

    # Document paragraphs
    for paragraph in paragraphs:

        content.append(
            Paragraph(paragraph, body_style)
        )

    document.build(content)

    return file_path