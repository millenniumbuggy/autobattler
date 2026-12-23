# Balance-Bericht

## Ausführung

Auftrag 16 wurde mit den Standardwerten **40 Serien**, **k = 6** und dem festen Startwert **12648430** für jeden der drei Grade und jede der sieben Fraktionen ausgeführt. Das sind 21 erfolgreiche Einzelaufrufe, insgesamt **840 Serien mit 8.400 Partien**. Für die Parallelausführung mit höchstens fünf Prozessen wurde der hinter dem npm-Skript liegende Einstieg direkt verwendet:

```sh
node scripts/balance.mjs --series 40 --k 6 --level easy --faction <fraktion>
node scripts/balance.mjs --series 40 --k 6 --level normal --faction <fraktion>
node scripts/balance.mjs --series 40 --k 6 --level hard --faction <fraktion>
```

`npm run balance -- --series 40 --k 6 --level <grad> --faction <fraktion>` ruft denselben Einstieg auf. Alle 21 Prozesse endeten mit Status 0. Die folgenden Tabellen enthalten die unveränderten Messwerte aus diesen Einzelläufen; für die gemeinsame Darstellung wurden lediglich die Spaltenbreiten angeglichen. Tausche sind Summen über jeweils 40 Serien. Weil Unentschieden weder als Sieg noch als Niederlage zählen, können mittlere Siege und Niederlagen zusammen unter 10 liegen.

## Prüfung der Regeln und Werte

Vor der Interpretation wurde der Abgleich mit den Aufträgen 05 und 07 bis 13 sowie den Regel- und Fähigkeitstests vorgenommen. Die konkret tabellierten LP, Schaden, Reichweiten, Bewegungen, Fähigkeiten, Höchstzahlen und Startfelder in `src/units.js` und `src/factions.js` entsprechen den Aufträgen. Die gezielten 76 Fraktions-, Fähigkeits-, Engine- und Serientests und anschließend die vollständige Suite mit 120/120 Tests waren fehlerfrei. Es wurde keine falsch umgesetzte Regel und kein abweichender Zahlenwert gefunden. Auftrag 16 änderte dementsprechend keine Spielregel und keinen Spielwert.

## Echte Ausgabe

### Grad Leicht

```text
Balance-Messung: 40 Serien je Fraktion, k=6, Grad=Leicht, fester Startwert=12648430
Tausche sind Summen über alle gemessenen Serien. * markiert eine Abweichung von mehr als 1,0 Siegen vom Richtwert.
Fraktion   | Serien % | Siege Ø | Nied. Ø | P1–3 % | P8–10 % | Stufe R Ø | Stufe G Ø | Tausche R | Tausche G | Soll Ø | Δ     | Mark
-----------+----------+---------+---------+--------+---------+-----------+-----------+-----------+-----------+--------+-------+-----
Gallier    | 92,5     | 7,97    | 1,93    | 81,7   | 78,3    | 4,40      | 3,91      | 101       | 0         | 7,4    | +0,57 |
Germanen   | 97,5     | 7,67    | 2,10    | 70,8   | 85,0    | 4,42      | 3,89      | 97        | 0         | 7,3    | +0,38 |
Britannier | 72,5     | 6,50    | 3,15    | 66,7   | 70,0    | 4,23      | 4,07      | 106       | 0         | 6,8    | -0,30 |
Pompeianer | 87,5     | 6,80    | 3,08    | 65,8   | 65,8    | 4,28      | 4,13      | 98        | 0         | 5,9    | +0,90 |
Pontier    | 95,0     | 7,70    | 2,15    | 74,2   | 80,8    | 4,30      | 3,70      | 93        | 0         | 7,6    | +0,10 |
Numider    | 70,0     | 6,05    | 3,73    | 64,2   | 55,8    | 4,00      | 3,98      | 106       | 0         | 5,8    | +0,25 |
Parther    | 40,0     | 4,88    | 4,97    | 60,8   | 40,0    | 3,96      | 4,33      | 81        | 0         | 4,4    | +0,47 |
```

### Grad Normal

```text
Balance-Messung: 40 Serien je Fraktion, k=6, Grad=Normal, fester Startwert=12648430
Tausche sind Summen über alle gemessenen Serien. * markiert eine Abweichung von mehr als 1,0 Siegen vom Richtwert.
Fraktion   | Serien % | Siege Ø | Nied. Ø | P1–3 % | P8–10 % | Stufe R Ø | Stufe G Ø | Tausche R | Tausche G | Soll Ø | Δ     | Mark
-----------+----------+---------+---------+--------+---------+-----------+-----------+-----------+-----------+--------+-------+-----
Gallier    | 82,5     | 6,67    | 3,13    | 71,7   | 68,3    | 4,30      | 4,13      | 87        | 256       | 6,1    | +0,58 |
Germanen   | 77,5     | 6,00    | 3,77    | 57,5   | 60,0    | 4,33      | 4,13      | 86        | 198       | 5,5    | +0,50 |
Britannier | 67,5     | 5,88    | 4,03    | 72,5   | 47,5    | 4,17      | 4,33      | 90        | 198       | 5,1    | +0,78 |
Pompeianer | 62,5     | 5,38    | 4,35    | 60,0   | 48,3    | 4,20      | 4,31      | 112       | 200       | 5,4    | -0,03 |
Pontier    | 87,5     | 6,65    | 3,27    | 70,8   | 61,7    | 4,15      | 4,07      | 102       | 202       | 6,1    | +0,55 |
Numider    | 55,0     | 5,25    | 4,60    | 70,8   | 37,5    | 3,87      | 4,30      | 92        | 183       | 4,4    | +0,85 |
Parther    | 25,0     | 3,83    | 5,95    | 56,7   | 25,0    | 3,91      | 4,45      | 95        | 144       | 3,7    | +0,13 |
```

### Grad Schwer

```text
Balance-Messung: 40 Serien je Fraktion, k=6, Grad=Schwer, fester Startwert=12648430
Tausche sind Summen über alle gemessenen Serien. * markiert eine Abweichung von mehr als 1,0 Siegen vom Richtwert.
Fraktion   | Serien % | Siege Ø | Nied. Ø | P1–3 % | P8–10 % | Stufe R Ø | Stufe G Ø | Tausche R | Tausche G | Soll Ø | Δ     | Mark
-----------+----------+---------+---------+--------+---------+-----------+-----------+-----------+-----------+--------+-------+-----
Gallier    | 40,0     | 4,35    | 5,58    | 52,5   | 35,0    | 4,00      | 4,43      | 105       | 234       | 3,5    | +0,85 |
Germanen   | 25,0     | 3,30    | 6,63    | 45,0   | 33,3    | 3,99      | 4,46      | 97        | 180       | 3,0    | +0,30 |
Britannier | 15,0     | 3,15    | 6,75    | 44,2   | 25,0    | 3,89      | 4,53      | 101       | 169       | 2,7    | +0,45 |
Pompeianer | 17,5     | 3,50    | 6,25    | 42,5   | 25,8    | 3,88      | 4,54      | 105       | 168       | 2,8    | +0,70 |
Pontier    | 32,5     | 4,30    | 5,58    | 58,3   | 33,3    | 3,90      | 4,26      | 93        | 190       | 3,6    | +0,70 |
Numider    | 10,0     | 2,80    | 7,10    | 38,3   | 14,2    | 3,59      | 4,42      | 108       | 173       | 2,6    | +0,20 |
Parther    | 10,0     | 2,75    | 7,15    | 47,5   | 15,8    | 3,52      | 4,63      | 109       | 115       | 2,0    | +0,75 |
```

## Markierungen, Ursachen und Änderungsvorschläge

**Keine der 21 Fraktions-/Grad-Kombinationen ist markiert.** Alle mittleren Rom-Siege liegen innerhalb der erlaubten absoluten Abweichung von 1,0 vom Prototyp-Richtwert.

| Grad | Größte absolute Abweichung | Fraktion | Gemessene Siege | Richtwert | Differenz |
| --- | ---: | --- | ---: | ---: | ---: |
| Leicht | 0,90 | Pompeianer | 6,80 | 5,9 | +0,90 |
| Normal | 0,85 | Numider | 5,25 | 4,4 | +0,85 |
| Schwer | 0,85 | Gallier | 4,35 | 3,5 | +0,85 |

Da keine Fraktion markiert ist, gibt es keine markierungsbedingte vermutete Ursache zu benennen. Es werden auch keine Änderungen an Startaufstellungen oder Höchstzahlen und keine Änderungen an Werten einzelner Einheiten vorgeschlagen. Die Richtwerte bleiben entsprechend dem Auftrag ein Ziel für das Spielgefühl und kein Testkriterium. Eine spätere neue Messung sollte erst bei einer tatsächlichen Schwellenüberschreitung wieder zuerst Regeln und Werte prüfen, dann Startformationen und Höchstzahlen und erst danach Einzelwerte diskutieren.
