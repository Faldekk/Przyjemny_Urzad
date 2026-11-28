-- Fikcyjne profile demonstracyjne. Numery DEMO i PESEL są celowo nieprawidłowe.
CREATE TABLE dowody_demo (
    id INTEGER PRIMARY KEY,
    imie TEXT NOT NULL,
    nazwisko TEXT NOT NULL,
    numer_dowodu TEXT NOT NULL UNIQUE CHECK (numer_dowodu LIKE 'DEMO-%'),
    pesel TEXT NOT NULL UNIQUE CHECK (length(pesel) = 11),
    data_urodzenia TEXT NOT NULL,
    miejsce_urodzenia TEXT NOT NULL,
    obywatelstwo TEXT NOT NULL,
    wojewodztwo TEXT NOT NULL,
    gmina TEXT NOT NULL,
    miejscowosc TEXT NOT NULL,
    ulica TEXT NOT NULL,
    numer_domu TEXT NOT NULL,
    numer_lokalu TEXT NOT NULL,
    kod_pocztowy TEXT NOT NULL
);

INSERT INTO dowody_demo VALUES
    (1, 'Alicja', 'Przykładowa', 'DEMO-001', '00000000001', '2000-01-01', 'Piaseczno', 'PL',
     'mazowieckie', 'Piaseczno', 'Piaseczno', 'Testowa', '12', '4', '05-500');
