import persony


REPLIES = {
    ("marta", "US-1"): {
        "summary": "Urząd chce sprawdzić, czy wydatki odliczone w uldze termomodernizacyjnej w PIT-37 za 2025 r. są udokumentowane.",
        "steps": [
            "Przygotuj faktury za materiały i usługi, które wykazasz w odpowiedzi.",
            "Porównaj faktury z wydatkami uwzględnionymi w rozliczeniu.",
            "Uzupełnij sygnaturę wezwania i listę rzeczywiście dołączanych faktur. Sprawdź w piśmie sposób przekazania odpowiedzi.",
        ],
        "draft": (
            "Szanowni Państwo,\n\nw odpowiedzi na wezwanie w sprawie [sygnatura pisma] "
            "przekazuję dokumenty dotyczące ulgi termomodernizacyjnej wykazanej w PIT-37 za 2025 r. "
            "[Opisz, jakich wydatków dotyczą dokumenty.]\n\n"
            "Załączniki: [wpisz numery faktur, które dołączasz].\n\nZ poważaniem\n[imię i nazwisko]"
        ),
    },
    ("jan", "US-1"): {
        "summary": "Urząd pyta o powód zwiększenia podatku naliczonego w korekcie JPK_V7M za sierpień 2026 r. o 4 140 zł.",
        "steps": [
            "Odszukaj fakturę Hurtowni Instal-Mix w KSeF, dowód zapłaty oraz protokół dostawy.",
            "Wyjaśnij, co faktycznie było powodem korekty. Uzupełnij sygnaturę i wymień dołączane dokumenty.",
            "Sprawdź w wezwaniu sposób przekazania odpowiedzi.",
        ],
        "draft": (
            "Szanowni Państwo,\n\nw odpowiedzi na wezwanie w sprawie [sygnatura pisma] "
            "wyjaśniam, że zwiększenie podatku naliczonego o 4 140 zł w korekcie JPK_V7M za sierpień 2026 r. "
            "wynika z [wpisz rzeczywisty powód korekty]. Sprawa dotyczy faktury Hurtowni Instal-Mix [numer faktury]."
            "\n\nZałączniki: [wpisz faktycznie dołączane dokumenty].\n\nZ poważaniem\n[imię i nazwisko]"
        ),
    },
    ("marta", "ZUS-1"): {
        "summary": "ZUS przekazuje roczną informację o zgromadzonych składkach.",
    },
    ("jan", "CEIDG-1"): {
        "summary": "CEIDG potwierdza zmianę wpisu dotyczącą formy opodatkowania od stycznia 2026 r.",
    },
    ("ewa", "UM-1"): {
        "summary": "Miasto Lublin ustaliło podatek od nieruchomości za 2026 r. na 656 zł w czterech ratach.",
        "note": "W treści podano kwotę podatku. Daty rat i dane do płatności sprawdź w pełnej decyzji.",
    },
    ("ewa", "ZUS-2"): {
        "summary": "ZUS informuje, kiedy osiągniesz wiek emerytalny i od kiedy możesz złożyć wniosek EMP.",
    },
    ("kacper", "PG-1"): {
        "summary": "Politechnika Gdańska przyznała Ci stypendium rektora na rok 2026/2027. W decyzji podano 1 100 zł miesięcznie od października 2026 r.",
    },
}


def inbox(person):
    profile = persony.PERSONY.get(person)
    return profile.get("skrzynka", ()) if profile else ()


def letter_header(letter):
    return {
        "id": letter["id"],
        "sender": letter["od"],
        "title": letter["temat"],
        "received": letter["doreczono"],
        "deadline": letter.get("termin"),
    }


def list_letters(person):
    return [letter_header(letter) for letter in inbox(person)]


def letter_help(person, letter_id=None):
    letter = next(
        (item for item in inbox(person) if letter_id is None or item["id"] == letter_id),
        None,
    )
    if letter is None:
        return None

    help_data = REPLIES.get((person, letter["id"]))
    if help_data is None:
        help_data = {
            "summary": letter["tresc"],
            "note": "Sprawdź w pełnej treści pisma, jakiej odpowiedzi oczekuje nadawca i w jaki sposób ją przekazać.",
        }
        if letter.get("termin"):
            help_data["steps"] = [
                "Zaznacz pytania lub wymagania nadawcy w treści pisma.",
                "Odpowiedz na każde z nich i wymień dokumenty, które rzeczywiście dołączasz.",
                "Sprawdź sygnaturę i sposób przekazania odpowiedzi podany w piśmie.",
            ]
            help_data["draft"] = (
                "Szanowni Państwo,\n\nw odpowiedzi na pismo „" + letter["temat"] +
                "” w sprawie [sygnatura] przekazuję następujące informacje: [odpowiedz na pytania nadawcy]."
                "\n\nZałączniki: [wymień dołączane dokumenty, jeśli dotyczy].\n\nZ poważaniem\n[imię i nazwisko]"
            )
    return {**letter_header(letter), "text": letter["tresc"], **help_data}
