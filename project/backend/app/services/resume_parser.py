import os
import io
import pdfplumber


def extract_text_from_pdf(file_bytes: bytes):
    text_chunks = []

    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text()
            if page_text:
                text_chunks.append(page_text)

    text = "\n".join(text_chunks).strip()
    if not text:
        raise ValueError("could not extract txt from pdf")

    return text