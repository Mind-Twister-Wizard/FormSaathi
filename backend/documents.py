"""Read page text and detect PDF widgets, printed labels, and optional OCR."""
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

import pymupdf

MAX_PAGES = 30
MAX_TEXT = 180_000
LABEL = re.compile(r"^(.{2,80}?)(?:\s*[:：]\s*(?:[_ .…–-]*|[^:：]{1,90})|\s+[_…]{2,})$")
DATE_NAME = re.compile(r"\b(name|address|signature|date of birth|email|mobile|phone|roll number)\b|नाम|हस्ताक्षर|पता|जन्म", re.I)


def pdf_box(page, rect):
    """Normalize to [x0,y0,x1,y1] in the displayed page orientation."""
    box = pymupdf.Rect(rect) * page.rotation_matrix
    return [round(max(0, min(1, n / size)), 5) for n, size in
            zip(box, [page.rect.width, page.rect.height] * 2)]


def ocr(page):
    if not shutil.which("tesseract"):
        return ""
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder) / "page.png"
        scale = min(2, 2000 / max(page.rect.width, page.rect.height, 1))
        page.get_pixmap(matrix=pymupdf.Matrix(scale, scale), alpha=False).save(path)
        for language in ("hin+eng", "eng"):
            try:
                result = subprocess.run(["tesseract", str(path), "stdout", "-l", language],
                                        capture_output=True, timeout=20, check=False)
            except subprocess.TimeoutExpired:
                return ""
            if result.returncode == 0 and result.stdout.strip():
                return result.stdout.decode("utf-8", errors="replace").strip()
    return ""


def printed_field(line, page_number, rect=None):
    cleaned = line.strip()
    match = LABEL.match(cleaned)
    if match:
        name = match.group(1).strip(" *_")
    elif len(cleaned) <= 65 and DATE_NAME.search(cleaned) and len(cleaned.split()) <= 5:
        name = cleaned.strip(" *_.")
    else:
        return None
    if not name or len(name.split()) > 12 or name.endswith((".", "।", "?")):
        return None
    field = {"label": name, "page": page_number, "required": "*" in cleaned}
    if rect:
        field["rect"] = rect
    return field


def extract_pdf(data):
    pages, fields, warnings = [], [], []
    total = 0
    try:
        doc = pymupdf.open(stream=data, filetype="pdf")
    except Exception as exc:
        raise ValueError("The PDF could not be opened. Check the file and retry.") from exc
    with doc:
        if doc.needs_pass:
            raise ValueError("Upload an unlocked copy of the PDF.")
        if not 0 < len(doc) <= MAX_PAGES:
            raise ValueError(f"Choose a PDF with 1–{MAX_PAGES} pages.")
        for index, page in enumerate(doc, 1):
            text = page.get_text(sort=True).strip()
            page_fields = []
            for widget in page.widgets() or []:
                label = widget.field_label or widget.field_name
                if label:
                    page_fields.append({"label": label, "page": index,
                                        "required": bool(widget.field_flags & 2),
                                        "rect": pdf_box(page, widget.rect)})
            if not page_fields:
                for block in page.get_text("dict", flags=pymupdf.TEXTFLAGS_DICT & ~pymupdf.TEXT_PRESERVE_IMAGES)["blocks"]:
                    for line in block.get("lines", []):
                        field = printed_field("".join(span["text"] for span in line["spans"]),
                                              index, pdf_box(page, line["bbox"]))
                        if field:
                            page_fields.append(field)
            if not text:
                text = ocr(page)
                if text:
                    warnings.append(f"Page {index} uses OCR. Verify names and numbers against the original.")
                    if not page_fields:
                        page_fields.extend(filter(None, (printed_field(s, index) for s in text.splitlines())))
                else:
                    warnings.append(f"Page {index} has no readable text. Install Tesseract for scanned pages.")
            total += len(text)
            if total > MAX_TEXT:
                raise ValueError("The extracted document exceeds 180,000 characters. Split it and retry.")
            pages.append({"number": index, "text": text})
            fields.extend(page_fields)
    if not any(p["text"] for p in pages) and not fields:
        raise ValueError("No readable content. Use a text PDF, or install Tesseract with English and Hindi data.")
    seen = set()
    unique = []
    for field in fields:
        key = field["page"], field["label"].casefold(), tuple(field.get("rect", []))
        if key not in seen:
            unique.append(field)
        seen.add(key)
    return {"pages": pages, "fields": unique, "warnings": warnings}


def extract_text(data):
    try:
        text = data.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise ValueError("Save the text file in UTF-8 format.") from exc
    if not text.strip() or len(text) > MAX_TEXT:
        raise ValueError("Choose a nonempty text file under 180,000 characters.")
    parts = text.split("\f")
    if len(parts) > MAX_PAGES:
        raise ValueError(f"Choose a document with at most {MAX_PAGES} pages.")
    pages = [{"number": i, "text": value.strip()} for i, value in enumerate(parts, 1)]
    fields = [f for p in pages for s in p["text"].splitlines() if (f := printed_field(s, p["number"]))]
    return {"pages": pages, "fields": fields, "warnings": []}
