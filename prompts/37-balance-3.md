# Auftrag 37: Balance der dritten Runde messen

Voraussetzung: Die Aufträge 27 bis 36 sind umgesetzt. Betroffen sind scripts/balance.mjs, tests/balance.test.js und docs/BALANCE_REPORT.md. Spielregeln und Werte änderst du nicht.

## Simulierter Spieler
Er soll einem Menschen ähneln, der die Regeln kennt, aber nicht jeden Zug durchrechnet.
- Kader: immer der Startkader, mit Veteranen wie bisher (--veterans). Er baut nichts um.
- Aufstellung: seine letzte Aufstellung und k = 3 Zufallskandidaten nach Auftrag 31, alle Ordnungen mit Gewicht 1. Er nimmt den mit dem besten Wert aus 0,7 × Durchschnitt + 0,3 × schlechtester Wert. Stellt der Gegner zuerst auf, prüft er gegen dessen Aufstellung. Sonst prüft er gegen die letzten drei Aufstellungen des Gegners, in Partie 1 gegen einen Zufallskandidaten aus dessen Kader.
- Bonusverschiebungen: wie bisher 4 Proben je Schritt, mit der Nachbarregel aus Auftrag 31.
- Karten nach Faustregeln, ohne Probekampf: Er bewertet jede erlaubte Verbindung aus Karte und Einheit, spielt die mit den meisten Punkten und wiederholt das, bis drei Karten liegen oder keine mehr über 0,5 Punkte hat. Bei Gleichstand zählt die Einheit, die im Kader früher steht.

d ist der Abstand der Einheit zum nächsten Gegner. Lücke ist der kleinste Spaltenabstand zu einem Gegner, der weiter vorn steht.
| Karte | Nur wenn | Punkte |
| Schwenken | die Lücke mindestens so groß wie die Reichweite ist und nach 3 Feldern kleiner wäre | 1,2 × Verkleinerung der Lücke |
| Halten | die Einheit einen Speerwall hat und ein Reiter in Abstand 5 oder weniger steht | 1 |
| Eilmarsch | die Einheit ein Reiter ist und ein Fernkämpfer in Abstand 9 oder weniger steht | 1 |
| Zurückfallen | die Einheit ein Fernkämpfer ist und d = 1 | 2 |
| Sturmangriff | die Reichweite 1 und d höchstens 7 ist | 2, für Reiter 3, bei d über 4 jeweils 0,5 weniger |
| Ansporn | d höchstens 8 ist | 1,1 × Zahl der gestärkten Einheiten, deren nächster Gegner höchstens 8 entfernt ist |
| Schilde hoch | d höchstens 7 ist | 1,5 + 0,05 × (8 - d), für Schwere 1 mehr |
| Versorgen | erlaubt | 0,8 × geheilte LP |

Neue Option --player: "thumb" ist dieser Spieler und die Voreinstellung. "search" stellt mit k = 6 auf und wählt Karten mit planAiOrders, cardSamples = 12, höchstens 3 Karten. Er zeigt, was mit gutem Vorausdenken möglich ist.

## Richtwerte: mittlere Siege Roms in 10 Partien
| Fraktion | Leicht, Veteranen 0:0 | Normal, 0:0 | Normal, 2:2 | Schwer, 0:1 |
| Gallier | 6,6 | 5,1 | 4,6 | 4,1 |
| Germanen | 6,4 | 5,4 | 4,4 | 3,0 |
| Britannier | 5,7 | 4,7 | 3,8 | 3,0 |
| Pompeianer | 5,9 | 4,0 | 4,2 | 2,4 |
| Pontier | 6,3 | 4,1 | 4,4 | 3,2 |
| Numider | 5,0 | 4,2 | 3,4 | 2,4 |
| Parther | 5,3 | 3,7 | 3,7 | 2,5 |

Die Zahlen hinter dem Grad nennen die Veteranen von Rom und vom Gegner. Ersetze TARGET_WINS durch diese Werte und markiere Abweichungen über 1,2 Siege. Sie gelten für den Spieler "thumb", stammen aus Messungen mit 24 bis 40 Serien an einem Prototyp und schwanken selbst um etwa einen halben Sieg. Der Spieler "search" kam dort auf Normal ohne Veteranen im Mittel auf 7,8 Siege. Sie sind ein Ziel für das Spielgefühl, kein Testkriterium.

Weitere Ziele, gemittelt über alle Fraktionen auf Normal:
- Eine Partie dauert 12 bis 15 Runden.
- Der erste Schaden fällt in Runde 4 bis 6.
- Höchstens 1 von 10 Partien endet durch das Rundenlimit.

## Messung
1. npm run balance -- --series 30 --level normal
2. npm run balance -- --series 30 --level easy
3. npm run balance -- --series 20 --level hard --enemy-veterans 1
4. npm run balance -- --series 20 --level normal --veterans 2 --enemy-veterans 2
5. npm run balance -- --series 10 --level normal --player search
Dauert ein Lauf für deine Umgebung zu lange, miss die Fraktionen einzeln oder nimm weniger Serien und nenne die Zahl im Bericht.

## Bericht
Schreibe docs/BALANCE_REPORT.md neu: echte Ausgabe, Abweichungen, vermutete Ursachen. Prüfe bei jeder Markierung zuerst, ob eine Regel falsch umgesetzt ist. Ergänze diese Auswertungen:
- Wie oft wählt jede Seite welche Schlachtordnung, und wie oft gewinnt sie damit?
- Wie oft kommt jede der acht römischen Einheiten je Partie aufs Feld? Eine Einheit unter 0,2 oder eine Klasse über 5 je Partie ist ein Hinweis auf schiefe Werte.
- Wie oft wird jede Karte gespielt, gemessen daran, wie oft sie auf der Hand war?
- Siege Roms je Geländeart.
- Anteil der Partien, die durch Vernichtung, Flucht und Rundenlimit enden.
- Die gemessenen Zeiten für Probekampf, Aufstellung und Befehlspause.
Schlage Änderungen vor, setze sie aber nicht ohne Auftrag um.

## Fertig, wenn
- npm test und npm run check bestehen,
- der Bericht die echte Ausgabe aller fünf Messungen enthält,
- prompts/FORTSCHRITT.md die Aufträge 27 bis 37 als erledigt oder offen führt.
