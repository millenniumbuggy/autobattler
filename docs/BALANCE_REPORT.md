# Balance-Bericht – dritte Runde

## Ausführung und Aussagekraft

Auftrag 37 wurde mit fünf vollständigen Läufen über alle sieben Fraktionen ausgeführt. Die vorgesehenen 30/30/20/20/10 Serien je Fraktion waren in dieser Umgebung zu lang: Schon zwei Normal-Serien über alle Fraktionen dauerten 72 Sekunden, zwei Schwer-Serien 150 Sekunden. Gemäß der ausdrücklichen Ausnahme im Auftrag wurden deshalb **2/2/2/2/1 Serien je Fraktion** gemessen. Das sind **63 Serien mit 630 Partien** statt 770 Serien mit 7.700 Partien. Alle fünf Prozesse endeten mit Status 0.

```sh
npm run balance -- --series 2 --level normal
npm run balance -- --series 2 --level easy
npm run balance -- --series 2 --level hard --enemy-veterans 1
npm run balance -- --series 2 --level normal --veterans 2 --enemy-veterans 2
npm run balance -- --series 1 --level normal --player search
```

| Lauf | Serien je Fraktion | Partien | Gemessene Laufzeit |
|---|---:|---:|---:|
| Normal 0:0, thumb | 2 | 140 | 72 s |
| Leicht 0:0, thumb | 2 | 140 | 29 s |
| Schwer 0:1, thumb | 2 | 140 | 150 s |
| Normal 2:2, thumb | 2 | 140 | 73 s |
| Normal 0:0, search | 1 | 70 | 46 s |
| **Summe** | **9 je Fraktion** | **630** | **370 s** |

Der feste Startwert ist in allen Läufen 12648430. `thumb` verwendet k = 3, `search` automatisch k = 6. Die folgenden Blöcke enthalten die echte Skriptausgabe ab `Balance-Messung` unverändert; nur der npm-Kopf und die separat gemessene Laufzeit stehen nicht in den Blöcken. Wegen der stark reduzierten Serienzahl, der im Auftrag genannten Eigenschwankung von etwa einem halben Sieg und teilweise sehr kleiner Gelände-/Ordnungsgruppen sind die Ergebnisse **Hinweise, keine belastbaren neuen Einheitenwerte**.

## Nachmessung aus Auftrag 38

Auftrag 38 gibt eine Nachmessung mit **14 Serien je Fraktion** auf **Normal, Veteranen 0:0, Spieler `thumb`**, mit unverändertem Skript und unverändertem Startwert 12648430 vor. Sie ergibt keine Markierung mehr; die zwölf früheren Markierungen kamen damit aus der kleinen Stichprobe. Die Werte werden hier entsprechend dem Auftrag dokumentiert; im Rahmen von Auftrag 38 wurde kein neuer Balance-Lauf ausgeführt und kein Wert geändert.

| Fraktion | Siege | Richtwert |
|---|---:|---:|
| Gallier | 4,57 | 5,1 |
| Germanen | 5,14 | 5,4 |
| Britannier | 4,36 | 4,7 |
| Pompeianer | 3,64 | 4,0 |
| Pontier | 3,07 | 4,1 |
| Numider | 4,29 | 4,2 |
| Parther | 3,93 | 3,7 |

## Prüfung der Regeln und Werte

Vor der Interpretation bestanden `npm run check`, die vollständige Suite mit **297/297 Tests** und `git diff --check`. Nach den Markierungen wurden Balance, Schaden, Formationen, Marsch, alle sieben Fraktionen, Veteranen, Karten und Befehls-KI gezielt erneut geprüft: **116/116 Tests bestanden**. Geprüft wurden dabei insbesondere die Fraktionswerte und Startarmeen, Sichelräder, parthischer Schuss, Absitzen, Durchgehen, Schlachtreihen, Frontal- und Flankenschaden, Marsch und Flucht, Veteranenplätze sowie Kartenlegalität und -wirkungen.

Auftrag 37 verändert keine Datei aus `src/`, keine Spielregel und keinen Einheitenwert. Bei keiner der zwölf Markierungen zeigte die Regelprüfung einen Umsetzungsfehler. Die Ursachen unten sind deshalb ausdrücklich **Vermutungen aus den Messdaten**, keine festgestellten Regeldefekte. Auch die Richtwerte aus dem Prototyp sind Zielwerte für das Spielgefühl und keine Testkriterien.

## Markierungen und vermutete Ursachen

| Lauf | Fraktion | Abweichung | Beobachtung und vermutete Ursache |
|---|---|---:|---|
| Normal 0:0 | Germanen | −1,40 | Rom gewinnt 4,00 statt 5,40 im Mittel und nur 50 % der Serien; 83,3 % der späten Partien 8–10 gewinnt Rom. Das kann an der späten Serienwertung oder an der kleinen Stichprobe liegen. Die aggregierten Werte zeigen keinen Regelverstoß; vor einer Wertänderung sind mehr Germanen-Serien und eine fraktionsgetrennte Ordnungs-/Geländeauswertung nötig. |
| Normal 0:0 | Britannier | +1,30 | Rom gewinnt beide Serien und 50 % schon in Partie 1–3. Denkbar ist, dass die thumb-Heuristiken auf die Streitwagen besser reagieren als der Prototyp-Spieler. Der gegenläufige Schwer-Befund und n = 2 sprechen gegen eine vorschnelle Streitwagen-Änderung. |
| Normal 0:0 | Pompeianer | −2,50 | Rom gewinnt keine Serie, erreicht nur 1,50 Siege; frontale schwere Angriffe liegen in den Pompeianer-Serien bei 12,0 % (27/225). Eine mögliche Ursache ist, dass die pompeianische bewegliche Aufstellung die thumb-Formationen aus der frontalen Schlachtreihe drängt. Das ist ein Szenario-/Positionshinweis, noch kein Beweis für falsche Reiter- oder Legionärswerte. |
| Normal 0:0 | Pontier | −1,60 | Rom gewinnt keine Serie und kein Spiel in Partie 8–10; frontale schwere Angriffe liegen bei 24,8 %. Denkbar ist, dass Sichelwagen und Phalanx die Faustregel-Auswahl überfordern. Die normalen 2:2-Werte weichen dagegen nur −0,40 ab, daher ist auch Stichprobenrauschen eine plausible Erklärung. |
| Normal 0:0 | Numider | −1,70 | Rom gewinnt keine Serie; frontale schwere Angriffe liegen bei 17,8 %. Die geringe thumb-Nutzung von Zurückfallen (über alle Fraktionen 1,4 %) könnte gegen mobile Fernkämpfer und Elefanten schlecht passen. Eine fraktionsgetrennte Kartenmessung muss das zuerst bestätigen. |
| Normal 0:0 | Parther | +1,80 | Rom gewinnt beide Serien und 50 % bereits in Partie 1–3. Möglicherweise kommt die römische thumb-Auswahl gegen berittene Bogenschützen auf Normal besonders gut zurecht. Der negative Leicht-Befund zeigt aber, dass dies keine stabile fraktionsweite Überstärke sein muss. |
| Leicht 0:0 | Parther | −1,80 | Rom erreicht 3,50 statt 5,30 Siege und gewinnt nur 50 % der Serien. Zusammen mit +1,80 auf Normal und +1,30 bei 2:2 ist ein Vorzeichenwechsel über die Grade die auffälligste Erklärung; zwei Serien pro Zelle können diesen Wechsel auch zufällig erzeugen. |
| Schwer 0:1 | Britannier | −1,50 | Rom gewinnt keine Serie und erreicht 1,50 statt 3,00 Siege; P8–10 liegt bei 0 %. Der Gegner-Veteran könnte die Streitwagen-Partien stärker kippen als im Richtwert angenommen. Weil Normal gegenläufig +1,30 misst, ist zunächst die Veteranen-Skalierung und nicht pauschal die Streitwagenstärke zu prüfen. |
| Schwer 0:1 | Pompeianer | −1,40 | Wie auf Normal gewinnt Rom keine Serie; hier sind es nur 1,00 Siege und 0 % in Partie 1–3 bei 14,0 % frontalen schweren Angriffen. Das verstärkt den Verdacht auf Aufstellungs-/Frontalprobleme oder eine zu starke pompeianische Veteranenwirkung, beweist aber keines von beiden. |
| Normal 2:2 | Gallier | +1,90 | Rom gewinnt beide Serien und erreicht 6,50 statt 4,60 Siege. Auf 0:0 beträgt die Abweichung nur +0,90, auf Leicht −0,10 und auf Schwer +0,40. Damit ist eine veränderte Wirkung der Veteranenkonstellation 2:2 oder schlicht Serienrauschen wahrscheinlicher als ein allgemeiner Gallier-Fehler. |
| Normal 2:2 | Numider | −1,90 | Rom gewinnt keine Serie und erreicht nur 1,50 statt 3,40 Siege; frontale schwere Angriffe liegen bei 17,7 %. Das bestätigt die Richtung des Normal-0:0-Befunds und macht die thumb-Behandlung mobiler Gegner zum ersten Prüfpunkt. Eine Einheitenwertänderung ist bei n = 2 trotzdem nicht gerechtfertigt. |
| Normal 2:2 | Parther | +1,30 | Rom gewinnt beide Serien und alle sechs späten Partien 8–10 über die beiden Serien (P8–10 = 100 %). Das kann an der Veteranenentwicklung oder an der parthischen Matchup-Heuristik liegen. Der Wechsel zu −1,80 auf Leicht bleibt die wichtige Gegenprobe. |

**Grenzfall:** Britannier auf Normal 2:2 liegt mit genau **+1,20** ohne `*` in der Ausgabe. Markiert wird erst eine absolute Abweichung **strikt über 1,2**. Die Gleitkomma-Grenze ist durch Tests für ±1,2 und ±1,2001 abgesichert.

## Weitere Ziele und Search

| Normal-Lauf | Ø Runden | Erster Schaden Ø | Rundenlimit | Bewertung |
|---|---:|---:|---:|---|
| 0:0, thumb | 12,94 | 4,96 | 2,1 % | Alle drei Ziele erfüllt |
| 2:2, thumb | 13,04 | 4,75 | 2,9 % | Alle drei Ziele erfüllt |
| 0:0, search | 14,20 | 4,81 | 8,6 % | Alle drei Ziele erfüllt |

Damit liegen alle gemessenen Normal-Läufe bei 12–15 Runden, erstem Schaden in Runde 4–6 und höchstens 10 % Rundenlimit-Enden. `search` erreicht im Mittel **5,00 Siege**, gegenüber **4,00** bei `thumb` auf Normal 0:0, aber weiterhin **2,80 unter der informativen Prototyp-Referenz von 7,8**. Germanen allein liefern 10,00 Siege; ohne sie läge der Search-Mittelwert nur bei etwa 4,17. Außerdem unterscheiden sich nicht nur die Kartenplanung, sondern auch k (6 statt 3) und die Serienzahl. Die Differenz ist deshalb kein isolierter Beleg für den Wert der Kartensuche.

## Interpretation der Zusatzanalysen

- **Schlachtordnungen:** Alle acht Ordnungen werden auf beiden Seiten tatsächlich ausgewählt; die korrigierte Auswertung übernimmt den Kandidatennamen und errät ihn nicht aus der Geometrie. Auffällig sind Rom-Block auf Normal 0:0 mit 58,3 % Siegen bei 36 Partien gegenüber Zangen mit 14,3 % bei 7 Partien sowie gegnerische Zangen mit 72,7–73,0 % auf Normal 0:0 und Schwer. Rom-Zangen gewinnen auf Schwer 0 von 11 Partien. Die Gruppen sind zu klein für eine neue Gewichtung.
- **Römische Einheiten:** Keine der acht Einheiten liegt in einem der fünf Läufe unter 0,2 Feldeinsätzen je Partie; der kleinste Wert ist 0,26 für den Vorkämpfer auf Normal 2:2. Keine Klasse überschreitet 5 je Partie; der höchste Klassenwert ist 2,94 Schwere auf Normal 0:0. Es gibt also nach den ausdrücklichen Schwellen keinen Hinweis auf schiefe Werte.
- **Karten:** Bei `thumb` ist Zurückfallen mit 1,4–3,1 % sehr selten, während Sturmangriff (52,0–57,3 %) und Ansporn (60,5–62,7 %) häufig folgen. `search` nutzt Zurückfallen zu 38,2 %, Sturmangriff dagegen nur zu 8,3 %. Das bestätigt unterschiedliche Entscheidungen, nicht automatisch bessere. Beim Gegner sind Sturmangriff (0,4–6,6 %) und Versorgen (1,2–11,6 %) selten; das ist ein separater Beobachtungswert der vorhandenen KI, keine Regeländerung in diesem Auftrag.
- **Gelände:** Auf Normal 0:0 sind Ebene (10,0 %, n = 10) und Flussufer (11,1 %, n = 9) niedrig, auf Leicht dagegen 72,7 % beziehungsweise 80,0 %. Auch Hügelland schwankt zwischen 32,1 % auf Schwer und 73,7 % bei Search. Die kleinen und nicht fraktionsstratifizierten Gruppen erlauben keine Geländeänderung.
- **Partieenden:** Flucht dominiert mit 84,3–94,3 %; Vernichtung liegt bei 3,6–12,1 %, das Rundenlimit bei 0,7–8,6 %. Alle Läufe bleiben unter der 10-%-Grenze.
- **Zeiten:** Direkte Probekämpfe messen im Mittel 1,439–1,494 ms. Die Gegner-Aufstellung dauert auf Schwer im Mittel 869,433 ms (Maximum 1671,598 ms), auf Leicht 23,573 ms. Thumb-Befehlspausen liegen bei 0,179–0,210 ms, Search bei 22,126 ms (Maximum 81,790 ms). Alle Einzelwerte und Aufrufzahlen stehen in den Originalblöcken.

## Vorgeschlagene nächste Schritte – nicht umgesetzt

1. Vor jeglicher Wertänderung die vorgesehenen 24–40 Serien je Fraktion und Zelle mit zusätzlichen festen Startwerten messen; Ergebnisse nach Fraktion, Gelände und Ordnung stratifizieren.
2. Zuerst die wiederkehrenden Pompeianer-/Numider-Befunde und die parthischen Vorzeichenwechsel in größeren Serien prüfen. Erst dann entscheiden, ob thumb-Heuristiken, Veteranen-Skalierung oder tatsächliche Einheitenwerte die Ursache sind.
3. Search und thumb bei gleichem k und gleicher Serienzahl vergleichen, um Kartenvorausdenken von der Aufstellungssuche zu trennen; die 7,8-Referenz bleibt bis dahin nur Information.
4. Die seltenen gegnerischen Karten Sturmangriff und Versorgen sowie die sehr kleinen Ordnungs-/Geländegruppen gesondert auswerten. Keine der vorgeschlagenen Änderungen ist in diesem Auftrag implementiert.

## Echte Ausgabe aller fünf Messungen

### 1. Normal, Veteranen 0:0

```text
Balance-Messung: 2 Serien je Fraktion, k=3, Grad=Normal, Spieler=thumb, fester Startwert=12648430
Veteranen: Rom=0, Gegner=0.
Karten: Rom nach Faustregeln ohne Probekampf; der Gegner plant nach Grad.
Aufstellung: letzte Formation plus k Zufallskandidaten aus allen zwölf Kadereinheiten, alle Ordnungen mit Gewicht 1; Kaderwerte bleiben unverändert. * markiert bei thumb mehr als 1,2 Siege Abweichung; – bedeutet kein Richtwert.
Fraktion   | Serien % | Siege Ø | Nied. Ø | P1–3 % | P8–10 % | Stufe R Ø | Stufe G Ø | Soll Ø | Δ     | Mark
-----------+----------+---------+---------+--------+---------+-----------+-----------+--------+-------+-----
Gallier    | 100,0    | 6,00    | 3,50    | 33,3   | 50,0    | 3,42      | 3,13      | 5,1    | +0,90 |
Germanen   | 50,0     | 4,00    | 6,00    | 0,0    | 83,3    | 3,46      | 3,00      | 5,4    | -1,40 | *
Britannier | 100,0    | 6,00    | 4,00    | 50,0   | 50,0    | 3,50      | 3,08      | 4,7    | +1,30 | *
Pompeianer | 0,0      | 1,50    | 8,50    | 16,7   | 16,7    | 3,29      | 3,58      | 4,0    | -2,50 | *
Pontier    | 0,0      | 2,50    | 7,50    | 33,3   | 0,0     | 3,08      | 3,42      | 4,1    | -1,60 | *
Numider    | 0,0      | 2,50    | 7,50    | 33,3   | 33,3    | 3,13      | 3,50      | 4,2    | -1,70 | *
Parther    | 100,0    | 5,50    | 4,50    | 50,0   | 50,0    | 3,17      | 3,29      | 3,7    | +1,80 | *
Zusatz: Serienend-Verteilung der römischen Schwere; Frontal = Schlachtreihe ab Länge 2 bei allen schweren Angriffen beider Seiten.
Fraktion   | 1 Schwer % | 2 Schwere % | 3 Schwere % | 4 Schwere % | 5 Schwere % | Frontal % | Frontal / schwere Angriffe
-----------+------------+-------------+-------------+-------------+-------------+-----------+---------------------------
Gallier    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 31,6      | 72/228
Germanen   | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 29,9      | 86/288
Britannier | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 27,3      | 41/150
Pompeianer | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 12,0      | 27/225
Pontier    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 24,8      | 38/153
Numider    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 17,8      | 35/197
Parther    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 21,4      | 30/140
Auswertung: 140 Partien, Ø 12,94 Runden, erster Schaden Ø 4,96.
Enden: Vernichtung 5 (3,6 %), Flucht 132 (94,3 %), Rundenlimit 3 (2,1 %).
Schlachtordnungen: Auswahl und Siegquote der jeweiligen Seite.
Seite  | Ordnung         | Partien | Sieg %
-------+-----------------+---------+-------
Rom    | Schlachtlinie   | 18      | 38,9
Rom    | Zwei Treffen    | 18      | 27,8
Rom    | Keil            | 23      | 34,8
Rom    | Schiefe Ordnung | 16      | 50,0
Rom    | Starker Flügel  | 14      | 35,7
Rom    | Plänklerschirm  | 8       | 12,5
Rom    | Zangen          | 7       | 14,3
Rom    | Block           | 36      | 58,3
Gegner | Schlachtlinie   | 23      | 60,9
Gegner | Zwei Treffen    | 18      | 61,1
Gegner | Keil            | 18      | 44,4
Gegner | Schiefe Ordnung | 9       | 66,7
Gegner | Starker Flügel  | 25      | 48,0
Gegner | Plänklerschirm  | 9       | 66,7
Gegner | Zangen          | 22      | 72,7
Gegner | Block           | 16      | 62,5
Römische Einheiten: Ø Anzahl und Partien mit Feldeinsatz; Klassen als Ø Anzahl je Partie.
Einheit      | Ø Anzahl | Partien | Anteil %
-------------+----------+---------+---------
Speerwerfer  | 0,86     | 101     | 72,1
Vorkämpfer   | 0,39     | 55      | 39,3
Legionär     | 1,94     | 140     | 100,0
Vierte Linie | 1,00     | 140     | 100,0
Kreter       | 1,35     | 139     | 99,3
Balearer     | 0,59     | 82      | 58,6
Gall. Reiter | 1,28     | 129     | 92,1
Germ. Reiter | 0,59     | 82      | 58,6
Klasse  | Ø je Partie
--------+------------
light   | 1,26
heavy   | 2,94
archer  | 1,94
cavalry | 1,86
Karten: gespielte Karten und Anteil an Kartenhand-Vorkommen.
Seite  | Karte        | Hand | Gespielt | Anteil %
-------+--------------+------+----------+---------
Rom    | Schwenken    | 629  | 156      | 24,8
Rom    | Halten       | 283  | 39       | 13,8
Rom    | Eilmarsch    | 260  | 62       | 23,8
Rom    | Zurückfallen | 214  | 3        | 1,4
Rom    | Sturmangriff | 200  | 106      | 53,0
Rom    | Ansporn      | 185  | 114      | 61,6
Rom    | Schilde hoch | 138  | 80       | 58,0
Rom    | Versorgen    | 166  | 57       | 34,3
Gegner | Schwenken    | 616  | 108      | 17,5
Gegner | Halten       | 205  | 32       | 15,6
Gegner | Eilmarsch    | 230  | 23       | 10,0
Gegner | Zurückfallen | 139  | 28       | 20,1
Gegner | Sturmangriff | 263  | 13       | 4,9
Gegner | Ansporn      | 262  | 35       | 13,4
Gegner | Schilde hoch | 175  | 46       | 26,3
Gegner | Versorgen    | 185  | 11       | 5,9
Gelände: Partien und Siege Roms.
Karte          | Partien | Siege Rom | Sieg %
---------------+---------+-----------+-------
Ebene          | 10      | 1         | 10,0
Hügelland      | 32      | 18        | 56,3
Waldrand       | 32      | 14        | 43,8
Flusstal       | 37      | 16        | 43,2
Flussufer      | 9       | 1         | 11,1
Wald und Hügel | 20      | 6         | 30,0
Zeiten in ms: direkte Probekämpfe des Balance-Skripts; Aufstellungs- und Pausenzeiten einschließlich der dortigen KI-Proben.
Messung             | Aufrufe | Ø ms    | Max ms
--------------------+---------+---------+--------
Direkte Probekämpfe | 3948    | 1,481   | 16,219
Rom-Aufstellung     | 140     | 154,546 | 247,887
Gegner-Aufstellung  | 140     | 323,772 | 639,061
Rom-Befehlspause    | 415     | 0,210   | 4,208
Gegner-Befehlspause | 415     | 5,010   | 19,158
```

### 2. Leicht, Veteranen 0:0

```text
Balance-Messung: 2 Serien je Fraktion, k=3, Grad=Leicht, Spieler=thumb, fester Startwert=12648430
Veteranen: Rom=0, Gegner=0.
Karten: Rom nach Faustregeln ohne Probekampf; der Gegner plant nach Grad.
Aufstellung: letzte Formation plus k Zufallskandidaten aus allen zwölf Kadereinheiten, alle Ordnungen mit Gewicht 1; Kaderwerte bleiben unverändert. * markiert bei thumb mehr als 1,2 Siege Abweichung; – bedeutet kein Richtwert.
Fraktion   | Serien % | Siege Ø | Nied. Ø | P1–3 % | P8–10 % | Stufe R Ø | Stufe G Ø | Soll Ø | Δ     | Mark
-----------+----------+---------+---------+--------+---------+-----------+-----------+--------+-------+-----
Gallier    | 50,0     | 6,50    | 3,00    | 100,0  | 50,0    | 3,46      | 2,88      | 6,6    | -0,10 |
Germanen   | 50,0     | 6,50    | 3,50    | 66,7   | 66,7    | 3,42      | 2,88      | 6,4    | +0,10 |
Britannier | 50,0     | 6,00    | 3,50    | 50,0   | 66,7    | 3,42      | 3,13      | 5,7    | +0,30 |
Pompeianer | 50,0     | 5,00    | 4,50    | 50,0   | 33,3    | 3,21      | 3,46      | 5,9    | -0,90 |
Pontier    | 100,0    | 6,00    | 4,00    | 33,3   | 66,7    | 3,42      | 3,38      | 6,3    | -0,30 |
Numider    | 50,0     | 6,00    | 4,00    | 100,0  | 33,3    | 3,25      | 3,29      | 5,0    | +1,00 |
Parther    | 50,0     | 3,50    | 6,50    | 33,3   | 33,3    | 3,42      | 3,54      | 5,3    | -1,80 | *
Zusatz: Serienend-Verteilung der römischen Schwere; Frontal = Schlachtreihe ab Länge 2 bei allen schweren Angriffen beider Seiten.
Fraktion   | 1 Schwer % | 2 Schwere % | 3 Schwere % | 4 Schwere % | 5 Schwere % | Frontal % | Frontal / schwere Angriffe
-----------+------------+-------------+-------------+-------------+-------------+-----------+---------------------------
Gallier    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 31,6      | 86/272
Germanen   | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 34,9      | 89/255
Britannier | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 25,4      | 46/181
Pompeianer | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 22,0      | 56/255
Pontier    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 28,1      | 74/263
Numider    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 8,0       | 18/226
Parther    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 26,7      | 35/131
Auswertung: 140 Partien, Ø 13,02 Runden, erster Schaden Ø 4,99.
Enden: Vernichtung 17 (12,1 %), Flucht 122 (87,1 %), Rundenlimit 1 (0,7 %).
Schlachtordnungen: Auswahl und Siegquote der jeweiligen Seite.
Seite  | Ordnung         | Partien | Sieg %
-------+-----------------+---------+-------
Rom    | Schlachtlinie   | 30      | 70,0
Rom    | Zwei Treffen    | 16      | 68,8
Rom    | Keil            | 16      | 56,3
Rom    | Schiefe Ordnung | 24      | 54,2
Rom    | Starker Flügel  | 27      | 51,9
Rom    | Plänklerschirm  | 1       | 0,0
Rom    | Zangen          | 9       | 33,3
Rom    | Block           | 17      | 47,1
Gegner | Schlachtlinie   | 26      | 42,3
Gegner | Zwei Treffen    | 13      | 30,8
Gegner | Keil            | 14      | 35,7
Gegner | Schiefe Ordnung | 19      | 26,3
Gegner | Starker Flügel  | 21      | 57,1
Gegner | Plänklerschirm  | 10      | 20,0
Gegner | Zangen          | 18      | 55,6
Gegner | Block           | 19      | 47,4
Römische Einheiten: Ø Anzahl und Partien mit Feldeinsatz; Klassen als Ø Anzahl je Partie.
Einheit      | Ø Anzahl | Partien | Anteil %
-------------+----------+---------+---------
Speerwerfer  | 0,71     | 86      | 61,4
Vorkämpfer   | 0,28     | 39      | 27,9
Legionär     | 1,94     | 140     | 100,0
Vierte Linie | 0,97     | 136     | 97,1
Kreter       | 1,36     | 140     | 100,0
Balearer     | 0,64     | 89      | 63,6
Gall. Reiter | 1,52     | 134     | 95,7
Germ. Reiter | 0,59     | 83      | 59,3
Klasse  | Ø je Partie
--------+------------
light   | 0,99
heavy   | 2,91
archer  | 1,99
cavalry | 2,11
Karten: gespielte Karten und Anteil an Kartenhand-Vorkommen.
Seite  | Karte        | Hand | Gespielt | Anteil %
-------+--------------+------+----------+---------
Rom    | Schwenken    | 636  | 135      | 21,2
Rom    | Halten       | 300  | 43       | 14,3
Rom    | Eilmarsch    | 231  | 64       | 27,7
Rom    | Zurückfallen | 232  | 5        | 2,2
Rom    | Sturmangriff | 201  | 108      | 53,7
Rom    | Ansporn      | 181  | 112      | 61,9
Rom    | Schilde hoch | 132  | 80       | 60,6
Rom    | Versorgen    | 167  | 55       | 32,9
Gegner | Schwenken    | 620  | 81       | 13,1
Gegner | Halten       | 219  | 23       | 10,5
Gegner | Eilmarsch    | 220  | 18       | 8,2
Gegner | Zurückfallen | 164  | 23       | 14,0
Gegner | Sturmangriff | 250  | 1        | 0,4
Gegner | Ansporn      | 257  | 30       | 11,7
Gegner | Schilde hoch | 184  | 27       | 14,7
Gegner | Versorgen    | 166  | 2        | 1,2
Gelände: Partien und Siege Roms.
Karte          | Partien | Siege Rom | Sieg %
---------------+---------+-----------+-------
Ebene          | 11      | 8         | 72,7
Hügelland      | 33      | 17        | 51,5
Waldrand       | 34      | 19        | 55,9
Flusstal       | 27      | 14        | 51,9
Flussufer      | 10      | 8         | 80,0
Wald und Hügel | 25      | 13        | 52,0
Zeiten in ms: direkte Probekämpfe des Balance-Skripts; Aufstellungs- und Pausenzeiten einschließlich der dortigen KI-Proben.
Messung             | Aufrufe | Ø ms    | Max ms
--------------------+---------+---------+--------
Direkte Probekämpfe | 3923    | 1,494   | 7,259
Rom-Aufstellung     | 140     | 154,952 | 216,862
Gegner-Aufstellung  | 140     | 23,573  | 54,972
Rom-Befehlspause    | 416     | 0,207   | 2,543
Gegner-Befehlspause | 416     | 3,211   | 13,383
```

### 3. Schwer, Veteranen 0:1

```text
Balance-Messung: 2 Serien je Fraktion, k=3, Grad=Schwer, Spieler=thumb, fester Startwert=12648430
Veteranen: Rom=0, Gegner=1.
Karten: Rom nach Faustregeln ohne Probekampf; der Gegner plant nach Grad.
Aufstellung: letzte Formation plus k Zufallskandidaten aus allen zwölf Kadereinheiten, alle Ordnungen mit Gewicht 1; Kaderwerte bleiben unverändert. * markiert bei thumb mehr als 1,2 Siege Abweichung; – bedeutet kein Richtwert.
Fraktion   | Serien % | Siege Ø | Nied. Ø | P1–3 % | P8–10 % | Stufe R Ø | Stufe G Ø | Soll Ø | Δ     | Mark
-----------+----------+---------+---------+--------+---------+-----------+-----------+--------+-------+-----
Gallier    | 50,0     | 4,50    | 5,50    | 33,3   | 33,3    | 3,17      | 3,21      | 4,1    | +0,40 |
Germanen   | 50,0     | 4,00    | 6,00    | 33,3   | 66,7    | 3,58      | 3,04      | 3,0    | +1,00 |
Britannier | 0,0      | 1,50    | 8,50    | 33,3   | 0,0     | 3,38      | 3,42      | 3,0    | -1,50 | *
Pompeianer | 0,0      | 1,00    | 9,00    | 0,0    | 16,7    | 3,21      | 3,88      | 2,4    | -1,40 | *
Pontier    | 0,0      | 2,50    | 7,50    | 33,3   | 33,3    | 3,25      | 3,33      | 3,2    | -0,70 |
Numider    | 0,0      | 3,50    | 6,00    | 16,7   | 50,0    | 3,38      | 3,42      | 2,4    | +1,10 |
Parther    | 0,0      | 3,00    | 7,00    | 16,7   | 16,7    | 3,46      | 3,38      | 2,5    | +0,50 |
Zusatz: Serienend-Verteilung der römischen Schwere; Frontal = Schlachtreihe ab Länge 2 bei allen schweren Angriffen beider Seiten.
Fraktion   | 1 Schwer % | 2 Schwere % | 3 Schwere % | 4 Schwere % | 5 Schwere % | Frontal % | Frontal / schwere Angriffe
-----------+------------+-------------+-------------+-------------+-------------+-----------+---------------------------
Gallier    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 36,4      | 100/275
Germanen   | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 34,9      | 94/269
Britannier | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 19,5      | 29/149
Pompeianer | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 14,0      | 32/229
Pontier    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 26,2      | 48/183
Numider    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 19,2      | 39/203
Parther    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 25,2      | 31/123
Auswertung: 140 Partien, Ø 12,74 Runden, erster Schaden Ø 4,79.
Enden: Vernichtung 8 (5,7 %), Flucht 126 (90,0 %), Rundenlimit 6 (4,3 %).
Schlachtordnungen: Auswahl und Siegquote der jeweiligen Seite.
Seite  | Ordnung         | Partien | Sieg %
-------+-----------------+---------+-------
Rom    | Schlachtlinie   | 19      | 26,3
Rom    | Zwei Treffen    | 18      | 27,8
Rom    | Keil            | 11      | 27,3
Rom    | Schiefe Ordnung | 18      | 22,2
Rom    | Starker Flügel  | 25      | 40,0
Rom    | Plänklerschirm  | 8       | 12,5
Rom    | Zangen          | 11      | 0,0
Rom    | Block           | 30      | 40,0
Gegner | Schlachtlinie   | 22      | 77,3
Gegner | Zwei Treffen    | 12      | 66,7
Gegner | Keil            | 11      | 72,7
Gegner | Schiefe Ordnung | 10      | 50,0
Gegner | Starker Flügel  | 24      | 75,0
Gegner | Plänklerschirm  | 11      | 63,6
Gegner | Zangen          | 37      | 73,0
Gegner | Block           | 13      | 69,2
Römische Einheiten: Ø Anzahl und Partien mit Feldeinsatz; Klassen als Ø Anzahl je Partie.
Einheit      | Ø Anzahl | Partien | Anteil %
-------------+----------+---------+---------
Speerwerfer  | 0,76     | 93      | 66,4
Vorkämpfer   | 0,38     | 53      | 37,9
Legionär     | 1,91     | 140     | 100,0
Vierte Linie | 0,99     | 138     | 98,6
Kreter       | 1,41     | 139     | 99,3
Balearer     | 0,53     | 74      | 52,9
Gall. Reiter | 1,36     | 132     | 94,3
Germ. Reiter | 0,65     | 91      | 65,0
Klasse  | Ø je Partie
--------+------------
light   | 1,14
heavy   | 2,90
archer  | 1,94
cavalry | 2,01
Karten: gespielte Karten und Anteil an Kartenhand-Vorkommen.
Seite  | Karte        | Hand | Gespielt | Anteil %
-------+--------------+------+----------+---------
Rom    | Schwenken    | 652  | 117      | 17,9
Rom    | Halten       | 280  | 42       | 15,0
Rom    | Eilmarsch    | 243  | 54       | 22,2
Rom    | Zurückfallen | 193  | 3        | 1,6
Rom    | Sturmangriff | 185  | 106      | 57,3
Rom    | Ansporn      | 190  | 115      | 60,5
Rom    | Schilde hoch | 133  | 77       | 57,9
Rom    | Versorgen    | 164  | 57       | 34,8
Gegner | Schwenken    | 597  | 120      | 20,1
Gegner | Halten       | 215  | 30       | 14,0
Gegner | Eilmarsch    | 219  | 30       | 13,7
Gegner | Zurückfallen | 136  | 35       | 25,7
Gegner | Sturmangriff | 270  | 11       | 4,1
Gegner | Ansporn      | 257  | 38       | 14,8
Gegner | Schilde hoch | 173  | 39       | 22,5
Gegner | Versorgen    | 173  | 20       | 11,6
Gelände: Partien und Siege Roms.
Karte          | Partien | Siege Rom | Sieg %
---------------+---------+-----------+-------
Ebene          | 7       | 1         | 14,3
Hügelland      | 28      | 9         | 32,1
Waldrand       | 28      | 11        | 39,3
Flusstal       | 35      | 9         | 25,7
Flussufer      | 12      | 1         | 8,3
Wald und Hügel | 30      | 9         | 30,0
Zeiten in ms: direkte Probekämpfe des Balance-Skripts; Aufstellungs- und Pausenzeiten einschließlich der dortigen KI-Proben.
Messung             | Aufrufe | Ø ms    | Max ms
--------------------+---------+---------+---------
Direkte Probekämpfe | 3855    | 1,492   | 6,359
Rom-Aufstellung     | 140     | 158,475 | 249,961
Gegner-Aufstellung  | 140     | 869,433 | 1671,598
Rom-Befehlspause    | 408     | 0,195   | 2,213
Gegner-Befehlspause | 408     | 6,312   | 30,377
```

### 4. Normal, Veteranen 2:2

```text
Balance-Messung: 2 Serien je Fraktion, k=3, Grad=Normal, Spieler=thumb, fester Startwert=12648430
Veteranen: Rom=2, Gegner=2.
Karten: Rom nach Faustregeln ohne Probekampf; der Gegner plant nach Grad.
Aufstellung: letzte Formation plus k Zufallskandidaten aus allen zwölf Kadereinheiten, alle Ordnungen mit Gewicht 1; Kaderwerte bleiben unverändert. * markiert bei thumb mehr als 1,2 Siege Abweichung; – bedeutet kein Richtwert.
Fraktion   | Serien % | Siege Ø | Nied. Ø | P1–3 % | P8–10 % | Stufe R Ø | Stufe G Ø | Soll Ø | Δ     | Mark
-----------+----------+---------+---------+--------+---------+-----------+-----------+--------+-------+-----
Gallier    | 100,0    | 6,50    | 3,00    | 16,7   | 66,7    | 3,50      | 3,33      | 4,6    | +1,90 | *
Germanen   | 0,0      | 3,50    | 6,50    | 50,0   | 33,3    | 3,58      | 3,04      | 4,4    | -0,90 |
Britannier | 50,0     | 5,00    | 4,50    | 66,7   | 33,3    | 3,38      | 3,33      | 3,8    | +1,20 |
Pompeianer | 0,0      | 3,50    | 6,50    | 33,3   | 33,3    | 3,46      | 3,67      | 4,2    | -0,70 |
Pontier    | 50,0     | 4,00    | 5,50    | 66,7   | 16,7    | 3,25      | 3,71      | 4,4    | -0,40 |
Numider    | 0,0      | 1,50    | 8,50    | 16,7   | 33,3    | 3,42      | 3,63      | 3,4    | -1,90 | *
Parther    | 100,0    | 5,00    | 5,00    | 33,3   | 100,0   | 3,50      | 3,46      | 3,7    | +1,30 | *
Zusatz: Serienend-Verteilung der römischen Schwere; Frontal = Schlachtreihe ab Länge 2 bei allen schweren Angriffen beider Seiten.
Fraktion   | 1 Schwer % | 2 Schwere % | 3 Schwere % | 4 Schwere % | 5 Schwere % | Frontal % | Frontal / schwere Angriffe
-----------+------------+-------------+-------------+-------------+-------------+-----------+---------------------------
Gallier    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 26,5      | 75/283
Germanen   | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 35,3      | 107/303
Britannier | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 27,1      | 54/199
Pompeianer | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 15,7      | 40/254
Pontier    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 22,8      | 50/219
Numider    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 17,7      | 37/209
Parther    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 17,5      | 21/120
Auswertung: 140 Partien, Ø 13,04 Runden, erster Schaden Ø 4,75.
Enden: Vernichtung 13 (9,3 %), Flucht 123 (87,9 %), Rundenlimit 4 (2,9 %).
Schlachtordnungen: Auswahl und Siegquote der jeweiligen Seite.
Seite  | Ordnung         | Partien | Sieg %
-------+-----------------+---------+-------
Rom    | Schlachtlinie   | 32      | 34,4
Rom    | Zwei Treffen    | 27      | 55,6
Rom    | Keil            | 12      | 41,7
Rom    | Schiefe Ordnung | 11      | 63,6
Rom    | Starker Flügel  | 18      | 33,3
Rom    | Plänklerschirm  | 11      | 54,5
Rom    | Zangen          | 11      | 27,3
Rom    | Block           | 18      | 27,8
Gegner | Schlachtlinie   | 20      | 60,0
Gegner | Zwei Treffen    | 14      | 78,6
Gegner | Keil            | 14      | 64,3
Gegner | Schiefe Ordnung | 15      | 46,7
Gegner | Starker Flügel  | 18      | 61,1
Gegner | Plänklerschirm  | 14      | 42,9
Gegner | Zangen          | 33      | 54,5
Gegner | Block           | 12      | 41,7
Römische Einheiten: Ø Anzahl und Partien mit Feldeinsatz; Klassen als Ø Anzahl je Partie.
Einheit      | Ø Anzahl | Partien | Anteil %
-------------+----------+---------+---------
Speerwerfer  | 0,84     | 96      | 68,6
Vorkämpfer   | 0,26     | 37      | 26,4
Legionär     | 1,95     | 140     | 100,0
Vierte Linie | 0,95     | 133     | 95,0
Kreter       | 1,36     | 139     | 99,3
Balearer     | 0,56     | 79      | 56,4
Gall. Reiter | 1,38     | 129     | 92,1
Germ. Reiter | 0,70     | 98      | 70,0
Klasse  | Ø je Partie
--------+------------
light   | 1,10
heavy   | 2,90
archer  | 1,92
cavalry | 2,08
Karten: gespielte Karten und Anteil an Kartenhand-Vorkommen.
Seite  | Karte        | Hand | Gespielt | Anteil %
-------+--------------+------+----------+---------
Rom    | Schwenken    | 651  | 134      | 20,6
Rom    | Halten       | 269  | 43       | 16,0
Rom    | Eilmarsch    | 265  | 53       | 20,0
Rom    | Zurückfallen | 191  | 6        | 3,1
Rom    | Sturmangriff | 204  | 106      | 52,0
Rom    | Ansporn      | 212  | 133      | 62,7
Rom    | Schilde hoch | 133  | 79       | 59,4
Rom    | Versorgen    | 160  | 60       | 37,5
Gegner | Schwenken    | 628  | 88       | 14,0
Gegner | Halten       | 200  | 24       | 12,0
Gegner | Eilmarsch    | 209  | 22       | 10,5
Gegner | Zurückfallen | 138  | 26       | 18,8
Gegner | Sturmangriff | 257  | 11       | 4,3
Gegner | Ansporn      | 280  | 37       | 13,2
Gegner | Schilde hoch | 185  | 36       | 19,5
Gegner | Versorgen    | 188  | 10       | 5,3
Gelände: Partien und Siege Roms.
Karte          | Partien | Siege Rom | Sieg %
---------------+---------+-----------+-------
Ebene          | 10      | 5         | 50,0
Hügelland      | 31      | 16        | 51,6
Waldrand       | 32      | 18        | 56,3
Flusstal       | 33      | 11        | 33,3
Flussufer      | 8       | 1         | 12,5
Wald und Hügel | 26      | 7         | 26,9
Zeiten in ms: direkte Probekämpfe des Balance-Skripts; Aufstellungs- und Pausenzeiten einschließlich der dortigen KI-Proben.
Messung             | Aufrufe | Ø ms    | Max ms
--------------------+---------+---------+--------
Direkte Probekämpfe | 3949    | 1,439   | 8,781
Rom-Aufstellung     | 140     | 159,324 | 268,153
Gegner-Aufstellung  | 140     | 324,757 | 615,190
Rom-Befehlspause    | 417     | 0,179   | 1,738
Gegner-Befehlspause | 417     | 4,627   | 23,977
```

### 5. Normal, Veteranen 0:0, Spieler search

```text
Balance-Messung: 1 Serien je Fraktion, k=6, Grad=Normal, Spieler=search, fester Startwert=12648430
Veteranen: Rom=0, Gegner=0.
Karten: Rom mit planAiOrders (cardSamples=12, höchstens 3); der Gegner plant nach Grad.
Aufstellung: letzte Formation plus k Zufallskandidaten aus allen zwölf Kadereinheiten, alle Ordnungen mit Gewicht 1; Kaderwerte bleiben unverändert. * markiert bei thumb mehr als 1,2 Siege Abweichung; – bedeutet kein Richtwert.
Fraktion   | Serien % | Siege Ø | Nied. Ø | P1–3 % | P8–10 % | Stufe R Ø | Stufe G Ø | Soll Ø | Δ | Mark
-----------+----------+---------+---------+--------+---------+-----------+-----------+--------+---+-----
Gallier    | 100,0    | 5,00    | 5,00    | 33,3   | 33,3    | 3,50      | 3,08      | –      | – |
Germanen   | 100,0    | 10,00   | 0,00    | 100,0  | 100,0   | 3,33      | 2,92      | –      | – |
Britannier | 100,0    | 5,00    | 5,00    | 33,3   | 66,7    | 3,25      | 3,25      | –      | – |
Pompeianer | 0,0      | 3,00    | 7,00    | 66,7   | 33,3    | 2,83      | 3,42      | –      | – |
Pontier    | 0,0      | 2,00    | 8,00    | 66,7   | 0,0     | 3,00      | 3,33      | –      | – |
Numider    | 0,0      | 5,00    | 5,00    | 66,7   | 33,3    | 2,75      | 3,33      | –      | – |
Parther    | 100,0    | 5,00    | 5,00    | 33,3   | 33,3    | 3,42      | 3,25      | –      | – |
Zusatz: Serienend-Verteilung der römischen Schwere; Frontal = Schlachtreihe ab Länge 2 bei allen schweren Angriffen beider Seiten.
Fraktion   | 1 Schwer % | 2 Schwere % | 3 Schwere % | 4 Schwere % | 5 Schwere % | Frontal % | Frontal / schwere Angriffe
-----------+------------+-------------+-------------+-------------+-------------+-----------+---------------------------
Gallier    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 36,2      | 42/116
Germanen   | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 29,3      | 34/116
Britannier | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 16,1      | 10/62
Pompeianer | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 15,7      | 14/89
Pontier    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 2,6       | 2/76
Numider    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 5,7       | 5/87
Parther    | 0,0        | 0,0         | 100,0       | 0,0         | 0,0         | 23,4      | 18/77
Search-Referenz Normal 0:0: 7,8 Siege (nur Information, kein Richtwert und kein Testkriterium).
Auswertung: 70 Partien, Ø 14,20 Runden, erster Schaden Ø 4,81.
Enden: Vernichtung 5 (7,1 %), Flucht 59 (84,3 %), Rundenlimit 6 (8,6 %).
Schlachtordnungen: Auswahl und Siegquote der jeweiligen Seite.
Seite  | Ordnung         | Partien | Sieg %
-------+-----------------+---------+-------
Rom    | Schlachtlinie   | 13      | 53,8
Rom    | Zwei Treffen    | 12      | 50,0
Rom    | Keil            | 8       | 50,0
Rom    | Schiefe Ordnung | 8       | 75,0
Rom    | Starker Flügel  | 11      | 45,5
Rom    | Plänklerschirm  | 2       | 50,0
Rom    | Zangen          | 5       | 20,0
Rom    | Block           | 11      | 45,5
Gegner | Schlachtlinie   | 10      | 50,0
Gegner | Zwei Treffen    | 12      | 25,0
Gegner | Keil            | 4       | 100,0
Gegner | Schiefe Ordnung | 6       | 33,3
Gegner | Starker Flügel  | 9       | 33,3
Gegner | Plänklerschirm  | 5       | 40,0
Gegner | Zangen          | 15      | 73,3
Gegner | Block           | 9       | 55,6
Römische Einheiten: Ø Anzahl und Partien mit Feldeinsatz; Klassen als Ø Anzahl je Partie.
Einheit      | Ø Anzahl | Partien | Anteil %
-------------+----------+---------+---------
Speerwerfer  | 0,73     | 47      | 67,1
Vorkämpfer   | 0,36     | 25      | 35,7
Legionär     | 1,91     | 70      | 100,0
Vierte Linie | 0,97     | 68      | 97,1
Kreter       | 1,44     | 70      | 100,0
Balearer     | 0,53     | 37      | 52,9
Gall. Reiter | 1,31     | 61      | 87,1
Germ. Reiter | 0,74     | 52      | 74,3
Klasse  | Ø je Partie
--------+------------
light   | 1,09
heavy   | 2,89
archer  | 1,97
cavalry | 2,06
Karten: gespielte Karten und Anteil an Kartenhand-Vorkommen.
Seite  | Karte        | Hand | Gespielt | Anteil %
-------+--------------+------+----------+---------
Rom    | Schwenken    | 311  | 105      | 33,8
Rom    | Halten       | 109  | 49       | 45,0
Rom    | Eilmarsch    | 120  | 35       | 29,2
Rom    | Zurückfallen | 102  | 39       | 38,2
Rom    | Sturmangriff | 145  | 12       | 8,3
Rom    | Ansporn      | 136  | 36       | 26,5
Rom    | Schilde hoch | 74   | 28       | 37,8
Rom    | Versorgen    | 108  | 20       | 18,5
Gegner | Schwenken    | 317  | 53       | 16,7
Gegner | Halten       | 108  | 14       | 13,0
Gegner | Eilmarsch    | 124  | 16       | 12,9
Gegner | Zurückfallen | 87   | 14       | 16,1
Gegner | Sturmangriff | 122  | 8        | 6,6
Gegner | Ansporn      | 146  | 26       | 17,8
Gegner | Schilde hoch | 102  | 15       | 14,7
Gegner | Versorgen    | 99   | 6        | 6,1
Gelände: Partien und Siege Roms.
Karte          | Partien | Siege Rom | Sieg %
---------------+---------+-----------+-------
Ebene          | 6       | 1         | 16,7
Hügelland      | 19      | 14        | 73,7
Waldrand       | 15      | 6         | 40,0
Flusstal       | 14      | 7         | 50,0
Flussufer      | 3       | 2         | 66,7
Wald und Hügel | 13      | 5         | 38,5
Zeiten in ms: direkte Probekämpfe des Balance-Skripts; Aufstellungs- und Pausenzeiten einschließlich der dortigen KI-Proben.
Messung             | Aufrufe | Ø ms    | Max ms
--------------------+---------+---------+--------
Direkte Probekämpfe | 3220    | 1,467   | 6,188
Rom-Aufstellung     | 70      | 263,343 | 380,732
Gegner-Aufstellung  | 70      | 287,732 | 706,407
Rom-Befehlspause    | 221     | 22,126  | 81,790
Gegner-Befehlspause | 221     | 4,620   | 27,373
```
