# Fortschrittsprotokoll

## Vorbereitung

- Branch: `vibe/caesar-fraktionen-50176f` gemäß Session-Branchkonvention auf Basis des Remote-Stands mit den Prompt-Dateien.
- Baseline vor Auftrag 01: `npm test` mit 31/31 bestandenen Tests und `npm run check` erfolgreich.

## 01 – Kampfregeln v2

- Geänderte Dateien: `src/data.js`, `src/engine.js`, `src/renderer.js`, `tests/engine.test.js`, `tests/campaign.test.js`, `tests/ai.test.js`, `tests/app.test.js`, `README.md`, `docs/GAME_DESIGN.md`, `index.html`.
- Umsetzung: zwölf Kampfrunden, Bewegungs-Teilschritte mit Breitensuche, Klassenvorteile, neue Stufen-Schadensboni, Fernkämpfer-Benennung und vollständige Entfernung des Grundliniensiegs.
- Testergebnis: `npm test` mit 37/37 bestandenen Tests; `npm run check` und `git diff --check` erfolgreich. Loopback-HTTP liefert für HTML, `src/data.js`, `src/engine.js` und `src/renderer.js` jeweils Status 200.
- Offene Punkte: Kein grafischer Browser in der Sandbox verfügbar; das Startverhalten wurde über HTTP sowie DOM-/Canvas-Tests geprüft.

## 02 – Datenmodell für Einheiten und Fraktionen

- Geänderte Dateien: `src/units.js`, `src/factions.js`, `src/data.js`, `src/engine.js`, `src/ai.js`, `src/renderer.js`, `src/app.js`, `tests/factions.test.js`, `tests/helpers.js`, `tests/campaign.test.js`, `tests/engine.test.js`, `tests/app.test.js`, `package.json`, `README.md`, `docs/GAME_DESIGN.md`, `index.html`.
- Umsetzung: zyklusfreie konkrete Einheitendefinitionen mit Klassen-Fallback, Fraktionsmetadaten und Armeeplätzen, `enemyFaction`, fraktionsbasierte Roster und KI-Platzvergabe, Fähigkeitskopien, dynamische Fraktionstexte und Paletten sowie durchgehende Serie-/Partie-Terminologie.
- Testergebnis: `npm test` mit 43/43 bestandenen Tests; `npm run check` einschließlich beider neuer Module und `git diff --check` erfolgreich. Alle 34 App-IDs sind in den 39 HTML-IDs vorhanden. Loopback-HTTP liefert für HTML, `src/units.js`, `src/factions.js`, `src/engine.js` und `src/app.js` jeweils Status 200.
- Offene Punkte: Weitere Fraktionen und ihre Auswahl-Oberfläche bleiben den späteren Aufträgen vorbehalten. Ein grafischer Browser war nicht verfügbar; geprüft wurde über HTTP sowie DOM-/Canvas-Tests.

## 03 – Fähigkeiten Teil 1 (Schaden)

- Geänderte Dateien: `src/abilities.js`, `src/engine.js`, `src/app.js`, `src/renderer.js`, `tests/abilities.test.js`, `tests/helpers.js`, `tests/renderer.test.js`, `package.json`, `README.md`, `docs/GAME_DESIGN.md`.
- Umsetzung: sechs wiederverwendbare Schadensfähigkeiten, `hasAttacked` und `movedThisRound`, gemeinsame effektive Reichweite, verbindliche Bonusreihenfolge mit Mindestschaden, Fähigkeitsdetails und abstandsabhängige Schusspfeile. `UNITS` bleibt wie gefordert ohne Fähigkeitszuweisungen.
- Testergebnis: `npm test` mit 52/52 bestandenen Tests; `npm run check` einschließlich `src/abilities.js` und `git diff --check` erfolgreich. Loopback-HTTP liefert für HTML, `src/abilities.js`, `src/engine.js` und `src/app.js` jeweils Status 200.
- Offene Punkte: Die Zuweisung der Fähigkeiten zu konkreten Einheiten bleibt den Fraktionsaufträgen vorbehalten. Ein grafischer Browser war nicht verfügbar; geprüft wurde über HTTP sowie DOM-/Canvas-Tests.
