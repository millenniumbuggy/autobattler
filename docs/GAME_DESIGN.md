# Game Design Document

## Vision

Ein kompakter, rundenbasierter Autobattler für den Browser. Vor jeder Kampfrunde stellt der Spieler seine römischen Truppen auf, verbessert Einheiten und erteilt einzelne Befehle. Anschließend läuft die Schlacht automatisch ab. Der Gegner wird von einer einfachen KI kommandiert.

## Schlachtfeld

- Das Feld besteht aus 8 Spalten und 8 Reihen.
- Die Gallier starten in Reihe 1 und 2, die Römer in Reihe 7 und 8.
- Neue Einheiten dürfen nur in den zwei eigenen Reihen auf freie Felder gestellt werden.
- Pro Seite dürfen höchstens 6 Einheiten gleichzeitig auf dem Feld stehen.
- Einheiten bewegen sich standardmäßig geradeaus in Richtung der gegnerischen Grundlinie.

## Fraktionen und Einheiten

Die Römer sind die Spielerfraktion, die Gallier werden vom Computer gesteuert. Beide Seiten verwenden dieselben vier Einheitentypen und Grundwerte:

| Einheit | Leben | Schaden | Reichweite | Bewegung |
| --- | ---: | ---: | ---: | ---: |
| Leichte Infanterie | 6 | 2 | 1 | 1 |
| Schwere Infanterie | 10 | 3 | 1 | 1 |
| Bogenschützen | 5 | 2 | 3 | 1 |
| Kavallerie | 8 | 3 | 1 | 2 |

Reichweite und Zielabstand verwenden die Manhattan-Distanz. Nahkampf erreicht damit orthogonale Nachbarfelder, nicht diagonal benachbarte Felder.

## Karten und Runden

Jede Seite besitzt ein Deck aus 10 Karten:

- 2× Leichte Infanterie
- 2× Schwere Infanterie
- 2× Bogenschützen
- 2× Kavallerie
- 1× Flankenbefehl
- 1× Training

Zu Beginn jeder Planungsphase werden 6 Karten gezogen. Reicht der Nachziehstapel nicht aus, wird der Ablagestapel gemischt und als neuer Nachziehstapel verwendet. Gespielte Karten kommen sofort auf den Ablagestapel; nicht gespielte Handkarten folgen nach der Planungsphase.

Pro Runde stehen 3 Aktionen zur Verfügung. Das Aufstellen einer Einheit, ein Training und ein Flankenbefehl kosten jeweils eine Aktion.

### Training

Training wählt eine eigene Einheit bis maximal Stufe 3. Jede Stufe erhöht die maximalen Lebenspunkte um 2 und den Schaden um 1. Beim Upgrade werden außerdem bis zu 3 Lebenspunkte geheilt, begrenzt durch das neue Maximum.

### Flankenbefehl

Der Flankenbefehl verschiebt eine eigene Einheit sofort um genau ein Feld nach links oder rechts. Das Zielfeld muss sich auf dem Schlachtfeld befinden und frei sein. Die anschließende automatische Bewegung erfolgt weiterhin geradeaus.

## Bewegung und Kampf

Die Kampfauswertung besteht aus drei Schritten:

1. **Bewegung:** Alle Einheiten berechnen ihre geraden Bewegungswege gleichzeitig. Besetzte Felder blockieren. Kavallerie darf bis zu zwei Felder ziehen, alle anderen Typen ein Feld.
2. **Grundlinienprüfung:** Erreicht eine römische Einheit Reihe 1 oder eine gallische Einheit Reihe 8, ist die Schlacht sofort entschieden. Vor diesem Schritt findet kein Angriff statt.
3. **Angriff:** Alle Einheiten wählen gleichzeitig ein gegnerisches Ziel in Reichweite. Bevorzugt werden das nächstgelegene Ziel, danach das Ziel mit den wenigsten Lebenspunkten. Der gesamte Schaden wird erst nach allen Angriffen angewendet; gleichzeitig tödliche Treffer sind daher möglich.

Wollen mehrere Einheiten dasselbe Zielfeld betreten, erhält in ungeraden Runden die römische und in geraden Runden die gallische Seite den Vorrang. Die unterlegenen Einheiten bleiben stehen. Der Wechsel verhindert dauerhafte gegenseitige Blockaden ohne dauerhaften Seitenvorteil.

## Sieg und Unentschieden

Eine Seite gewinnt, wenn:

1. alle gegnerischen Einheiten vernichtet wurden, oder
2. mindestens eine eigene Einheit die gegnerische Grundlinie erreicht.

Erfüllen beide Seiten in derselben Auswertung ihre Siegbedingung oder vernichten sie sich gleichzeitig vollständig, endet die Schlacht unentschieden. Eine Runde ohne jede Einheit auf dem Feld gilt nicht automatisch als Vernichtung und führt zur nächsten Planungsphase.

## Computergegner

Die KI wertet ihre eigene Kartenhand und die öffentliche Formation aus. Sie stellt Einheiten nach Typ und Bedrohung auf, trainiert verletzte oder erfahrene Truppen und löst blockierte Formationen mit Flankenbefehlen auf. Sie verwendet dieselben Aktions-, Deck- und Aufstellungsregeln wie der Spieler und greift nicht auf dessen Hand oder Nachziehstapel zu.

## Präsentation und Technik

- 8-Bit-Pixel-Art mit eigenständig gezeichneten Canvas-Sprites
- HTML/CSS für Kartenhand, Statusanzeigen, Einheiteninfo und Kampfbericht
- Vanilla JavaScript ohne Build-Schritt und ohne externe Abhängigkeiten
- Deterministische Spiellogik mit separat setzbarem Seed
- Getrennte Module für Daten, Engine, KI, Darstellung und Browser-Steuerung
- Automatisierte Tests mit dem integrierten Node.js Test Runner
