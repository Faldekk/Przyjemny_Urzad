from contextlib import closing
from io import BytesIO
from pathlib import Path
import shutil
import subprocess
import threading

from PIL import Image, ImageOps
import pypdfium2 as pdfium


scan_lock = threading.Lock()


def ocr(image):
    binary = shutil.which("tesseract") or r"C:\Program Files\Tesseract-OCR\tesseract.exe"
    language = "pol" if (Path(binary).parent / "tessdata/pol.traineddata").exists() else "eng"
    buffer = BytesIO()
    ImageOps.exif_transpose(image).convert("RGB").save(buffer, "PNG")
    result = subprocess.run([binary, "stdin", "stdout", "-l", language], input=buffer.getvalue(),
                            capture_output=True, timeout=35, check=True)
    return result.stdout.decode("utf-8").strip()


def read_scan(data):
    if data.startswith(b"%PDF-"):
        pages = []
        with pdfium.PdfDocument(data) as document:
            if len(document) > 10:
                raise ValueError("Wybierz do 10 stron.")
            for index in range(len(document)):
                with closing(document[index]) as page, closing(page.get_textpage()) as content:
                    text = content.get_text_bounded().strip()
                    if not text:
                        scale = min(2.5, 2400 / max(page.get_size()))
                        with closing(page.render(scale=scale)) as bitmap:
                            text = ocr(bitmap.to_pil())
                    pages.append(text)
        return "\n\n".join(pages).strip()
    with Image.open(BytesIO(data)) as image:
        if image.width * image.height > 32_000_000:
            raise ValueError("Zdjęcie jest za duże.")
        image.thumbnail((2600, 2600))
        return ocr(image)
