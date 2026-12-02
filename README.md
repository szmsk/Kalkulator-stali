# Kalkulator Wag Stali

Aplikacja webowa (SPA + serwer Express) do obliczania masy wyrobów hutniczych, tworzenia zestawień materiałowych, skanowania odręcznych notatek z zeszytów za pomocą AI oraz eksportu raportów do formatów PDF i Excel.

## Główne funkcje

- **Kalkulator 11 grup materiałów stalowych:**
  - **Ceownik** (profile standardowe **UNP** oraz geometria własna)
  - **Dwuteownik** (profile standardowe **INP** oraz geometria własna)
  - **Kątownik (L)** (tablice mas oraz obliczenia geometryczne)
  - **Blacha** (długość, szerokość, grubość, ilość sztuk)
  - **Profil zamknięty** (szerokość, wysokość, grubość ścianki, metry bieżące)
  - **Płaskownik** (szerokość, grubość, metry bieżące)
  - **Rura okrągła** (średnica zewnętrzna × grubość ścianki, metry bieżące)
  - **Pręt okrągły** (zwykły, ciągniony, żebrowany)
  - **Pręt kwadratowy**
  - **Rura ∅90** (zwykła lub wiertnicza — w sztukach lub metrach)
  - **Inne** (pozycje nieliczone wagowo, np. blacha łezkowa, Hardox, Holimodel, akcesoria montażowe)
- **Inteligentny Skaner AI (Zeszyt):**
  - Automatyczny odczyt odręcznych list materiałowych ze zdjęć (`PNG`, `JPG`, `JPEG`, `WebP`, `HEIC`/`HEIF`).
  - Rozpoznawanie wymiarów, typów profili, rodzajów prętów i rur oraz sumowanie odcinków/sztuk.
  - Podgląd i pełna edycja rozpoznanych pozycji przed dodaniem do zestawienia.
- **Zestawienie obliczeń i eksport:**
  - Sumowanie masy całkowitej (kg / t), liczby arkuszy/sztuk oraz łącznej długości profili.
  - Edycja istniejących pozycji i dodanie nazwy projektu / klienta.
  - Eksport zestawienia do **PDF** (z użyciem symbolu `Ø`) oraz **Excel (`.xlsx`)**.
- **Wsparcie PWA:** możliwość instalacji jako samodzielna aplikacja na komputerze lub urządzeniu mobilnym.

## Wymagania

- **Node.js** (zalecana wersja LTS, np. 20+)
- Klucz API Gemini (`GEMINI_API_KEY`) do działania Skanera AI

## Konfiguracja zmiennych środowiskowych

Utwórz plik `.env` w katalogu głównym na podstawie `.env.example` i uzupełnij klucz API:

```env
GEMINI_API_KEY="TWOJ_KLUCZ_API"
```

## Uruchomienie lokalne

### Tryb deweloperski

```bash
npm install
npm run dev
```

Aplikacja zostanie uruchomiona pod adresem `http://localhost:3000`.

### Budowanie i uruchomienie produkcyjne

```bash
npm run build
npm start
```

### Szybkie skrypty startowe

- **Windows:** uruchom `Instaluj_i_Uruchom_Windows.bat`
- **macOS / Linux:** uruchom `./Instaluj_i_Uruchom_Mac_Linux.sh`

## Dostępne skrypty npm

- `npm run dev` — uruchamia serwer Express wraz z middleware Vite w trybie developerskim (port `3000`)
- `npm run build` — buduje frontend (`vite build`) oraz serwer (`dist/server.cjs`)
- `npm start` — uruchamia zbudowaną aplikację w trybie produkcyjnym
- `npm run lint` — sprawdza poprawność typów TypeScript (`tsc --noEmit`)
- `npm run clean` — usuwa katalog `dist`

## Stos technologiczny

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, Lucide Icons, Motion
- **Backend:** Node.js, Express, `@google/genai`, `sharp`, `heic-convert`
- **Eksport:** `jspdf`, `jspdf-autotable`, `xlsx`
