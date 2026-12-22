# Auftrag: Fraktion Germanen mit Ariovist

Voraussetzung: Die Aufträge 01 bis 06 sind umgesetzt.

## Spielgefühl
Bei den Germanen arbeiten Reiter und Fußkämpfer als Paar. Der Läufer neben dem Reiter ist schneller und stärker. Nach dem ersten Angriff steigen die Reiter ab und werden zu einer zähen Linie. Der Spieler lernt: Flügel früh binden und Paare trennen.

## Fraktion germans (src/factions.js, zweiter Platz in FACTION_ORDER)
name "Germanen", adjective "germanische", land "Germanien", commander "Ariovist", years "58 v. Chr.", theatre "Elsass", difficulty 2. Palette P #8a6a44, M #b9b3a6, W #e0b088, B #4e3b2a.
intro: "Ariovist hat seine Wagen um die Schlachtreihe gestellt. Flucht ist nicht vorgesehen."
hint: "Neben den Reitern laufen schnelle Fußkämpfer. Fernkämpfer treffen sie besonders hart."

## Einheiten (LP, Schaden, Reichweite, Bewegung)
| key | Name | Kurzname | Klasse | Werte | ability | Höchstzahl |
| german_runner | Begleitläufer | Läufer | light | 7, 2, 1, 1 | escort | 3 |
| german_spearman | Suebische Speerträger | Speerträger | heavy | 11, 3, 1, 1 | brace | 3 |
| german_thrower | Framenwerfer | Framen | archer | 7, 3, 2, 1 | keine | 3 |
| german_rider | Suebische Reiter | Reiter | cavalry | 10, 3, 1, 2 | dismount | 3 |

## Startaufstellung (unit: row,col)
german_thrower: 1,5 und 1,6. german_rider: 2,2 und 2,9. german_spearman: 2,5 und 2,6. german_runner: 2,3 und 2,8.

## Optik
- Begleitläufer: barfuß, im Sprint, kurzer Speer, offenes Haar.
- Speerträger: langer Speer waagerecht, bemalter Rundschild, Haarknoten.
- Framenwerfer: kurzer Speer im Wurf, Fellumhang.
- Reiter: kein Sattel, kein Helm, kleines Pferd, Speer.
Zu Fuß nutzt der Reiter weiterhin sein Sprite, aber mit dem Label "ZU FUSS".

## Tests
1. Einheiten, Höchstzahlen und Startaufstellung entsprechen genau diesem Auftrag.
2. In der Startaufstellung erhalten beide Läufer in Runde 1 den Bonus von escort.
3. Ist der Reiter neben einem Läufer abgesessen, bekommt der Läufer weiterhin den Bonus.
