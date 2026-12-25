# Auftrag 19: Konkrete Namen und Initiative-Leiste

Betroffen sind src/units.js, src/renderer.js, src/app.js, index.html, styles.css und die Tests dazu. Spielregeln ändern sich nicht.

## Teil 1: Konkrete Namen
Auf dem Feld steht heute die Klasse (KAV, SCHWER, FERN, LEICHT). Künftig steht dort der Name der Einheit.

Setze shortName in src/units.js auf diese Werte. name bleibt unverändert.

| Schlüssel | shortName |
| rome_javelin | Speerwerfer |
| rome_antesignani | Vorkämpfer |
| rome_legionary | Legionär |
| rome_fourth_line | Vierte Linie |
| rome_cretan_archer | Kreter |
| rome_balearic_slinger | Balearer |
| rome_gallic_rider | Gall. Reiter |
| rome_german_rider | Germ. Reiter |
| gaul_javelin | Speerwerfer |
| gaul_warrior | Krieger |
| gaul_nervian | Nervier |
| gaul_archer | Bogenschütze |
| gaul_noble_rider | Adelsreiter |
| german_runner | Läufer |
| german_spearman | Speerträger |
| german_thrower | Framenwerfer |
| german_rider | Suebenreiter |
| briton_warrior | Waidkrieger |
| briton_noble | Gefolgsmann |
| briton_slinger | Schleuderer |
| briton_chariot | Streitwagen |
| pompey_thracian | Thraker |
| pompey_legionary | Legionär |
| pompey_archer | Bogenschütze |
| pompey_rider | Pomp. Reiter |
| pontus_javelin | Speerwerfer |
| pontus_phalanx | Phalangit |
| pontus_archer | Bosporaner |
| pontus_scythed_chariot | Sichelwagen |
| numidia_runner | Läufer |
| numidia_legionary | Legionär |
| numidia_archer | Bogenschütze |
| numidia_rider | Num. Reiter |
| numidia_elephant | Elefant |
| parthia_horse_archer | Bogenreiter |
| parthia_cataphract | Kataphrakt |

Kein Name ist länger als 12 Zeichen. Passe die Fraktionstests an, die alte Kurznamen erwarten.

Auf dem Feld:
- drawUnit zeigt getUnitDef(unit).shortName statt TYPE_BADGES. Entferne TYPE_BADGES.
- Der Name steht am unteren Rand der Zelle direkt über dem Lebensbalken: Streifen in Zellbreite mit dunklem, halb durchsichtigem Grund, Schrift hell, fett, serifenlos. Beginne mit 10 px bei 64 px Zellgröße und verkleinere in Schritten von 0,5 px bis mindestens 7 px, bis der Name passt.
- Die Klasse zeigt ein kleines Quadrat links oben in der Farbe aus TYPE_ACCENTS, 7 px mit dunklem Rand. Die Legende unter dem Feld erklärt diese Farben schon.
- Die Stufe steht rechts oben und erst ab Stufe 2.
- "ZU FUSS" und "PANIK" erscheinen zusätzlich zum Namen in einem kleinen Streifen am oberen Rand der Zelle. Sie ersetzen den Namen nicht.
- Name und Lebensbalken bleiben in den unteren 14 px der Zelle, der Streifen für "ZU FUSS" und "PANIK" in den oberen 10 px. Der Kopf der Figur wird nicht mehr verdeckt. Auftrag 20 bringt Bilder, die genau in den Raum dazwischen passen.
- Fehlt einem Test-Kontext measureText, ergänze es im Test-Kontext und nicht im Spielcode.

In Truppendetails steht unter dem Namen weiterhin die Klasse.

## Teil 2: Initiative-Leiste statt Würfelfenster
Heute liegt #initiativeOverlay oben über dem Feld und verdeckt die gegnerische Aufstellung genau dann, wenn man sie sehen muss.

- Entferne #initiativeOverlay aus .board-wrap, dazu die CSS-Regeln .initiative-overlay und .dice-card.
- Lege stattdessen direkt über .board-wrap eine Leiste mit id initiativeBar an. Sie enthält das Wort "Initiative", beide Würfel und den Text aus initiativeDescription(). Die ids playerDieValue, enemyDieValue, enemyDieLabel und initiativeText bleiben.
- Die Leiste ist immer sichtbar und immer gleich hoch, mindestens 48 px. Das Feld darf beim Würfeln nicht springen. Auf schmalen Bildschirmen steht der Text in einer zweiten Zeile, die Höhe bleibt dabei fest.
- Vor dem Wurf: beide Würfel zeigen "–", Text "Noch nicht gewürfelt."
- Nach dem Wurf: Zahlen und Text wie heute, dazu ein goldener Rand.
- Während du Bonuszüge hast, zählt der Text die übrigen Verschiebungen herunter.
- Im Kampf und nach der Partie: "Wurf 5 : 2" ohne den Satz über Verschiebungen.
- Nichts, was mit dem Wurf zu tun hat, liegt über dem Feld. Nur das Ergebnisfenster am Ende einer Partie darf das Feld verdecken.

## Tests
1. Für jede Einheit aus UNITS ist shortName höchstens 12 Zeichen lang und innerhalb ihrer Fraktion eindeutig.
2. Der Renderer schreibt für einen Streitwagen "Streitwagen" und nirgends "KAV".
3. Eine abgesessene Einheit zeigt ihren Namen und "ZU FUSS". Ein durchgehender Elefant zeigt "Elefant" und "PANIK".
4. Der App-Test prüft initiativeBar statt initiativeOverlay: vor dem Wurf "–", nach 4:1 die Zahlen 4 und 1, im Kampf kein Satz über Verschiebungen.
5. index.html enthält kein Element mit der id initiativeOverlay, und initiativeBar liegt außerhalb von .board-wrap.

## Fertig, wenn
- die Tests bestehen,
- README.md und docs/GAME_DESIGN.md die neuen Namen und die Leiste nennen.
