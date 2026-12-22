# Autobattler – Römer gegen Gallier

Ein rundenbasierter Autobattler im 8-Bit-Pixel-Art-Look, der direkt im Browser läuft. Die Schlacht findet um 40 v. Chr. statt: Du kommandierst die Römer, der Computer die Gallier.

## Projektstatus

Die erste spielbare MVP-Version ist umgesetzt. Sie enthält das vollständige Grundgerüst aus Aufstellung, Karten, Upgrades, Flankenbefehlen, automatisiertem Kampf und computergesteuertem Gegner.

## MVP-Umfang

- 8×8-Schlachtfeld mit Aufstellungszonen für beide Fraktionen
- Römer als Spielerfraktion und Gallier als computergesteuerter Gegner
- Leichte Infanterie, schwere Infanterie, Bogenschützen und Kavallerie
- Runden mit drei Aktionen, Planungsphase und automatisierter Kampfauswertung
- 10-Karten-Deck mit 6 Karten auf der Hand
- Einheiten-Upgrades bis Stufe 3 und Flankenbefehle
- Sieg durch Vernichtung der gegnerischen Armee oder Erreichen der gegnerischen Grundlinie
- Eigenständige Pixelgrafik ohne externe Assets, Bibliotheken oder Build-Schritt

## Spielstart

Voraussetzungen sind ein aktueller Browser und Python 3. Ein `npm install` oder Build ist nicht erforderlich. Starte im Projektverzeichnis einen der beiden lokalen Server:

```sh
npm start
```

oder:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Öffne danach [http://localhost:8000](http://localhost:8000). Wegen der nativen JavaScript-Module sollte das Spiel über den Server und nicht direkt über eine `file://`-Adresse gestartet werden.

## Steuerung

1. Wähle eine Karte aus deiner Hand.
2. Bei einer Einheit klickst du ein freies Feld in den unteren zwei Reihen an.
3. Bei `Training` oder `Flankenbefehl` klickst du eine eigene Einheit an. Beim Flankenbefehl stellst du vorher die Richtung ein.
4. Mit `Kampf starten` lässt du die gallische KI planen und die Runde automatisch auswerten.

`Esc` hebt die aktuelle Auswahl auf. Bei einem ausgewählten Flankenbefehl wechselst du mit den Pfeiltasten links und rechts die Richtung.

## Tests und Prüfungen

Für die Tests wird Node.js 18 oder neuer benötigt; es gibt keine Testabhängigkeiten.

```sh
npm test
npm run check
```

Die Tests decken Decks und Nachziehen, Aufstellung, Upgrades, Flanken, Bewegung, Zielkonflikte, simultane Kämpfe, Siegbedingungen, KI-Züge und vollständige KI-Partien ab.

## Projektstruktur

- `index.html`, `styles.css`: Oberfläche und responsives Pixel-Art-Layout
- `src/data.js`: Einheiten-, Karten- und Balancedaten
- `src/engine.js`: zustandsbasierte, deterministische Spielregeln
- `src/ai.js`: computergesteuerte Planung nach denselben Regeln
- `src/renderer.js`: Canvas-Feld und eigene Pixel-Sprites
- `src/app.js`: Browser-Ereignisse und UI-Zustand
- `tests/`: automatisierte Engine- und KI-Tests

Die ausführlichen Regeln stehen im [Game Design Document](docs/GAME_DESIGN.md).
