# Caesars Feldzug

Caesars Feldzug ist ein Echtzeit-Autobattler im Pixel-Look. Du führst Rom gegen eines von sieben Heeren durch höchstens zehn Schlachten. Zwischen den Schlachten wirbst du Trupps an, bildest sie aus und lässt sie aufsteigen. Beide Heere beginnen mit 100 Moral; wer zuerst keine Moral mehr hat, verliert den Feldzug.

## Starten

Vorausgesetzt werden Python 3 und ein aktueller Browser. Es gibt keine Abhängigkeiten und keinen Build-Schritt:

```sh
npm start
```

Danach öffnest du [http://localhost:8000](http://localhost:8000). Der Server bindet ausschließlich an Loopback.

## Bedienung

Wähle Gegner, Startheer und Schwierigkeit. Stelle deine Trupps unten auf dem 16 × 16 Felder großen Schlachtfeld auf, ziehe neue Trupps aus dem Angebot aufs Feld und wähle Verstärkungen, Ausbildungen und Aufstiege. Maus, Finger und Tastatur werden unterstützt. Während der Schlacht geben die Tasten **1**, **2** und **3** die Befehle Sturm, Schilde hoch und Sammeln. Die Oberfläche bietet außerdem Tempo 1×, 2× und 4× sowie ein vorzeitiges Ende.

Nach Siegen schaltest du einen beziehungsweise zwei Veteranenplätze frei und darfst nach einem Feldzug einen der drei erfolgreichsten Trupps auswählen. Veteranen beginnen künftige Feldzüge auf Stufe 2; Fortschritt, beste Siege und die Auswahl bleiben gespeichert.

Auf Ergebniskarten klappt **Bericht** die sechs schadenstärksten Trupps beider Heere auf. Optionale Einstiegshinweise erscheinen höchstens einmal und lassen sich mit **Keine Hinweise** dauerhaft abschalten.

## Dateiaufbau

- `src/battle.js`: Echtzeitkampf, Soldaten, Wege und Befehle
- `src/catalog.js`: Einheiten, Ausbildungen, Verstärkungen und Schlachtfelder
- `src/campaign.js`: Feldzug, Heer, Moral und Computerpläne
- `src/planner.js`: Computerplanung in Zeitscheiben
- `src/view.js`, `src/sound.js`: Canvas-Darstellung und WebAudio
- `src/app.js`: Oberfläche und Ablauf
- `src/storage.js`: gemeinsamer Spielstand für Feldzug, Fortschritt, Veteranen und Einstellungen
- `src/progress.js`: Siegeschronik, Veteranenslots, Kandidaten und Namen
- `src/hints.js`: Hinweisregeln, Hilfetexte und Berichtsauswahl ohne DOM
- `scripts/balance.mjs`: unveränderte Balance-Messung; Ergebnisse in [docs/BALANCE_REPORT.md](docs/BALANCE_REPORT.md)
- `assets/`: Soldaten, Schlachtfelder und Schriften
- `tests/`: Node-Tests für Kampf, Katalog, Feldzug, Planung, Darstellung, Speicher, Fortschritt, Hinweise und Oberfläche

Die verbindlichen Regeln stehen in [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md).
