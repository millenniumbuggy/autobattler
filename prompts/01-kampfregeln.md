# Auftrag: Kampfregeln v2

Stelle Bewegung, Klassenvorteil, Rundenzahl und Siegbedingung um. Betroffen sind vor allem src/data.js, src/engine.js, die Tests und die Dokumentation. Lege noch keine neuen Einheiten oder Fraktionen an.

## Warum
Heute laufen Einheiten nur geradeaus, halten nie an und gewinnen meist über die Grundlinie. Reiter in einer leeren Spalte erreichen sie immer. Künftig sollen Einheiten Gegner suchen und kämpfen, damit Aufstellung und Klassen zählen.

## Regel 1: Konstanten in src/data.js
- MAX_COMBAT_ROUNDS wird 12.
- Jede Stufe gibt weiterhin +2 maximale Lebenspunkte.
- Der Schadensbonus hängt neu von der Stufe ab: Stufe 1 und 2: +0, Stufe 3 und 4: +1, Stufe 5: +2. Lege dafür LEVEL_DAMAGE_BONUS = [0, 0, 1, 1, 2] an.
- CLASS_ADVANTAGE = { heavy: 'cavalry', cavalry: 'archer', archer: 'light', light: 'heavy' } und CLASS_ADVANTAGE_DAMAGE = 1.
- UNIT_TYPES.archer heißt in der Oberfläche "Fernkämpfer", Kurzname "Fern", Feld-Label "FERN". Der Schlüssel archer bleibt.

## Regel 2: Bewegung in Teilschritten
Jede Bewegungsphase besteht aus Teilschritten. In Teilschritt n dürfen alle Einheiten ein Feld ziehen, deren Bewegung mindestens n beträgt.

Ablauf eines Teilschritts:
1. Merke dir die belegten Felder aller lebenden Einheiten. Alle planen gleichzeitig mit diesem Stand.
2. Ist ein lebender Gegner in Reichweite der Einheit, bleibt sie stehen.
3. Sonst bestimmt sie ihr Bewegungsziel. Kavallerie nimmt den nächsten lebenden Fernkämpfer; gibt es keinen, den nächsten Gegner. Alle anderen Klassen nehmen den nächsten Gegner. Bei gleichem Abstand gilt: weniger Lebenspunkte zuerst, dann die ID wie in chooseTarget.
4. Suche per Breitensuche den kürzesten Weg über freie Felder zu einem Feld, von dem aus das Bewegungsziel in Reichweite ist. Nur orthogonale Schritte. Prüfe die Nachbarfelder immer in dieser Reihenfolge: vorwärts, links (col - 1), rechts (col + 1), rückwärts. Vorwärts ist für Rom row - 1, für den Gegner row + 1.
5. Die Einheit will das erste Feld dieses Weges betreten. Gibt es keinen Weg, bleibt sie stehen.
6. Wollen mehrere Einheiten dasselbe Feld, gilt der bestehende Vorrang: ungerade Runde Rom, gerade Runde Gegner, danach die ID. Die Unterlegenen bleiben in diesem Teilschritt stehen.
7. Führe alle erlaubten Schritte gleichzeitig aus.

Die Phase endet, wenn keine Einheit mehr ziehen will oder darf. Erzeuge pro bewegter Einheit genau ein move-Event vom Startfeld der Phase zum Endfeld. Das Event-Format bleibt unverändert.

## Regel 3: Klassenvorteil
Greift eine Einheit die Klasse an, gegen die sie laut CLASS_ADVANTAGE im Vorteil ist, verursacht sie 1 Schaden mehr. Lege die Schadensberechnung in eine eigene Funktion computeDamage(attacker, target), weil spätere Aufträge sie erweitern.

## Regel 4: Sieg
- Der Sieg über die Grundlinie entfällt vollständig: baselineWinner, der Grund "baseline", die Meldungen, Hilfetexte und Dokumentation dazu.
- Eine Schlacht endet durch Vernichtung oder nach 12 Runden nach der Summe der verbleibenden Lebenspunkte.

## Tests anpassen
- "Das Erreichen der gegnerischen Grundlinie ...": ersetzen durch einen Test, dass eine Einheit auf Reihe 0 die Schlacht nicht beendet.
- "Zielkonflikte bei der Bewegung ...": neu mit zwei schweren Einheiten, Rom auf (4,3), Gegner auf (2,3). In Runde 1 steht danach Rom auf Reihe 3 und der Gegner auf Reihe 2. Mit state.round = 2 steht der Gegner auf Reihe 3 und Rom auf Reihe 4.
- "Stufenaufstieg verbessert Werte ...": Der Schaden einer leichten Einheit auf Stufe 2 ist jetzt 2.
- "Die zehnte Schlacht beendet die Kampagne ...": Sieg durch Vernichtung statt Grundlinie herbeiführen.
- Testnamen mit "fünf Kampfrunden" an 12 Runden anpassen.

## Neue Tests (Koordinaten als Reihe, Spalte; alle Einheiten Stufe 1)
1. Rom-Kavallerie (9,5), Gegner schwer (6,5), Gegner-Fernkämpfer (9,11): Nach Runde 1 steht die Kavallerie auf (9,7).
2. Rom-Fernkämpfer (6,3), Gegner schwer (3,3): Nach Runde 1 steht der Fernkämpfer weiter auf (6,3), der Gegner auf (4,3) mit 8 LP.
3. Rom leicht (9,3) hinter Rom schwer (8,3), Gegner schwer (0,11): Nach Runde 1 steht die leichte Einheit auf (9,4).
4. Rom schwer (4,3) neben Gegner-Kavallerie (3,3): Nach Runde 1 hat Rom 7 LP, der Gegner 4 LP.
5. Rom leicht (4,3) neben Gegner schwer (3,3): Nach Runde 1 hat Rom 3 LP, der Gegner 7 LP.
6. Rom-Kavallerie (6,3) und Gegner-Kavallerie (3,3): Nach Runde 1 stehen sie auf (5,3) und (4,3) und haben je 5 LP. Sie durchqueren sich nicht.
7. Eine vollständige simulierte Serie aus 10 Partien endet nie mit dem Grund "baseline".

## Fertig, wenn
- alle Regeln umgesetzt sind und die neuen Tests bestehen,
- README.md, docs/GAME_DESIGN.md und der Hilfetext in index.html die neuen Regeln beschreiben,
- gleiche Seeds weiterhin gleiche Ergebnisse liefern.
