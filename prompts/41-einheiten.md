# Auftrag 41: Einheiten, Ausbildung und Schlachtfelder

Neu: src/catalog.js, tests/catalog.test.js. Voraussetzung: Auftrag 40.

## Warum
Jede Einheit ist jetzt ein Trupp aus 2 bis 12 Soldaten. Statt Karten, die eine einzelne Figur übermächtig machen, gibt es Ausbildungen für alle Trupps einer Einheit und Verstärkungen für ganze Gattungen. Jeder Gegner hat ein festes Schlachtfeld, das man im Lauf des Feldzugs kennenlernt.

## Umsetzung
Kopiere prompts/vorlage-runde-4/src/catalog.js nach src/catalog.js. Nimm die Datei in das Skript "check" auf. Die Datei enthält nur Daten:
| UNITS | Werte aller 38 Einheiten |
| ROSTERS | welche Einheiten ein Heer anwerben darf |
| FIELDS | sieben Schlachtfelder, Zeile 0 liegt beim Gegner |
| TRAINING, TRAINING_COST | Ausbildungen je Einheit und ihre Preise 4, 6 und 8 Denare |
| BOONS | 13 Verstärkungen |
| PACKS, ENEMY_START | Startheere |
| NOTES | stark gegen, schwach gegen, Besonderheit |
| ENEMIES | Feldherr, Volk, Jahr, Farbe, Einleitung, Tipp |
| GROUNDS | Texte zum Gelände |

## Tests
1. ROSTERS.rome hat 8 Einheiten, jedes gegnerische Heer 4 oder 5. Jeder Schlüssel in ROSTERS, PACKS und ENEMY_START steht in UNITS.
2. Jede Einheit hat Einträge in NOTES (drei Texte) und TRAINING. Römische Einheiten haben genau 3 Ausbildungen, gegnerische höchstens 2.
3. Schlüssel einer Ausbildung sind je Einheit eindeutig. Jede Änderung hat die Form [Art, Wert] mit x, + oder =.
4. Jedes Startheer kostet höchstens 26 Denare.
5. Jedes Schlachtfeld hat 16 Zeilen mit 16 Zeichen aus ".WH~=f".
6. Auf jedem Schlachtfeld gibt es für Fußtruppen und für Reiter einen Weg von Reihe 13 nach Reihe 2. Prüfe das mit marchPath ab { x: 8, y: 13.5 } nach [{ x: 8, y: 2.5 }]: Der letzte Punkt liegt höchstens 2 Felder vom Ziel entfernt.
7. Spalten 4 und 11 sind in Reihe 0 und 15 überall frei. Dort stehen die Feldzeichen.
8. Für jede Fraktion in ROSTERS außer rome gibt es Einträge in FIELDS, ENEMIES und ENEMY_START.
9. Kontrollwerte: rome_legionary kostet 3, 10 Mann, 14 LP, 3,2 Schaden. rome_gallic_rider kostet 4, 5 Mann, 28 LP, 5,8 Schaden. numidia_elephant kostet 6, 2 Tiere, 95 LP, 8,5 Schaden.

## Fertig, wenn
- src/catalog.js mit der Vorlage übereinstimmt und alle Tests bestehen.
