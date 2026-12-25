# Auftrag: Fraktion Numider mit Juba I.

Voraussetzung: Die Aufträge 01 bis 06 sind umgesetzt.

## Spielgefühl
Die Numider sind nie dort, wo der Spieler zuschlägt. Leichte Reiter werfen und weichen aus, Elefanten halten die Flügel. Die Elefanten sind Bedrohung und Chance zugleich: Auf halben Lebenspunkten gehen sie durch und treffen auch die eigenen Leute.

## Fraktion numidians (src/factions.js, nach pontus in FACTION_ORDER)
name "Numider", adjective "numidische", land "Numidien", commander "Juba I.", years "46 v. Chr.", theatre "Thapsus", difficulty 4. Palette P #cfa35a, M #b8b8ae, W #8a5a3a, B #6f6a66.
intro: "König Juba kämpft an der Seite deiner letzten Gegner. An beiden Flügeln warten Kriegselefanten."
hint: "Bring die Elefanten schnell auf halbe Lebenspunkte. Dann trampeln sie die eigenen Leute nieder."

## Einheiten (LP, Schaden, Reichweite, Bewegung)
| key | Name | Kurzname | Klasse | Werte | ability | Höchstzahl |
| numidia_runner | Numidische Läufer | Läufer | light | 5, 2, 1, 1 | escort | 3 |
| numidia_legionary | Jubas Legionäre | Legion | heavy | 9, 3, 1, 1 | salvo, bonus 1 | 3 |
| numidia_archer | Numidische Bogenschützen | Bogen | archer | 4, 2, 3, 1 | keine | 3 |
| numidia_rider | Numidische Reiter | Reiter | cavalry | 5, 2, 2, 2 | skirmish | 3 |
| numidia_elephant | Kriegselefant | Elefant | cavalry | 12, 3, 1, 1 | rampage | 2 |

## Startaufstellung (unit: row,col)
numidia_archer: 0,5. numidia_elephant: 2,1 und 2,10. numidia_rider: 1,2 und 1,9. numidia_legionary: 1,5 und 1,6. numidia_runner: 2,3.

## Optik
- Läufer: kurze Tunika, Leopardenfell angedeutet, Wurfspeer, im Sprint.
- Jubas Legionäre: römische Ausrüstung in Sandfarbe, runder Schild.
- Bogenschützen: Stirnband, einfacher Bogen.
- Reiter: kleines Pferd ohne Zaumzeug, zwei Wurfspeere, keine Rüstung.
- Elefant: füllt das ganze Sprite, Körper in Farbe B, Reiter auf dem Rücken, Stoßzähne in Farbe M.
Ein durchgehender Elefant zeigt das Label "PANIK" und wackelt beim Angriff leicht.

## Tests
1. Einheiten, Höchstzahlen und Startaufstellung entsprechen genau diesem Auftrag.
2. Steht ein Gegner direkt neben einem numidischen Reiter und ist hinter ihm frei, weicht der Reiter aus. Danach greift er aus Abstand 2 an, falls ein Ziel in Reichweite ist.
3. Ein Elefant geht genau ab der Hälfte seiner maximalen LP durch, nicht darüber.
4. Vernichtet ein durchgehender Elefant eine eigene Einheit, bekommt niemand dafür EP.
5. Elefanten zählen als Kavallerie für escort und für den Klassenvorteil.
