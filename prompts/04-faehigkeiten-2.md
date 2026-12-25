# Auftrag: Fähigkeiten Teil 2 (Bewegung und Zustand)

Voraussetzung: Fähigkeiten Teil 1 mit computeDamage, getEffectiveRange und src/abilities.js.

Ergänze fünf Bausteine. Weise weiterhin keiner Einheit in UNITS eine Fähigkeit zu.

## skirmish, "Plänkeln"
Steht zu Beginn eines Teilschritts ein Gegner auf Abstand 1, zieht die Einheit ein Feld nach hinten, links oder rechts. Sie nimmt das freie Feld mit dem größten Abstand zum nächsten Gegner. Bei Gleichstand gilt hinten vor links vor rechts. Ist kein freies Feld mit Abstand 2 oder mehr da, bleibt sie stehen. Ohne Gegner auf Abstand 1 gelten die normalen Bewegungsregeln. Danach greift sie normal an.

## escort, "Begleitläufer"
Prüfe einmal zu Beginn jeder Runde: Steht auf einem der 8 Nachbarfelder eine eigene lebende Einheit mit type cavalry? Abgesessene Reiter zählen weiter mit. Dann hat die Einheit in dieser Runde +1 Bewegung und +1 Schaden, auch wenn die Reiter danach wegziehen.

## dismount, "Absitzen"
Nach ihrem ersten Angriff sitzt die Einheit für den Rest der Schlacht ab:
- Sie zählt überall als schwere Infanterie: beim Klassenvorteil in beide Richtungen und bei der Wahl des Bewegungsziels.
- Ihre Bewegung ist 1. Ihre Reichweite bleibt gleich.
- Sie erleidet 1 Schaden weniger, mindestens 1.
Der Wechsel wirkt erst nach der Angriffsphase, in der sie zum ersten Mal angreift. Lege dafür getEffectiveClass(unit) an. unit.type bleibt unverändert, weil Roster und Oberfläche es brauchen.

## scythe, "Sichelräder"
Der erste Angriff trifft das Ziel und zusätzlich alle Gegner auf den orthogonalen Nachbarfeldern des Ziels. Berechne den Schaden für jeden Getroffenen einzeln. Nach der Angriffsphase ist die Einheit zerstört. Gegner, die sie in dieser Runde getroffen haben, bekommen dafür die üblichen EP. Hat sie niemand getroffen, gibt es keine EP.

## rampage, "Durchgehen"
Liegen die LP vor der Angriffsphase bei der Hälfte des Maximums oder darunter, wählt die Einheit kein Ziel mehr. Sie trifft stattdessen alle Einheiten auf ihren orthogonalen Nachbarfeldern, auch eigene. Es gilt nur Grundschaden plus Stufenbonus, ohne weitere Boni oder Abzüge. Für vernichtete eigene Einheiten gibt es keine EP.

## Schaden
Ergänze computeDamage: escort +1 beim Angreifer nach Schritt 6, abgesessenes Ziel -1 nach cover. Das Minimum von 1 bleibt der letzte Schritt.

## Events und Anzeige
- Jeder einzelne Treffer erzeugt ein eigenes attack-Event im bestehenden Format.
- Abgesessene Einheiten zeigen auf dem Feld das Label "ZU FUSS", durchgehende Einheiten "PANIK".
- Der Kampfbericht meldet Absitzen, Zerstörung durch Sichelräder und Durchgehen je einmal.

## Tests (Stufe 1; Werte ohne Angabe sind Klassenwerte)
1. Rom leicht mit Reichweite 2 und skirmish auf (6,3), Gegner schwer (5,3): Nach Runde 1 steht Rom auf (7,3) mit 6 LP, der Gegner hat 7 LP.
2. Gegner leicht mit escort (2,3) neben Gegner-Kavallerie (2,2), Rom schwer (11,3): Nach Runde 1 steht die leichte Einheit auf (4,3).
3. Gegner-Kavallerie mit dismount (3,3) neben Rom schwer (4,3): Nach Runde 1 hat sie 4 LP und zählt als schwer. Nach Runde 2 hat sie 2 LP.
4. Gegner-Kavallerie mit scythe, 6 LP und 5 Schaden auf (3,3), Rom schwer (4,3), Rom-Fernkämpfer (5,3): Nach Runde 1 hat die schwere Einheit 5 LP, der Fernkämpfer ist vernichtet und der Wagen zerstört.
5. Gegner-Kavallerie mit rampage, 14 maximalen LP, 7 aktuellen LP und 4 Schaden auf (3,3), Rom schwer (4,3), Gegner-Fernkämpfer (2,3): Nach Runde 1 hat Rom 4 LP, der Fernkämpfer 1 LP.
6. Eine simulierte Serie, in der alle elf Fähigkeiten vorkommen, läuft ohne Fehler und ohne doppelt belegte Felder durch.
