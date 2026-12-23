# AGENTS.md

## Projekt
Autobattler im Browser zur Zeit Julius Caesars (58 bis 44 v. Chr.). Der Spieler führt Rom mit 8 Einheiten. Er wählt eine gegnerische Fraktion und spielt gegen sie eine Serie aus 10 Partien. Wer mehr Partien gewinnt, gewinnt die Serie. Das Spiel ist geschafft, wenn alle 7 Fraktionen besiegt sind. Nach Aufstellung und Initiative-Wurf läuft der Kampf automatisch.
Technik: Vanilla JavaScript als ES-Module, Canvas, kein Build-Schritt, keine externen Abhängigkeiten.

## Dateien
- src/data.js: Feldgröße, Rundenzahl, Klassenwerte, EP-Schwellen, Stufen, Schwierigkeitsgrade
- src/units.js: alle Einheiten mit Werten und Fähigkeiten
- src/factions.js: Fraktionen, Startarmeen, Höchstzahlen
- src/abilities.js: Texte der Fähigkeiten
- src/formations.js: Schlachtreihe, Reiterkeil, gedeckte Schützen (ab Auftrag 21)
- src/engine.js: Spiellogik ohne DOM (Aufstellung, Initiative, Bewegung, Angriff, EP, Serie)
- src/simulation.js: Probekämpfe auf Kopien des Zustands
- src/ai.js: Aufstellung, Tausch und Bonusverschiebungen des Gegners
- src/veterans.js: Veteranen zwischen den Serien (ab Auftrag 24)
- src/storage.js: Speicherstand
- src/sprites.js: Laden und Zeichnen der Einheitenbilder (ab Auftrag 20)
- src/renderer.js: Canvas, Pfeile, Schadenszahlen
- src/app.js: Oberfläche und Ablauf
- assets/: fertige Bilder. Nicht verändern und nicht neu erzeugen.
- scripts/balance.mjs: Balance-Messung
- tests/: Node Test Runner
- docs/GAME_DESIGN.md: verbindliche Spielregeln

## Begriffe
- Klasse (unit.type): light, heavy, archer, cavalry. archer heißt in der Oberfläche "Fernkämpfer".
- Einheit (unit.unitKey): konkrete Truppe einer Fraktion, zum Beispiel rome_legionary. Jede Einheit gehört zu genau einer Klasse.
- Serie und Partie: In der Oberfläche heißt es "Serie" und "Partie". Im Code bleiben die bestehenden Namen campaign und battle.
- Abstand: immer Manhattan-Distanz.
- Reihen und Spalten sind im Code 0-basiert. Reihe 0 ist oben beim Gegner, Reihe 11 unten bei Rom. Gegner starten in Reihe 0 bis 2, Rom in Reihe 9 bis 11.

## Arbeitsregeln
1. Lies die betroffenen Dateien vollständig, bevor du etwas änderst.
2. Setze nur um, was im Auftrag steht. Keine zusätzlichen Features.
3. Ändere keine vorgegebenen Zahlenwerte. Wirkt ein Wert falsch, melde es im Bericht.
4. Die Spiellogik bleibt deterministisch. Zufall in Engine und KI kommt nur aus Generatoren mit gespeichertem Startwert, nie aus Math.random oder Date.
5. engine.js greift nie auf DOM oder Canvas zu.
6. Spielertexte sind deutsch mit Umlauten, Bezeichner im Code englisch.
7. Passe bestehende Tests nur an, wenn der Auftrag die getestete Regel ändert. Lösche oder schwäche keinen Test, nur damit er besteht.
8. Nimm neue Dateien aus src/ in das Skript "check" in package.json auf.
9. Aktualisiere README.md und docs/GAME_DESIGN.md im selben Schritt.
10. Kein Commit und kein Push ohne ausdrücklichen Auftrag. Ein Startauftrag in prompts/ gilt als Auftrag.

## Fertig heißt
- npm test und npm run check laufen fehlerfrei. Zeige die tatsächliche Ausgabe.
- Das Spiel startet mit npm start ohne Konsolenfehler. Kannst du das nicht prüfen, sag es ausdrücklich.
- Der Abschlussbericht nennt geänderte Dateien, getroffene Entscheidungen und offene Punkte.
