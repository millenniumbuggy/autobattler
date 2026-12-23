# Auftrag 31: Schlachtordnungen

Voraussetzung: Auftrag 30. Neues Modul src/orders-of-battle.js, dazu Änderungen in src/ai.js, src/data.js, src/engine.js, src/app.js, scripts/balance.mjs, Tests und Dokumentation.

## Warum
Der Gegner verteilt seine Einheiten heute auf fast die ganze Feldbreite in mehreren losen Gruppen. Das wirkt wahllos. Künftig stellt er immer eine zusammenhängende Schlachtordnung auf. Du kannst dieselben Ordnungen mit einem Klick wählen.

## Die acht Ordnungen
Jede Zeile ist eine Reihe, die erste ist die vorderste. S = schwer, L = leicht, F = Fernkämpfer, R = Reiter, Punkt = frei. Jede Ordnung hat genau acht Plätze.
| Schlüssel | Name | Reihen |
| line | Schlachtlinie | RSSSSR / ..FF.. |
| double | Zwei Treffen | SSSS / RFFR |
| wedge | Keil | .SS. / RSSR / .FF. |
| oblique | Schiefe Ordnung | RSS... / .FFSS. / .....R |
| wing | Starker Flügel | SSSRR / FF.R. |
| screen | Plänklerschirm | .L.L. / RSSSR / ..F.. |
| pincer | Zangen | RRSSRR / ..FF.. |
| block | Block | SSS / LFL / RF. |

## Plätze besetzen
Wunschreihenfolge je Platz: S: schwer, leicht, Reiter, Fern. L: leicht, schwer, Reiter, Fern. F: Fern, leicht, schwer, Reiter. R: Reiter, leicht, schwer, Fern.
fillOrder(order, units, noise) geht die Plätze der Reihe nach durch, zeilenweise von links nach rechts, und nimmt für jeden Platz die noch freie Einheit mit dem kleinsten Wert aus Rang der Klasse in der Wunschreihenfolge (0 bis 3) plus noise(). Bei Gleichstand zählt die Reihenfolge im Kader.

## Lage
Eine Aufstellung besteht aus Ordnung, Spiegelung, Verschiebung, vorderster Tiefe und der Besetzung.
- Spiegelung kehrt jede Reihe um, die Besetzung wandert mit.
- Verschiebung: erste Spalte von 0 bis 10 - Breite.
- Tiefe 2 ist die vorderste Reihe der Aufstellungszone, Tiefe 0 die Grundlinie. Die erste Reihe der Ordnung steht auf der gewählten Tiefe, jede weitere eine Tiefe dahinter. Erlaubt ist jede Tiefe, bei der alle Reihen in die Zone passen. Gegner: row = Tiefe. Rom: row = 15 - Tiefe.

## Für dich
- commandTable zeigt während der Aufstellung neben der Reserve acht Knöpfe mit den Namen und einer kleinen Skizze aus farbigen Punkten.
- Ein Klick stellt deine aktuellen acht Einheiten in dieser Ordnung auf, ohne Zufall, mittig (Verschiebung abgerundet) und so weit vorn wie möglich. Stehen weniger als acht auf dem Feld, füllt die Ordnung aus dem ganzen Kader auf.
- Ein zweiter Klick auf dieselbe Ordnung spiegelt sie.
- Danach kannst du jede Einheit frei verschieben. "Standardaufstellung" und getStandardFormation entfallen, die Schlachtlinie ersetzt sie.
- Vor Partie 1 stehen je Klasse die ersten zwei Einheiten des Kaders in der Schlachtlinie.

## Für den Computer
Ersetze zufällige Aufstellungen, patternAssignments, Einzelverschiebungen und Truppentausch in der Suche durch dieses Verfahren. Aller Zufall kommt aus aiRngState.
1. Zufallskandidat: Ordnung nach Gewicht ziehen, Tiefe, Verschiebung und Spiegelung gleichverteilt, Plätze aus allen 12 Einheiten mit noise = Zufall von 0 bis 1,3.
2. Verbesserungsschritt am besten Kandidaten, genau eine Änderung:
   - 30 %: um 1 oder 2 Spalten verschieben, am Rand begrenzt.
   - 10 %: spiegeln.
   - 10 %: andere erlaubte Tiefe.
   - 25 %: zwei Plätze tauschen ihre Einheiten.
   - 25 %: ein Platz bekommt eine zufällige Einheit aus der Reserve.
3. Der erste Kandidat ist die Aufstellung der letzten Partie, falls es eine gibt.
4. Bewertung wie bisher gegen die bekannten Aufstellungen: 0,7 × Durchschnitt + 0,3 × schlechtester Wert. Es bleiben randomTries und improveTries. In Partie 1 ohne bekannte Aufstellung rechnet er gegen Roms Kader in der Schlachtlinie.
5. Auch auf Leicht stellt er nur zusammenhängende Ordnungen auf.

Gewichte je Fraktion, alle anderen Ordnungen haben 1:
| Gallier | wedge 2, line 2 |
| Germanen | wedge 3 |
| Britannier | pincer 3, screen 2 |
| Pompeianer | wing 3, double 2 |
| Pontier | line 3, block 2 |
| Numider | pincer 3, screen 2 |
| Parther | pincer 3, wing 2 |

## Bonusverschiebungen
- Der Computer verschiebt nur Einheiten, die danach noch eine eigene Einheit auf einem der acht Nachbarfelder haben. Auch keine andere darf dadurch allein stehen.
- bonusSamples: Leicht 0, Normal 8, Schwer 32. Bei 0 verschiebt er nichts. planHeuristicAdjustment entfällt.
- Für dich bleiben die Regeln, wie sie sind.

## Grade
randomTries und improveTries: Leicht 6 und 0, Normal 24 und 72, Schwer 60 und 180. diceTrials bleibt überall 1.

## Tests
1. Jede Ordnung hat acht Plätze. In jeder erlaubten Lage liegen alle Plätze in der eigenen Zone, und alle acht Einheiten hängen über Nachbarfelder (auch schräg) zusammen.
2. fillOrder ohne Zufall mit je zwei Einheiten pro Klasse in der Schlachtlinie: außen vorn die beiden Reiter, innen zuerst die beiden Schweren und dann die beiden Leichten, hinten die beiden Fernkämpfer.
3. 200 Computeraufstellungen je Fraktion und Grad: immer zusammenhängend, genau acht verschiedene Einheiten aus dem Kader.
4. Nach den Bonusverschiebungen des Computers steht keine seiner Einheiten allein.
5. Knopf "Keil" stellt die eigenen acht mittig auf, der zweite Klick spiegelt.
6. Gleicher Startwert, gleiche Aufstellung. Synchron und asynchron stimmen überein.

## Fertig, wenn
- die Tests bestehen,
- README.md und docs/GAME_DESIGN.md die Ordnungen mit Skizzen zeigen.
