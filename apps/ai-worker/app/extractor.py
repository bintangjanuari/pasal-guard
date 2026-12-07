from dataclasses import dataclass, field
from io import BytesIO

import fitz
from docx import Document

from app.schemas import FileType

MIN_TEXT_CHARS_FOR_DIGITAL_PDF = 40
MAX_OCR_FALLBACK_PAGES = 15


@dataclass
class ExtractedDocument:
    raw_text: str
    page_count: int
    is_scanned: bool = False
    scanned_page_images: list[bytes] = field(default_factory=list)


def extract_document(content: bytes, file_type: FileType) -> ExtractedDocument:
    if file_type == "PDF":
        return _extract_pdf(content)
    return _extract_docx(content)


def _extract_pdf(content: bytes) -> ExtractedDocument:
    with fitz.open(stream=content, filetype="pdf") as pdf:
        page_texts: list[str] = []
        non_empty_chars = 0

        for idx, page in enumerate(pdf, start=1):
            text = page.get_text("text").strip()
            non_empty_chars += len("".join(text.split()))
            if text:
                page_texts.append(f"[Halaman {idx}]\n{text}")

        if non_empty_chars >= MIN_TEXT_CHARS_FOR_DIGITAL_PDF:
            return ExtractedDocument(
                raw_text="\n\n".join(page_texts),
                page_count=len(pdf),
                is_scanned=False,
            )

        # shortcut: use multimodal LLM vision on scanned pages instead of PaddleOCR/Textract; upgrade when high-volume OCR cost matters.
        images: list[bytes] = []
        for page in pdf[:MAX_OCR_FALLBACK_PAGES]:
            pix = page.get_pixmap(dpi=150)
            images.append(pix.tobytes("png"))

        return ExtractedDocument(
            raw_text="",
            page_count=len(pdf),
            is_scanned=True,
            scanned_page_images=images,
        )


def _extract_docx(content: bytes) -> ExtractedDocument:
    doc = Document(BytesIO(content))
    parts: list[str] = []

    for para in doc.paragraphs:
        text = para.text.strip()
        if text:
            parts.append(text)

    for table in doc.tables:
        for row in table.rows:
            row_cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
            if row_cells:
                parts.append(" | ".join(row_cells))

    raw_text = "\n\n".join(parts)
    if not raw_text:
        raise ValueError("DOCX file contains no readable text")

    return ExtractedDocument(raw_text=raw_text, page_count=1, is_scanned=False)

