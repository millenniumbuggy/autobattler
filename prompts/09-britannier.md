# Auftrag: Fraktion Britannier mit Cassivellaunus

Voraussetzung: Die Aufträge 01 bis 06 sind umgesetzt.

## Spielgefühl
Vier Streitwagen prägen die Partie. Sie sind schnell, werfen aus Abstand 2 und kämpfen danach zu Fuß weiter. Zuerst ist schwere Infanterie die richtige Antwort, nach dem Absitzen leichte. Der Spieler braucht beides an den Flügeln.

## Fraktion britons (src/factions.js, nach germans in FACTION_ORDER)
name "Britannier", adjective "britannische", land "Britannien", commander "Cassivellaunus", years "54 v. Chr.", theatre "An der Themse", difficulty 3. Palette P #3f74a8, M #c3ccd2, W #e3bd98, B #6d4a2f.
intro: "Cassivellaunus hat den Großteil seines Heeres entlassen. Geblieben sind seine Streitwagen."
hint: "Die Wagen kämpfen nach dem ersten Angriff zu Fuß weiter. Dann hilft leichte Infanterie."

## Einheiten (LP, Schaden, Reichweite, Bewegung)
| key | Name | Kurzname | Klasse | Werte | ability | Höchstzahl |
| briton_warrior | Waidkrieger | Waidkrieger | light | 6, 2, 1, 1 | cover | 3 |
| briton_noble | Adelsgefolge | Gefolge | heavy | 9, 3, 1, 1 | keine | 3 |
| briton_slinger | Hügelfort-Schleuderer | Schleuderer | archer | 4, 2, 3, 1 | keine | 3 |
| briton_chariot | Streitwagen | Streitwagen | cavalry | 7, 3, 2, 2 | dismount | 4 |

Bei den Waidkriegern heißt die Fähigkeit in der Oberfläche "Lockere Ordnung" (Feld abilityName). Die Regel bleibt cover.

## Startaufstellung (unit: row,col)
briton_slinger: 0,6. briton_chariot: 2,1 und 2,3 und 2,8 und 2,10. briton_noble: 1,5. briton_warrior: 2,5 und 2,6.

## Optik
- Waidkrieger: blaue Körperbemalung in Farbe P auf Haut W, nackter Oberkörper, Stachelhaar.
- Adelsgefolge: Helm, Langschild, Umhang.
- Schleuderer: Schleuder im Schwung, Steinbeutel.
- Streitwagen: zwei Ponys, leichter Korb, ein großes Rad, Lenker und Krieger mit Speer. Er darf die volle Breite von 16 Zeichen nutzen.
Nach dem Absitzen zeigt der Streitwagen ein zweites Sprite: den Krieger zu Fuß. Lege es unter briton_chariot_dismounted ab.

## Tests
1. Einheiten, Höchstzahlen und Startaufstellung entsprechen genau diesem Auftrag.
2. Ein Streitwagen greift aus Abstand 2 an und behält nach dem Absitzen Reichweite 2.
3. Vor dem Absitzen macht schwere Infanterie +1 Schaden gegen ihn, danach leichte Infanterie.
4. Nach dem Absitzen verwendet der Renderer das zweite Sprite.
