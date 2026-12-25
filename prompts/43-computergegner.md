# Auftrag 43: Computergegner

Neu: src/planner.js, tests/planner.test.js. Voraussetzung: Auftrag 42.

## Warum
Der Gegner soll sein Heer wie ein Mitspieler ausbauen: anwerben, ausbilden, aufsteigen, umstellen. Er probiert dafür Pläne im Kopf durch und nimmt den besten. Das darf die Oberfläche nicht anhalten.

## Umsetzung
Kopiere prompts/vorlage-runde-4/src/planner.js nach src/planner.js. Nimm die Datei in das Skript "check" auf.
- planSide in src/campaign.js ist ein Generator. Er hält nach je acht Takten eines Probekampfs an.
- createPlanner(state, side) arbeitet in Zeitscheiben von 7 Millisekunden, solange der Spieler aufstellt. finish() liefert den bisher besten Plan, cancel() bricht ab.
- Der Gegner plant mit dem Stand zu Beginn der Aufstellung. Er kennt dein altes Heer, aber nicht deine neuen Trupps. Du siehst seine neuen Trupps erst, wenn die Schlacht beginnt.

## Tests
1. planNow liefert für beide Seiten und alle sieben Gegner in den Schlachten 1 und 4 einen gültigen Plan: Sold nie negativ, jeder Trupp auf einem erlaubten Platz, keine Überlappung, kein Trupp verschwindet.
2. planNow ändert den übergebenen Zustand nicht. Vergleiche JSON vorher und nachher.
3. Gleicher Zustand, gleiche Stufe und gleicher Zufallsgenerator ergeben denselben Plan.
4. Ein Schritt des Generators rechnet höchstens 8 Takte. Zähle dazu die Schritte bis zum ersten Plan: Es sind mindestens 10.
5. createPlanner(...).finish() liefert auch dann einen Plan, wenn es sofort aufgerufen wird. Nach cancel() läuft kein Timer weiter. Nutze die Timer-Attrappen von node:test.
6. LEVELS: Leicht prüft 1 Plan, Normal 5, Schwer 14 Pläne gegen je 2 Gegenpläne.
7. commandArmy gibt frühestens nach 3 Sekunden Sturm und nie einen Befehl zweimal.

## Fertig, wenn
- src/planner.js mit der Vorlage übereinstimmt und alle Tests bestehen.
