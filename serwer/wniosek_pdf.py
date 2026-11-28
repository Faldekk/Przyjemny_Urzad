"""Fill the published Polish application templates without changing their layout."""

from datetime import date, datetime
from io import BytesIO
import os
from pathlib import Path
import re
from zoneinfo import ZoneInfo

from pypdf import PdfReader, PdfWriter
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

TEMPLATES = Path(__file__).resolve().parent.parent / "wzory-pdf"
FONT = "FormText"
pdfmetrics.registerFont(TTFont(FONT, str(Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts" / "arial.ttf")))

# Coordinates are measured from the top left of each official page rendered at 108 DPI.
SCALE = 1.5
WARSAW = ZoneInfo("Europe/Warsaw")


class FormError(ValueError):
    pass


class Overlay:
    def __init__(self, page):
        self.buffer = BytesIO()
        self.height = float(page.mediabox.height)
        self.canvas = Canvas(self.buffer, pagesize=(float(page.mediabox.width), self.height))

    def y(self, top):
        return self.height - top / SCALE

    def text(self, value, x, baseline, max_width, size=10):
        if not value:
            return
        if any(ord(char) not in pdfmetrics.getFont(FONT).face.charWidths for char in value):
            raise FormError("Wpisz tekst znakami obsługiwanymi przez druk urzędowy.")
        width = pdfmetrics.stringWidth(value, FONT, size)
        fitted = min(size, size * (max_width / SCALE) / width)
        if fitted < 7:
            raise FormError("Jedna z wartości jest za długa, żeby czytelnie zmieścić się w formularzu.")
        self.canvas.setFont(FONT, fitted)
        self.canvas.drawString(x / SCALE, self.y(baseline), value)

    def cells(self, value, start, baseline, end, count):
        if len(value) > count:
            raise FormError("Jedna z wartości ma więcej znaków niż kratek na urzędowym druku.")
        step = (end - start) / count
        for i, char in enumerate(value):
            if char == " ":
                continue
            width = pdfmetrics.stringWidth(char, FONT, 7.5) * SCALE
            self.text(char, start + i * step + (step - width) / 2, baseline, step, 7.5)

    def line(self, x1, y1, x2, y2):
        self.canvas.setLineWidth(0.7)
        self.canvas.line(x1 / SCALE, self.y(y1), x2 / SCALE, self.y(y2))

    def mark(self, x, y, side=8):
        self.line(x + 1, y + 1, x + side - 1, y + side - 1)
        self.line(x + 1, y + side - 1, x + side - 1, y + 1)

    def apply(self, page):
        self.canvas.showPage()
        self.canvas.save()
        page.merge_page(PdfReader(self.buffer).pages[0])


def driver(pages, v, documents, keep_plates):
    first, second = (Overlay(page) for page in pages)
    for key, x, y, width, size in (
        ("place", 930, 134, 100, 8), ("signed", 1055, 134, 55, 8),
    ):
        first.text(v[key], x, y, width, size)
    for value, left, baseline, right, count in (
        (v["pesel"] or v["birth"], 748, 265, 903, 11),
        (v["surname"], 714, 288, 1104, 28), (v["surname2"], 714, 306, 1104, 28),
        (v["givenNames"], 700, 325, 1104, 32), (v["birthplace"], 700, 347, 1104, 32),
        (v["postcode"], 806, 369, 890, 6), (v["citizenship"], 1051, 369, 1093, 3),
        (v["city"], 689, 396, 1104, 33), (v["street"], 689, 417, 1104, 33),
        (v["building"], 689, 442, 815, 9), (v["apartment"], 855, 442, 926, 5),
        (v["phone"], 965, 442, 1104, 10), (v["email"], 689, 469, 1104, 33),
    ):
        first.cells(value, left, baseline, right, count)
    first.mark(637, 687)  # C.1.a: issuance of a driving licence
    first.mark(1056, 739)  # Category B

    for document, y in (("zdjecie", 123), ("lekarskie", 136), ("psychologiczne", 149), ("zgoda", 199)):
        if document in documents:
            second.mark(110, y)
    if "zgoda" in documents:
        second.text("Pisemna zgoda rodzica lub opiekuna", 167, 203, 405, 9)
    for key, x, y, width in (
        ("medical", 246, 142, 120), ("medicalDate", 403, 142, 110),
        ("psychological", 276, 155, 120), ("psychologicalDate", 432, 155, 110),
    ):
        second.text(v[key], x, y, width, 9)
    second.mark(113 if v["delivery"] == "Odbiór osobisty" else 292, 795, 9)
    first.apply(pages[0])
    second.apply(pages[1])


def vehicle(pages, v, documents, keep_plates):
    page = pages[0]
    overlay = Overlay(page)
    for value, x, y, width in (
        (f'{v["place"]}, {v["signed"]}', 510, 348, 260),
        (v["name"], 109, 348, 230), (v["coowner"], 109, 379, 230),
        (v["address"], 109, 410, 230), (v["coownerAddress"], 109, 448, 230),
        (v["ownerId"], 109, 479, 230), (v["office"], 501, 448, 272),
        (v["officeCity"], 497, 479, 276), (v["vehicleKind"], 352, 600, 422),
        (v["vehicleName"], 275, 617, 500), (v["vehicleYear"], 248, 634, 525),
        (v["vehicleId"], 444, 652, 330), (v["plate"], 384, 669, 391),
    ):
        overlay.text(value, x, y, width)
    overlay.line(245, 545, 776, 545)  # Cross out temporary registration.
    overlay.line(108, 566, 392, 566)  # Cross out deregistration and notification of sale.
    overlay.line(414, 889, 432, 889)  # No reduced plates in this flow: cross out “tak”.
    if keep_plates:
        overlay.line(485, 919, 503, 919)  # Cross out “nie”.
    else:
        overlay.line(465, 919, 485, 919)  # Cross out “tak/”.

    attachments = [
        label for key, label in (
            ("wlasnosc", "Dowód własności"), ("dowod", "Dotychczasowy dowód rejestracyjny"),
            ("oplata", "Potwierdzenie opłaty"), ("oswiadczenie", "Oświadczenie o stanie tablic"),
            ("badanie", "Zaświadczenie o badaniu technicznym"), ("pelnomocnictwo", "Pełnomocnictwo"),
        ) if key in documents
    ]
    for i in range(0, len(attachments), 2):
        overlay.text(" · ".join(attachments[i:i + 2]), 109, 756 + i // 2 * 17, 666, 9)
    overlay.apply(page)


def generate_pdf(spec, payload, document_ids):
    if not isinstance(payload, dict):
        raise FormError("Sprawdź dane formularza.")
    supplied = payload.get("values")
    documents = payload.get("documents")
    keep_plates = payload.get("keepPlates")
    if (not isinstance(supplied, dict) or not isinstance(documents, list) or
            not all(isinstance(item, str) and item in document_ids for item in documents) or
            not isinstance(keep_plates, bool)):
        raise FormError("Sprawdź dane formularza.")

    today = datetime.now(WARSAW).date()
    values = {"signed": today.strftime("%d.%m.%Y")}
    for section in spec["sections"]:
        for field in section["fields"]:
            key = field["id"]
            if key == "signed":
                continue
            label = field["label"]
            raw = supplied.get(key, "")
            if not isinstance(raw, str) or (raw and not raw.isprintable()):
                raise FormError(f"Sprawdź pole „{label}”.")
            raw = raw.strip()
            if not raw:
                if field.get("required"):
                    raise FormError(f"Uzupełnij pole „{label}”.")
                values[key] = ""
                continue
            if (len(raw) > field.get("maxlength", 180) or
                    ("options" in field and raw not in field["options"]) or
                    ("pattern" in field and not re.fullmatch(field["pattern"], raw))):
                raise FormError(f"Sprawdź pole „{label}”.")
            if field.get("type") == "date":
                try:
                    parsed = date.fromisoformat(raw)
                    if parsed > today or parsed.isoformat() != raw:
                        raise ValueError
                    raw = parsed.strftime("%d.%m.%Y")
                except ValueError as error:
                    raise FormError(f"Sprawdź datę w polu „{label}”.") from error
            values[key] = raw
    if spec.get("identityAlternative") and bool(values["pesel"]) == bool(values["birth"]):
        raise FormError("Podaj PESEL albo datę urodzenia.")
    if bool(values.get("coowner")) != bool(values.get("coownerAddress")):
        raise FormError("Podaj nazwisko i adres współwłaściciela.")

    writer = PdfWriter()
    template = PdfReader(TEMPLATES / spec["template"])
    for page in template.pages:
        writer.add_page(page)
    fill = driver if spec.get("identityAlternative") else vehicle
    fill(writer.pages, values, set(documents), keep_plates)
    writer.add_metadata({"/Title": spec["title"]})
    out = BytesIO()
    writer.write(out)
    return out.getvalue()

