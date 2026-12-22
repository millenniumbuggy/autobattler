# Game Design Document

## Vision

Ein kompakter, rundenbasierter Autobattler für den Browser. Vor jeder Kampfrunde stellt der Spieler seine römischen Truppen auf, verbessert Einheiten und erteilt einzelne Befehle. Anschließend läuft die Schlacht automatisch ab. Der Gegner wird von einer einfachen KI kommandiert.

## Schlachtfeld

- Das Feld besteht aus 8 Spalten und 8 Reihen.
- Die Gallier starten oben, die Römer unten.
- Jede Seite darf ihre Einheiten zunächst in den zwei eigenen Reihen aufstellen.
- Einheiten bewegen sich standardmäßig geradeaus in Richtung der gegnerischen Grundlinie.

## Fraktionen und Einheiten

Die Römer sind die Spielerfraktion, die Gallier werden vom Computer gesteuert. Beide Seiten verwenden zunächst dieselben vier Einheitentypen:

| Einheit | Rolle |
| --- | --- |
| Leichte Infanterie | Flexibler Standardkämpfer mit ausgeglichenen Werten |
| Schwere Infanterie | Langlebige Frontlinie mit hohem Schaden, aber geringerer Mobilität |
| Bogenschützen | Fernkämpfer mit Reichweite, aber geringen Lebenspunkten |
| Kavallerie | Schnelle Einheit für Durchbrüche und Flankenangriffe |

Die genauen Lebens-, Schadens-, Reichweiten- und Bewegungswerte werden für den MVP festgelegt und zentral in den Spieldaten hinterlegt.

## Karten und Runden

- Jede Seite besitzt ein Deck aus 10 Karten.
- Zu Beginn einer Planungsphase werden 6 Karten gezogen.
- Einheitenkarten stellen neue Truppen auf.
- Zwischen den Runden können Einheiten verbessert werden.
- Befehlskarten ermöglichen besondere Aktionen, zunächst insbesondere einen Flankenbefehl.
- Nach der Planungsphase werden Bewegung und Kampf automatisch und für beide Seiten gleichzeitig ausgewertet.

Details zu Ablagestapel, Nachziehen, Aktionslimits und Upgrade-Kosten werden im MVP konkretisiert.

## Kampf und Sieg

Nahkämpfer greifen benachbarte Gegner an. Bogenschützen dürfen Ziele innerhalb ihrer Reichweite angreifen. Eine Runde endet nach der vollständigen Kampfauswertung.

Eine Seite gewinnt, wenn:

1. alle gegnerischen Einheiten vernichtet wurden, oder
2. mindestens eine eigene Einheit die gegnerische Grundlinie erreicht.

Erreichen beide Seiten in derselben Auswertung ihre jeweiligen Siegbedingungen, endet die Runde unentschieden.

## Computergegner

Die KI wertet ihre Kartenhand und die aktuelle Formation aus. Sie stellt Einheiten in sinnvollen Reihen auf, reagiert auf Bedrohungen und nutzt dieselben Grundlagen wie der Spieler, ohne auf versteckte Informationen zuzugreifen.

## Präsentation und Technik

- 8-Bit-Pixel-Art mit eigenständig gezeichneten Sprites
- Canvas für Schlachtfeld und Einheiten
- HTML/CSS für Kartenhand, Statusanzeigen und Steuerung
- Vanilla JavaScript ohne Build-Schritt und ohne externe Abhängigkeiten
- Spiellogik und Darstellung werden getrennt, damit der Rundenablauf automatisiert getestet werden kann
