# Game Design Document

## Vision

Eine kompakte Browser-Kampagne aus zehn Schlachten zwischen Römern und Galliern. Beide Seiten verwenden immer dieselben acht Einheiten. Die gallische Formation ist von Beginn an sichtbar. Nach der eigenen Aufstellung wird um die Initiative gewürfelt; danach läuft der Kampf sichtbar und vollständig automatisch ab. Einheiten sammeln über die Kampagne hinweg Erfahrung und werden stärker.

## Schlachtfeld und Roster

- Das Feld besteht aus 12 Spalten und 12 Reihen.
- Jede Seite hat drei eigene Aufstellungsreihen: die Gallier oben, die Römer unten.
- Pro Seite stehen immer genau 8 Einheiten auf dem Feld:
  - 2× Leichte Infanterie
  - 2× Schwere Infanterie
  - 2× Fernkämpfer
  - 2× Kavallerie
- Es gibt keine Karten, kein Training und keine Flankenbefehle.
- Vor jeder Schlacht dürfen die eigenen Einheiten frei innerhalb der drei eigenen Aufstellungsreihen auf freie Felder verlegt werden.

## Einheiten und Grundwerte

| Einheit | Leben | Schaden | Reichweite | Bewegung | Rolle |
| --- | ---: | ---: | ---: | ---: | --- |
| Leichte Infanterie | 6 | 2 | 1 | 1 | Plänkler vorne und an den Flanken |
| Schwere Infanterie | 10 | 3 | 1 | 1 | Frontlinie im Zentrum |
| Fernkämpfer | 5 | 2 | 3 | 1 | Fernkampf hinter der Front |
| Kavallerie | 8 | 3 | 1 | 2 | Mobile Reserve und Flanken |

Reichweite und Zielabstand verwenden die Manhattan-Distanz. Nahkampf erreicht orthogonale Nachbarfelder, nicht diagonal benachbarte Felder. Jeder Typ besitzt eine eigene Silhouette, Akzentfarbe und ein lesbares Feld-Label.

## Rollenbasierte Formationen

Die Standardformation und die KI-Aufstellung folgen denselben Rollen:

| Einheit | Gallische Position | Römische Position |
| --- | --- | --- |
| Leichte Infanterie | Reihe 3, Spalten D und I | Reihe 10, Spalten D und I |
| Schwere Infanterie | Reihe 2, Spalten F und G | Reihe 11, Spalten F und G |
| Kavallerie | Reihe 2, Spalten E und H | Reihe 11, Spalten E und H |
| Fernkämpfer | Reihe 1, Spalten F und G | Reihe 12, Spalten F und G |

Die KI bevorzugt bei der Platzvergabe innerhalb eines Typs Einheiten mit höherer Stufe und mehr EP. Ihre Bonusverschiebungen bewerten zusätzlich Abstand, Reichweite und Vorrücken.

## Initiative-Wurf und Bonusverschiebungen

Nach der Spieleraufstellung würfeln beide Seiten mit je einem sechsseitigen Würfel. Die Ergebnisse werden gemeinsam angezeigt.

- Der höhere Wurf gewinnt die Initiative.
- Der Unterschied der Augenzahlen bestimmt die Zahl der Bonusverschiebungen. Bei 6 gegen 2 sind es beispielsweise 4.
- Jede bonusberechtigte Einheit darf genau einmal um ein orthogonales Feld verschoben werden. Dasselbe Sprite darf nicht mehrfach vom Bonus profitieren.
- Zielfelder müssen frei und innerhalb des Schlachtfelds liegen. Diagonale Züge sind nicht erlaubt.
- Der Spieler darf restliche Bonuszüge überspringen und sofort zum Kampf übergehen.
- Bei einem Würfelgleichstand gibt es keine Bonusverschiebung.
- Die KI führt ihren Bonus automatisch aus und berücksichtigt die öffentliche Spielerformation.

Mit dem Initiative-Wurf endet die Aufstellung. Nach den Bonusverschiebungen beginnt der automatische Kampf.

## Automatischer Kampf

Nach der Initiative und den Bonusverschiebungen werden höchstens 12 Kampfrunden nacheinander sichtbar abgespielt. Der Spieler kann Bewegung, Zielauswahl und Kampf nicht mehr beeinflussen. Jede Kampfrunde besteht aus Bewegung und anschließendem simultanem Angriff.

### Bewegung in Teilschritten

In Teilschritt n darf jede lebende Einheit ein Feld ziehen, deren Bewegung mindestens n beträgt. Kavallerie mit Bewegung 2 nimmt daher an bis zu zwei Teilschritten teil, alle anderen Klassen an einem. Die Teilschritte werden so lange wiederholt, bis keine Einheit mehr ziehen will oder darf.

Pro Teilschritt gelten folgende Regeln:

1. Alle lebenden Einheiten planen gleichzeitig mit dem gleichen Stand der besetzten Felder.
2. Ist bereits ein lebender Gegner in Reichweite, bleibt die Einheit stehen.
3. Sonst wählt sie ihr Bewegungsziel nach Abstand, bei Gleichstand nach weniger Lebenspunkten und dann nach ID. Kavallerie bevorzugt den nächsten lebenden Fernkämpfer; nur wenn keiner vorhanden ist, wählt sie den nächsten beliebigen Gegner.
4. Eine Breitensuche findet den kürzesten Weg über freie Felder zu einem Feld, von dem aus das Bewegungsziel in Reichweite ist. Nur orthogonale Schritte sind erlaubt. Die Nachbarreihenfolge ist vorwärts, links, rechts, rückwärts; für Rom ist vorwärts Reihe -1, für den Gegner Reihe +1.
5. Die Einheit will das erste Feld dieses Weges betreten. Existiert kein Weg, bleibt sie stehen.
6. Wollen mehrere Einheiten dasselbe Feld betreten, hat in ungeraden Runden Rom und in geraden Runden der Gegner den Vorrang, danach entscheidet die ID. Unterlegene Einheiten bleiben in diesem Teilschritt stehen.
7. Alle erlaubten Schritte werden gleichzeitig ausgeführt.

Für jede bewegte Einheit entsteht genau ein `move`-Event vom Startfeld der gesamten Bewegungsphase zu ihrem Endfeld.

### Angriff und Klassenvorteile

Alle lebenden Einheiten wählen gleichzeitig ein gegnerisches Ziel in Reichweite. Bevorzugt werden das nächstgelegene Ziel, danach das Ziel mit den wenigsten Lebenspunkten und dann die ID. Der gesamte Schaden wird erst nach allen Angriffen angewendet; gleichzeitig tödliche Treffer sind daher möglich.

| Angreifer | Begünstigte Zielklasse | Zusatzschaden |
| --- | --- | ---: |
| Schwere Infanterie | Kavallerie | 1 |
| Kavallerie | Fernkämpfer | 1 |
| Fernkämpfer | Leichte Infanterie | 1 |
| Leichte Infanterie | Schwere Infanterie | 1 |

Der Grundschaden aus Klasse und Stufe und der Klassenvorteil werden in `computeDamage` zusammengeführt.

### Visuelles Kampffeedback

- Bewegungen werden interpoliert animiert. Startfelder und Bewegungspfeile zeigen Herkunft und Ziel.
- Angriffe werden mit Pfeilen vom Angreifer zum tatsächlichen Ziel angezeigt. Fernkämpfer verwenden einen eigenen Pfeilstil.
- Schadenszahlen erscheinen schwebend über den getroffenen Einheiten. Mehrere Treffer auf dasselbe Ziel werden summiert.
- EP-Gewinne erscheinen als grüne `+10 EP`-Texte bei den berechtigten Einheiten.
- Erst nach diesem Feedback werden aktualisierte Lebenspunkte, Verluste und das weitere Kampfgeschehen angezeigt.

## Erfahrung und Stufen

Für jede vollständig vernichtete gegnerische Einheit erhält **jede eigene Einheit, die an ihrer Vernichtung beteiligt war, 10 EP**. Das gilt auch bei simultanem Schaden und wenn die beteiligte Einheit selbst in derselben Runde vernichtet wird. Der Kills-Wert zählt entsprechend beteiligte Vernichtungen; bei gemeinsamer Vernichtung kann jede beteiligte Einheit einen Eintrag erhalten.

| Stufe | Benötigte EP | Maximale LP gegenüber Stufe 1 | Schaden gegenüber Stufe 1 |
| --- | ---: | ---: | ---: |
| 1 | 0 | +0 | +0 |
| 2 | 20 | +2 | +0 |
| 3 | 50 | +4 | +1 |
| 4 | 90 | +6 | +1 |
| 5 | 140 | +8 | +2 |

Jede Stufe erhöht die maximalen Lebenspunkte um weitere 2. Der Schadensbonus folgt der Tabelle `LEVEL_DAMAGE_BONUS = [0, 0, 1, 1, 2]` und ist nicht kumulativ. Stufenaufstiege werden nach der Schlacht in das persistente Roster übernommen und sind ab der folgenden Schlacht wirksam. EP und Kills bleiben ebenfalls erhalten.

## Rückkehr zwischen den Schlachten

Vernichtete Einheiten werden nicht dauerhaft aus der Kampagne entfernt. Zu Beginn jeder neuen Schlacht:

- werden dieselben 8 Einheiten pro Seite mit ihren persistenten IDs wieder erstellt,
- werden alle Lebenspunkte vollständig aufgefüllt,
- bleiben EP, Kills und Stufen erhalten,
- kann der Spieler die Formation erneut frei innerhalb seiner drei Aufstellungsreihen ändern.

## Sieg und Kampagnenwertung

Eine Schlacht endet durch die vollständige Vernichtung einer Armee. Vernichten sich beide Armeen gleichzeitig vollständig, endet sie unentschieden.

Ist nach 12 Kampfrunden noch keine Armee vernichtet, gewinnt die höhere Summe verbleibender Lebenspunkte. Bei Gleichstand endet die Schlacht unentschieden.

Nach 10 Schlachten gewinnt die Seite mit mehr gewonnenen Schlachten. Bei Gleichstand entscheidet die Summe der EP aller acht Einheiten. Bleibt auch diese gleich, endet die Kampagne unentschieden.

## Computergegner

Die KI stellt ihre Armee vor dem Spieler sichtbar in Rollenformation auf. Erfahrenere Einheiten erhalten bevorzugte Plätze. Für Bonusverschiebungen wertet sie die öffentliche Formation aus und bevorzugt je nach Typ sinnvolle Abstände und Vorrücken. Sie verwendet dieselben Aufstellungs- und Verschiebungsregeln wie der Spieler und greift nicht auf versteckte Informationen zu. Während des automatischen Kampfes trifft sie keine weiteren Entscheidungen.

## Präsentation und Technik

- 8-Bit-Pixel-Art mit eigenständig gezeichneten Canvas-Sprites
- Dynamisch skalierte Sprites, Labels und Lebensleisten für das 12×12-Feld
- HTML/CSS für W6-Anzeige, Kampagnenstände und persistente Armee-Roster
- Interpolierte Bewegungen, Startmarker, Bewegungs- und Angriffspfeile sowie Schadens- und EP-Anzeigen
- Vanilla JavaScript ohne Build-Schritt und ohne externe Abhängigkeiten
- Deterministische Spiellogik mit separat setzbarem Seed
- Getrennte Module für Daten, Engine, KI, Darstellung und Browser-Steuerung
- Automatisierte Tests mit dem integrierten Node.js Test Runner

## Bewusst spätere Erweiterungen

- Detailreichere 16-/32-Bit-Grafik und überarbeitete Einheitenmodelle
- Wald-, Fluss- und Hügelfelder mit taktischen Auswirkungen
- Zusätzliche Befehlskarten oder besondere Kampffähigkeiten
- Weitere Einheitentypen und Fraktionen
