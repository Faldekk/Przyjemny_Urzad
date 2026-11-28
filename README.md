# mObywatel.ai · Przyjemny Urząd

Rozbudowałem mobilną aplikację z paczki mObywatel.ai o pomoc przy pismach, formularze do wydruku i kilka usług przydatnych na co dzień. Zaczynam na ekranie **Dokumenty**. Dane osoby i dokumentów pochodzą z fikcyjnego profilu.

**Wersja konkursowa mObywatel Challenge.** Przyjemny Urząd to niezależny projekt wykorzystujący fikcyjne profile. Kod bazowy jest udostępniony na licencji MIT. Godło, oznaczenia mObywatela i zdjęcia demonstracyjne są objęte odrębnymi zasadami opisanymi w [README paczki](wzor-mobilny/mobywatel-ai/README.md#licencja).

## Wersja online

[Otwórz Przyjemny Urząd](https://przyjemny-urzad.onrender.com/aplikacja/). Aplikacja otwiera się na ekranie Dokumenty i działa bez logowania. Pierwsze wejście po przerwie może potrwać około minuty, bo korzystam z bezpłatnej instancji Rendera.

Na pokazie wchodzę w **Usługi → Sprawy urzędowe → Przyjemny Urząd**. Stamtąd mogę otworzyć formularz, przejrzeć gotowy druk lub sprawdzić kolejkę dla konkretnej czynności w Warszawie.

### Wdrożenie na Renderze

Usługa Python pobiera kod z gałęzi `main`. Polecenie budowania to `pip install -r requirements.txt`, a polecenie startowe to `python prototyp.py --host 0.0.0.0`. Serwer odczytuje port ze zmiennej `PORT` ustawianej przez Render.

Publiczna wersja korzysta z wbudowanych odpowiedzi i danych demonstracyjnych. Generowanie odpowiedzi przez Bielika wymaga podłączenia endpointu modelu, a OCR zdjęć i skanów bez warstwy tekstowej wymaga Tesseracta na serwerze.

## Uruchomienie na komputerze

W terminalu otwieram folder z plikiem `prototyp.py` i uruchamiam:

```sh
python -m pip install -r requirements.txt
python prototyp.py --port 8765
```

Otwieram [aplikację](http://127.0.0.1:8765/aplikacja/). Serwer działa lokalnie i wyświetla mobilny interfejs w przeglądarce. Kończę pracę przez Ctrl+C w terminalu.

Do odpowiedzi generowanych przez lokalnego Bielika uruchamiam Ollamę i pobieram model przed startem serwera:

```sh
ollama pull hf.co/DevQuasar/speakleash.Bielik-4.5B-v3.0-Instruct-GGUF:Q4_K_M
```

Do odczytu zdjęć i skanów bez warstwy tekstowej potrzebny jest też Tesseract OCR. Przy polskich dokumentach warto doinstalować jego polskie dane językowe.

## Co sprawdzić

| Gdzie wchodzę | Co mogę zrobić |
| --- | --- |
| Usługi → Sprawy urzędowe → Przyjemny Urząd | Wybieram sprawę, przygotowuję dokumenty i wypełniam wniosek. Przed pobraniem oglądam podgląd. Przycisk Dokumenty na dolnym pasku prowadzi z powrotem na ekran główny. |
| Przyjemny Urząd → kolejki | W Warszawie wybieram czynność i placówkę. Widzę liczbę osób, stanowiska i czas aktualizacji z miejskiego systemu. Odczyt wymaga internetu. Kraków i Wrocław mają dane poglądowe. |
| Dokumenty → Moje pojazdy | Przygotowuję kartę dla kierowcy albo przechodzę do parkingu z wpisanymi tablicami. Parking oblicza koszt z lokalnej tabeli. „Zapłać” przedstawia propozycję usługi. |
| Usługi → Podróż → Karta na wyjazd | Zbieram adres noclegu, numer polisy i kontakty. Zapisane karty wyjazdu i auta znajdę w bocznej zakładce „Moje karty” na ekranie Dokumenty. Historia jest lokalna dla przeglądarki i profilu. |
| Przyjemny Urząd → paszport | Otwieram zdjęcie, dopasowuję kadr i przechodzę przez checklistę. To samoocena na urządzeniu. |
| Skrzynka i Bielik | Mogę odczytać pismo, sprawdzić jego podsumowanie lub zapytać o dane z dokumentu. Dostępność generowanych odpowiedzi zależy od konfiguracji modelu. |

## Jak jest ułożony projekt

Plik `prototyp.py` uruchamia serwer. W `interfejs/` są ekrany Przyjemnego Urzędu, w `serwer/` obsługa skanów i połączenie z paczką, a w `dane/` oraz `wzory-pdf/` dane formularzy i druki. Główny ekran mobilny znajduje się w `wzor-mobilny/mobywatel-ai/mockup/`.

[Szczegółowy opis usług, technologii i planowanych integracji](wzor-mobilny/mobywatel-ai/README.md) obejmuje m.in. płatności parkingowe i prośbę do właściciela lub współwłaściciela o potwierdzenie wypożyczenia auta.
