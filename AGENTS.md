# AGENTS.md

## Projekt
Autobattler im Browser zur Zeit Julius Caesars (58 bis 44 v. Chr.). Der Spieler führt Rom. Er wählt eine gegnerische Fraktion und spielt gegen sie eine Serie aus 10 Partien. Jede Seite hat einen Kader aus 12 Einheiten und stellt je Partie 8 davon auf. Wer mehr Partien gewinnt, gewinnt die Serie. Das Spiel ist geschafft, wenn alle 7 Fraktionen besiegt sind. Nach Aufstellung und Initiative-Wurf marschieren die Armeen geradeaus aufeinander zu. Vor dem Kampf und nach je fünf Runden hält er an, und beide Seiten spielen Befehlskarten.
Technik: Vanilla JavaScript als ES-Module, Canvas, kein Build-Schritt, keine externen Abhängigkeiten.

## Dateien
- src/data.js: Feldgröße, Rundenzahl, Klassenwerte, EP-Schwellen, Stufen, Schwierigkeitsgrade
- src/units.js: alle Einheiten mit Werten und Fähigkeiten
- src/factions.js: Fraktionen und Kader
- src/abilities.js: Texte der Fähigkeiten
- src/formations.js: Schlachtreihe, Reiterkeil, gedeckte Schützen
- src/orders-of-battle.js: die acht Schlachtordnungen (ab Auftrag 31)
- src/cards.js: Befehlspausen und Karten, ohne DOM (ab Auftrag 33)
- src/terrain.js: Karte und Geländeregeln, ohne DOM (ab Auftrag 35)
- src/terrain-art.js: Geländebild als Pixel (ab Auftrag 36)
- src/drag.js: Logik für Ziehen und Ablegen, ohne DOM (ab Auftrag 32)
- src/engine.js: Spiellogik ohne DOM (Aufstellung, Initiative, Bewegung, Angriff, EP, Serie)
- src/simulation.js: Probekämpfe auf Kopien des Zustands
- src/ai.js: Aufstellung, Bonusverschiebungen und Befehle des Gegners
- src/veterans.js: Veteranen zwischen den Serien
- src/storage.js: Speicherstand
- src/sprites.js: Laden und Zeichnen der Einheitenbilder
- src/renderer.js: Canvas, Pfeile, Schadenszahlen
- src/app.js: Oberfläche und Ablauf
- assets/: fertige Bilder für Einheiten und Karten. Nicht verändern und nicht neu erzeugen.
- prompts/vorlage-gelaende.js: fertiger Code für Auftrag 35 und 36. Übernehmen, Zahlen nicht ändern.
- scripts/balance.mjs: Balance-Messung
- tests/: Node Test Runner
- docs/GAME_DESIGN.md: verbindliche Spielregeln

## Begriffe
- Klasse (unit.type): light, heavy, archer, cavalry. archer heißt in der Oberfläche "Fernkämpfer".
- Einheit (unit.unitKey): konkrete Truppe einer Fraktion, zum Beispiel rome_legionary. Jede Einheit gehört zu genau einer Klasse.
- Serie und Partie: In der Oberfläche heißt es "Serie" und "Partie". Im Code bleiben die bestehenden Namen campaign und battle.
- Abstand: immer Manhattan-Distanz.
- Kader: 12 Einheiten einer Seite für die ganze Serie. Reserve: die 4, die gerade nicht auf dem Feld stehen.
- Feld: 16 Reihen (row 0 bis 15, die Tiefe) und 10 Spalten (col 0 bis 9, die Breite), 0-basiert. Gegner starten in Reihe 0 bis 2, Rom in Reihe 13 bis 15. Vorn ist für Rom row - 1, für den Gegner row + 1.
- Auf dem Bildschirm liegt das Feld quer: Rom links, Gegner rechts. Umgerechnet wird nur in src/renderer.js.
- Schlachtordnung: Muster für die Aufstellung aller acht Einheiten. Formation: Bonus aus benachbarten Einheiten im Kampf.
- Befehlspause (state.phase = 'orders'): vor den Runden 1, 6, 11 und 16.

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
