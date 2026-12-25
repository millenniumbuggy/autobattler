# Spielregeln

Stand: Runde 4. Dieses Dokument ersetzt alle früheren Fassungen.

## 1. Worum es geht
Du bist Caesar und führst einen Feldzug gegen eines von sieben Heeren. Euer Schlachtfeld bleibt den ganzen Feldzug über dasselbe. Du baust Schlacht für Schlacht ein größeres Heer auf, siehst, was der Gegner aufstellt, und antwortest darauf. Gekämpft wird von allein. Du greifst mit drei Befehlen ein.

Drei Gefühle sollen tragen:
- Ich gegen die: Dein Heer steht unten mit dem Rücken zu dir, der Gegner kommt dir entgegen.
- Mein Heer: Trupps bleiben, wachsen und bekommen eine Geschichte.
- Jetzt: Die Schlacht läuft ohne Pause, und ein Befehl im richtigen Moment entscheidet sie.

## 2. Feldzug
- Höchstens 10 Schlachten. Beide Feldherren beginnen mit 100 Moral.
- Der Verlierer einer Schlacht verliert round(5 + 0,8 × Wert der überlebenden gegnerischen Trupps) Moral. Der Wert eines Trupps ist Preis × (1 + (Stufe - 1) × 0,5) × Anteil der Überlebenden. Fliehende zählen nicht.
- Bei 0 Moral ist der Feldzug entschieden. Nach Schlacht 10 gewinnt die höhere Moral, bei Gleichstand der Sieger der letzten Schlacht.
- Ein Unentschieden kostet niemanden Moral.
- Alle Gefallenen sind zur nächsten Schlacht zurück.

Ablauf einer Schlacht: Verstärkung wählen (ab Schlacht 2), Heer ausbauen und aufstellen, kämpfen, Ergebnis.

## 3. Sold und Heer
| Sold vor Schlacht n | 5 + n Denare, Rest wird behalten |
| Startheer | Wert bis 26 Denare. Was daran fehlt, liegt zusätzlich in der Kasse |
| Anwerben | bis zu 3 Trupps je Schlacht |
| Umstellen | 2 alte Trupps je Schlacht, in Schlacht 1 beliebig viele |
| Zurückgeben | neue Trupps bis zum Beginn der Schlacht, voller Preis |

Erfahrung: Ein Trupp bekommt für jeden besiegten Soldaten den Wert des gegnerischen Trupps geteilt durch dessen Größe. Für Stufe 2, 3 und 4 braucht er das 1,2-, 2,4- und 4-Fache seines Preises. Der Aufstieg kostet den halben Preis, aufgerundet, plus 0, 1 oder 2 Denare. Danach beginnt die Erfahrung bei 0.

| Stufe | 1 | 2 | 3 | 4 |
| Leben und Schaden | × 1 | × 1,5 | × 2 | × 2,5 |

## 4. Ausbildung
Eine Ausbildung gilt für alle Trupps dieser Einheit, auch für spätere. Die erste einer Einheit kostet 4 Denare, die zweite 6, die dritte 8.

| Einheit | Ausbildungen |
| Legionär | Schweres Pilum: Doppelte Wucht der Wurfsalve. Schildkröte: Fernangriffe von vorn machen nur ein Viertel Schaden. Exerzieren: 20 % mehr Leben und Schaden |
| Vierte Linie | Lange Lanzen: Größere Reichweite, 20 % mehr Schaden. Dichter Wall: 30 % mehr Leben. Große Schilde: Fernangriffe von vorn halbiert |
| Vorkämpfer | Kurzschwertdrill: 30 % mehr Schaden. Laufschritt: 25 % schneller. Schildbrecher: 60 % mehr Schaden gegen Schwere |
| Speerwerfer | Zweiter Speer: Werfen 30 % schneller. Wurfriemen: 1 Feld mehr Reichweite. Tierhetze: Doppelter Schaden gegen Reiter, Wagen und Elefanten |
| Kreter | Hornbogen: 1 Feld mehr Reichweite. Widerhaken: 30 % mehr Schaden. Schnellschuss: Schießen 25 % schneller |
| Balearer | Schwere Bleie: 35 % mehr Schaden. Drei Schleudern: 1 Feld mehr Reichweite. Von Kindheit an: Schleudern 25 % schneller |
| Gall. Reiter | Stoßlanzen: Ansturm trifft 60 % härter. Kettenhemden: 30 % mehr Leben. Bogenjagd: Doppelter Schaden gegen Fernkämpfer |
| Germ. Reiter | Zähe Kerle: 35 % mehr Leben. Schwere Klingen: 30 % mehr Schaden. Bessere Pferde: 25 % schneller, härterer Ansturm |

Gegnerische Einheiten haben höchstens zwei Ausbildungen. Sie stehen in src/catalog.js.

## 5. Verstärkungen
Vor jeder Schlacht ab der zweiten wählst du eine von drei. Der Gegner bekommt ebenfalls eine. Sie wirken auf Gattungen oder das ganze Heer. Nur die Beförderung trifft einen einzelnen Trupp, und auch der steigt bloß eine Stufe auf. Angeboten wird nur, was zu deinem Heer passt.

| Verstärkung | Wirkung |
| Kriegskasse | 4 Denare extra |
| Neue Schilde | Schwere: 12 % mehr Leben im ganzen Feldzug |
| Geschliffene Schwerter | Schwere: 12 % mehr Schaden im ganzen Feldzug |
| Leichtes Gepäck | Leichte: 12 % mehr Tempo und Schaden |
| Pfeilmacher | Fernkämpfer: 15 % mehr Schaden |
| Remonten | Kavallerie: 15 % mehr Leben |
| Offenes Gelände | Kavallerie: 25 % härterer Ansturm |
| Werber | 2 Trupps mehr anwerben in dieser Schlacht |
| Lagebesprechung | 4 Umstellungen mehr in dieser Schlacht |
| Ausbilder | Die nächste Ausbildung ist kostenlos |
| Beförderung | Der erfahrenste Trupp steigt kostenlos eine Stufe auf |
| Adlerwache | Deine Feldzeichen halten doppelt so viel aus |
| Hornbläser | Deine Befehle wirken 40 % länger |

## 6. Aufstellung
- Das Feld hat 16 × 16 Felder. Rom stellt in den Reihen 11 bis 15 auf, der Gegner in 0 bis 4.
- Berittene dürfen an den Flanken drei Reihen weiter vor, wenn ihre linke Spalte 0 bis 2 oder 12 bis 14 ist.
- Ein Trupp belegt zwei Felder nebeneinander. Wasser ist gesperrt, Wald für Berittene.
- In der hintersten Reihe stehen je Seite zwei Feldzeichen, in den Spalten 4 und 11.
- Du siehst beim Aufstellen das ganze alte Heer des Gegners. Seine neuen Trupps, Umstellungen und Ausbildungen siehst du erst, wenn die Schlacht beginnt. Er plant mit demselben Wissen über dich.

Startheere:
| Paket | Trupps |
| Zehnte Legion | 4 Legionär, 1 Vierte Linie, 2 Speerwerfer, 2 Kreter |
| Hilfstruppen | 2 Legionär, 1 Vierte Linie, 2 Kreter, 2 Balearer, 2 Speerwerfer |
| Reiterflügel | 3 Legionär, 2 Gall. Reiter, 1 Germ. Reiter, 2 Vorkämpfer |

| Gegner | Feldherr | Schlachtfeld | Startheer |
| Gallier | Vercingetorix, 52 v. Chr. | Ebene von Alesia | 4 Krieger, 1 Nervier, 2 Speerwerfer, 2 Bogenschütze |
| Germanen | Ariovist, 58 v. Chr. | Waldrand im Elsass | 4 Speerträger, 3 Läufer, 1 Framenwerfer, 1 Suebenreiter |
| Britannier | Cassivellaunus, 54 v. Chr. | Übergang an der Themse | 3 Gefolgsmann, 3 Waidkrieger, 2 Schleuderer, 1 Streitwagen |
| Pompeianer | Pompeius, 48 v. Chr. | Pharsalos am Enipeus | 4 Legionär, 3 Thraker, 1 Bogenschütze, 1 Pomp. Reiter |
| Pontier | Pharnakes, 47 v. Chr. | Tal vor Zela | 3 Phalangit, 2 Speerwerfer, 1 Bosporaner, 1 Sichelwagen |
| Numider | Juba, 46 v. Chr. | Landenge von Thapsus | 3 Legionär, 2 Läufer, 1 Bogenschütze, 3 Num. Reiter |
| Parther | Orodes, Was wäre wenn, 44 v. Chr. | Steppe am Euphrat | 3 Speerträger, 3 Bogenreiter, 1 Kataphrakt, 1 Pfeilkamel |

Jedes Schlachtfeld gibt es auch gespiegelt. Der Startwert entscheidet das für den ganzen Feldzug.

## 7. Kampf
- Der Kampf rechnet in Takten von 0,05 Sekunden. Jeder Soldat ist einzeln auf dem Feld.
- Ein Trupp marschiert in Reih und Glied auf dem kürzesten freien Weg zum nächsten Gegner. Der Weg führt um Wasser herum und für Berittene um Wald. Kommt ein Gegner näher als 2,1 Felder, greifen die Soldaten einzeln an.
- Leben und Schaden je Soldat: Tabellenwert × Stufenfaktor aus Abschnitt 3; Leben zusätzlich × 2,3.

| Regel | Wirkung |
| Berittene gegen Fußtruppen ohne Speer | Schaden × 1,6 |
| Speerträger gegen Berittene | Schaden × 2 bis 2,4, und der Ansturm entfällt |
| Leichte gegen Fernkämpfer, Wagen und Elefanten | Schaden × 1,5 |
| Angriff in den Rücken | Schaden × 1,5 |
| Schild von vorn | Fernangriffe × 0,5 bis 0,6. Balearer schlagen mit Bleikugeln hindurch |
| Fernangriff auf locker stehende Leichte | × 0,75 |
| Ansturm | Der erste Hieb nach 0,9 Sekunden Lauf trifft mit dem Ansturmwert der Einheit |
| Wurfsalve der Legionäre | ein Pilum je Mann mit 1,8-fachem Schaden, bevor der Nahkampf beginnt |
| Flucht | Ein Trupp mit höchstens einem Viertel seiner Leute flieht. Nervier und Elefanten fliehen nie |
| Erschöpfung | Ab Sekunde 38 steigt aller Schaden um 6 Prozentpunkte je Sekunde |
| Zeitlimit | 75 Sekunden. Dann gewinnt, wer mehr von seinem Heer übrig hat. Unter 2 Prozentpunkten Unterschied ist es ein Unentschieden |

Feldzeichen: Fällt eines, ist das Heer 9 Sekunden lang erschüttert, mit × 0,8 Tempo und × 0,75 Schaden. Deshalb lohnen sich Angriffe über die Flanke.

Besondere Trupps: Germanische Reiter springen nach dem Ansturm ab. Streitwagen, Bogenreiter und Numider weichen Nahkämpfern aus. Elefanten werden unter 40 Prozent Leben wild und treffen auch eigene Leute. Nervier schlagen halbiert um 60 Prozent härter zu. Bogenreiter schießen neben Pfeilkamelen ein Viertel schneller.

## 8. Befehle
Jeder Befehl gilt sofort für das ganze Heer und geht einmal je Schlacht. Tasten 1, 2 und 3.

| Befehl | Wirkung | Guter Moment |
| Sturm | 6 Sekunden, Tempo und Schaden × 1,35 | wenn die Linien stehen und sein Sturm vorbei ist |
| Schilde hoch | 6 Sekunden, halber Schaden, Tempo × 0,6, eigener Schaden × 0,9 | sobald er stürmt oder ein Pfeilhagel kommt |
| Sammeln | Fliehende kehren um und fliehen nicht noch einmal, alle Lebenden bekommen 35 Prozent Leben zurück | wenn mehrere Trupps fliehen |

Der Gegner hat dieselben Befehle. Sie erscheinen als Schriftzug auf dem Feld.

## 9. Gelände
| Gelände | Wirkung |
| Wasser | unpassierbar |
| Brücke | volles Tempo, Berittene × 0,9 |
| Furt | Tempo × 0,6, Berittene × 0,55. Wer darin steht, nimmt 25 Prozent mehr Schaden |
| Wald | Fußtruppen Tempo × 0,65 und halber Schaden durch Fernangriffe. Für Berittene gesperrt |
| Hügel | Tempo × 0,85, Berittene × 0,8. Fernkämpfer reichen 1 Feld weiter. 25 Prozent mehr Schaden gegen Ziele, die tiefer stehen |

Gefallene, Pfeile und Speere bleiben auf dem Boden liegen und verblassen von Schlacht zu Schlacht.

## 10. Computergegner
Der Gegner baut sein Heer nach denselben Regeln aus. Er denkt sich Pläne aus, spielt sie im Kopf gegen einen vorgestellten Gegenplan durch und nimmt den besten.
| Leicht | 1 Plan |
| Normal | 5 Pläne |
| Schwer | 14 Pläne gegen je 2 Gegenpläne, dazu 1 Denar mehr je Schlacht |

## 11. Fortschritt
- Jeder beendete Feldzug erhöht beim Gegner `won` oder `lost`. `best` speichert den Sieg auf der höchsten Schwierigkeit; bei Gleichstand zählt die kleinere Schlachtenzahl. Eine Niederlage verändert `best` nicht.
- Ein Veteranenplatz entsteht ab dem ersten besiegten Gegner, zwei ab dem dritten. Mehrere Siege gegen denselben Gegner zählen nur einmal.
- Nach einem Sieg darfst du einen der drei Trupps mit den meisten Kills auswählen; jede Einheit kommt höchstens einmal vor, bei Gleichstand zählt der ältere Trupp. Die Wahl ist optional. Ist alles belegt, ersetzt du einen bestehenden Veteranen oder behältst alles.
- Veteranen erhalten einen eindeutigen Namen ihrer Gattung und beginnen künftige Feldzüge auf Stufe 2. Sie ersetzen im Startheer denselben Trupp, sonst einen derselben Gattung, sonst den ersten. Der Gegner bringt auf Normal gleich viele Veteranen mit, auf Schwer einen mehr, auf Leicht keine.
- Hast du alle sieben Gegner besiegt, lautet die Siegesmeldung `Caesar hat alle besiegt!`.

## 12. Einheiten
LP und Schaden gelten je Soldat auf Stufe 1, vor den Faktoren aus Abschnitten 3 und 7.

### Rom
| Einheit | Gattung | Denare | Mann | LP | Schaden | Reichweite | Tempo | Besonderheit |
| Legionär | Schwere | 3 | 10 | 14 | 3,2 | Nahkampf | 1,15 | Wirft vor dem Aufprall eine Salve Pila. Der Schild fängt Pfeile ab. |
| Vierte Linie | Schwere | 3 | 10 | 14 | 2,9 | Nahkampf | 1,15 | Der Speerwall bricht jeden Ansturm. |
| Vorkämpfer | Leichte | 2 | 8 | 11 | 3,4 | Nahkampf | 1,45 | Kämpft neben Reitern schneller und härter. |
| Speerwerfer | Leichte | 2 | 8 | 8 | 3,3 | 2,7 | 1,45 | Wirft aus der Distanz und weicht vor Nahkämpfern zurück. |
| Kreter | Fernkämpfer | 3 | 8 | 6 | 3,9 | 5,6 | 1,15 | Größte Reichweite. Von einem Hügel ein Feld weiter. |
| Balearer | Fernkämpfer | 3 | 8 | 7 | 3,4 | 4,4 | 1,15 | Bleikugeln schlagen durch Schilde. |
| Gall. Reiter | Kavallerie | 4 | 5 | 28 | 5,8 | Nahkampf | 2,5 | Harter Ansturm nach kurzem Anlauf. |
| Germ. Reiter | Kavallerie | 4 | 5 | 38 | 7,4 | Nahkampf | 2,3 | Springt nach dem Ansturm ab und kämpft zu Fuß weiter. |

### Gallier
| Einheit | Gattung | Denare | Mann | LP | Schaden | Reichweite | Tempo | Besonderheit |
| Krieger | Schwere | 3 | 12 | 12 | 3 | Nahkampf | 1,25 | Zwölf Mann mit langen Schilden. |
| Nervier | Schwere | 4 | 10 | 16,5 | 3,3 | Nahkampf | 1,15 | Flieht nie. Halbiert kämpft der Trupp mit 60 % mehr Schaden. |
| Speerwerfer | Leichte | 2 | 8 | 8 | 3,3 | 2,6 | 1,45 | Wirft aus der Distanz und weicht zurück. |
| Bogenschütze | Fernkämpfer | 3 | 8 | 7 | 3,5 | 4,9 | 1,15 | Solide Reichweite. |
| Adelsreiter | Kavallerie | 5 | 5 | 34 | 7 | Nahkampf | 2,5 | Der härteste Ansturm Galliens. |

### Germanen
| Einheit | Gattung | Denare | Mann | LP | Schaden | Reichweite | Tempo | Besonderheit |
| Speerträger | Schwere | 3 | 12 | 9,6 | 2,4 | Nahkampf | 1,15 | Der Speerwall bricht jeden Ansturm. |
| Läufer | Leichte | 2 | 8 | 9,6 | 3,3 | Nahkampf | 1,8 | Sehr schnell, neben Reitern noch schneller. |
| Framenwerfer | Leichte | 3 | 8 | 9 | 5,4 | 2,1 | 1,45 | Kurze, harte Würfe. |
| Suebenreiter | Kavallerie | 4 | 5 | 37 | 7 | Nahkampf | 2,3 | Springt nach dem Ansturm ab. |

### Britannier
| Einheit | Gattung | Denare | Mann | LP | Schaden | Reichweite | Tempo | Besonderheit |
| Gefolgsmann | Schwere | 3 | 10 | 14,5 | 3,4 | Nahkampf | 1,15 | Kern des britannischen Heeres. |
| Waidkrieger | Leichte | 2 | 12 | 7,5 | 2,8 | Nahkampf | 1,6 | Zwölf schnelle Krieger ohne Rüstung. |
| Schleuderer | Fernkämpfer | 3 | 8 | 6,5 | 2,8 | 4,2 | 1,15 | Schnelle Würfe, kurze Reichweite. |
| Streitwagen | Kavallerie | 4 | 3 | 40 | 6,5 | 2,6 | 2,6 | Wirft im Vorbeifahren und weicht aus. |

### Pompeianer
| Einheit | Gattung | Denare | Mann | LP | Schaden | Reichweite | Tempo | Besonderheit |
| Legionär | Schwere | 3 | 10 | 14 | 3,2 | Nahkampf | 1,15 | Dieselbe Schule wie deine Legionäre, samt Pila. |
| Thraker | Leichte | 2 | 8 | 10 | 3,4 | 2,4 | 1,45 | Wirft und weicht zurück. |
| Bogenschütze | Fernkämpfer | 3 | 8 | 6 | 3,7 | 5,2 | 1,15 | Weite Schüsse. |
| Pomp. Reiter | Kavallerie | 4 | 5 | 25 | 5,4 | Nahkampf | 2,5 | Labienus lässt sie an der Flanke angreifen. |

### Pontier
| Einheit | Gattung | Denare | Mann | LP | Schaden | Reichweite | Tempo | Besonderheit |
| Phalangit | Schwere | 4 | 12 | 13 | 2,8 | Nahkampf | 0,9 | Langsam, aber mit den längsten Lanzen. |
| Speerwerfer | Leichte | 2 | 8 | 9 | 3,6 | 2,6 | 1,45 | Wirft und weicht zurück. |
| Bosporaner | Fernkämpfer | 3 | 8 | 7 | 3,6 | 5 | 1,15 | Solide Reichweite. |
| Sichelwagen | Kavallerie | 5 | 3 | 38 | 8 | Nahkampf | 2,8 | Trifft mehrere Soldaten zugleich. |

### Numider
| Einheit | Gattung | Denare | Mann | LP | Schaden | Reichweite | Tempo | Besonderheit |
| Legionär | Schwere | 3 | 10 | 13 | 2,9 | Nahkampf | 1,15 | Nach römischem Vorbild gedrillt. |
| Läufer | Leichte | 2 | 8 | 11 | 4,2 | Nahkampf | 1,8 | Sehr schnell, neben Reitern noch schneller. |
| Bogenschütze | Fernkämpfer | 3 | 8 | 6 | 3,6 | 5 | 1,15 | Solide Reichweite. |
| Num. Reiter | Kavallerie | 3 | 5 | 14 | 4,4 | 2,4 | 2,9 | Wirft, weicht aus und kommt zurück. |
| Elefant | Kavallerie | 6 | 2 | 95 | 8,5 | Nahkampf | 1,25 | Wird schwer verletzt wild und trampelt auch eigene Leute nieder. |

### Parther
| Einheit | Gattung | Denare | Mann | LP | Schaden | Reichweite | Tempo | Besonderheit |
| Bogenreiter | Fernkämpfer, beritten | 4 | 5 | 16 | 4,2 | 4,2 | 2,7 | Schießt im Zurückweichen. Neben Pfeilkamelen ein Viertel schneller. |
| Kataphrakt | Kavallerie | 6 | 5 | 42 | 6,8 | Nahkampf | 1,9 | Mann und Pferd in Eisen. |
| Pfeilkamel | Leichte, beritten | 2 | 3 | 26 | 5 | Nahkampf | 1,6 | Bringt den Bogenreitern Pfeile. |
| Speerträger | Schwere | 2 | 10 | 11,5 | 2,7 | Nahkampf | 1,15 | Billiger Speerwall. |

## 13. Speicherstand

- Der gemeinsame Speicherstand liegt unter `caesars-feldzug-2` und enthält Version 2, den laufenden Feldzug oder `null`, Fortschritt je Gegner, höchstens zwei Veteranen sowie Einstellungen für Tempo, Ton, Hinweise und bereits gezeigte Hinweise (`settings.seen`).
- Beim Laden werden JSON, Version, Feldzug, Veteranen und Einstellungen geprüft. Kaputte oder unbekannte Daten ergeben einen leeren Speicherstand; ein ungültiger Feldzug wird einzeln zu `null`, der übrige Stand bleibt erhalten. Lese- und Schreibfehler werden abgefangen.
- Ist nur der alte Schlüssel `caesars-feldzuege-v1` vorhanden, wird ausschließlich der Fortschritt migriert. Ein alter Eintrag mit `defeated === true` zählt als ein gewonnener Feldzug. Der alte Eintrag bleibt bestehen.
- Gespeichert wird bei jeder Änderung in der Aufstellung, nach jeder Schlacht, bei jeder Veteranenwahl und bei jeder Einstellung. Ein in der Aufstellung gezeigter Hinweis wird sofort übernommen; Kampfhinweise und in dieser Phase geänderte Hinweis-Einstellungen erst nach der Schlacht oder beim Verlassen des Kampfs. Während einer Schlacht wird der laufende Feldzug nicht gespeichert; nach einem Neuladen beginnt daher wieder die Aufstellung derselben Schlacht.

## 14. Schlachtbericht und Einstiegshilfe
- Auf jeder Ergebniskarte öffnet `Bericht` zwei Tabellen mit den sechs Trupps je Seite, die den meisten Schaden verursachten, absteigend sortiert. Angezeigt werden Trupp, Schaden, Besiegte und Überlebende. Nach einer Niederlage oder einem Unentschieden nennt ein Zusatztipp die schadenstärkste gegnerische Einheit und ihre Schwäche aus `NOTES`; nach einem Sieg entfällt er.
- Hinweise erscheinen nur bei `settings.hints === true`, höchstens einer gleichzeitig und jeder Schlüssel höchstens einmal pro Speicherstand in `settings.seen`. `Keine Hinweise` schaltet alle dauerhaft ab. Während der Schlacht verschwindet ein Hinweis nach 6 Sekunden von selbst, ohne den Kampf anzuhalten. Ein Neuladen mitten im Kampf kann einen noch nicht übernommenen Kampfhinweis erneut anzeigen.

| Schlüssel | Auslöser |
| `place` | Aufstellung der ersten Schlacht vor dem ersten Anwerben |
| `flank` | Nach dem ersten angeworbenen Trupp in Schlacht 1 |
| `shields` | Laufender gegnerischer Sturm, eigener Befehl Schilde hoch noch frei |
| `storm` | Schlacht 1, über 40 % der eigenen Trupps kämpfen, Gegnersturm verbraucht |
| `rally` | Mindestens drei eigene Trupps fliehen |
| `grow` | Aufstellung der zweiten Schlacht nach der Verstärkungswahl |
| `level` | Ein eigener Trupp kann in der Aufstellung aufsteigen |

## 15. Balance-Messung
`scripts/balance.mjs` ist die byteidentische Prototyp-Vorlage und verändert keine Spielregeln. Die vier vollständigen Messreihen, Richtwerte, Abweichungen, Laufzeiten und Schaden-je-Denar-Werte aller 38 Einheiten stehen in [docs/BALANCE_REPORT.md](BALANCE_REPORT.md). Auf Normal mit `konter` liegt keine Abweichung über 15 Prozentpunkten; es wurden keine Werte geändert.
