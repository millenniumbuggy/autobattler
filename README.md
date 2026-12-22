# Autobattler – Römer gegen Gallier

Ein rundenbasierter Autobattler im 8-Bit-Pixel-Art-Look, der direkt im Browser läuft. Die Schlacht findet um 40 v. Chr. statt: Du stellst eine römische Armee auf, der Computer stellt die Gallier auf. Danach kämpft alles automatisch.

## Projektstatus

Die aktuelle Core-Version enthält eine einmalige Aufstellungsphase und einen vollständig automatischen, sichtbaren Kampf. Während des Kampfes sind keine weiteren Befehle möglich.

## Aktueller Umfang

- 8×8-Schlachtfeld mit Aufstellungszonen für beide Fraktionen
- Römer als Spielerfraktion und Gallier als computergesteuerter Gegner
- Leichte Infanterie, schwere Infanterie, Bogenschützen und Kavallerie mit eigenen Silhouetten, Typfarben und Feld-Labels
- Einmalige Aufstellung mit 8 Aktionen und maximal 8 Einheiten pro Seite
- 10-Karten-Deck mit 6 Starthandkarten und 4 Nachziehkarten
- Einheiten-Upgrades bis Stufe 3 und Flankenbefehle während der Aufstellung
- Bis zu 5 sichtbar abgespielte Kampfrunden ohne weitere Eingriffe
- Sofortiger Sieg durch Vernichtung oder Erreichen der gegnerischen Grundlinie
- Entscheidung nach Runde 5 durch die verbleibenden Lebenspunkte, bei Gleichstand Unentschieden
- Eigenständige Pixelgrafik ohne externe Assets, Bibliotheken oder Build-Schritt

Geländefelder, Rückzug, Verteidigungshaltungen und Befehle während des Kampfes sind noch nicht enthalten.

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

1. Wähle während der Aufstellung eine Karte aus deiner Hand.
2. Bei einer Einheit klickst du ein freies Feld in den unteren zwei Reihen an.
3. Bei `Training` oder `Flankenbefehl` klickst du eine eigene Einheit an. Beim Flankenbefehl stellst du vorher die Richtung ein.
4. Gespielte Karten werden aus deinen vier restlichen Nachziehkarten ersetzt, solange welche verfügbar sind.
5. Wenn deine Armee bereit ist, klicke auf `Kampf starten`. Die Gallier stellen ihre Armee auf und bis zu fünf Kampfrunden laufen sichtbar automatisch ab.

`Esc` hebt die Auswahl während der Aufstellung auf. Bei einem ausgewählten Flankenbefehl wechselst du mit den Pfeiltasten links und rechts die Richtung. Nach dem Kampfstart sind Karten, Aufstellung und Befehle gesperrt.

## Tests und Prüfungen

Für die Tests wird Node.js 18 oder neuer benötigt; es gibt keine Testabhängigkeiten.

```sh
npm test
npm run check
```

Die Tests decken die einmalige Aufstellung, Ersatzkarten, Upgrades, Flanken, Bewegung, Zielkonflikte, simultanen Schaden, Siegbedingungen, die Fünf-Runden-Entscheidung, KI-Aufstellung und den vollständigen automatischen UI-Kampf ab.

## Projektstruktur

- `index.html`, `styles.css`: Oberfläche und responsives Pixel-Art-Layout
- `src/data.js`: Einheiten-, Karten- und Balancedaten
- `src/engine.js`: Aufstellung, Kampfrunden und deterministische Spielregeln
- `src/ai.js`: computergesteuerte Aufstellung nach denselben Regeln
- `src/renderer.js`: Canvas-Feld, eigene Pixel-Sprites und Typenlabels
- `src/app.js`: Browser-Ereignisse und sichtbare Kampf-Wiedergabe
- `tests/`: automatisierte Engine-, KI- und UI-Tests

Die ausführlichen Regeln stehen im [Game Design Document](docs/GAME_DESIGN.md).
