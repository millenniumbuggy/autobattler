# Caesars Feldzüge – Autobattler

Ein rundenbasierter Autobattler im 8-Bit-Pixel-Art-Look, der direkt im Browser läuft. Du führst Rom in einer Serie aus zehn Partien gegen die aktuell geladene gegnerische Fraktion. Konkrete Einheiten, Armeeplätze, Farben und Fraktionstexte stammen aus zentralen Daten; derzeit ist die gallische Armee hinterlegt. Nach der Aufstellung entscheidest du mit einem W6 die Initiative und siehst den automatischen Kampf.

## Projektstatus

Die aktuelle Version ist eine kleine Serie mit 12×12-Feld, datendefinierten 8er-Armeen, persistenten Erfahrungspunkten und Stufen, fraktionsbasierter KI-Aufstellung und ausführlichem Kampf-Feedback. Karten, Training und Flankenbefehle wurden entfernt; der W6-Wurf und seine Bonusverschiebungen bleiben erhalten.

## Aktueller Umfang

- 12×12-Schlachtfeld mit drei Aufstellungsreihen pro Seite
- Acht konkrete Einheiten pro Seite aus `src/units.js` und der `army` der jeweiligen Fraktion
- Freie Neuaufstellung der eigenen Einheiten vor jeder Partie
- Sichtbare KI-Formation aus den Armeeplätzen; innerhalb desselben `unitKey` erhalten erfahrenere Einheiten die zuerst genannten Plätze
- Je ein W6 für Spieler und Computer mit Bonusverschiebungen in Höhe des Würfelunterschieds
- Bis zu 12 automatisch abgespielte Kampfrunden ohne weitere Eingriffe
- Zielgerichtete Bewegung per Breitensuche; Einheiten halten an, sobald ein Gegner in Reichweite ist
- Klassenvorteile: schwer gegen Kavallerie, Kavallerie gegen Fernkämpfer, Fernkämpfer gegen leicht, leicht gegen schwer
- Sieg durch Vernichtung oder nach zwölf Runden durch die Summe der verbleibenden Lebenspunkte
- Animierte Bewegungen, Startmarker, Bewegungs- und Angriffspfeile
- Schwebende Schadenszahlen und sichtbare EP-Gewinne
- 10 EP für jede an einer Vernichtung beteiligte Einheit, auch bei gleichzeitigem Schaden
- Persistente EP, Kills und Stufen über alle 10 Partien
- Stufen 1–5 mit besseren Lebenspunkten und Schaden; Aufstiege werden nach der Partie wirksam
- Vernichtete Einheiten kehren in der nächsten Partie mit vollen Lebenspunkten zurück
- Serienwertung nach Siegen, bei Gleichstand nach gesammelter EP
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

1. Sieh dir die sichtbare Formation des Computergegners an. Wähle eine deiner acht Einheiten auf dem Feld oder im Roster aus.
2. Klicke ein freies Feld in deinen drei unteren Aufstellungsreihen, um die Einheit zu verlegen. Du darfst die Formation vor jeder Partie beliebig oft ändern.
3. Klicke auf `Aufstellung beenden & würfeln`. Du und der Computergegner würfeln je einen W6.
4. Der höhere Wurf darf so viele verschiedene eigene Einheiten wie der Würfelunterschied beträgt jeweils um ein orthogonales Feld verschieben. Bei Gleichstand gibt es keinen Bonus. Nach einem Spielerwurf wählst du Einheit und Nachbarfeld oder überspringst restliche Züge.
5. Verfolge bis zu zwölf automatische Kampfrunden. Einheiten suchen ihre Ziele über freie Felder, halten bei Reichweite an und kämpfen mit Klassenboni; Pfeile, Schadenszahlen und EP-Anzeigen zeigen die Aktionen.
6. Nach der Partie öffnet `Nächste Partie` die neue Aufstellung. Alle acht Einheiten sind mit vollen LP zurück und behalten ihre EP und Stufen.

`Esc` hebt die Auswahl während der Aufstellung oder deiner Bonusphase auf. Nach dem Initiative-Wurf gibt es keine Karten mehr; nach dem Kampfstart sind alle Eingriffe gesperrt.

## Fähigkeiten

Jede Einheit kann höchstens eine Fähigkeit besitzen. In diesem Auftrag sind die Bausteine angelegt, aber noch keiner Einheit in `UNITS` zugewiesen.

| Fähigkeit | Regel |
| --- | --- |
| Wurfsalve (`salvo`) | Der erste Angriff der Partie hat mindestens Reichweite 2 und macht `+bonus` Schaden. |
| Ansturm (`charge`) | Macht `+bonus` Schaden, wenn die Einheit in dieser Runde gezogen ist; Speerwall beim Ziel hebt diesen Bonus auf. |
| Schildwall (`cover`) | Reduziert erlittenen Schaden aus Abstand 2 oder mehr um 1. |
| Speerwall (`brace`) | Hebt den Ansturm-Bonus des Angreifers auf und macht selbst +1 Schaden gegen Kavallerie. |
| Bleigeschosse (`lead`) | Macht +1 Schaden gegen schwere Infanterie. |
| Kampfrausch (`frenzy`) | Macht `+bonus` Schaden, wenn die eigenen LP bei höchstens der Hälfte des Maximums liegen. |
| Plänkeln (`skirmish`) | Weicht bei einem Gegner auf Abstand 1 nach hinten, links oder rechts auf das freie Feld mit dem größten Gegnerabstand aus. |
| Begleitläufer (`escort`) | Erhält +1 Bewegung und +1 Schaden, wenn zu Rundenbeginn eine eigene Kavallerie auf einem der acht Nachbarfelder steht. |
| Absitzen (`dismount`) | Zählt nach dem ersten Angriff als schwere Infanterie, hat Bewegung 1 und erleidet 1 Schaden weniger. |
| Sichelräder (`scythe`) | Der erste Angriff trifft auch orthogonale Gegnernachbarn des Ziels; danach wird die Einheit zerstört. |
| Durchgehen (`rampage`) | Greift bei höchstens halben LP alle orthogonalen Nachbarn mit nur Grundschaden plus Stufenbonus an, auch eigene Einheiten. |

`hasAttacked` bleibt für die ganze Partie erhalten, `movedThisRound` wird zu Beginn jeder Runde zurückgesetzt. Bewegung und Zielwahl verwenden gemeinsam `getEffectiveRange`; `getEffectiveClass` bildet das Absitzen ab. Die Truppendetails zeigen Name und Text der Fähigkeit. Absitzende Einheiten tragen das Label `ZU FUSS`, durchgehende Einheiten `PANIK`. Angriffe aus Abstand 2 oder mehr werden unabhängig von der Klasse gestrichelt dargestellt.

## Erfahrung und Serienwertung

- Jede Einheit, die an der Vernichtung einer gegnerischen Einheit beteiligt war, erhält 10 EP.
- Gegner, die eine Einheit mit Sichelrädern in derselben Runde getroffen haben, erhalten die üblichen EP für deren Zerstörung. Für eigene Einheiten, die durch Durchgehen vernichtet werden, erhält der Verursacher keine EP.
- Stufenschwellen: Stufe 2 ab 20 EP, Stufe 3 ab 50 EP, Stufe 4 ab 90 EP und Stufe 5 ab 140 EP.
- Jede Stufe erhöht die maximalen Lebenspunkte um 2. Der zusätzliche Schaden beträgt auf Stufe 1 und 2 jeweils 0, auf Stufe 3 und 4 jeweils 1 und auf Stufe 5 insgesamt 2. Neue Stufen gelten ab der folgenden Partie.
- Ein Klassenvorteil verursacht 1 zusätzlichen Schaden: schwere Infanterie gegen Kavallerie, Kavallerie gegen Fernkämpfer, Fernkämpfer gegen leichte Infanterie und leichte Infanterie gegen schwere Infanterie.
- Nach zehn Partien gewinnt die Seite mit mehr Siegen. Bei Gleichstand entscheidet die gesamte EP; bleibt auch diese gleich, endet die Serie unentschieden.

## Tests und Prüfungen

Für die Tests wird Node.js 18 oder neuer benötigt; es gibt keine Testabhängigkeiten.

```sh
npm test
npm run check
```

Die Tests decken Fraktionsarmeen und Limits, konkrete Einheitendefinitionen, Roster und Reset, alle elf Fähigkeiten und ihre Zustandswerte, Aufstellung, Formationen, W6-Würfe, Bonuszüge, Breitensuche und Teilschritte, Zielkonflikte, Klassenvorteile, zwölf Kampfrunden, EP-Vergabe, Stufenaufstiege, Heilung zwischen Partien, Serienwertung, Angriffspfeile, Schadenssummen und den UI-Übergang zwischen zwei Partien ab.

## Projektstruktur

- `index.html`, `styles.css`: Serienoberfläche, Würfelanzeige und Armee-Roster
- `src/data.js`: Feldgröße, Klassenwerte, EP-Schwellen und Formationen
- `src/abilities.js`: Namen und Texte der wiederverwendbaren Fähigkeiten
- `src/units.js`: konkrete Einheiten, Definitions-Fallback und Stufen-Stats
- `src/factions.js`: Fraktionsmetadaten, Paletten, Armeeplätze und Limits
- `src/engine.js`: Partien, Initiative, Kampf, EP und persistente Serienwertung
- `src/ai.js`: Aufstellung nach Armeeplätzen und taktische Bonusverschiebungen
- `src/renderer.js`: 12×12-Canvas, Fraktionsfarben, Sprites, Pfeile, Schadens- und EP-Anzeigen
- `src/app.js`: Aufstellung, Roster-UI und animierte Partie-Wiedergabe
- `tests/`: Fähigkeits-, Fraktions-, Serien-, Engine-, KI-, Initiative-, Renderer- und UI-Tests

Die ausführlichen Regeln stehen im [Game Design Document](docs/GAME_DESIGN.md).
