# Balance-Bericht

## Ausführung

Auftrag 25 wurde mit vier vollständigen Messreihen über alle sieben Fraktionen ausgeführt. Die vorgesehenen 40 beziehungsweise 20 Serien je Fraktion dauerten in dieser Umgebung anhand von Vorläufen zu lange: Eine Normal-Serie mit k = 6 dauerte etwa 3,5 Sekunden, eine Schwer-Serie etwa 8,4 Sekunden. Deshalb wurde gemäß Auftrag für **alle vier Reihen einheitlich auf 5 Serien je Fraktion reduziert**. Das sind insgesamt **140 Serien mit 1.400 Partien**. Alle vier Prozesse endeten mit Status 0.

```sh
npm run balance -- --series 5 --level normal
npm run balance -- --series 5 --level easy
npm run balance -- --series 5 --level hard --enemy-veterans 1
npm run balance -- --series 5 --level normal --veterans 2 --enemy-veterans 2
```

k = 6 und der feste Startwert 12648430 bleiben in allen Reihen unverändert. Die gemessenen Laufzeiten betrugen 106,605 Sekunden für Normal 0:0, 39,905 Sekunden für Leicht 0:0, 293,229 Sekunden für Schwer 0:1 und 132,674 Sekunden für Normal 2:2. Die folgenden Blöcke enthalten die echte Skriptausgabe ab `Balance-Messung` unverändert; nur der npm-Kopf und die separate Zeitmessung sind nicht Bestandteil der Blöcke.

## Prüfung der Regeln und Werte

Vor der Interpretation liefen `npm run check`, die vollständige Suite mit **179/179 Tests** und `git diff --check` fehlerfrei. Nach den Markierungen wurden die betroffenen Gallier, Pontier, Parther und Britannier zusammen mit Formationen, Marsch, Veteranen und Balance noch einmal gezielt geprüft: **52/52 Tests bestanden**. Dabei wurden insbesondere die Fraktionswerte und Startarmeen, Sichelräder, parthischer Schuss, Absitzen, Schlachtreihen, Frontalangriffe, Marsch und Veteranenplätze abgeglichen. Auftrag 25 verändert keine Datei aus `src/` und keinen Spielwert. Es wurde keine falsch umgesetzte Spielregel gefunden; die Markierungen werden daher nicht durch eine nachträgliche Regelkorrektur „behoben“.

## Echte Ausgabe

### 1. Normal, Veteranen 0:0

```text
Balance-Messung: 5 Serien je Fraktion, k=6, Grad=Normal, fester Startwert=12648430
Veteranen: Rom=0, Gegner=0.
Tausche sind Summen über alle gemessenen Serien. * markiert mehr als 1,0 Siege Abweichung; – bedeutet kein Richtwert.
Fraktion   | Serien % | Siege Ø | Nied. Ø | P1–3 % | P8–10 % | Stufe R Ø | Stufe G Ø | Tausche R | Tausche G | Soll Ø | Δ     | Mark
-----------+----------+---------+---------+--------+---------+-----------+-----------+-----------+-----------+--------+-------+-----
Gallier    | 100,0    | 6,20    | 3,60    | 66,7   | 60,0    | 4,28      | 4,17      | 3         | 40        | 5,1    | +1,10 | *
Germanen   | 100,0    | 6,60    | 2,80    | 60,0   | 66,7    | 4,22      | 3,80      | 8         | 22        | 6,0    | +0,60 |
Britannier | 100,0    | 6,40    | 3,20    | 66,7   | 60,0    | 4,10      | 4,10      | 15        | 26        | 5,9    | +0,50 |
Pompeianer | 20,0     | 3,80    | 5,80    | 26,7   | 40,0    | 3,90      | 4,40      | 6         | 27        | 4,4    | -0,60 |
Pontier    | 40,0     | 4,00    | 6,00    | 60,0   | 33,3    | 4,10      | 3,95      | 11        | 21        | 5,8    | -1,80 | *
Numider    | 60,0     | 5,40    | 4,40    | 53,3   | 53,3    | 4,15      | 4,03      | 3         | 26        | 4,7    | +0,70 |
Parther    | 40,0     | 4,60    | 5,20    | 60,0   | 33,3    | 3,92      | 4,28      | 10        | 21        | 5,0    | -0,40 |
Zusatz: Serienend-Verteilung der römischen Schwere; Frontal = Schlachtreihe ab Länge 2 bei allen schweren Angriffen beider Seiten.
Fraktion   | 1 Schwer % | 2 Schwere % | 3 Schwere % | 4 Schwere % | Frontal % | Frontal / schwere Angriffe
-----------+------------+-------------+-------------+-------------+-----------+---------------------------
Gallier    | 40,0       | 0,0         | 40,0        | 20,0        | 24,7      | 154/623
Germanen   | 0,0        | 60,0        | 40,0        | 0,0         | 24,8      | 139/560
Britannier | 20,0       | 40,0        | 20,0        | 20,0        | 18,3      | 92/502
Pompeianer | 40,0       | 60,0        | 0,0         | 0,0         | 17,8      | 106/597
Pontier    | 60,0       | 20,0        | 20,0        | 0,0         | 25,7      | 129/501
Numider    | 60,0       | 20,0        | 20,0        | 0,0         | 9,6       | 29/302
Parther    | 20,0       | 40,0        | 0,0         | 40,0        | 15,1      | 38/251
```

### 2. Leicht, Veteranen 0:0

```text
Balance-Messung: 5 Serien je Fraktion, k=6, Grad=Leicht, fester Startwert=12648430
Veteranen: Rom=0, Gegner=0.
Tausche sind Summen über alle gemessenen Serien. * markiert mehr als 1,0 Siege Abweichung; – bedeutet kein Richtwert.
Fraktion   | Serien % | Siege Ø | Nied. Ø | P1–3 % | P8–10 % | Stufe R Ø | Stufe G Ø | Tausche R | Tausche G | Soll Ø | Δ     | Mark
-----------+----------+---------+---------+--------+---------+-----------+-----------+-----------+-----------+--------+-------+-----
Gallier    | 100,0    | 6,80    | 2,80    | 73,3   | 60,0    | 4,28      | 4,00      | 4         | 0         | 8,1    | -1,30 | *
Germanen   | 100,0    | 8,20    | 1,80    | 73,3   | 86,7    | 4,35      | 3,33      | 3         | 0         | 8,9    | -0,70 |
Britannier | 100,0    | 8,80    | 1,20    | 93,3   | 86,7    | 4,22      | 3,73      | 8         | 0         | 8,5    | +0,30 |
Pompeianer | 100,0    | 7,00    | 3,00    | 80,0   | 60,0    | 4,25      | 4,15      | 10        | 0         | 7,5    | -0,50 |
Pontier    | 80,0     | 7,00    | 3,00    | 60,0   | 66,7    | 4,17      | 3,70      | 7         | 0         | 7,5    | -0,50 |
Numider    | 80,0     | 7,40    | 2,60    | 66,7   | 73,3    | 4,03      | 3,75      | 5         | 0         | 6,5    | +0,90 |
Parther    | 100,0    | 8,00    | 1,80    | 80,0   | 86,7    | 4,25      | 3,60      | 10        | 0         | 6,7    | +1,30 | *
Zusatz: Serienend-Verteilung der römischen Schwere; Frontal = Schlachtreihe ab Länge 2 bei allen schweren Angriffen beider Seiten.
Fraktion   | 1 Schwer % | 2 Schwere % | 3 Schwere % | 4 Schwere % | Frontal % | Frontal / schwere Angriffe
-----------+------------+-------------+-------------+-------------+-----------+---------------------------
Gallier    | 40,0       | 0,0         | 40,0        | 20,0        | 17,7      | 92/520
Germanen   | 60,0       | 20,0        | 0,0         | 20,0        | 12,8      | 50/392
Britannier | 20,0       | 60,0        | 0,0         | 20,0        | 12,4      | 40/323
Pompeianer | 20,0       | 20,0        | 20,0        | 40,0        | 22,3      | 164/734
Pontier    | 20,0       | 20,0        | 40,0        | 20,0        | 17,8      | 102/572
Numider    | 0,0        | 40,0        | 40,0        | 20,0        | 12,9      | 59/459
Parther    | 40,0       | 20,0        | 0,0         | 40,0        | 16,6      | 30/181
```

### 3. Schwer, Veteranen 0:1

```text
Balance-Messung: 5 Serien je Fraktion, k=6, Grad=Schwer, fester Startwert=12648430
Veteranen: Rom=0, Gegner=1.
Tausche sind Summen über alle gemessenen Serien. * markiert mehr als 1,0 Siege Abweichung; – bedeutet kein Richtwert.
Fraktion   | Serien % | Siege Ø | Nied. Ø | P1–3 % | P8–10 % | Stufe R Ø | Stufe G Ø | Tausche R | Tausche G | Soll Ø | Δ     | Mark
-----------+----------+---------+---------+--------+---------+-----------+-----------+-----------+-----------+--------+-------+-----
Gallier    | 20,0     | 3,80    | 6,20    | 46,7   | 33,3    | 3,90      | 4,50      | 6         | 37        | 3,9    | -0,10 |
Germanen   | 60,0     | 4,60    | 5,20    | 46,7   | 40,0    | 4,17      | 4,20      | 10        | 31        | 4,2    | +0,40 |
Britannier | 40,0     | 4,80    | 5,00    | 60,0   | 33,3    | 3,95      | 4,15      | 11        | 31        | 3,6    | +1,20 | *
Pompeianer | 20,0     | 3,20    | 6,60    | 26,7   | 33,3    | 4,05      | 4,40      | 6         | 27        | 3,3    | -0,10 |
Pontier    | 20,0     | 4,00    | 6,00    | 40,0   | 33,3    | 3,85      | 4,22      | 5         | 25        | 4,2    | -0,20 |
Numider    | 40,0     | 3,80    | 6,20    | 33,3   | 33,3    | 3,88      | 4,25      | 11        | 25        | 2,8    | +1,00 |
Parther    | 40,0     | 5,00    | 5,00    | 60,0   | 46,7    | 3,70      | 4,33      | 9         | 13        | 3,5    | +1,50 | *
Zusatz: Serienend-Verteilung der römischen Schwere; Frontal = Schlachtreihe ab Länge 2 bei allen schweren Angriffen beider Seiten.
Fraktion   | 1 Schwer % | 2 Schwere % | 3 Schwere % | 4 Schwere % | Frontal % | Frontal / schwere Angriffe
-----------+------------+-------------+-------------+-------------+-----------+---------------------------
Gallier    | 0,0        | 0,0         | 60,0        | 40,0        | 24,2      | 193/798
Germanen   | 0,0        | 20,0        | 80,0        | 0,0         | 20,8      | 109/523
Britannier | 20,0       | 20,0        | 40,0        | 20,0        | 22,4      | 114/509
Pompeianer | 0,0        | 60,0        | 20,0        | 20,0        | 19,5      | 136/698
Pontier    | 40,0       | 20,0        | 40,0        | 0,0         | 25,8      | 157/608
Numider    | 20,0       | 60,0        | 20,0        | 0,0         | 13,2      | 55/416
Parther    | 40,0       | 20,0        | 40,0        | 0,0         | 13,7      | 24/175
```

Numider löst mit genau +1,00 keine Markierung aus, weil die Schwelle erst **über** 1,0 liegt.

### 4. Normal, Veteranen 2:2

```text
Balance-Messung: 5 Serien je Fraktion, k=6, Grad=Normal, fester Startwert=12648430
Veteranen: Rom=2, Gegner=2.
Tausche sind Summen über alle gemessenen Serien. * markiert mehr als 1,0 Siege Abweichung; – bedeutet kein Richtwert.
Fraktion   | Serien % | Siege Ø | Nied. Ø | P1–3 % | P8–10 % | Stufe R Ø | Stufe G Ø | Tausche R | Tausche G | Soll Ø | Δ     | Mark
-----------+----------+---------+---------+--------+---------+-----------+-----------+-----------+-----------+--------+-------+-----
Gallier    | 40,0     | 4,80    | 5,00    | 66,7   | 46,7    | 4,10      | 4,40      | 5         | 37        | 5,7    | -0,90 |
Germanen   | 60,0     | 5,00    | 5,00    | 53,3   | 40,0    | 4,10      | 4,25      | 6         | 19        | 5,7    | -0,70 |
Britannier | 60,0     | 5,60    | 4,00    | 73,3   | 40,0    | 4,05      | 4,28      | 9         | 26        | 5,6    | +0,00 |
Pompeianer | 80,0     | 5,40    | 4,40    | 46,7   | 53,3    | 4,20      | 4,33      | 6         | 28        | 5,4    | +0,00 |
Pontier    | 80,0     | 5,20    | 4,80    | 60,0   | 40,0    | 4,03      | 4,38      | 8         | 26        | 5,4    | -0,20 |
Numider    | 40,0     | 3,80    | 6,00    | 40,0   | 26,7    | 4,13      | 4,45      | 4         | 18        | 3,9    | -0,10 |
Parther    | 40,0     | 5,20    | 4,80    | 73,3   | 40,0    | 4,10      | 4,38      | 7         | 16        | 4,5    | +0,70 |
Zusatz: Serienend-Verteilung der römischen Schwere; Frontal = Schlachtreihe ab Länge 2 bei allen schweren Angriffen beider Seiten.
Fraktion   | 1 Schwer % | 2 Schwere % | 3 Schwere % | 4 Schwere % | Frontal % | Frontal / schwere Angriffe
-----------+------------+-------------+-------------+-------------+-----------+---------------------------
Gallier    | 0,0        | 20,0        | 80,0        | 0,0         | 24,6      | 181/735
Germanen   | 20,0       | 40,0        | 0,0         | 40,0        | 22,9      | 146/637
Britannier | 40,0       | 0,0         | 0,0         | 60,0        | 21,0      | 117/558
Pompeianer | 20,0       | 40,0        | 20,0        | 20,0        | 19,2      | 147/765
Pontier    | 0,0        | 20,0        | 60,0        | 20,0        | 19,1      | 125/656
Numider    | 40,0       | 20,0        | 40,0        | 0,0         | 16,9      | 91/537
Parther    | 0,0        | 60,0        | 40,0        | 0,0         | 14,0      | 30/215
```

## Markierungen und vermutete Ursachen

| Messung | Fraktion | Gemessen / Richtwert | Differenz | Regelprüfung | Vermutete Ursache |
| --- | --- | ---: | ---: | --- | --- |
| Normal 0:0 | Gallier | 6,20 / 5,1 | +1,10 | Gallische Werte, Formationen und Marsch: Tests grün | Die normale KI und der neue simulierte Spieler erzeugen eine andere Verteilung als der kurze Prototyp; bei n = 5 ist auch Stichprobenrauschen plausibel. |
| Normal 0:0 | Pontier | 4,00 / 5,8 | -1,80 | Sichelräder, Phalanx/Speerwall und Formationen: Tests grün | Die pontische Startarmee könnte gegen die zufälligen Armeevarianten und deren Bewertungsproben überproportional stark sein; die kleine Serie reicht nicht für eine Wertkorrektur. |
| Leicht 0:0 | Gallier | 6,80 / 8,1 | -1,30 | Gallische Werte und Leicht-Heuristik: Tests grün | Zusammen mit +1,10 auf Normal ist der Abstand zwischen den Graden kleiner als im Richtwert; leicht könnte relativ zu stark oder normal relativ zu schwach bewertet werden. |
| Leicht 0:0 | Parther | 8,00 / 6,7 | +1,30 | Bogenreiter, Kataphrakten und Plänkeln: Tests grün | Rom kommt gegen die parthische Beweglichkeit in dieser Stichprobe besser zurecht als im Prototyp; Armeezufall und Formationkandidaten sind mögliche Ursachen. |
| Schwer 0:1 | Britannier | 4,80 / 3,6 | +1,20 | Streitwagen, Absitzen und Schwer-KI: Tests grün | Die schwere KI könnte gegen vier Streitwagen und deren Klassenwechsel schlechter abschneiden als im Prototyp; zusätzlich ist die Stichprobe klein. |
| Schwer 0:1 | Parther | 5,00 / 3,5 | +1,50 | Parthische Werte, Veteranen und Schwer-KI: Tests grün | Wie auf Leicht liegt Rom über dem Ziel; eine gegenüber dem Prototyp veränderte Muster-/Bonusbewertung ist wahrscheinlicher als ein nachgewiesener Regelfehler. |

Die Richtwerte stammen selbst aus kurzen Prototyp-Messungen und sind kein Testkriterium. Bei fünf Serien verändern schon wenige Partien den Mittelwert deutlich. Die genannten Ursachen sind deshalb Hypothesen, keine nachgewiesenen Fehler.

## Armeestrategie: Schwere am Serienende

Nur zwei Werte liegen über der im Auftrag genannten 70-%-Schwelle:

| Messung | Fraktion | Verteilung 1 / 2 / 3 / 4 Schwere | Auffälligkeit |
| --- | --- | --- | --- |
| Schwer 0:1 | Germanen | 0 / 20 / **80** / 0 % | In 4 von 5 Serien endete Rom mit drei Schweren. |
| Normal 2:2 | Gallier | 0 / 20 / **80** / 0 % | In 4 von 5 Serien endete Rom mit drei Schweren. |

Das ist ein Hinweis auf eine Einheitsstrategie des simulierten Spielers, aber bei fünf Serien noch kein stabiler Beweis. Bei Normal 2:2 ist zusätzlich ein Legionär als Veteran fest eingeplant; die Kandidatenbewertung könnte deshalb weitere Schwere bevorzugen. Bei Germanen auf Schwer könnten Schlachtreihen und die deutsche Speerwall-Kombination die Bewertung beeinflussen. Alle übrigen Verteilungen bleiben bei höchstens 60 % für eine einzelne Schwere-Anzahl.

## Frontale Schlachtreihen-Angriffe

Der Anteil frontal angreifender Schlachtreihen ab Länge 2 an **allen** Angriffen schwerer Einheiten beider Seiten liegt zwischen **9,6 %** (Numider, Normal 0:0) und **25,8 %** (Pontier, Schwer 0:1). In den vier Reihen bewegen sich die Fraktionswerte damit durchgehend unter 26 %. Viele schwere Angriffe erfolgen also entweder ohne Reihe ab Länge 2 oder nicht frontal. Das kann aus Bewegung, Zielwahl und den gewählten Kandidatenformationen folgen; es beweist noch keinen falsch berechneten Formationsbonus. Die direkten Formationstests und die Event-rekonstruktion sind grün.

## Änderungsvorschläge – nicht umgesetzt

1. **Zuerst größere und zusätzliche Seed-Messungen:** Die vorgesehenen 40/40/20/40 Serien sowie weitere Startwerte ausführen, bevor aus den sechs Markierungen Balancing-Ableitungen werden. Die aktuelle Reduktion auf 5 Serien ist die größte offene Messunsicherheit.
2. **Gradabstand der Gallier prüfen:** Bei stabilen Werten die Leicht-Heuristik und die Normal-Suche gemeinsam vergleichen, statt einzelne Einheitenwerte zu ändern.
3. **Pontier- und Parther-Matchups untersuchen:** Kandidatenauswertungen und Probekämpfe gegen Sichelräder, Phalanx, Bogenreiter und Kataphrakten protokollieren; erst danach über Startformation oder KI-Bewertung entscheiden.
4. **Britannier auf Schwer untersuchen:** Die Bewertung der schweren KI gegen Streitwagen vor und nach dem Absitzen vergleichen.
5. **Schwere-Strategie im simulierten Spieler prüfen:** Bei einer Bestätigung über 70 % in größeren Läufen die Kandidatenbewertung und den Einfluss des festen Veteranen-Legionärs untersuchen. Die Klassenlimits und Formationswerte nicht eigenmächtig ändern.
6. **Geringe Frontalquote beobachten:** In weiteren Läufen getrennt nach Reihenlänge und Angriffsrichtung auswerten, bevor Bewegung oder Formationsboni verändert werden.

Es wurde keiner dieser Vorschläge in Spielregeln, KI oder Einheitenwerten umgesetzt.
