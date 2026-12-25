# Auftrag 22: Freie römische Armee

Voraussetzung: Auftrag 21 ist umgesetzt. Betroffen sind src/data.js, src/engine.js, src/ai.js, src/app.js, src/storage.js, scripts/balance.mjs, styles.css, Tests und Dokumentation.

## Warum
Rom hat heute genau zwei Plätze je Klasse. Eine Schlachtreihe aus drei schweren Einheiten ist so nicht möglich. Künftig stellst du deine acht Plätze freier zusammen.

## Regeln
1. Die Armee hat weiter acht Plätze und beginnt mit zwei Einheiten je Klasse.
2. Jeder Platz darf jede der acht römischen Einheiten tragen. Jede Klasse muss danach mindestens 1 und darf höchstens 4 Einheiten haben. Lege dafür ROMAN_CLASS_MIN = 1 und ROMAN_CLASS_MAX = 4 in src/data.js an.
3. Partie 1: beliebig viele Änderungen vor dem Wurf. Ab Partie 2: ein Tausch je Partie, auch in eine andere Klasse, wie bisher rücknehmbar.
4. ID, EP, Stufe, Kills und Feld bleiben beim Platz. Die ID behält ihren alten Namen, auch wenn sich die Klasse ändert. type in Roster und aktiver Einheit folgt der neuen Einheit, so wie es setEnemyUnitLoadout heute schon macht.
5. setUnitLoadout wirft verständliche deutsche Fehler: "Jede Klasse braucht mindestens eine Einheit." und "Höchstens vier Einheiten je Klasse."

## Standardaufstellung
Ersetze getFormationPosition durch getStandardFormation(units) in src/data.js. Die Funktion bekommt die acht römischen Einheiten und liefert eine Map von ID zu { row, col }. Innerhalb einer Klasse zählt die Reihenfolge der Plätze.
- Schwere: Reihe 10, lückenlos, erste Spalte = floor((12 - Anzahl) / 2).
- Fernkämpfer: Reihe 11, lückenlos, erste Spalte = floor((12 - Anzahl) / 2).
- Kavallerie: Reihe 10, abwechselnd links und rechts direkt neben den Schweren, dann jeweils ein Feld weiter außen. Die erste steht links.
- Leichte: Reihe 9, in dieser Reihenfolge auf den Spalten 3, 8, 2, 9.

Nutze sie überall, wo bisher getFormationPosition für Rom stand: Beginn einer Serie, Button "Standardaufstellung", knownPlayerFormations in src/ai.js, scripts/balance.mjs und tests/balance.test.js. Die Startfelder der Gegner kommen weiter aus src/factions.js.

Ein Tausch verschiebt die Einheit nicht. Wer danach die passende Aufstellung will, drückt "Standardaufstellung".

## Oberfläche
- Truppendetails zeigen bei gewählter eigener Einheit alle acht römischen Einheiten, gruppiert nach Klasse, mit Bild, Name, Werten und Fähigkeit.
- Über jeder Gruppe steht die aktuelle Anzahl, zum Beispiel "Schwer 3 von 4".
- Nicht erlaubte Einheiten sind deaktiviert und nennen den Grund als title.
- Der Hilfetext nennt die neue Regel statt "zwei Plätze pro Klasse".

## Speicherstand
Alte Speicherstände laden ohne Änderung weiter. STORAGE_VERSION bleibt 1. type und unitKey eines Platzes müssen nach dem Laden zusammenpassen. Stimmen sie nicht überein, gilt unitKey.

## Tests
1. In Partie 1 wird aus einem Kavallerieplatz eine Legion. ID, EP und Feld bleiben, type ist danach heavy.
2. Die fünfte schwere Einheit wird abgelehnt, ebenso der Tausch der letzten Einheit einer Klasse.
3. Ab Partie 2 ist ein Tausch über Klassen möglich, ein zweiter wird abgelehnt, der erste lässt sich zurücknehmen.
4. getStandardFormation mit 2/2/2/2 ergibt: leicht (9,3) (9,8), schwer (10,5) (10,6), Fern (11,5) (11,6), Kavallerie (10,4) (10,7).
5. Mit 1 leicht, 4 schwer, 2 Fern, 1 Kavallerie: schwer (10,4) bis (10,7), Fern (11,5) (11,6), Kavallerie (10,3), leicht (9,3).
6. Mit 2 leicht, 1 schwer, 3 Fern, 2 Kavallerie: schwer (10,5), Fern (11,4) bis (11,6), Kavallerie (10,4) (10,6).
7. Für alle erlaubten Verteilungen liefert getStandardFormation acht verschiedene Felder in Reihe 9 bis 11.
8. Speichern und Laden einer Armee mit drei schweren Einheiten.
Passe den bestehenden Test zum abgelehnten Klassenwechsel an die neue Regel an.

## Fertig, wenn
- die Tests bestehen und getFormationPosition nirgends mehr vorkommt,
- README.md und docs/GAME_DESIGN.md die Armeeregeln beschreiben.
