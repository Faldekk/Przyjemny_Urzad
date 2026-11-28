"""Połączenie z oryginalnym serwerem i bazą wiedzy z paczki mObywatel.ai."""

import importlib.util
import mimetypes
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = ROOT / "wzor-mobilny" / "mobywatel-ai"
MOCKUP = PACKAGE / "mockup"
SERVER = PACKAGE / "serwer" / "server.py"

spec = importlib.util.spec_from_file_location("mobywatel_ai_server", SERVER)
archive = importlib.util.module_from_spec(spec)
spec.loader.exec_module(archive)

# Serwer paczki dodaje swój katalog do ścieżki importów.
import wiedza

wiedza.KAT = str(PACKAGE / "serwer" / "wiedza")
archive.log = lambda event: None
archive.tlumacz._dodaj_zrodla = lambda items: None

GET_API = {"/api/health", "/api/i18n", "/api/i18n.js", "/api/znak/kto"}
POST_API = {
    "/api/agent", "/api/i18n/brak", "/api/znak/beat", "/api/znak/przekaz",
    "/api/glos", "/api/stt", "/api/tts"
}


def configure(model_url=None, tool_model="", voice=False):
    # Zachowaj protokół agenta z paczki. Zewnętrzne usługi mowy są opcjonalne.
    original_keys = archive.k
    archive.agent.PROVIDER = "zgodny"
    archive.agent.ZGODNY_BAZA = model_url or "http://127.0.0.1:11434/v1"
    archive.agent.ZGODNY_MODEL = tool_model

    def keys(name):
        if name == "zgodny":
            return "bez-klucza" if tool_model and not archive.zablokowane() else None
        return original_keys(name) if voice else None

    archive.k = keys


def mockup_file(path):
    if path in {"/", "/aplikacja", "/aplikacja/"}:
        path = "index.html"
    elif path == "/komputer":
        path = "komputer.html"
    else:
        path = path.removeprefix("/aplikacja/")
    file = (MOCKUP / unquote(path)).resolve()
    if not file.is_relative_to(MOCKUP) or not file.is_file() or file.suffix not in {
        ".html", ".css", ".js", ".png", ".jpg", ".svg"
    }:
        return None
    if file.suffix != ".html":
        return file.read_bytes(), mimetypes.guess_type(file.name)[0]
    page = file.read_text(encoding="utf-8")
    page = re.sub(r'<link[^>]+href="https://fonts\.[^"]+"[^>]*>\s*', "", page)
    page = page.replace("<head>", '<head>\n<base href="/aplikacja/">', 1)
    links = (
        '<a class="zip-formularze" href="/start.html#formularze">Formularze</a>'
    )
    if file.name == "index.html":
        scripts = (
            '<script src="/zasoby/marked.umd.js"></script>'
            '<script src="/zasoby/markdown-odpowiedzi.js"></script>'
            '<script src="/zasoby/zip-pisma.js"></script>'
            '<script src="/zasoby/zip-rozmowa.js"></script>'
            '<script src="/zasoby/zip-ustawienia.js"></script>'
            '<script src="/zasoby/telefon.js"></script>'
            '<script src="/zasoby/zip-uslugi.js"></script>'
        )
        page = page.replace("</body>", scripts + "</body>", 1)
        styles = "".join(f'<link rel="stylesheet" href="/zasoby/{name}">' for name in (
            "ramka.css", "markdown-odpowiedzi.css", "zip-ui.css", "motyw.css",
        ))
        page = page.replace(
            '<script src="i18n.js',
            '<script src="/zasoby/preferencje.js" data-package></script><script src="i18n.js',
            1,
        )
        page = page.replace("</head>", styles + "</head>", 1)
    else:
        page = page.replace("<body>", "<body>" + links, 1)
    css = (
        '<style>.zip-formularze{color:#8a1530;font:650 .73rem/1.2 system-ui;'
        'padding:6px 2px;display:inline-flex;align-items:center;min-height:44px}'
        '.zip-odnosniki a{display:block;padding:6px 0;color:#8a1530}'
        '</style>'
    )
    return page.replace("</head>", css + "</head>", 1).encode("utf-8"), "text/html"


def trusted_source(url):
    parts = urlsplit(url)
    host = parts.hostname or ""
    return parts.scheme == "https" and any(
        host == suffix or host.endswith("." + suffix)
        for suffix in ("gov.pl", "stat.gov.pl")
    )


def search_cards(question, scope="", preferred=""):
    try:
        cards = wiedza.szukaj(f"{scope} {question}".strip(), n=8, wariantow=1, znakow=540)
    except (OSError, ValueError, KeyError):
        return []
    if preferred:
        exact = [card for card in cards if card["url"].rstrip("/") == preferred.rstrip("/")]
        if exact:
            cards = exact
    normalized = wiedza._bez(question.lower())
    if re.search(r"\bdla (?:osoby |osob )?(?:dorosl|pelnolet)", normalized):
        cards = [card for card in cards if not re.search(
            r"\b(?:dzieck|dzieci|podopiecz)", wiedza._bez(card["usluga"].lower())
        )]

    question_terms = set(wiedza.tokeny(question))
    place_question = re.search(r"\b(?:gdzie|w ktorym urzed)", normalized)

    def relevance(section):
        title = section["sekcja"]
        location = place_question and wiedza._bez(title.lower()).startswith("gdzie")
        return 10 * bool(location) + len(question_terms.intersection(wiedza.tokeny(title)))

    terms = set(wiedza.tokeny(scope)) - set(wiedza.tokeny("wniosek dane sprawa dokument polska"))
    result = []
    for card in cards:
        if not card["usluga"] or not trusted_source(card["url"]):
            continue
        title = set(wiedza.tokeny(card["usluga"]))
        if len(terms) >= 2 and not terms.intersection(title):
            continue
        sections = [
            section for variant in card["warianty"]
            for section in sorted(variant["sekcje"], key=relevance, reverse=True)[:3]
        ]
        result.append({
            "id": f"zip-{len(result) + 1}",
            "title": card["usluga"],
            "url": card["url"],
            "updated": card["aktualizacja"],
            "description": card["opis"],
            "sections": sections,
        })
        if len(result) == 2:
            break
    return result


def source_links(cards, ids=None):
    return [
        {key: card[key] for key in ("title", "url", "updated")}
        for card in cards if ids is None or card["id"] in ids
    ]
