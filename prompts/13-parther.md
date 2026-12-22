# Auftrag: Fraktion Parther mit Orodes II.

Voraussetzung: Die Aufträge 01 bis 06 sind umgesetzt.

## Spielgefühl
Die Parther sind der schwerste Gegner und reine Fiktion: Was wäre, wenn Caesar die Iden des März überlebt hätte und gegen sie gezogen wäre? Die Armee besteht nur aus zwei Einheiten. Berittene Bogenschützen reiten heran, schießen und weichen aus. Kataphrakten warten auf eine Lücke. Der Spieler muss die Schützen einholen, ohne den Panzerreitern die Flanke zu öffnen.

## Fraktion parthians (src/factions.js, letzter Platz in FACTION_ORDER)
name "Parther", adjective "parthische", land "Parthien", commander "Orodes II.", years "44 v. Chr.", theatre "Was wäre wenn", difficulty 5. Palette P #2f8f86, M #d9c27a, W #c99a6c, B #6b4a35.
intro: "Was wäre, wenn die Iden des März anders verlaufen wären? Caesar zieht nach Osten, um Crassus zu rächen."
hint: "Reiter holen die Bogenschützen ein. Speerwall hält die Kataphrakten auf."

## Einheiten (LP, Schaden, Reichweite, Bewegung)
| key | Name | Kurzname | Klasse | Werte | ability | Höchstzahl |
| parthia_horse_archer | Berittene Bogenschützen | Reiterbogen | archer | 3, 1, 2, 2 | skirmish | 4 |
| parthia_cataphract | Kataphrakten | Kataphrakt | cavalry | 10, 3, 1, 2 | charge, bonus 1 | 5 |

Bei den berittenen Bogenschützen heißt die Fähigkeit in der Oberfläche "Parthischer Schuss" (Feld abilityName). Die Regel bleibt skirmish.

## Startaufstellung (unit: row,col)
parthia_horse_archer: 2,1 und 2,4 und 2,7 und 2,10. parthia_cataphract: 1,6 und 1,3 und 1,5 und 1,8.

Die Fraktion hat bewusst keine leichte und keine schwere Infanterie.

## Optik
- Berittene Bogenschützen: Pferd im Galopp, Oberkörper nach hinten gedreht, Reflexbogen gespannt.
- Kataphrakten: Reiter und Pferd vollständig in Farbe M gepanzert, sehr lange Lanze waagerecht.

## Tests
1. Einheiten, Höchstzahlen und Startaufstellung entsprechen genau diesem Auftrag.
2. Steht ein Gegner neben einem berittenen Bogenschützen und ist hinter ihm frei, weicht er aus und schießt in derselben Runde.
3. Eine vollständige Serie gegen die Parther läuft fehlerfrei durch.
