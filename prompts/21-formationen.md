# Auftrag 21: Formationen

Voraussetzung: Auftrag 18 ist umgesetzt. Neues Modul src/formations.js, dazu Änderungen in src/engine.js, src/units.js, src/renderer.js, src/app.js, Tests und Dokumentation.

## Warum
Wer Truppen zusammenstellt, soll dafür belohnt werden. Eine geschlossene Reihe schwerer Infanterie trifft nach vorn härter und hält mehr aus. Dafür ist sie ein gutes Ziel für Fernkämpfer, außer sie trägt große Schilde. Von der Seite hilft die Reihe nicht.

## Begriffe
- Vorn: für Rom row - 1, für den Gegner row + 1.
- Frontal: Der Angreifer steht im Abstand 1 und das Ziel genau auf dem Feld vor ihm (gleiche Spalte).
- Alle Formationen gelten für beide Seiten nach denselben Regeln.
- type meint die Klasse der Einheit, wirksame Klasse das Ergebnis von getEffectiveClass.

## Formation 1: Schlachtreihe
Lebende Einheiten mit type heavy derselben Seite in benachbarten Spalten bilden eine Reihe. Zwischen zwei Nachbarspalten darf die Reihe um höchstens eine Zeile versetzt sein. So bricht sie nicht, wenn eine Einheit einen Schritt voraus ist.

getBattleLine(unit, units) geht von der Einheit aus nach links und dann nach rechts. In der nächsten Spalte wird zuerst dieselbe Zeile geprüft, dann eine Zeile weiter vorn, dann eine Zeile weiter hinten, jeweils von der zuletzt gefundenen Einheit aus. Findet sie keine schwere Einheit, endet die Reihe dort. Das Ergebnis enthält die Einheit selbst.

| Länge | Frontaler Angriff | Frontal getroffen |
| 1 | kein Bonus | kein Bonus |
| 2 | +1 Schaden | 1 Schaden weniger |
| 3 und mehr | +2 Schaden | 2 Schaden weniger |

Nachteil: Jeder Angriff aus Abstand 2 oder mehr macht +1 Schaden gegen eine Einheit in einer Reihe ab Länge 2. Trägt das Ziel einen Großschild, entfällt dieser Nachteil.

Lege in src/units.js für jede Einheit largeShield an, Standard false. true haben: rome_legionary, gaul_warrior, gaul_nervian, briton_noble, pompey_legionary, numidia_legionary. Ohne Großschild bleiben rome_fourth_line, german_spearman und pontus_phalanx. Sie haben dafür den Speerwall.

## Formation 2: Reiterkeil
Eine Einheit mit type cavalry, die noch beritten ist und eine eigene berittene Kavallerie auf einem der acht Nachbarfelder hat, macht +1 Schaden, wenn sie in dieser Runde gezogen ist.

## Formation 3: Gedeckte Schützen
Eine Einheit mit type archer, die direkt vor sich eine eigene lebende Einheit mit type light oder heavy hat, erleidet aus Abstand 2 oder mehr 1 Schaden weniger.

## Berechnung
- formationDamage(attacker, target, units) liefert die Summe aller Zu- und Abschläge. computeDamage bekommt den Schnappschuss der Angriffsphase und addiert sie zum bisherigen Schaden. Das Minimum bleibt 1.
- Maßgeblich sind die Positionen nach der Bewegung und vor den Angriffen dieser Runde.
- Der Rundumschlag durchgehender Elefanten bleibt ohne Formationsboni.
- Berechne die Formation jeder Einheit einmal je Angriffsphase und nicht für jeden Angriff neu. Die KI rechnet viele Probekämpfe.
- src/formations.js braucht getEffectiveClass. Verschiebe die Funktion nach src/units.js und exportiere sie aus src/engine.js weiter, damit kein Kreisimport entsteht.

## Reihe halten
Ergänze in der Planung aus Auftrag 18 zwischen Punkt b und c:
Hat eine Einheit mit type heavy selbst keinen Gegner in Reichweite, aber eine andere Einheit ihrer Schlachtreihe hat einen, dann bleibt sie in der Reihe. Einzige Ausnahme ist ein Schritt auf das Feld vor ihr. Er ist nur erlaubt, wenn alles davon gilt:
- Das Feld ist für ihre Seite nicht blockiert.
- Danach ist ein Gegner in ihrer Reichweite.
- Danach steht noch eine eigene schwere Einheit in einer Nachbarspalte, höchstens eine Zeile versetzt.
Sonst bleibt sie stehen. Marsch und Wegsuche entfallen in diesem Teilschritt.

## Anzeige
- Einheiten in einer Schlachtreihe ab Länge 2 zeigen eine goldene Linie über die volle Zellbreite an ihrer Vorderkante: Rom am oberen Zellrand, der Gegner direkt über dem Namensstreifen. 2 px bei Länge 2, 3 px ab Länge 3. Benachbarte Linien wirken so wie ein Band.
- Bei Reiterkeil und gedeckten Schützen bekommt das Klassenquadrat einen goldenen Rand.
- Beides ist schon während der Aufstellung und beim Verschieben sofort zu sehen.
- Truppendetails zeigen eine Zeile "Formation" mit Klartext, zum Beispiel "Schlachtreihe aus 3: +2 Schaden nach vorn, 2 weniger von vorn" und bei Einheiten ohne Großschild zusätzlich "Fernangriffe treffen 1 stärker". Ohne Formation: "Keine".
- Truppendetails nennen den Großschild, wenn die Einheit einen trägt.
- Der Hilfetext erklärt die drei Formationen in je einem Satz.

## Tests (Reihe, Spalte; Stufe 1, eine Kampfrunde, state.round = 1)
Setze für diese Tests Lebenspunkte und Fähigkeit aus getUnitDef. Füge auf jeder Seite weit entfernt eine weitere Einheit hinzu, damit die Partie nicht endet.
1. rome_fourth_line (5,3) und (5,8), gaul_warrior (4,3): Danach hat (5,3) 8 LP, der Krieger 6 LP.
2. rome_fourth_line (5,3) und (5,4), gaul_warrior (4,3): Die zweite rückt auf (4,4). Danach 9 LP und 11 LP, der Krieger 2 LP.
3. rome_fourth_line (5,2), (5,3), (5,4), pontus_phalanx (4,3): (5,3) hat danach 10 LP, die anderen beiden 11 LP. Die Phalanx ist vernichtet.
4. rome_fourth_line (5,3) und (5,4) gegen gaul_warrior (4,3) und (4,4): Die Boni heben sich auf. Rom hat 8 und 8 LP, die Krieger 6 und 6 LP.
5. rome_fourth_line (5,3) und (5,4), gaul_warrior (5,2): Angriff von der Seite. (5,3) hat 8 LP, (5,4) bleibt mit 11 LP stehen, der Krieger hat 6 LP.
6. rome_fourth_line (5,3) und (5,4), gaul_archer (2,3): (5,3) hat danach 8 LP. Steht die zweite stattdessen auf (5,8), sind es 9 LP.
7. rome_legionary (5,3) und (5,4), gaul_archer (2,3): Der getroffene Legionär hat 8 LP. Der Großschild hebt den Nachteil auf.
8. rome_german_rider (7,3) und (7,4), gaul_warrior (4,3): Der Krieger hat danach 1 LP. Steht der zweite Reiter auf (11,11), sind es 6 LP.
9. rome_cretan_archer (7,3), rome_antesignani (6,3), gaul_warrior (5,3), gaul_archer (7,0): Der Kreter hat danach 4 LP. Stehen Vorkämpfer und Krieger stattdessen auf (6,2) und (5,2), hat er 3 LP.
10. rome_fourth_line (6,4), (6,5), (6,6), gaul_warrior (6,3): Alle drei bleiben auf ihren Feldern.
11. rome_fourth_line (6,4), (6,5), (6,6), gaul_warrior (5,4): Danach stehen sie auf (6,4), (5,5), (6,6). (6,4) hat 10 LP, der Krieger 1 LP.
12. getBattleLine für schwere Einheiten auf (6,4), (5,5), (5,6) und (3,7): Länge 3, 3, 3 und 1.

## Fertig, wenn
- die Tests bestehen und die Tests aus Auftrag 18 weiter gelten,
- README.md und docs/GAME_DESIGN.md die Formationen mit Zahlen beschreiben.
