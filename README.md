# Autobattler – Römer gegen Gallier

Ein rundenbasierter Autobattler im 8-Bit-Pixel-Art-Look, der direkt im Browser läuft. In einer Kampagne aus zehn Schlachten führst du eine feste römische Armee gegen die Gallier. Die gallische Formation ist von Beginn an sichtbar; nach der Aufstellung entscheidest du mit einem W6 die Initiative und siehst den automatischen Kampf.

## Projektstatus

Die aktuelle Version ist eine vollständige kleine Kampagne mit 12×12-Feld, festen 8er-Armeen, persistenten Erfahrungspunkten und Stufen, rollenbasierter KI-Aufstellung und ausführlichem Kampf-Feedback. Karten, Training und Flankenbefehle wurden entfernt; der W6-Wurf und seine Bonusverschiebungen bleiben erhalten.

## Aktueller Umfang

- 12×12-Schlachtfeld mit drei Aufstellungsreihen pro Seite
- Feste Armee aus 8 Einheiten pro Seite: je 2 leichte Infanterie, schwere Infanterie, Fernkämpfer und Kavallerie
- Freie Neuaufstellung der eigenen Einheiten vor jeder Schlacht
- Sichtbare, rollenbasierte KI-Formation: leichte Truppen vorne und außen, schwere Infanterie und Kavallerie im Zentrum, Fernkämpfer dahinter
- Je ein W6 für Spieler und Computer mit Bonusverschiebungen in Höhe des Würfelunterschieds
- Bis zu 12 automatisch abgespielte Kampfrunden ohne weitere Eingriffe
- Zielgerichtete Bewegung per Breitensuche; Einheiten halten an, sobald ein Gegner in Reichweite ist
- Klassenvorteile: schwer gegen Kavallerie, Kavallerie gegen Fernkämpfer, Fernkämpfer gegen leicht, leicht gegen schwer
- Sieg durch Vernichtung oder nach zwölf Runden durch die Summe der verbleibenden Lebenspunkte
- Animierte Bewegungen, Startmarker, Bewegungs- und Angriffspfeile
- Schwebende Schadenszahlen und sichtbare EP-Gewinne
- 10 EP für jede an einer Vernichtung beteiligte Einheit, auch bei gleichzeitigem Schaden
- Persistente EP, Kills und Stufen über alle 10 Schlachten
- Stufen 1–5 mit besseren Lebenspunkten und Schaden; Aufstiege werden nach der Schlacht wirksam
- Vernichtete Einheiten kehren in der nächsten Schlacht mit vollen Lebenspunkten zurück
- Kampagnenwertung nach Siegen, bei Gleichstand nach gesammelter EP
- Eigenständige Pixelgrafik ohne externe Assets, Bibliotheken oder Build-Schritt

Geländefelder und zusätzliche Befehlskarten sind nicht enthalten. Eine detailreichere 16-/32-Bit-Grafik ist als spätere Erweiterung vorgesehen.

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

1. Sieh dir die sichtbare gallische Formation an. Wähle eine deiner acht Einheiten auf dem Feld oder im Roster aus.
2. Klicke ein freies Feld in deinen drei unteren Aufstellungsreihen, um die Einheit zu verlegen. Du darfst die Formation vor jeder Schlacht beliebig oft ändern.
3. Klicke auf `Aufstellung beenden & würfeln`. Du und die Gallier würfeln je einen W6.
4. Der höhere Wurf darf so viele verschiedene eigene Einheiten wie der Würfelunterschied beträgt jeweils um ein orthogonales Feld verschieben. Bei Gleichstand gibt es keinen Bonus. Nach einem Spielerwurf wählst du Einheit und Nachbarfeld oder überspringst restliche Züge.
5. Verfolge bis zu zwölf automatische Kampfrunden. Einheiten suchen ihre Ziele über freie Felder, halten bei Reichweite an und kämpfen mit Klassenboni; Pfeile, Schadenszahlen und EP-Anzeigen zeigen die Aktionen.
6. Nach der Schlacht öffnet `Nächste Schlacht` die neue Aufstellung. Alle acht Einheiten sind mit vollen LP zurück und behalten ihre EP und Stufen.

`Esc` hebt die Auswahl während der Aufstellung oder deiner Bonusphase auf. Nach dem Initiative-Wurf gibt es keine Karten mehr; nach dem Kampfstart sind alle Eingriffe gesperrt.

## Erfahrung und Kampagnenwertung

- Jede Einheit, die an der Vernichtung einer gegnerischen Einheit beteiligt war, erhält 10 EP.
- Stufenschwellen: Stufe 2 ab 20 EP, Stufe 3 ab 50 EP, Stufe 4 ab 90 EP und Stufe 5 ab 140 EP.
- Jede Stufe erhöht die maximalen Lebenspunkte um 2. Der zusätzliche Schaden beträgt auf Stufe 1 und 2 jeweils 0, auf Stufe 3 und 4 jeweils 1 und auf Stufe 5 insgesamt 2. Neue Stufen gelten ab der folgenden Schlacht.
- Ein Klassenvorteil verursacht 1 zusätzlichen Schaden: schwere Infanterie gegen Kavallerie, Kavallerie gegen Fernkämpfer, Fernkämpfer gegen leichte Infanterie und leichte Infanterie gegen schwere Infanterie.
- Nach zehn Schlachten gewinnt die Seite mit mehr Siegen. Bei Gleichstand entscheidet die gesamte EP; bleibt auch diese gleich, endet die Kampagne unentschieden.

## Tests und Prüfungen

Für die Tests wird Node.js 18 oder neuer benötigt; es gibt keine Testabhängigkeiten.

```sh
npm test
npm run check
```

Die Tests decken feste Roster, Aufstellung, Formationen, W6-Würfe, Bonuszüge, Breitensuche und Teilschritte, Zielkonflikte, Klassenvorteile, zwölf Kampfrunden, EP-Vergabe, Stufenaufstiege, Heilung zwischen Schlachten, Serienwertung, Angriffspfeile, Schadenssummen und den UI-Übergang zwischen zwei Schlachten ab.

## Projektstruktur

- `index.html`, `styles.css`: Kampagnenoberfläche, Würfelanzeige und Armee-Roster
- `src/data.js`: Feldgröße, Roster, Einheitenwerte, EP-Schwellen und Formationen
- `src/engine.js`: Schlachten, Initiative, Kampf, EP und persistente Kampagnenwertung
- `src/ai.js`: rollenbasierte Aufstellung und taktische Bonusverschiebungen
- `src/renderer.js`: 12×12-Canvas, Sprites, Pfeile, Schadens- und EP-Anzeigen
- `src/app.js`: Aufstellung, Roster-UI und animierte Schlacht-Wiedergabe
- `tests/`: Kampagnen-, Engine-, KI-, Initiative-, Renderer- und UI-Tests

Die ausführlichen Regeln stehen im [Game Design Document](docs/GAME_DESIGN.md).
