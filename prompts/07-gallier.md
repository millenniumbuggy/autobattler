# Auftrag: Fraktion Gallier mit Vercingetorix

Voraussetzung: Die Aufträge 01 bis 06 sind umgesetzt.

## Spielgefühl
Die Gallier sind der Einstieg. Sie haben alle vier Klassen mit klaren Rollen: Speerwerfer nerven, Krieger halten, Bogenschützen schießen, Adelsreiter schlagen zu. Als Verstärkung warten nervische Krieger, die verwundet erst richtig gefährlich werden.

## Fraktion gauls (src/factions.js)
name "Gallier", adjective "gallische", land "Gallien", commander "Vercingetorix", years "52 v. Chr.", theatre "Alesia", difficulty 1. Farbe P bleibt #4f7d4a.
intro: "Vercingetorix hat die Stämme Galliens vereint. Zum ersten Mal steht dir ein ganzes Land gegenüber."
hint: "Achte auf die Adelsreiter neben der Mitte. Schwere Infanterie hält sie auf."

## Einheiten (LP, Schaden, Reichweite, Bewegung)
| key | Name | Kurzname | Klasse | Werte | ability | Höchstzahl |
| gaul_javelin | Gallische Speerwerfer | Speere | light | 5, 2, 2, 1 | skirmish | 3 |
| gaul_warrior | Stammeskrieger | Krieger | heavy | 9, 3, 1, 1 | cover | 3 |
| gaul_nervian | Nervische Krieger | Nervier | heavy | 10, 3, 1, 1 | frenzy, bonus 2 | 3 |
| gaul_archer | Gallische Bogenschützen | Bogen | archer | 4, 2, 3, 1 | keine | 3 |
| gaul_noble_rider | Adelsreiter | Adelsreiter | cavalry | 9, 3, 1, 2 | charge, bonus 1 | 3 |

## Startaufstellung (unit: row,col)
gaul_archer: 0,5 und 0,6. gaul_noble_rider: 1,4 und 1,7. gaul_warrior: 1,5 und 1,6. gaul_javelin: 2,3 und 2,8.

Die Nervier stehen nicht in der Startarmee. Sie kommen später über den Truppentausch des Gegners ins Spiel.

## Optik
- Speerwerfer: freier Oberkörper, Schnurrbart, zwei Wurfspeere.
- Stammeskrieger: langer ovaler Schild, Helm, karierte Hose.
- Nervier: dunkler, breiter Schild, wildes Haar, Langschwert erhoben.
- Bogenschützen: einfacher Bogen, Umhang mit Fibel.
- Adelsreiter: Helm mit Zierde, Lanze, Halsring in Farbe A.

## Tests
1. Einheiten, Höchstzahlen und Startaufstellung entsprechen genau diesem Auftrag.
2. Eine simulierte Serie gegen die Gallier läuft fehlerfrei durch, auch wenn drei Nervier in der Armee stehen.
