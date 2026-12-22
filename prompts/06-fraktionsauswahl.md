# Auftrag: Fraktionsauswahl, Serienübersicht und Speicherstand

Voraussetzung: Datenmodell und römische Armee sind umgesetzt.

## Ziel
Es gibt keine erzählte Kampagne. Der Spieler wählt eine gegnerische Fraktion und spielt 10 Partien gegen sie. Gewinnt er die Serie, gilt die Fraktion als besiegt. Sind alle Fraktionen in FACTION_ORDER besiegt, ist das Spiel geschafft. Ändere keine Kampfregeln und keine Werte.

## Startbildschirm
Zeige für jede Fraktion aus FACTION_ORDER eine Karte mit:
- Name, Feldherr, Schauplatz und Zeit
- intro und hint
- Schwierigkeit als 1 bis 5 Symbole aus dem Feld difficulty in FACTIONS. Ergänze das Feld; gauls bekommt 1.
- den Einheiten der Fraktion mit ihren Sprites
- dem Stand: "Noch nicht gespielt", "Besiegt 7 : 3" oder "Zuletzt verloren 4 : 6"
- der Schaltfläche "Herausfordern"
Die Reihenfolge ist frei wählbar. Besiegte Fraktionen lassen sich erneut spielen. Eine spätere Niederlage nimmt den Sieg nicht weg. Oben steht der Fortschritt, zum Beispiel "3 von 7 Fraktionen besiegt". Die Zahl kommt aus FACTION_ORDER.length.

## Während der Serie
- Eine Leiste zeigt die 10 Partien. Gewonnene, verlorene und unentschiedene sind durch Symbol und Farbe unterscheidbar, nicht nur durch Farbe.
- Der Spielstand zeigt Siege von Rom und Gegner.
- hint und die Fähigkeiten der gegnerischen Einheiten sind jederzeit abrufbar. Ein Klick auf eine gegnerische Einheit zeigt Name, Klasse, Werte, Fähigkeit, Beschreibung und die Zeile "Schlägt: ... / Wird geschlagen von: ..." aus CLASS_ADVANTAGE.
- Es werden immer alle 10 Partien gespielt.
- Die Schaltfläche "Serie aufgeben" fragt nach und führt zum Startbildschirm. Eine aufgegebene Serie zählt als verloren.

## Nach der Serie
Zeige Endstand, die Einheit mit den meisten Kills und einen Schlusssatz mit dem Namen des Feldherrn. Schaltflächen: "Zur Auswahl" und "Revanche". Nach dem Sieg über die letzte offene Fraktion erscheint stattdessen ein Triumph-Bildschirm mit allen Endständen.

## Speicherstand
- Speichere im localStorage unter dem Schlüssel caesars-feldzuege-v1: den Fortschritt je Fraktion und die laufende Serie.
- Speichere zu Beginn jeder Aufstellung und nach jeder beendeten Partie. Mitten im Kampf wird nicht gespeichert; nach einem Neuladen beginnt die laufende Partie wieder bei der Aufstellung.
- Der gespeicherte Zustand enthält auch die Zufallsgeneratoren. Neuladen darf den nächsten Würfelwurf nicht ändern.
- Beim Start bietet das Spiel "Serie fortsetzen" an, wenn eine laufende Serie gespeichert ist.
- Kapsle alle Zugriffe in src/storage.js und fange Fehler ab. Ist kein Speicher verfügbar oder der Inhalt beschädigt, läuft das Spiel ohne Speicherstand weiter und meldet das einmal.
- Eine Schaltfläche "Fortschritt löschen" fragt vorher nach.

## Tests
1. Nach einer gewonnenen Serie gilt die Fraktion als besiegt, nach einer verlorenen nicht.
2. Eine besiegte Fraktion bleibt nach einer verlorenen Revanche besiegt.
3. Das Spiel gilt genau dann als geschafft, wenn alle Fraktionen aus FACTION_ORDER besiegt sind.
4. Speichern und Laden einer laufenden Serie ergibt denselben Zustand und denselben nächsten Würfelwurf.
5. Beschädigte Speicherdaten führen nicht zum Absturz.
