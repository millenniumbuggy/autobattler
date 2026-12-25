# Auftrag 30: Kader aus 12 Einheiten, 8 auf dem Feld

Voraussetzung: Auftrag 29. Betroffen sind src/data.js, src/factions.js, src/engine.js, src/ai.js, src/veterans.js, src/storage.js, src/app.js, scripts/balance.mjs, index.html, styles.css, Tests und Dokumentation.

## Warum
In der Aufstellung hast du heute keine echte Wahl. Künftig hat jede Seite einen Kader aus 12 Einheiten und schickt je Partie 8 davon aufs Feld. So reagierst du auf den Gegner und auf das Gelände.

## Regeln
1. KADER_SIZE = 12, MAX_UNITS_PER_SIDE bleibt 8. Jede Seite muss vor dem Wurf genau 8 Einheiten auf dem Feld haben.
2. Der Kader bleibt über die Serie gleich. EP, Stufe und Kills gehören zur Einheit im Kader, auch wenn sie eine Partie aussetzt.
3. Der Einheitentausch entfällt vollständig, für dich und den Computer: kein Wechsel ab Partie 2, kein setEnemyUnitLoadout, keine Höchstzahlen limits, keine Meldung über Tausch. Die Reserve ersetzt ihn.
4. Vor dem Wurf von Partie 1 darfst du deinen Kader umbauen: Jeder der 12 Plätze trägt eine der acht römischen Einheiten. Jede Klasse braucht mindestens 1 und höchstens 5 Plätze. Passe ROMAN_CLASS_MAX auf 5 an.
5. Dein letzter Kader wird im Fortschritt gespeichert und ist der Vorschlag für die nächste Serie. Beim ersten Mal gilt der Startkader.
6. Auf dem Feld gibt es keine Grenze je Klasse.
7. Veteranen belegen den ersten freien Platz ihrer Klasse im Kader und behalten ihre Einheit, wie bisher. Zur Wahl stehen nach einer Serie alle 12 Einheiten.
8. Der gegnerische Kader ist immer sichtbar. Welche 8 kommen, siehst du nur, wenn der Gegner zuerst aufstellt.

## Kader
| Rom | 2 rome_javelin, 1 rome_antesignani, 2 rome_legionary, 1 rome_fourth_line, 2 rome_cretan_archer, 1 rome_balearic_slinger, 2 rome_gallic_rider, 1 rome_german_rider |
| Gallier | 2 gaul_javelin, 3 gaul_warrior, 2 gaul_nervian, 2 gaul_archer, 3 gaul_noble_rider |
| Germanen | 3 german_runner, 4 german_spearman, 2 german_thrower, 3 german_rider |
| Britannier | 3 briton_warrior, 3 briton_noble, 2 briton_slinger, 4 briton_chariot |
| Pompeianer | 2 pompey_thracian, 4 pompey_legionary, 3 pompey_archer, 3 pompey_rider |
| Pontier | 3 pontus_javelin, 4 pontus_phalanx, 3 pontus_archer, 2 pontus_scythed_chariot |
| Numider | 2 numidia_runner, 3 numidia_legionary, 2 numidia_archer, 3 numidia_rider, 2 numidia_elephant |
| Parther | 6 parthia_horse_archer, 6 parthia_cataphract |

## Daten
- state.roster[side] hat 12 Einträge. state.units enthält nur Einheiten auf dem Feld.
- deployUnit(state, side, rosterId, target) stellt eine Einheit aus der Reserve auf ein freies Feld. Steht dort eine eigene Einheit, tauschen beide: Die alte geht in die Reserve. Sind schon 8 auf dem Feld und das Ziel ist frei, wirft die Funktion "Es stehen schon acht Einheiten auf dem Feld."
- benchUnit(state, side, unitId) nimmt eine Einheit vom Feld.
- rollInitiative wirft "Stelle zuerst acht Einheiten auf.", solange eine Seite nicht genau 8 hat.
- Neue Partie: Es kommen dieselben 8 auf dieselben Felder wie in der letzten Partie. In Partie 1 sind es je Klasse die ersten zwei Einheiten des Kaders in der Standardaufstellung.
- Der Gegner wählt bis Auftrag 31 je Klasse die ersten zwei seines Kaders, bei fehlenden Klassen füllt er mit den nächsten Einheiten auf. Sein Suchverfahren darf in diesem Auftrag nur Felder ändern.
- Stellt Rom zuerst auf, bleiben auch die gewählten 8 des Gegners verborgen, in der Anzeige und im Speicherstand.

## Oberfläche
- commandTable zeigt während der Aufstellung links die Reserve: für jede Einheit eine Karte mit Bild, Name, Stufe, LP, Schaden und Klassenfarbe. Überschrift: "Reserve: 4 Einheiten bleiben draußen".
- Klick auf eine Reservekarte wählt sie, Klick auf ein eigenes Feld stellt sie auf. Klick auf eine Einheit auf dem Feld und danach auf die Reserve nimmt sie herunter. Auftrag 32 ergänzt das Ziehen.
- Vor dem Wurf von Partie 1 steht in Truppendetails unter der gewählten Einheit "Kader umbauen" mit den acht römischen Einheiten nach Klasse, wie bisher beim Tausch. Danach entfällt der Bereich.
- Der gegnerische Kader steht als kleine Bilderleiste mit Stufen in Armeen & Erfahrung. Einheiten auf dem Feld sind dort hervorgehoben, sobald du sie sehen darfst.

## Tests
1. Jeder Kader hat 12 gültige Einheiten der richtigen Fraktion, Rom mindestens 1 und höchstens 5 je Klasse.
2. Aufstellen aus der Reserve, Tausch mit einer Einheit auf dem Feld, Herunternehmen, neunte Einheit abgelehnt, Wurf mit 7 Einheiten abgelehnt.
3. Eine Einheit, die aussetzt, behält EP und Stufe und kommt in der nächsten Partie mit vollen LP zurück.
4. In Partie 2 ist der Kaderumbau gesperrt.
5. Zwei Veteranen derselben Klasse belegen die ersten beiden Plätze dieser Klasse.
6. Speichern und Laden mitten in der Aufstellung erhält Reserve und Feld.
7. Stellt Rom zuerst auf, enthält der gespeicherte Stand keine Angabe, welche 8 der Gegner gewählt hat.

## Fertig, wenn
- die Tests bestehen und im Code kein Einheitentausch mehr vorkommt,
- README.md, docs/GAME_DESIGN.md und der Hilfetext den Kader erklären.
