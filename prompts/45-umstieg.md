# Auftrag 45: Umstieg auf das neue Spiel

Betroffen: index.html, styles.css, src/app.js, package.json, alte Module, alte Tests, README.md. Voraussetzung: Auftrag 44.

## Warum
Alle Teile des neuen Spiels liegen bereit. Jetzt ersetzt es das alte.

## Umsetzung
1. Kopiere index.html, styles.css und src/app.js aus prompts/vorlage-runde-4 und ersetze die vorhandenen Dateien. Die Oberfläche ist bei 1500 × 1000, 1366 × 768 und 412 × 860 Punkten im Browser geprüft.
2. Lösche diese Dateien, sie gehören zu den alten Regeln:
   src/abilities.js, src/ai.js, src/cards.js, src/data.js, src/drag.js, src/engine.js, src/factions.js, src/formations.js, src/orders-of-battle.js, src/renderer.js, src/simulation.js, src/sprites.js, src/terrain.js, src/terrain-art.js, src/units.js, src/veterans.js, scripts/balance.mjs,
   assets/units.png, assets/units.json, assets/cards.png, assets/cards.json.
   src/storage.js bleibt bis Auftrag 46 liegen, wird aber von nichts mehr geladen. Nimm die Teile heraus, die gelöschte Module importieren, oder lösche auch sie, wenn Auftrag 46 sie ohnehin neu schreibt. Beides ist in Ordnung.
3. Lösche alle Tests in tests/, die ein gelöschtes Modul importieren oder alte Regeln prüfen. Übrig bleiben die Tests aus den Aufträgen 40 bis 44. Benenne tests/campaign2.test.js in tests/campaign.test.js um.
4. package.json: name "caesars-feldzug", version "0.4.0". Das Skript "check" prüft genau die vorhandenen Dateien in src/ und scripts/. Das Skript "balance" zeigt weiter auf scripts/balance.mjs, die Datei folgt in Auftrag 49.
5. README.md: ein Absatz zum Spiel, Start mit npm start, Bedienung, Aufbau der Dateien. Höchstens eine Bildschirmseite.

## Ablauf der Oberfläche, zur Kontrolle
| phase | Was zu sehen ist |
| menu | Links läuft eine Vorführschlacht auf dem gewählten Schlachtfeld, rechts Gegner, Startheer und Schwierigkeit |
| plan | Aufstellung. Ab Schlacht 2 zuerst die Wahl einer Verstärkung |
| fight | Schlacht mit drei Befehlen, Tempo 1×, 2×, 4× und Ende |
| result | Ergebnis mit Moralverlust und bestem Trupp, nach dem Feldzug das Endergebnis |

## Tests
Neu: tests/layout.test.js und tests/app.test.js. Baue für app.test.js eine kleine DOM-Attrappe oder prüfe die Datei als Text, wenn eine Attrappe zu aufwendig wird. Neue Abhängigkeiten sind nicht erlaubt.
1. index.html enthält jede ID, die src/app.js beim Start mit $() holt: panel, overlay, field, tip, moraleRome, moraleFoe, moraleRomeText, moraleFoeText, foeName, battleTitle, battlePlace.
2. Jede Datei, auf die index.html, styles.css und die Module in src/ verweisen, existiert.
3. Kein Modul in src/ importiert eine gelöschte Datei. Alle Importe zeigen auf vorhandene Exporte.
4. Kein Text in src/ oder index.html enthält "Serie", "Partie", "Befehlspause" oder "Initiative".

## Fertig, wenn
- npm test und npm run check bestehen,
- npm start die Seite ausliefert und jede verwiesene Datei mit Status 200 antwortet,
- im Projekt kein Verweis auf ein gelöschtes Modul übrig ist, außer in prompts/.
