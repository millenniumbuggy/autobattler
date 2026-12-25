# Auftrag 25: Balance neu messen

Voraussetzung: Die Aufträge 18 bis 24 sind umgesetzt. Betroffen sind scripts/balance.mjs, tests/balance.test.js und docs/BALANCE_REPORT.md. Spielregeln und Werte änderst du nicht.

## Simulierter Spieler
Passe ihn an die neuen Regeln an:
- In Partie 1 macht jede Variante außer der ersten acht zufällige Änderungen: zufälliger Platz, zufällige römische Einheit. Unerlaubte Änderungen entfallen ersatzlos. Ab Partie 2 bleibt es bei höchstens einer Änderung mit Wahrscheinlichkeit 1/3, jetzt auch über Klassen.
- Aufstellungen: erste Variante wie zuletzt, zweite Variante getStandardFormation für die Armee dieser Variante, danach abwechselnd patternAssignments für Rom und rein zufällig.
- Plätze von Veteranen tauscht er nicht.

## Neue Optionen
- --veterans 0, 1 oder 2: Rom startet mit rome_gallic_rider, bei 2 zusätzlich mit rome_legionary, je 50 EP.
- --enemy-veterans 0, 1 oder 2: Veteranen des Gegners nach den Regeln aus Auftrag 24. Mehr als bei Rom ist hier erlaubt, weil es eine Messung ist.
Ohne Angabe gilt 0 und 0. Der Kopf der Ausgabe nennt beide Werte.

## Richtwerte: mittlere Siege Roms in 10 Partien bei k = 6
| Fraktion | Leicht, Veteranen 0:0 | Normal, 0:0 | Normal, 2:2 | Schwer, 0:1 |
| Gallier | 8,1 | 5,1 | 5,7 | 3,9 |
| Germanen | 8,9 | 6,0 | 5,7 | 4,2 |
| Britannier | 8,5 | 5,9 | 5,6 | 3,6 |
| Pompeianer | 7,5 | 4,4 | 5,4 | 3,3 |
| Pontier | 7,5 | 5,8 | 5,4 | 4,2 |
| Numider | 6,5 | 4,7 | 3,9 | 2,8 |
| Parther | 6,7 | 5,0 | 4,5 | 3,5 |

Die Zahlen hinter dem Grad nennen die Veteranen von Rom und vom Gegner.

Ersetze TARGET_WINS durch diese Werte. Für andere Kombinationen von Veteranen gibt das Skript keinen Richtwert aus. Markiere wie bisher Abweichungen über 1,0 Siege. Die Richtwerte stammen aus kurzen Messungen an einem Prototyp. Sie sind ein Ziel für das Spielgefühl, kein Testkriterium.

## Messung
1. npm run balance -- --series 40 --level normal
2. npm run balance -- --series 40 --level easy
3. npm run balance -- --series 20 --level hard --enemy-veterans 1
4. npm run balance -- --series 40 --level normal --veterans 2 --enemy-veterans 2
Dauert ein Lauf für deine Umgebung zu lange, miss die Fraktionen einzeln oder nimm weniger Serien und nenne die Zahl im Bericht.

## Bericht
Schreibe docs/BALANCE_REPORT.md neu: echte Ausgabe, Abweichungen, vermutete Ursachen. Prüfe bei jeder Markierung zuerst, ob eine Regel falsch umgesetzt ist. Ergänze zwei Auswertungen:
- Wie oft standen am Ende einer Serie 1, 2, 3 oder 4 Schwere in Roms Armee? Liegt eine Zahl über 70 %, ist das ein Hinweis auf eine Einheitsstrategie.
- Wie oft griff eine Schlachtreihe ab Länge 2 frontal an, gemessen an allen Angriffen schwerer Einheiten?
Schlage Änderungen vor, setze sie aber nicht ohne Auftrag um.

## Fertig, wenn
- npm test und npm run check bestehen,
- der Bericht die echte Ausgabe aller vier Messungen enthält.
