# Auftrag: Fraktion Pontier mit Pharnakes II.

Voraussetzung: Die Aufträge 01 bis 06 sind umgesetzt.

## Spielgefühl
Alles auf den ersten Schlag: Zwei Sichelwagen rasen voraus und reißen Lücken, dahinter rückt eine zähe Phalanx nach. Wer die Wagen mit Fernkämpfern stoppt oder ihnen eine einzelne Einheit entgegenstellt, hat die Partie halb gewonnen.

## Fraktion pontus (src/factions.js, nach pompeians in FACTION_ORDER)
name "Pontier", adjective "pontische", land "Pontos", commander "Pharnakes II.", years "47 v. Chr.", theatre "Zela", difficulty 2. Palette P #7d3f86, M #d0b45c, W #c9956a, B #5a3b2a.
intro: "Pharnakes greift an, während deine Männer noch schanzen. Vor seiner Linie rollen Sichelwagen."
hint: "Sichelwagen treffen auch die Nachbarn ihres Ziels. Stelle deine Einheiten mit Lücken auf."

## Einheiten (LP, Schaden, Reichweite, Bewegung)
| key | Name | Kurzname | Klasse | Werte | ability | Höchstzahl |
| pontus_javelin | Pontische Speerwerfer | Speere | light | 7, 2, 2, 1 | skirmish | 3 |
| pontus_phalanx | Pontische Phalanx | Phalanx | heavy | 11, 3, 1, 1 | brace | 4 |
| pontus_archer | Bosporanische Bogenschützen | Bogen | archer | 6, 2, 3, 1 | keine | 3 |
| pontus_scythed_chariot | Sichelwagen | Sichelwagen | cavalry | 6, 5, 1, 2 | scythe | 2 |

## Startaufstellung (unit: row,col)
pontus_archer: 0,5 und 0,6. pontus_scythed_chariot: 2,3 und 2,8. pontus_phalanx: 1,4 und 1,5 und 1,6. pontus_javelin: 2,5.

## Optik
- Speerwerfer: phrygische Mütze, zwei Speere.
- Phalanx: Rundschild aus Bronze in Farbe M, sehr langer Speer bis zum oberen Rand.
- Bogenschützen: Reflexbogen, Hose, spitze Mütze.
- Sichelwagen: zwei Pferde, Wagenkasten, deutlich sichtbare Klingen in Farbe M an der Achse.
Zeige beim Angriff eines Sichelwagens einen Pfeil zu jedem Getroffenen und danach kurz Trümmer auf seinem Feld.

## Tests
1. Einheiten, Höchstzahlen und Startaufstellung entsprechen genau diesem Auftrag.
2. Ein Sichelwagen ist nach seinem ersten Angriff vernichtet.
3. Zwei Gegner mit einem freien Feld dazwischen werden nicht beide getroffen.
4. Sterben die letzten Gegner nur durch ihre eigenen Sichelräder, gewinnt Rom durch Vernichtung.
