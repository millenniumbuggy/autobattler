# Auftrag 29: Kampfwerte, Flanken und sichtbare Boni

Voraussetzung: Auftrag 28. Betroffen sind src/data.js, src/units.js, src/abilities.js, src/engine.js, src/formations.js, src/renderer.js, src/app.js, index.html, styles.css, Tests und Dokumentation.

## Warum
Reiter sollen Fußtruppen überrennen, solange diese keine Speere haben. Angriffe in die Flanke sollen sich lohnen. Und du sollst jederzeit sehen, woher ein Schaden kommt.

## Klassen
CLASS_ADVANTAGE und CLASS_ADVANTAGE_DAMAGE entfallen. Stattdessen gilt, jeweils mit der wirksamen Klasse:
- Reiter gegen Fußtruppen: +2, wenn der Angreifer Kavallerie ist, das Ziel keine Kavallerie und das Ziel keinen Speerwall hat.
- Speerwall (brace): +2 gegen Kavallerie. Der Speerwall des Ziels hebt außerdem den Reiterbonus, den Ansturm und den Reiterkeil des Angreifers auf.
- Leichte gegen Schwere: +1.
- Lockere Ordnung: Leichte erleiden aus Abstand 2 oder mehr 1 Schaden weniger.
- Fernkämpfer haben keinen Klassenvorteil mehr. Ihr Vorteil sind Reichweite und dichte Ziele.

## Flanke und Rücken
Nur für Angriffe aus Abstand 1. Entscheidend ist, wohin das Ziel nach der Bewegungsphase blickt:
- Angreifer steht links oder rechts vom Ziel: +2.
- Angreifer steht hinter dem Ziel: +3.
Danach dreht sich das Ziel zu dem Gegner, den es selbst angegriffen hat. Ein einzelner Angreifer bekommt den Bonus darum meist nur in der ersten Runde.
Die Boni der Schlachtreihe, des Reiterkeils und der gedeckten Schützen bleiben wie in Auftrag 21. Frontal heißt dort weiterhin: genau auf dem Feld vor dem Angreifer, vor aus Sicht seiner Seite.

## Neue Werte
Nur diese Werte ändern sich. Reichweite, Bewegung, Fähigkeiten und Großschilde bleiben, wo nichts steht.

| Einheit | LP | Schaden |
| rome_javelin | 7 | 2 |
| rome_antesignani | 8 | 3 |
| rome_cretan_archer | 4 | 2 |
| rome_gallic_rider | 7 | 3 |
| rome_german_rider | 7 | 3 |
| gaul_javelin | 6 | 2 |
| gaul_warrior | 10 | 3 |
| gaul_nervian | 11 | 3 |
| gaul_archer | 5 | 2 |
| gaul_noble_rider | 8 | 3 |
| german_runner | 8 | 3 |
| german_spearman | 12 | 3 |
| german_thrower | 8 | 3 |
| german_rider | 11 | 3 |
| briton_warrior | 7 | 3 |
| briton_noble | 10 | 3 |
| briton_slinger | 5 | 2 |
| briton_chariot | 6 | 3 |
| pompey_thracian | 7 | 2 |
| pompey_legionary | 10 | 3 |
| numidia_runner | 7 | 3 |
| numidia_legionary | 10 | 3 |
| numidia_rider | 4 | 2 |
| numidia_elephant | 11 | 3 |
| pontus_scythed_chariot | 5 | 5 |
| parthia_horse_archer | 4 | 1 |
| parthia_cataphract | 10 | 3 |

parthia_horse_archer hat außerdem Reichweite 3 statt 2.

## Eine einzige Schadensrechnung
explainDamage(attacker, target, context) liefert eine Liste { key, label, value }. Der erste Eintrag ist der Grundschaden, danach folgt jeder Zu- oder Abschlag, der nicht 0 ist. computeDamage ist die Summe, mindestens 1. Es gibt keine zweite Stelle, an der Schaden gerechnet wird. Rundumschlag und Sichelräder nutzen sie wie bisher, der Rundumschlag nur mit Grundschaden und Stufe.
Labels: Grundschaden, Stufe, Reiter gegen Fußtruppen, Speere gegen Reiter, Leichte gegen Schwere, Lockere Ordnung, Angriff in die Flanke, Angriff in den Rücken, Eigene Schlachtreihe, Ziel in Schlachtreihe, Dichtes Ziel ohne Großschild, Reiterkeil, Gedeckte Schützen und die Namen der Fähigkeiten.

## Anzeige
- Einheiten in einer Schlachtreihe tragen zwei kleine Marken an ihrer Vorderkante unter dem Klassenquadrat: ein gelbes Schwert mit +1 oder +2 und ein blaues Schild mit 1 oder 2. Zeichne beide Symbole selbst als einfache Pixel, nicht als Schriftzeichen. Reiterkeil zeigt nur das Schwert, gedeckte Schützen nur das Schild.
- Eine kleine helle Kerbe am Zellrand zeigt, wohin eine Einheit blickt, sobald sie nicht nach vorn blickt.
- Truppendetails bekommen den Abschnitt "So rechnet sich der Angriff". Ist eine Einheit gewählt und liegt der Mauszeiger auf einem Gegner, zeigt er die Rechnung für diesen Angriff von der jetzigen Position aus, mit Summe. Auch außerhalb der Reichweite, dann mit dem Zusatz "außer Reichweite". Auf Touch-Geräten genügt es, danach den Gegner anzutippen.
- Während der Aufstellung zeigt derselbe Bereich "Formationen deiner Armee": jede Schlachtreihe, jeder Reiterkeil und jede gedeckte Einheit in einer Zeile mit ihrem Bonus.
- Schadenszahlen im Kampf nennen den größten Zuschlag, zum Beispiel "−5 Flanke". Gibt es keinen Zuschlag, steht nur die Zahl da.
- Der Kampfbericht nennt bei jedem Verlust die Einheit, die ihn verursacht hat, und die Rechnung.
- Der Hilfetext erklärt in höchstens acht kurzen Zeilen: Reiter, Speere, Leichte, Flanke, Schlachtreihe, Reiterkeil, gedeckte Schützen, Fernangriffe auf dichte Reihen.

## Tests: Schaden eines Angriffs
Alle Stufe 1. "gezogen" heißt movedThisRound = true, "hat angegriffen" heißt hasAttacked = true. Wo nichts steht, blickt das Ziel nach vorn.
| Angreifer | Ziel | Schaden |
| rome_gallic_rider (5,3), gezogen | gaul_warrior (4,3) | 6 |
| rome_gallic_rider (5,3) | gaul_warrior (4,3) | 5 |
| rome_gallic_rider (5,3), gezogen | german_spearman (4,3) | 3 |
| german_spearman (4,3) | rome_gallic_rider (5,3) | 5 |
| gaul_warrior (4,3) | rome_gallic_rider (5,3) | 3 |
| rome_gallic_rider (5,3) | gaul_noble_rider (4,3) | 3 |
| rome_legionary (5,3), hat angegriffen | gaul_warrior (4,3) | 3 |
| rome_legionary (4,2), hat angegriffen | gaul_warrior (4,3) | 5 |
| rome_legionary (3,3), hat angegriffen | gaul_warrior (4,3) | 6 |
| rome_legionary (4,2), hat angegriffen | gaul_warrior (4,3), blickt nach rechts | 3 |
| rome_legionary (5,3) mit Legionären auf (5,2) und (5,4), hat angegriffen | gaul_warrior (4,3) mit Krieger auf (4,4) | 4 |
| rome_cretan_archer (7,3) | gaul_javelin (4,3) | 1 |
| rome_javelin (6,3) | gaul_warrior (4,3) | 2 |
| rome_javelin (6,3) | gaul_nervian (4,3) | 3 |
| rome_german_rider (5,3) neben rome_german_rider (5,4), gezogen | gaul_archer (4,3) | 6 |

Kampfrunden mit den Zusatzeinheiten aus Auftrag 28:
1. rome_fourth_line (5,3), (5,4), gaul_warrior (4,3): Danach 9 LP, 11 LP auf (4,4), der Krieger 1 LP.
2. rome_fourth_line (5,3), (5,4) gegen gaul_nervian (4,3), (4,4): Danach überall 8 LP.
3. rome_gallic_rider (5,3), german_spearman (4,3): Danach 2 LP und 9 LP.
4. rome_gallic_rider (7,3), gaul_warrior (4,3): Danach (6,3) mit 4 LP und (5,3) mit 4 LP.
5. Für 1.000 zufällige Angriffe ist computeDamage gleich der Summe aus explainDamage, mindestens 1.

## Fertig, wenn
- die Tests bestehen,
- README.md und docs/GAME_DESIGN.md alle Zuschläge in einer einzigen Tabelle zeigen.
