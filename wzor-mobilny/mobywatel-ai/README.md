# mObywatel.ai i Przyjemny Urząd

To moja aplikacja do spraw urzędowych oparta na paczce mObywatel.ai. Do pokazu używam fikcyjnych profili i dokumentów.

[Uruchomienie projektu i krótka ścieżka przeglądu](../../README.md)

## Co dorzuciłem do paczki

- Zostawiłem ekran z dokumentami i dorzuciłem dolny pasek. Bielik ma swój czat, a „Inne” i „Ustawienia” wysuwają się od dołu. Pod zębatką można zmienić motyw, język i rozmiar tekstu albo włączyć tryb seniora.
- Wrzuciłem **Przyjemny Urząd** do **Usług → Sprawy urzędowe**. Najpierw wybierasz sprawę, potem wypełniasz PIT-37, wniosek o prawo jazdy albo o rejestrację auta. Dane z profilu można wstawić jednym kliknięciem, a gotowy druk obejrzeć przed pobraniem PDF-a.
- Podpiąłem dokumenty do Bielika. Jak zapytasz o swój PESEL albo numer rejestracyjny, Bielik poda dane z wybranego profilu. Przy polach formularza można też zapytać, skąd wziąć potrzebne informacje.
- W skrzynce dodałem podsumowania pism i szkice odpowiedzi do edycji. Możesz też wrzucić zdjęcie lub PDF własnego pisma, sprawdzić odczytany tekst, odsłuchać go albo dodać termin do kalendarza.

## Jak mają działać usługi po podłączeniu integracji

### Parking miejski

Wchodzę przez Usługi, Moje pojazdy albo kartę pożyczonego auta. Tablice przechodzą z wybranego pojazdu. Mogę wskazać miasto ręcznie lub pozwolić aplikacji podpowiedzieć je na podstawie lokalizacji. Sprawdzam strefę i wpisuję czas postoju w minutach. Przed zapłatą widzę tablice, strefę, godzinę końca i pełną kwotę.

W docelowej wersji serwer pobiera taryfę operatora dla konkretnej strefy i daty. Uwzględnia godziny płatnego parkowania, opłatę minimalną i stawki za kolejne godziny. Po mojej akceptacji przekazuje zlecenie do operatora. Aktywny postój pojawia się dopiero po jego potwierdzeniu. Jeśli połączenie się urwie, aplikacja sprawdza status tego samego zlecenia, żeby ponowne kliknięcie nie naliczyło opłaty drugi raz.

### Kolejki w Przyjemnym Urzędzie

Zaczynam od sprawy, np. rejestracji auta. Wybieram placówkę ręcznie albo szukam najbliższej, która obsługuje tę sprawę. Widzę osobno czas do wywołania numerka i średni czas przy okienku. Historia według dnia tygodnia i godziny pomaga mi zdecydować, kiedy przyjść.

Docelowo każda placówka dostarcza stan kolejki, liczbę czynnych stanowisk i zakończone wizyty według rodzaju sprawy. Przy prognozie widzę godzinę ostatniego odczytu. Jeśli urząd udostępnia wyłącznie historię, aplikacja pokazuje średnie z podanym okresem i informuje o braku bieżącego odczytu.

### Pożyczam auto

Wybieram samochód i dane dla kierowcy, np. telefon assistance, rodzaj paliwa i miejsce zwrotu. Przed udostępnieniem widzę kartę dokładnie w takim zakresie, jaki wybrałem.

W docelowym przepływie właściciel albo współwłaściciel dostaje wiadomość w mObywatelu. Widzi, kto chce pożyczyć samochód i o który pojazd chodzi. Może zaakceptować lub odrzucić prośbę. Serwer sprawdza uprawnienia osoby odpowiadającej, zapisuje decyzję przy tej konkretnej prośbie i aktualizuje status u kierowcy.

### Karta na wyjazd i Moje karty

Przed podróżą zapisuję numer polisy, telefony i adres noclegu. Z podglądu mogę zadzwonić albo pobrać kartę na czas bez internetu. Karty wyjazdu i pożyczonego auta trafiają do bocznej zakładki **Moje karty** w Dokumentach. Tam mogę wrócić do konkretnego wpisu, poprawić go lub usunąć.

### Zdjęcie paszportowe

Wybieram zdjęcie, ustawiam twarz w obrysie i sam sprawdzam kadr, tło oraz oświetlenie. Zdjęcie pozostaje w przeglądarce. Ta funkcja kończy się podsumowaniem mojej checklisty. O przyjęciu zdjęcia decyduje urząd.

### Architektura docelowa i stan lokalny

Widoki mobilne mają korzystać ze wspólnego API. Katalog miast, stref i placówek wskazuje, z którym operatorem parkingu lub systemem kolejkowym ma rozmawiać serwer. Dodanie miasta wymaga uzupełnienia katalogu i podłączenia jego źródła danych. Zdjęcie i prywatne karty mogą działać lokalnie, niezależnie od tych integracji.

Lokalny katalog miast, stref i danych do kolejek trzymam w `mockup/city-catalog.js`. Widoki korzystają z niego przez `mockup/city-tools.js`, więc zmiany danych wprowadzam w jednym miejscu.

W obecnej wersji parking wylicza koszt z lokalnej tabeli, a przycisk „Zapłać” przedstawia proponowaną usługę. Kolejki Warszawy pobierają listę placówek i stan stanowisk z miejskiego systemu rezerwacji. Pozostałe miasta korzystają z danych poglądowych. Płatności i wysyłanie próśb do skrzynki właściciela wymagają podłączenia odpowiednich usług. Historia kart jest zapisywana w przeglądarce osobno dla każdego profilu.

## Użyte technologie

- **Bielik 4.5B Instruct** — model do rozmów i pomocy przy sprawach urzędowych, dostępny na licencji Apache 2.0.
- **Hugging Face i Ollama** — z Hugging Face pobieram model, a przez Ollamę uruchamiam go lokalnie, bez płatnego klucza API.
- **Python** — serwer, obsługa danych z profili i generowanie plików PDF.
- **HTML, CSS i JavaScript** — interfejs aplikacji.
- **Tesseract OCR** — odczyt tekstu ze zdjęć i skanów pism.

## Jak to odpalam lokalnie

Instaluję Pythona i Ollamę. Jeśli chcę odczytywać zdjęcia lub zeskanowane PDF-y, instaluję też Tesseracta. W głównym folderze `Mobywatel` uruchamiam:

```sh
python -m pip install -r requirements.txt
ollama pull hf.co/DevQuasar/speakleash.Bielik-4.5B-v3.0-Instruct-GGUF:Q4_K_M
python prototyp.py --port 8765
```

Ollama musi działać przed uruchomieniem aplikacji, żeby aplikacja wykryła Bielika. Potem otwieram [lokalny ekran aplikacji](http://127.0.0.1:8765/aplikacja/).

## Licencja

Kod aplikacji (pliki `.py`, `.js`, `.html`, `.css`, słowniki interfejsu i pliki konfiguracyjne) jest udostępniony na licencji MIT.
Pełny tekst jest w pliku `LICENSE`. Możesz go używać, zmieniać i rozpowszechniać, także komercyjnie,
pod warunkiem zachowania informacji o autorze i treści licencji.

Licencja MIT nie obejmuje:
- godła Rzeczypospolitej Polskiej, nazwy, logo i oznaczeń mObywatela ani wyglądu dokumentów
  (m.in. `mockup/assets/icon-mobywatel.svg`, `logo-mobywatel*`, `card-*`, `strip-*`, `mdowod-ekran.png`).
  Są w aplikacji wyłącznie w celach pokazowych, a ich użycie podlega odrębnym przepisom i prawom ich właścicieli;
- zdjęć osób z pokazu (`mockup/assets/foto-*.jpg`);
- opisów usług w `serwer/wiedza/`, które pochodzą z serwisu gov.pl. Przy ich ponownym wykorzystaniu sprawdź warunki podane na gov.pl.

Osoby i dane w aplikacji są fikcyjne. 
