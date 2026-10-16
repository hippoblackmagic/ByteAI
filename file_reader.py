from pathlib import Path
from pypdf import PdfReader
from docx import Document
from openpyxl import load_workbook
from pptx import Presentation


def read_pdf(file_path):
    reader = PdfReader(file_path)
    pages = []

    for i, page in enumerate(reader.pages, start=1):
        text = page.extract_text() or ""
        pages.append(f"[Page {i}]\n{text}")

    return "\n\n".join(pages)


def read_docx(file_path):
    document = Document(file_path)
    parts = []

    for paragraph in document.paragraphs:
        if paragraph.text.strip():
            parts.append(paragraph.text)

    for table in document.tables:
        for row in table.rows:
            values = [cell.text.strip() for cell in row.cells]
            parts.append(" | ".join(values))

    return "\n".join(parts)


def read_xlsx(file_path):
    workbook = load_workbook(file_path, data_only=True)
    parts = []

    for sheet in workbook.worksheets:
        parts.append(f"[Sheet: {sheet.title}]")

        for row in sheet.iter_rows(values_only=True):
            values = [
                "" if value is None else str(value)
                for value in row
            ]

            if any(values):
                parts.append(" | ".join(values))

    return "\n".join(parts)


def read_pptx(file_path):
    presentation = Presentation(file_path)
    slides = []

    for slide_number, slide in enumerate(
        presentation.slides, start=1
    ):
        parts = [f"[Slide {slide_number}]"]

        for shape in slide.shapes:
            if hasattr(shape, "text") and shape.text.strip():
                parts.append(shape.text.strip())

        slides.append("\n".join(parts))

    return "\n\n".join(slides)


def read_text(file_path):
    return Path(file_path).read_text(
        encoding="utf-8",
        errors="ignore"
    )


def extract_text(file_path):
    path = Path(file_path)
    extension = path.suffix.lower()

    if extension == ".pdf":
        return read_pdf(file_path)

    if extension == ".docx":
        return read_docx(file_path)

    if extension in [".xlsx", ".xlsm"]:
        return read_xlsx(file_path)

    if extension == ".pptx":
        return read_pptx(file_path)

    if extension in [".txt", ".csv", ".md", ".json"]:
        return read_text(file_path)

    raise ValueError(
        f"Unsupported file type: {extension}"
    )