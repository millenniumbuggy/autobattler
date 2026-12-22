# Autobattler – Römer gegen Gallier

Ein rundenbasierter Autobattler im 8-Bit-Pixel-Art-Look, der direkt im Browser läuft. Die Schlacht findet um 40 v. Chr. statt: Die gallische Armee ist von Beginn an sichtbar, du stellst deine Römer auf, würfelst um die Initiative und siehst danach den automatischen Kampf.

## Projektstatus

Die aktuelle Core-Version enthält eine sichtbare Gegneraufstellung, eine einmalige eigene Aufstellung, einen W6-Initiative-Wurf, begrenzte Bonusverschiebungen und einen vollständig automatischen Kampf mit ausführlichem visuellen Feedback.

## Aktueller Umfang

- 8×8-Schlachtfeld mit Aufstellungszonen für beide Fraktionen
- Von Beginn an sichtbare gallische Armee; du kommandierst die Römer
- Leichte Infanterie, schwere Infanterie, Bogenschützen und Kavallerie mit eigenen Silhouetten, Typfarben und Feld-Labels
- Einmalige Aufstellung mit 8 Aktionen und maximal 8 Einheiten pro Seite
- 10-Karten-Deck mit 6 Starthandkarten und 4 Nachziehkarten
- Einheiten-Upgrades bis Stufe 3 und Flankenbefehle während der Aufstellung
- Je ein W6 für Spieler und Computer mit sichtbarer Würfelanzeige
- Bonusverschiebungen in Höhe des Würfelunterschieds: verschiedene eigene Einheiten, jeweils ein orthogonales Feld und höchstens einmal pro Einheit
- Bis zu 5 automatisch abgespielte Kampfrunden ohne weitere Eingriffe
- Animierte Bewegungen mit Startmarkern und Bewegungspfeilen
- Angriffspfeile zu den tatsächlichen Zielen und schwebende, pro Ziel summierte Schadenszahlen
- Sofortiger Sieg durch Vernichtung oder Erreichen der gegnerischen Grundlinie
- Entscheidung nach Runde 5 durch die verbleibenden Lebenspunkte, bei Gleichstand Unentschieden
- Eigenständige Pixelgrafik ohne externe Assets, Bibliotheken oder Build-Schritt

Geländefelder und zusätzliche Rückzugs-, Verteidigungs- oder Kampfbefehle sind noch nicht enthalten.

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

1. Sieh dir die bereits aufgestellte gallische Armee an und wähle während deiner Aufstellung Karten aus der Hand.
2. Bei einer Einheit klickst du ein freies Feld in den unteren zwei Reihen an. Training und Flankenbefehle zielst du auf eine eigene Einheit.
3. Gespielte Karten werden aus deinen vier restlichen Nachziehkarten ersetzt, solange welche verfügbar sind.
4. Klicke auf `Aufstellung beenden & würfeln`. Du und die Gallier würfeln je einen W6.
5. Der höhere Wurf darf so viele verschiedene eigene Einheiten wie der Würfelunterschied beträgt jeweils um ein orthogonales Feld verschieben. Bei Gleichstand gibt es keinen Bonus. Nach einem Spielerwurf wählst du Einheit und Nachbarfeld oder überspringst restliche Züge; die Gallier ziehen automatisch.
6. Danach laufen bis zu fünf Kampfrunden automatisch ab. Bewegungspfeile, Angriffspfeile und Schadenszahlen zeigen die Aktionen.

`Esc` hebt die Auswahl während der Aufstellung oder deiner Bonusphase auf. Bei einem ausgewählten Flankenbefehl wechselst du mit den Pfeiltasten links und rechts die Richtung. Nach dem Initiative-Wurf sind Karten gesperrt; nach dem Kampfstart sind alle Eingriffe gesperrt.

## Tests und Prüfungen

Für die Tests wird Node.js 18 oder neuer benötigt; es gibt keine Testabhängigkeiten.

```sh
npm test
npm run check
```

Die Tests decken Aufstellung, Ersatzkarten, Upgrades, Flanken, W6-Würfe, Würfelunterschiede, eindeutige Bonus-Einheiten, orthogonale Verschiebungen, KI-Bonuszüge, Bewegung, simultanen Schaden, Siegbedingungen, Angriffspfeile, summierte Schadenszahlen und den vollständigen UI-Ablauf ab.

## Projektstruktur

- `index.html`, `styles.css`: Oberfläche, Würfelanzeige und responsives Pixel-Art-Layout
- `src/data.js`: Einheiten-, Karten- und Balancedaten
- `src/engine.js`: Aufstellung, Initiative, Bonuszüge, Kampfrunden und Spielregeln
- `src/ai.js`: sichtbare KI-Aufstellung und taktische Bonusverschiebungen
- `src/renderer.js`: Canvas-Feld, Sprites, Bewegungs- und Angriffspfeile sowie Schadenszahlen
- `src/app.js`: Browser-Ereignisse und animierte Spiel-Wiedergabe
- `tests/`: automatisierte Engine-, KI-, Renderer- und UI-Tests

Die ausführlichen Regeln stehen im [Game Design Document](docs/GAME_DESIGN.md).
