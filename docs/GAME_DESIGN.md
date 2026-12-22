# Game Design Document

## Vision

Ein kompakter Autobattler für den Browser. Die gallische Armee ist von Beginn an sichtbar. Der Spieler stellt danach einmal seine römische Armee auf, würfelt mit dem Computer um die Initiative und darf je nach Würfelunterschied letzte Verschiebungen vornehmen. Anschließend läuft die Schlacht sichtbar und vollständig automatisch ab.

## Schlachtfeld

- Das Feld besteht aus 8 Spalten und 8 Reihen.
- Die Gallier starten in Reihe 1 und 2, die Römer in Reihe 7 und 8.
- Neue Einheiten dürfen nur in den zwei eigenen Reihen auf freie Felder gestellt werden.
- Pro Seite dürfen höchstens 8 Einheiten gleichzeitig auf dem Feld stehen.
- Einheiten bewegen sich standardmäßig geradeaus in Richtung der gegnerischen Grundlinie.

## Fraktionen und Einheiten

Die Römer sind die Spielerfraktion, die Gallier werden vom Computer gesteuert. Beide Seiten verwenden dieselben vier Einheitentypen und Grundwerte:

| Einheit | Leben | Schaden | Reichweite | Bewegung | Feld-Label |
| --- | ---: | ---: | ---: | ---: | --- |
| Leichte Infanterie | 6 | 2 | 1 | 1 | LEICHT |
| Schwere Infanterie | 10 | 3 | 1 | 1 | SCHWER |
| Bogenschützen | 5 | 2 | 3 | 1 | BOGEN |
| Kavallerie | 8 | 3 | 1 | 2 | KAV |

Reichweite und Zielabstand verwenden die Manhattan-Distanz. Nahkampf erreicht damit orthogonale Nachbarfelder, nicht diagonal benachbarte Felder. Jeder Typ besitzt eine eigene Silhouette und Akzentfarbe; die Fraktionsfarbe bleibt an den Einheiten erkennbar.

## Sichtbare Gegneraufstellung und eigene Aufstellung

Die KI stellt ihre Armee vor der Spieleraufstellung auf. Ihre Einheiten und Positionen sind während der gesamten eigenen Aufstellung sichtbar. Der Spieler kann seine Formation daher direkt auf die gegnerische Formation abstimmen.

Jede Seite besitzt ein Deck aus 10 Karten:

- 2× Leichte Infanterie
- 2× Schwere Infanterie
- 2× Bogenschützen
- 2× Kavallerie
- 1× Flankenbefehl
- 1× Training

Zu Beginn werden 6 Karten auf die Hand gezogen; 4 Karten bleiben als Nachziehstapel übrig. Die Aufstellung umfasst 8 Aktionen. Das Aufstellen einer Einheit, ein Training und ein Flankenbefehl kosten jeweils eine Aktion.

Nach jeder gespielten Karte wird eine Ersatzkarte vom verbleibenden Nachziehstapel gezogen, solange dieser nicht leer ist. Während der einmaligen Aufstellung wird nicht neu gemischt. Nicht gespielte Handkarten werden beim Kampfstart auf den Ablagestapel gelegt.

### Training

Training wählt eine eigene Einheit bis maximal Stufe 3. Jede Stufe erhöht die maximalen Lebenspunkte um 2 und den Schaden um 1. Beim Upgrade werden außerdem bis zu 3 Lebenspunkte geheilt, begrenzt durch das neue Maximum.

### Flankenbefehl

Der Flankenbefehl verschiebt eine eigene Einheit sofort um genau ein Feld nach links oder rechts. Das Zielfeld muss sich auf dem Schlachtfeld befinden und frei sein. Die anschließende automatische Bewegung erfolgt weiterhin geradeaus.

Training und Flankenbefehle sind nur während der Aufstellung möglich.

## Initiative-Wurf und Bonusverschiebungen

Nach der Spieleraufstellung würfeln beide Seiten mit je einem sechsseitigen Würfel. Die Ergebnisse werden gemeinsam angezeigt.

- Der höhere Wurf gewinnt die Initiative.
- Der Unterschied der Augenzahlen bestimmt die Zahl der Bonusverschiebungen. Bei 6 gegen 2 sind es beispielsweise 4.
- Jede bonusberechtigte Einheit darf genau einmal um ein orthogonales Feld verschoben werden. Dasselbe Sprite darf nicht mehrfach vom Bonus profitieren.
- Zielfelder müssen frei und innerhalb des Schlachtfelds liegen. Diagonale Züge sind nicht erlaubt.
- Der Spieler darf restliche Bonuszüge überspringen und sofort zum Kampf übergehen.
- Bei einem Würfelgleichstand gibt es keine Bonusverschiebung.
- Die KI führt ihren Bonus automatisch aus und berücksichtigt dabei die jetzt öffentliche Spielerformation.

Mit dem Initiative-Wurf werden alle Karten gesperrt. Nach den Bonusverschiebungen beginnt der automatische Kampf.

## Automatischer Kampf

Nach der Initiative und den Bonusverschiebungen werden höchstens 5 Kampfrunden nacheinander sichtbar abgespielt. Der Spieler kann Bewegung, Zielauswahl und Kampf nicht mehr beeinflussen.

Jede Kampfrunde besteht aus drei Schritten:

1. **Bewegung:** Alle Einheiten berechnen ihre geraden Bewegungswege gleichzeitig. Besetzte Felder blockieren. Kavallerie darf bis zu zwei Felder ziehen, alle anderen Typen ein Feld.
2. **Grundlinienprüfung:** Erreicht eine römische Einheit Reihe 1 oder eine gallische Einheit Reihe 8, ist die Schlacht sofort entschieden. Vor diesem Schritt findet kein Angriff statt.
3. **Angriff:** Alle Einheiten wählen gleichzeitig ein gegnerisches Ziel in Reichweite. Bevorzugt werden das nächstgelegene Ziel, danach das Ziel mit den wenigsten Lebenspunkten. Der gesamte Schaden wird erst nach allen Angriffen angewendet; gleichzeitig tödliche Treffer sind daher möglich.

Wollen mehrere Einheiten dasselbe Zielfeld betreten, erhält in ungeraden Runden die römische und in geraden Runden die gallische Seite den Vorrang. Die unterlegenen Einheiten bleiben stehen. Der Wechsel verhindert dauerhafte gegenseitige Blockaden ohne dauerhaften Seitenvorteil.

### Visuelles Kampffeedback

- Bewegungen werden interpoliert animiert. Startfelder und Bewegungspfeile zeigen Herkunft und Ziel.
- Angriffe werden mit Pfeilen vom Angreifer zum tatsächlichen Ziel angezeigt. Bogenschützen verwenden dabei einen eigenen Pfeilstil.
- Schadenszahlen erscheinen schwebend über den getroffenen Einheiten. Mehrere Treffer auf dasselbe Ziel werden zu einer Summe zusammengeführt.
- Erst nach diesem Feedback werden die aktualisierten Lebenspunkte, Verluste und das weitere Kampfgeschehen angezeigt.

## Sieg und Unentschieden

Eine Seite gewinnt sofort, wenn:

1. alle gegnerischen Einheiten vernichtet wurden, oder
2. mindestens eine eigene Einheit die gegnerische Grundlinie erreicht.

Erfüllen beide Seiten in derselben Auswertung ihre Siegbedingung oder vernichten sie sich gleichzeitig vollständig, endet die Schlacht unentschieden.

Ist nach 5 Kampfrunden noch keine Seite sofort siegreich, wird die Summe der verbleibenden Lebenspunkte beider Armeen verglichen. Die höhere Summe gewinnt; bei Gleichstand endet die Schlacht unentschieden.

## Computergegner

Die KI stellt ihre Armee vor dem Spieler sichtbar auf. Sie wertet ihre eigene Kartenhand aus, ohne auf dessen Hand oder Nachziehstapel zuzugreifen. Für ihre Bonusverschiebungen darf sie die öffentliche Spielerformation auswerten. Sie verwendet dieselben Aktions-, Deck-, Aufstellungs- und Verschiebungsregeln wie der Spieler. Während des automatischen Kampfes trifft sie keine weiteren Entscheidungen.

## Präsentation und Technik

- 8-Bit-Pixel-Art mit eigenständig gezeichneten Canvas-Sprites
- Unterschiedliche Typ-Silhouetten, Akzentfarben und lesbare Feld-Labels
- HTML/CSS für Kartenhand, W6-Anzeige, Statusanzeigen, Einheiteninfo und Kampfbericht
- Interpolierte Bewegungsframes, Startmarker, Bewegungs- und Angriffspfeile sowie schwebende Schadenszahlen
- Vanilla JavaScript ohne Build-Schritt und ohne externe Abhängigkeiten
- Deterministische Spiellogik mit separat setzbarem Seed
- Getrennte Module für Daten, Engine, KI, Darstellung und Browser-Steuerung
- Automatisierte Tests mit dem integrierten Node.js Test Runner

## Bewusst spätere Erweiterungen

- Wald-, Fluss- und Hügelfelder mit taktischen Auswirkungen
- Eigene Rückzugs- und Verteidigungsbefehle
- Zusätzliche Befehle zwischen automatischen Kampfrunden
- Überarbeitung und Ergänzung der Einheitentypen
