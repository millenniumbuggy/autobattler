# AGENTS.md

## Projekt
Autobattler im Browser zur Zeit Julius Caesars (58 bis 44 v. Chr.). Der Spieler führt Rom gegen eines von sieben Heeren. Ein Feldzug hat bis zu zehn Schlachten. Dazwischen wirbt er Trupps an, bildet sie aus und stellt sie auf. Die Schlacht läuft in Echtzeit, und der Spieler greift nur mit drei Befehlen für das ganze Heer ein. Wer eine Schlacht verliert, verliert Moral. Bei 0 Moral ist der Feldzug entschieden. Vorbild für den Aufbau ist Mechabellum.
Technik: Vanilla JavaScript als ES-Module, Canvas, kein Build-Schritt, keine externen Abhängigkeiten.

## Dateien
- src/battle.js: Kampf in Echtzeit, Wegsuche, Befehle. Ohne DOM.
- src/catalog.js: alle Daten. Einheiten, Ausbildungen, Verstärkungen, Startheere, Schlachtfelder, Texte.
- src/campaign.js: Feldzug, Sold, Anwerben, Aufstieg, Ausbildung, Moral, Planung des Computers. Ohne DOM.
- src/planner.js: lässt den Computer in Zeitscheiben planen
- src/view.js: zeichnet das Feld. Ändert nie den Spielzustand.
- src/sound.js: Klänge mit WebAudio
- src/app.js: Oberfläche und Ablauf
- src/storage.js: Speicherstand (ab Auftrag 46)
- src/progress.js: Fortschritt und Veteranen, ohne DOM (ab Auftrag 47)
- src/hints.js: Einstiegshilfe, ohne DOM (ab Auftrag 48)
- assets/: fertige Bilder und Schriften. Nicht verändern und nicht neu erzeugen.
- prompts/vorlage-runde-4/: geprüfter Prototyp. Nur kopieren, nicht verändern.
- scripts/balance.mjs: Balance-Messung (ab Auftrag 49)
- tests/: Node Test Runner
- docs/GAME_DESIGN.md: verbindliche Spielregeln

Bis Auftrag 45 liegen daneben noch die Module des alten Spiels. Ändere sie nicht mehr.

## Begriffe
- Feldzug und Schlacht: ein Feldzug hat bis zu 10 Schlachten. Die Wörter Serie, Partie und Runde kommen in der Oberfläche nicht mehr vor.
- Trupp (troop): eine Gruppe aus 2 bis 12 Soldaten derselben Einheit. Er belegt beim Aufstellen 2 Felder nebeneinander. col ist die linke Spalte.
- Einheit (stats.key): konkrete Truppe, zum Beispiel rome_legionary. Gattung (stats.type): heavy, light, archer, cavalry. In der Oberfläche Schwere, Leichte, Fernkämpfer, Kavallerie.
- Beritten (stats.mounted): Reiter, Wagen, Kamele und Elefanten. Sie kommen nicht durch Wald.
- Seite 0 ist Rom, Seite 1 der Gegner. Rom steht unten in den Reihen 11 bis 15 und marschiert zu kleinerem y.
- Takt: 0,05 Sekunden im gezeigten Kampf, 0,1 Sekunden in den Probekämpfen des Computers.
- Moral: 100 zu Beginn. Sie ist die Lebensleiste des Feldherrn.
- Verstärkung (BOONS): Geschenk vor jeder Schlacht ab der zweiten. Ausbildung (TRAINING): gekaufte Verbesserung für alle Trupps einer Einheit.

## Arbeitsregeln
1. Lies die betroffenen Dateien vollständig, bevor du etwas änderst.
2. Setze nur um, was im Auftrag steht. Keine zusätzlichen Funktionen.
3. Ändere keine vorgegebenen Zahlenwerte. Wirkt ein Wert falsch, melde es im Bericht.
4. Die Spiellogik bleibt deterministisch. Zufall in battle.js, campaign.js und planner.js kommt nur aus createRandom mit einem Startwert, nie aus Math.random oder Date. In view.js, sound.js und beim Startwert eines neuen Feldzugs in app.js ist Math.random erlaubt.
5. battle.js, catalog.js, campaign.js, progress.js und hints.js greifen nie auf DOM, Canvas oder Speicher zu.
6. Spielertexte sind deutsch mit Umlauten, ohne Gedankenstriche. Bezeichner im Code sind englisch.
7. Text aus dem Speicherstand kommt nie ungeprüft als HTML auf die Seite.
8. Nimm neue Dateien aus src/ in das Skript "check" in package.json auf.
9. Aktualisiere README.md und docs/GAME_DESIGN.md, wenn sich Regeln oder Dateien ändern.
10. Kein Commit und kein Push ohne ausdrücklichen Auftrag. Ein Startauftrag in prompts/ gilt als Auftrag.

## Fertig heißt
- npm test und npm run check laufen fehlerfrei. Zeige die tatsächliche Ausgabe.
- Das Spiel startet mit npm start ohne Konsolenfehler. Kannst du das nicht prüfen, sag es ausdrücklich.
- Der Abschlussbericht nennt geänderte Dateien, getroffene Entscheidungen und offene Punkte.
