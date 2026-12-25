# Auftrag 35: Gelände, Regeln

Voraussetzung: Auftrag 34. Neues Modul src/terrain.js, dazu Änderungen in src/engine.js, src/formations.js, src/ai.js, src/orders-of-battle.js, src/simulation.js, src/storage.js, src/renderer.js, src/app.js, Tests und Dokumentation. Auftrag 36 bringt die endgültige Grafik.

## Karte
- Jede Partie bekommt eine neue Karte. Beide Seiten sehen sie vor der Aufstellung.
- Übernimm generateTerrain und TERRAIN_KINDS aus Teil 1 von prompts/vorlage-gelaende.js nach src/terrain.js. Die Zahlen darin sind so abgestimmt, dass die Karte zusammenhängend wirkt und höchstens etwa ein Viertel bedeckt ist. Ändere sie nicht.
- Der Zufall kommt aus einem eigenen gespeicherten Zustand mapRngState. state.terrain = { kind, cells, seed }.
- terrainAt(state, row, col) liefert ., W, H, ~ oder f.

## Regeln
| Gelände | Wirkung |
| Hügel | Wer auf einem Hügel steht und ein Ziel angreift, das nicht auf einem Hügel steht, macht +1 Schaden. Fernkämpfer (type archer) haben auf einem Hügel +1 Reichweite. |
| Wald | Angriffe aus Abstand 2 oder mehr auf eine Einheit im Wald machen 1 Schaden weniger. Leichte im Wald machen +1 Schaden. Steht der Angreifer oder das Ziel im Wald, gibt es keinen Reiterbonus, keinen Ansturm und keinen Reiterkeil. Schwere im Wald zählen nicht zu einer Schlachtreihe. Kavallerie, die im Wald startet, hat 1 Bewegung, auch mit Eilmarsch. Betritt sie ein Waldfeld, endet ihre Bewegung für diese Runde. |
| Fluss | Wer ein Flussfeld betritt, bleibt dort stehen und kann auch in der nächsten Runde nicht ziehen. Angriffe aus dem Fluss machen 1 Schaden weniger. Angriffe auf eine Einheit im Fluss machen +1 Schaden. |
| Furt | Keine Wirkung. Sie ist der schnelle Weg über den Fluss. |

Weitere Regeln:
- Auf Flussfeldern darf nicht aufgestellt werden, auch nicht durch Bonusverschiebungen. Wald und Hügel sind erlaubt.
- Wegen des Geländes weicht niemand von selbst aus. Auch dort gilt: geradeaus.
- explainDamage bekommt die Einträge Hügel, Schutz des Waldes, Kampf im Wald, Im Wasser und Ziel im Wasser.

## Aufstellung und Computer
- Liegt ein Platz einer Schlachtordnung auf einem Flussfeld, verwirft der Computer diese Lage. Dein Knopf nimmt die nächste freie Verschiebung zur Mitte.
- Übernimmt eine neue Partie deine letzte Aufstellung und liegt ein Feld im Fluss, rückt die ganze Aufstellung seitwärts, bis alle Felder erlaubt sind. Geht das nicht, gilt die Schlachtlinie.
- Probekämpfe benutzen immer die aktuelle Karte. Bekannte Aufstellungen aus früheren Partien prüft der Computer auf der neuen Karte.

## Anzeige
- Bis Auftrag 36: einfache Farbflächen für die vier Geländearten.
- Truppendetails nennen das Gelände, auf dem die gewählte Einheit steht, mit seiner Wirkung.
- Fährt der Zeiger über ein Geländefeld, erscheint ein kurzer Hinweis, zum Beispiel "Furt: frei passierbar".
- Die obere Zeile nennt die Art der Karte, zum Beispiel "Flusstal".
- Der Hilfetext erklärt die vier Geländearten in je einer Zeile.

## Tests
Alle Einheiten Stufe 1. Kampfrunden mit den Zusatzeinheiten aus Auftrag 28.
1. 1.000 Karten: 16 Reihen mit je 10 Zeichen. Außer beim Flussufer sind die Reihen 0 bis 2 und 13 bis 15 frei. Beim Flusstal hat jede Spalte Fluss oder Furt, und genau vier Spalten haben eine Furt. Alle sechs Arten kommen vor.
2. Gleicher Startwert, gleiche Karte.
3. rome_fourth_line (10,3), Fluss auf (9,3): (9,3), (9,3), (8,3), (7,3). Mit Furt statt Fluss: (9,3), (8,3), (7,3).
4. rome_gallic_rider (9,3), Wald auf (8,3) und (7,3), gaul_warrior (4,3): Nach zwei Runden (7,3) mit 4 LP und (6,3) mit 7 LP.
5. rome_balearic_slinger (9,3) hält auf einem Hügel, gaul_nervian (4,3), state.round = 2: Nach der Runde steht der Nervier auf (5,3) und hat 7 LP.
6. Schaden, Angreifer rome_legionary (5,3), der schon angegriffen hat, Ziel gaul_nervian (4,3): Angreifer auf Hügel 4, Ziel im Fluss 4, Angreifer im Fluss 2. Steht der Nachbarlegionär (5,4) im Wald, gibt es keine Schlachtreihe, also 3.
7. rome_cretan_archer (7,3) auf gaul_nervian im Wald: 1. rome_gallic_rider (5,3), gezogen, auf gaul_nervian im Wald: 3. rome_antesignani (5,3) im Wald auf gaul_nervian: 5.
8. 200 Computeraufstellungen auf Karten vom Typ Flussufer: Niemand steht im Fluss.
9. Speichern und Laden erhält die Karte.

## Fertig, wenn
- die Tests bestehen und src/terrain.js im Skript "check" steht,
- README.md und docs/GAME_DESIGN.md das Gelände erklären.
