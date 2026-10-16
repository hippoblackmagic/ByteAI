from docx import Document
from docx.shared import Pt, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH


def create_word(title, paragraphs):

    document = Document()

    # Page margins
    section = document.sections[0]
    section.top_margin = Inches(0.8)
    section.bottom_margin = Inches(0.8)
    section.left_margin = Inches(1)
    section.right_margin = Inches(1)

    # Title
    heading = document.add_heading(title, level=1)
    heading.alignment = WD_ALIGN_PARAGRAPH.CENTER

    # Title font size
    for run in heading.runs:
        run.font.size = Pt(20)
        run.bold = True

    # Paragraphs
    for paragraph in paragraphs:

        p = document.add_paragraph()

        p.paragraph_format.space_after = Pt(10)
        p.paragraph_format.line_spacing = 1.15

        run = p.add_run(paragraph)
        run.font.size = Pt(11)

    file_path = "files/document.docx"

    document.save(file_path)

    return file_path