# 🌀 Generator Blade'ów — Beyblade X

Webowy, parametryczny generator górnej warstwy Beyblade'a X (Blade'a).
Ustawiasz suwaki, oglądasz model w 3D i pobierasz gotowy plik **STL** do
druku 3D. Wszystko liczy się w przeglądarce — bez serwera i bez wysyłania
czegokolwiek do internetu.

Projekt powstał, żeby można było samodzielnie projektować własne Blade'y
pasujące do Ratchetu, Bita i wyrzutni z systemu Beyblade X.

## Jak uruchomić

Najprościej: otwórz plik **`generator_offline.html`** podwójnym kliknięciem —
to samodzielna wersja z wbudowanym silnikiem 3D, działa bez internetu.

Wersja „repozytoryjna" (`index.html` + `app.js`) wymaga serwera HTTP, bo
przeglądarki blokują moduły JS otwierane prosto z dysku. Lokalnie wystarczy
`npx serve .` albo `python3 -m http.server` w katalogu projektu.

## Publikacja na GitHub Pages

Po wypchnięciu repozytorium na GitHuba wejdź w **Settings → Pages**, w sekcji
„Build and deployment" wybierz **Deploy from a branch**, gałąź **main** i
katalog **/ (root)**, po czym zapisz. Po chwili generator będzie dostępny pod
adresem `https://TWOJA-NAZWA.github.io/NAZWA-REPO/`.

Jeśli repozytorium jeszcze nie istnieje, z katalogu projektu:

```bash
git init && git add -A && git commit -m "Generator Blade'ów Beyblade X"
git branch -M main
git remote add origin https://github.com/TWOJA-NAZWA/beyblade-x-generator.git
git push -u origin main
```

## Struktura projektu

`src/blade.mjs` to serce projektu — parametryczny model Blade'a zbudowany na
bibliotece [Manifold](https://github.com/elalish/manifold) (WASM), która
gwarantuje szczelne siatki, więc STL-e nadają się prosto do slicera.
`src/app.mjs` to interfejs i podgląd 3D (three.js). `python/generuj_blade.py`
to bliźniacza wersja w CadQuery, która dodatkowo eksportuje **STEP** — jeśli
chcesz edytować model w Fusion 360, użyj właśnie jej. `test/test.mjs` buduje
wszystkie presety i sprawdza geometrię.

## Rozwój

```bash
npm install     # zależności
npm test        # buduje presety, wypisuje objętości i statusy
npm run build   # bunduje app.js i składa generator_offline.html
```

## Ważne zastrzeżenia

Takara Tomy nie publikuje oficjalnych rysunków technicznych, więc **wymiary
interfejsu (otwór, zatrzaski, kieszeń, otwory wyrzutni) są orientacyjne** —
pochodzą z pomiarów społeczności i rozsądnych założeń. Przed właściwym drukiem
zmierz suwmiarką prawdziwy Blade, popraw parametry i wydrukuj mały test
pasowania. Wydruk z PLA/PETG waży ok. 8–11 g wobec ~30–36 g metalowego
oryginału, więc nadaje się do zabawy i nauki projektowania, a nie na turnieje
(drukowane części i tak są tam zabronione). Beyblade oraz Beyblade X to znaki
towarowe Takara Tomy — ten projekt to niekomercyjna, fanowska pomoc do
własnych konstrukcji.
