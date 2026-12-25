# Auftrag 27: Längeres Feld, quer gezeigt

Betroffen sind src/data.js, src/engine.js, src/ai.js, src/factions.js, src/renderer.js, src/app.js, src/storage.js, scripts/balance.mjs, index.html, styles.css, Tests und Dokumentation. Bewegung, Schaden und Werte bleiben in diesem Auftrag gleich.

## Warum
Die Armeen treffen heute nach zwei bis drei Runden aufeinander. Für Befehle nach fünf Runden ist der Anmarsch zu kurz. Das Feld wird deshalb länger. Damit es auf den Bildschirm passt, liegt es quer: Rom steht links und marschiert nach rechts, der Gegner steht rechts. So laufen die Figuren auch in die Richtung, in die sie blicken.

## Feldgröße
- BOARD_ROWS = 16 und BOARD_COLS = 10 ersetzen BOARD_SIZE überall. BOARD_SIZE gibt es danach nicht mehr.
- Die Logik bleibt bei row und col. row ist die Tiefe: Der Gegner startet in den Reihen 0 bis 2, Rom in den Reihen 13 bis 15. Vorn ist für Rom row - 1, für den Gegner row + 1. col ist die Breite, 0 bis 9.
- DEPLOYMENT_ROWS bleibt 3. MAX_COMBAT_ROUNDS wird 20.
- getStandardFormation: Schwere in Reihe 14, Schützen in Reihe 15, Reiter in Reihe 14 neben den Schweren, Leichte in Reihe 13 auf den Spalten 3, 6, 2, 7. Lücken und Mitte berechnest du mit BOARD_COLS.
- Startfelder der Gegner in src/factions.js: Spalten größer als 9 rücken nach innen, sodass alle acht Felder gültig und verschieden sind. Auftrag 31 ersetzt diese Felder später.

## Darstellung
- Die Zeichenfläche hat logisch 1024 × 640 px, intern doppelt so viele. Eine Zelle hat 64 px.
- Umrechnung an genau einer Stelle in src/renderer.js: x = (15 - row) × 64, y = col × 64. Die Umkehrung für Klicks: col = floor(y / 64), row = 15 - floor(x / 64). Alle Zeichenfunktionen, Pfeile, Schadenszahlen und Klicks benutzen nur diese Umrechnung.
- Animationen rechnen ebenso um. Der Ausfallschritt geht für Rom nach rechts, für den Gegner nach links.
- Rom blickt nach rechts, der Gegner wird gespiegelt, wie bisher.
- Das goldene Band der Schlachtreihe liegt an der Vorderkante: für Rom am rechten Zellrand, für den Gegner am linken, 3 px breit über die volle Zellhöhe.
- Feldnamen: Buchstaben A bis J für die Spalten am linken Rand, Zahlen 1 bis 16 von links nach rechts am oberen Rand.
- Die Aufstellungszone ist leicht getönt und hat einen gestrichelten Rand.

## Seitenaufbau ab 1200 px Breite
- Oben eine schmale Zeile: Partie, Spielstand, Phase, Initiative und eine Leiste mit 20 kleinen Feldern für die Kampfrunden. Vergangene Runden sind gefüllt.
- Links das Feld, so breit wie möglich, höchstens 1100 px. Das Feld passt mit der oberen Zeile zusammen ohne Scrollen auf einen Bildschirm mit 800 px Höhe.
- Unter dem Feld ein Bereich mit id commandTable und fester Höhe. Hier liegen heute die Knöpfe der Phase. Ab Auftrag 30 liegt hier die Reserve, ab Auftrag 33 die Kartenhand.
- Rechts neben dem Feld Truppendetails, darunter Armeen & Erfahrung und der Kampfbericht. Dieser Bereich scrollt für sich.
- Unter 1200 px stehen die Bereiche untereinander, das Feld bleibt in voller Breite.

## Speicherstand
Eine laufende Serie aus einer älteren Version passt nicht mehr. Speichere in jeder Serie rulesVersion = 3. Fehlt der Wert oder ist er kleiner, verwirf nur die laufende Serie und zeige einmal: "Die laufende Serie stammt aus einer älteren Version und wurde beendet." Besiegte Fraktionen, Bestwerte und Veteranen bleiben erhalten. Eine offene Veteranenwahl bleibt ebenfalls erhalten.

## Tests
1. Die Umrechnung stimmt in beide Richtungen für alle 160 Felder. Rom (15,0) liegt bei x 0, y 0, das Feld (0,9) bei x 960, y 576.
2. Alle 31 erlaubten Verteilungen ergeben mit getStandardFormation acht verschiedene Felder in Reihe 13 bis 15.
3. Alle Fraktionen starten auf acht verschiedenen gültigen Feldern.
4. Ein alter Spielstand mit laufender Serie und zwei besiegten Fraktionen lädt ohne Serie, aber mit beiden Fraktionen.
5. Zehn simulierte Serien laufen ohne Fehler, nie stehen zwei Einheiten auf einem Feld.

## Fertig, wenn
- die Tests bestehen und BOARD_SIZE nirgends mehr vorkommt,
- README.md und docs/GAME_DESIGN.md das neue Feld beschreiben.
