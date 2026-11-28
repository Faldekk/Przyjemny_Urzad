from contextlib import closing
from base64 import b64encode
from io import BytesIO

import pypdfium2


def preview_pages(pdf):
    images = []
    with pypdfium2.PdfDocument(pdf) as document:
        for index in range(len(document)):
            with closing(document[index]) as page:
                scale = min(2, 1180 / page.get_width())
                with closing(page.render(scale=scale)) as bitmap:
                    buffer = BytesIO()
                    bitmap.to_pil().save(buffer, format="PNG")
                    images.append(b64encode(buffer.getvalue()).decode("ascii"))
    return images
