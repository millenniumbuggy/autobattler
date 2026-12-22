# Auftrag: Fähigkeiten Teil 1 (Schaden)

Voraussetzung: Kampfregeln v2 und das Datenmodell mit unit.ability sind umgesetzt.

Baue sechs Fähigkeiten als wiederverwendbare Bausteine. Eine Einheit hat höchstens eine. Weise noch keiner Einheit in UNITS eine Fähigkeit zu; das machen die Fraktionsaufträge. Tests setzen ability direkt an der Testeinheit.

## Fähigkeiten
Lege src/abilities.js an. Es exportiert ABILITIES mit name und text für die Oberfläche.

| id | Name | Regel |
| salvo | Wurfsalve | Der erste Angriff der Schlacht hat mindestens Reichweite 2 und macht +bonus Schaden. Danach gilt die normale Reichweite. |
| charge | Ansturm | +bonus Schaden, wenn die Einheit in dieser Runde gezogen ist. |
| cover | Schildwall | Erleidet 1 Schaden weniger durch Angriffe aus Abstand 2 oder mehr. |
| brace | Speerwall | Der Ansturm-Bonus wirkt nicht gegen diese Einheit. Sie macht +1 Schaden gegen Kavallerie. |
| lead | Bleigeschosse | +1 Schaden gegen schwere Infanterie. |
| frenzy | Kampfrausch | +bonus Schaden, wenn die LP bei der Hälfte des Maximums oder darunter liegen. |

## Zustand pro Schlacht
Aktive Einheiten bekommen hasAttacked und movedThisRound. hasAttacked wird nach dem ersten Angriff true. movedThisRound wird zu Beginn jeder Runde false und nach einem Zug true. Beides beginnt in jeder Schlacht mit false.

## Reihenfolge in computeDamage
1. Grundschaden plus Stufenbonus
2. +1 bei Klassenvorteil
3. charge des Angreifers, außer das Ziel hat brace
4. salvo des Angreifers beim ersten Angriff
5. brace des Angreifers gegen Kavallerie
6. lead des Angreifers gegen schwere Infanterie
7. frenzy des Angreifers
8. cover des Ziels bei Abstand 2 oder mehr
9. Mindestens 1 Schaden
Alle Werte kommen aus dem Zustand vor der Angriffsphase. Schaden wird weiterhin gleichzeitig angewendet.

Die Reichweite für Bewegung und Zielwahl kommt aus einer gemeinsamen Funktion getEffectiveRange(unit), damit salvo in beiden Phasen gilt.

## Oberfläche
- Die Truppendetails zeigen Name und Text der Fähigkeit.
- Der gestrichelte Schusspfeil erscheint bei jedem Angriff aus Abstand 2 oder mehr, nicht nur bei der Klasse archer.

## Tests (Stufe 1; Werte ohne Angabe sind Klassenwerte; Felder als Reihe, Spalte)
1. Rom schwer mit salvo bonus 1 auf (5,3), Gegner schwer (3,3): Nach Runde 1 steht der Gegner auf (4,3) mit 6 LP.
2. Dieselbe Einheit macht in Runde 2 nur noch 3 Schaden.
3. Rom-Kavallerie mit charge bonus 1 auf (6,3), Gegner-Kavallerie (3,3): Nach Runde 1 hat der Gegner 4 LP.
4. Rom-Kavallerie mit charge bonus 1 auf (6,3), Gegner schwer mit brace (3,3): Nach Runde 1 hat Rom 3 LP, der Gegner 7 LP.
5. Rom-Fernkämpfer (6,3), Gegner schwer mit cover (3,3): Der Gegner verliert 1 LP.
6. Rom-Fernkämpfer mit lead (6,3), Gegner schwer (3,3): Der Gegner verliert 3 LP.
7. Gegner schwer mit frenzy bonus 2 und 5 von 10 LP neben Rom schwer: Rom verliert 5 LP.
8. Ohne Fähigkeit bleiben alle Ergebnisse wie vor diesem Auftrag.
