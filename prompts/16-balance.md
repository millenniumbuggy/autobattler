# Auftrag: Skript zur Balance-Messung

Voraussetzung: Alle Fraktionen und beide Teile des Computergegners sind umgesetzt.

Lege scripts/balance.mjs an und ergänze in package.json das Skript "balance". Es spielt ganze Serien mit der echten Engine und der echten KI aus src/ und gibt eine Tabelle aus. Ändere dabei nichts an Spielregeln oder Werten.

## Simulierter Spieler
- Pro Partie prüft er k Aufstellungen: die eigene letzte, die Standardaufstellung und sonst zufällige auf freien Feldern in Reihe 9 bis 11.
- In Partie 1 besetzt jede Variante außer der ersten die Plätze zufällig mit den beiden Einheiten der Klasse. Ab Partie 2 enthält jede Variante außer der ersten mit Wahrscheinlichkeit 1/3 einen Tausch.
- Jede Variante wird in 6 Probekämpfen mit gedachten Würfeln getestet. Sieht der Spieler die gegnerische Aufstellung, testet er gegen sie, sonst gegen die letzten bis zu drei gegnerischen Aufstellungen. Die beste Variante wird gespielt.
- Gewinnt er die Initiative, prüft er je Bonuszug 4 zufällige erlaubte Verschiebungen mit simulateBattle und nimmt die beste, wenn sie hilft.
- Der Zufall im Skript kommt aus einem eigenen Generator mit festem Startwert.
- Aufruf: npm run balance -- --series 40 --k 6 --level normal. Das sind auch die Standardwerte. Mit --faction lässt sich eine Fraktion einzeln messen.

## Ausgabe
Je Fraktion: gewonnene Serien in Prozent, mittlere Siege und Niederlagen pro Serie, Siegquote in Partie 1 bis 3 und in Partie 8 bis 10, mittlere Endstufen beider Seiten, Zahl der Tausche.

## Richtwerte: mittlere Siege Roms in 10 Partien bei k = 6
| Fraktion | Leicht | Normal | Schwer |
| Gallier | 7,4 | 6,1 | 3,5 |
| Germanen | 7,3 | 5,5 | 3,0 |
| Britannier | 6,8 | 5,1 | 2,7 |
| Pompeianer | 5,9 | 5,4 | 2,8 |
| Pontier | 7,6 | 6,1 | 3,6 |
| Numider | 5,8 | 4,4 | 2,6 |
| Parther | 4,4 | 3,7 | 2,0 |

Markiere Werte, die um mehr als 1,0 Siege abweichen. Die Richtwerte stammen aus einem Prototyp. Sie sind ein Ziel für das Spielgefühl, kein Testkriterium.

## Bericht
Führe das Skript für alle drei Grade aus und zeige die echte Ausgabe. Nenne für jede markierte Fraktion eine vermutete Ursache. Prüfe zuerst, ob eine Regel oder ein Wert falsch umgesetzt ist. Schlage danach Änderungen in dieser Reihenfolge vor: Startaufstellung und Höchstzahlen, dann Werte einzelner Einheiten. Setze Vorschläge nicht ohne Auftrag um.
