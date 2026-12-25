# Auftrag: Fraktion Pompeianer mit Pompeius

Voraussetzung: Die Aufträge 01 bis 06 sind umgesetzt.

## Spielgefühl
Das ist der Bürgerkrieg, Römer gegen Römer. Eine solide Mitte aus Legionären bindet den Spieler, während drei Reiter gesammelt eine Flanke überrennen wollen. Genau hier lohnt sich die Kohorte der vierten Linie.

## Fraktion pompeians (src/factions.js, nach britons in FACTION_ORDER)
name "Pompeianer", adjective "pompeianische", land "Pompeius", commander "Gnaeus Pompeius Magnus", years "48 v. Chr.", theatre "Pharsalos", difficulty 3. Palette P #d8d0bd, M #9aa3a8, W #d7a06b, B #5f4630. Die helle Farbe muss sich klar vom Rot Caesars abheben.
intro: "Pompeius war dein Verbündeter. Jetzt setzt er alles auf die Reiterei an deiner rechten Flanke."
hint: "Stelle die vierte Linie gegen die Reiter. Speerwall nimmt ihnen den Ansturm."

## Einheiten (LP, Schaden, Reichweite, Bewegung)
| key | Name | Kurzname | Klasse | Werte | ability | Höchstzahl |
| pompey_thracian | Thrakische Söldner | Thraker | light | 6, 2, 2, 1 | skirmish | 3 |
| pompey_legionary | Pompeianische Legionäre | Legion | heavy | 9, 3, 1, 1 | salvo, bonus 1 | 4 |
| pompey_archer | Östliche Bogenschützen | Bogen | archer | 5, 2, 3, 1 | keine | 3 |
| pompey_rider | Reiter des Labienus | Reiter | cavalry | 7, 3, 1, 2 | charge, bonus 2 | 3 |

## Startaufstellung (unit: row,col)
pompey_archer: 1,10. pompey_rider: 2,9 und 2,10 und 1,9. pompey_legionary: 1,4 und 1,5 und 1,6. pompey_thracian: 2,2.

## Optik
- Thraker: spitze Mütze, sichelförmiger Schild, Wurfspeer.
- Legionäre: wie römische Legionäre, aber heller Schild mit dunklem Zeichen.
- Bogenschützen: spitzer Helm, Reflexbogen, langes Gewand.
- Reiter: Helm mit Busch, Umhang, schwere Lanze.

## Tests
1. Einheiten, Höchstzahlen und Startaufstellung entsprechen genau diesem Auftrag.
2. Der Ansturm eines Reiters macht gegen rome_legionary den vollen Bonus von 2 und gegen rome_fourth_line keinen Bonus.
