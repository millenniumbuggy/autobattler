# Game Design Document

## Vision

Eine kompakte Browser-Serie aus zehn Partien zwischen Rom und einer am Startbildschirm gewählten gegnerischen Fraktion. Es gibt keine erzählte Kampagne; der übergeordnete Fortschritt besteht darin, alle Fraktionen aus `FACTION_ORDER` zu besiegen. Beide Seiten verwenden eigene Armeen aus jeweils acht konkreten Einheiten. Rom startet mit zwei Einheiten je Klasse auf acht frei besetzbaren Plätzen; jeder Platz darf jede römische Einheit tragen, jede Klasse bleibt bei mindestens 1 und höchstens 4 Einheiten. Vor Partie 1 sind beliebig viele Änderungen erlaubt, ab Partie 2 ist ein rücknehmbarer, auch klassenübergreifender Platztausch erlaubt. In Partie 1 ist die gegnerische Formation von Beginn an sichtbar. Ab Partie 2 stellt der Sieger der letzten Partie zuerst auf; nach einem Unentschieden bleibt die Reihenfolge gleich. Stellt Rom zuerst auf, bleibt der Gegner bis zur fertig gemeldeten eigenen Aufstellung verdeckt und antwortet dann auf die echte Formation. Nach der Aufstellung wird um die Initiative gewürfelt; danach läuft der Kampf sichtbar und vollständig automatisch ab. Einheiten sammeln über die Serie hinweg Erfahrung und werden stärker. Nach einem Seriensieg können ausgewählte Veteranen mit höchstens 50 EP und ihrem Namen in die nächste Serie mitgehen; spätere Gegner erhalten nach festen Regeln eigene Veteranen.

## Fraktionsauswahl und Gesamtfortschritt

- Der Startbildschirm erzeugt für jeden Eintrag aus `FACTION_ORDER` eine Karte mit Name, Feldherr, Schauplatz, Zeit, `intro`, `hint`, Schwierigkeit, Einheitensprites, bisherigem Ergebnis und einer Auswahl für den KI-Grad `easy`, `normal` oder `hard`. Die Fraktions-`difficulty` wird getrennt davon als jeweils so viele `●`-Symbole wie der Zahlenwert von 1 bis 5 angezeigt; die Gallier haben Schwierigkeit 1 und stehen vor den Germanen und Pontiern mit Schwierigkeit 2, den Britanniern und Pompeianern mit Schwierigkeit 3 sowie den Numidern mit Schwierigkeit 4 und den Parthern mit Schwierigkeit 5 in `FACTION_ORDER`.
- Oben steht die Zahl besiegter Fraktionen aus `FACTION_ORDER.length`. Der Status lautet `Noch nicht gespielt`, `Besiegt <Rom> : <Gegner>` oder nach einer Niederlage `Zuletzt verloren <Rom> : <Gegner>`; auch ein Unentschieden kann als letzter Stand erscheinen. Nach einem Sieg zeigt die Karte außerdem den höchsten Grad, auf dem die Fraktion besiegt wurde. Ein späterer Sieg auf einem niedrigeren Grad ersetzt weder diesen Höchstgrad noch dessen gespeicherten Endstand.
- Nur `campaignWinner === 'player'` setzt eine Fraktion auf `defeated`. Eine spätere verlorene Revanche löscht weder diesen Sieg noch dessen gespeicherten Endstand. Besiegte Fraktionen bleiben auswählbar.
- `isGameCompleted` ist genau dann true, wenn `FACTION_ORDER` nicht leer ist und jeder Eintrag besiegt ist. Der erste Sieg, der diesen Zustand herstellt, öffnet statt des normalen Serienendes einen Triumph-Bildschirm mit allen Endständen.
- Das normale Serienende zeigt Endstand, Schwierigkeitsgrad, die römische Einheit mit den meisten Kills und einen Schlusssatz mit dem gegnerischen Feldherrn. Nach einem Sieg führt `Veteranen wählen` zur Veteranenauswahl auf dem Startbildschirm; nach Niederlage oder Unentschieden startet `Revanche` dieselbe Fraktion mit demselben Grad neu. `Zur Auswahl` kehrt in beiden Fällen zum Startbildschirm zurück.

## Laufende Serie und Speicherstand

- Die Serienübersicht enthält immer zehn Einträge. Siege tragen ✓, Niederlagen ✕ und Unentschieden ═ zusätzlich zu ihren Farben; offene und aktuelle Partien haben eigene Symbole.
- Der gegnerische `hint` bleibt sichtbar. Gegnereinheiten im Roster bleiben auch während der Animation auswählbar und zeigen Name, Klasse, Werte, Fähigkeit oder `Keine Fähigkeit`, Beschreibung sowie die Regeln ihrer wirksamen Klasse. Mit einer ausgewählten Einheit zeigt derselbe Detailbereich die Schadens-Explanation für einen per Mauszeiger oder Tipp gewählten Gegner.
- Regulär werden immer zehn Partien gespielt. `Serie aufgeben` fragt mit `confirm` nach, verbucht die Serie für die gewählte Fraktion als verloren und kehrt zur Auswahl zurück. Ein neuer Herausforderung-Klick bei einer gespeicherten laufenden Serie fragt ebenfalls und verwirft sie nicht still.
- `src/storage.js` kapselt alle Zugriffe auf `localStorage` unter `caesars-feldzuege-v1`. Das Datenobjekt enthält Version, normalisierten Fortschritt je Fraktion einschließlich `bestDefeatedDifficulty`, `veterans`, `veteranNameCount`, `pendingVeteranChoice` und die laufende Serie einschließlich `difficulty`, `deploysFirst`, `enemyRevealed`, `rngState`, `aiRngState`, `formationHistory`, `startXp` und aller Roster-/Partiendaten. `STORAGE_VERSION` bleibt 1 und jede Serie speichert `rulesVersion = 3`. Fehlt der Wert oder ist er kleiner, wird nur die laufende Serie verworfen und einmal „Die laufende Serie stammt aus einer älteren Version und wurde beendet.“ gemeldet; besiegte Fraktionen, Bestwerte, Veteranen und eine offene Veteranenwahl bleiben erhalten. Ältere Fortschrittdaten ohne neue optionale Felder bleiben lesbar. Beim Laden müssen `type` und `unitKey` in Roster und aktiver Einheit zusammenpassen; bei einem Widerspruch hat `unitKey` Vorrang und `type` wird auf `UNITS[unitKey].type` gesetzt.
- Gespeichert wird zu Beginn jeder Aufstellung und nach jeder beendeten Partie. Andere Phasen werden vom Speichermodul übersprungen. Nach einem Neuladen während des Kampfes beginnt daher die letzte gespeicherte Aufstellung mit demselben nächsten Würfelwurf; ein gespeichertes Partieende kann direkt als Ergebnis fortgesetzt werden. Ist `deploysFirst === 'player'` und `enemyRevealed === false`, setzt `campaignForSave` in ausschließlich der serialisierten Kopie alle aktiven gegnerischen `row`- und `col`-Werte auf `null`. Der Originalzustand und das KI-Gedächtnis bleiben unverändert.
- Beim Start wird `Serie fortsetzen` nur für eine laufende, nicht abgeschlossene Serie angeboten. `Fortschritt löschen` fragt nach und entfernt Fortschritt, Veteranen, offene Veteranenwahl sowie laufende Serie.
- Lese-, Schreib- und Löschfehler sowie ungültiges JSON oder strukturell ungültige Spielstände werden abgefangen. Das Spiel läuft ohne Speicherstand weiter und meldet das Problem nur einmal.

## Veteranen und Serienübernahme

### Auswahl nach einem Seriensieg

1. Nach einem Sieg durch Rom wird `progress.pendingVeteranChoice` mit `factionKey`, `slots` und acht `candidates` gefüllt. Die gerade besiegte Fraktion zählt mit: Bei insgesamt 1 oder 2 besiegten Fraktionen ist `slots = 1`, ab 3 ist `slots = 2`.
2. Jeder Kandidat enthält `unitKey`, `xp`, `level` und `kills` sowie bei einem bereits aktiven Veteranen dessen `name`. Die Kandidaten sind absteigend nach EP sortiert; bei Gleichstand bleibt die Rosterreihenfolge erhalten. Die obersten `slots` Kandidaten sind in der Oberfläche vorausgewählt.
3. Ein Veteran nimmt höchstens `VETERAN_XP_CAP = 50` EP mit. Darunter bleibt der Wert unverändert. Die Stufe richtet sich weiter nach allen EP; 50 EP ergeben Stufe 3.
4. `takeVeterans` ersetzt mit der neuen Auswahl die komplette bisherige Liste. Nicht gewählte bisherige Veteranen verlassen die Truppe. Auch weniger als `slots` oder keine Auswahl ist erlaubt. Kills und `series` werden bei Wiederwahl fortgeschrieben.
5. Niederlage, Unentschieden und Aufgeben verändern `progress.veterans` und `veteranNameCount` nicht. Sie gehen mit dem alten Stand in die nächste Serie.

Das Ergebnisfenster enthält nach einem Sieg „Wähle, wer dich in die nächste Serie begleitet.“ und den Hauptknopf `Veteranen wählen`. Der Startbildschirm zeigt solange die Wahl offen ist oben `Veteranen wählen`, acht Karten mit Bild, Name, Stufe, EP und Kills, die mitgehende EP-Zeile, den Stand `x von y gewählt` und `Übernehmen`. `Herausfordern` und ein neuer Serienstart sind gesperrt und nennen den Grund. Die offene Wahl wird mit Version 1 gespeichert und nach einem Neuladen wieder angezeigt. Nach `Übernehmen` erscheint `Deine Veteranen` mit Bild, Name, Einheit, Stufe, Serien und Kills.

### Anfangsplätze und feste Einheiten

- `createCampaign` verwendet `veterans = []` und `enemyVeterans = 0` als Standards. Ohne diese Optionen bleiben die bisherigen Startwerte erhalten.
- Zu Serienbeginn besetzt jeder römische Veteran den ersten freien Platz seiner Klasse mit `unitKey` und EP. Alle anderen Plätze beginnen mit 0 EP. Rosterplatz und aktive Einheit tragen `veteran: { name }`; beim Gegner lautet der Name `null`.
- Ein Veteran behält seine Einheit die ganze Serie. `setUnitLoadout` und `setEnemyUnitLoadout` lehnen einen Wechsel seines Platzes ab, die Loadout-Oberfläche deaktiviert die Optionen mit Begründung und `swapUnitCandidate` sowie `validCandidateArmy` nehmen ihn nicht in KI-Tauschkandidaten auf.
- Jeder Rosterplatz speichert `startXp`. `getRosterXp` summiert `xp - startXp`; damit zählen für den Gleichstand nach Siegen nur die in dieser Serie gesammelten EP. Die Stufe wird weiterhin aus dem gesamten `xp`-Wert gebildet.

### Gegnerische Veteranen

Maßgeblich ist die Zahl besiegter Fraktionen vor Serienbeginn ohne die aktuelle Fraktion. Jeder gegnerische Veteran hat 50 EP und damit Stufe 3. Der erste ist die erste Einheit mit `type === 'cavalry'` in der Startarmee. Der zweite ist die erste mit `type === 'heavy'`; gibt es keine, die erste mit `type === 'archer'`.

| Besiegt vor der Serie | Tabellenwert | Leicht / Normal | Schwer |
| --- | ---: | ---: | ---: |
| 0 bis 2 | 0 | 0, begrenzt auf die eigene Veteranenzahl | 1 |
| 3 bis 4 | 1 | 1, begrenzt auf die eigene Veteranenzahl | 2 |
| 5 und mehr | 2 | 2, begrenzt auf die eigene Veteranenzahl | 2 |

Auf Schwer kommt immer einer zum Tabellenwert hinzu, höchstens jedoch zwei, auch wenn Rom weniger oder keine Veteranen hat. Jede Fraktionskarte zeigt die Zahl für den gerade ausgewählten Grad; `createGame` verwendet dieselbe reine Berechnung aus `src/veterans.js`.

### Namen und Progress-Daten

Neue Veteranen erhalten den nächsten Namen aus `VETERAN_NAMES` ihrer Klasse. Nach dem Listenende beginnt die Reihe vorn. Wiedergewählte aktive Veteranen behalten ihren Namen; aktive Veteranen tragen nie denselben Namen, deshalb werden vergebene Namen beim Wrap-around übersprungen. `progress.veteranNameCount` zählt die vergebenen Namen je Klasse.

- `heavy`: Titus Pullo, Lucius Vorenus, Publius Sextius Baculus, Cassius Scaeva, Gaius Crastinus
- `light`: Lucius Fabius, Marcus Petronius, Quintus Lucanius, Titus Balventius
- `cavalry`: Gaius Volusenus, Quintus Atius Varus, Lucius Aemilius, Piso der Aquitanier
- `archer`: Kydon, Nikandros, Aristion, Dexion

`progress.veterans` enthält höchstens zwei Einträge der Form `{ unitKey, name, xp, kills, series }`. `progress.pendingVeteranChoice` ist `null` oder `{ factionKey, slots, candidates }`. `normalizeProgress` ergänzt fehlende Felder mit leerer Liste, genullten Namenzählern und `null`. Ungültige Veteraneneinträge werden einzeln verworfen; doppelte aktive Namen und mehr als zwei Einträge werden nicht übernommen. Alte Fortschritts- und Veteranendaten bleiben mit `STORAGE_VERSION = 1` lesbar; laufende Serien werden nur ab `rulesVersion = 3` übernommen. `normalizeCampaign` ergänzt fehlendes `startXp` mit 0 und verwirft ungültige `veteran`-Marker einzelner Einheiten.

Auf dem Feld und in `Armeen & Erfahrung` steht ein goldener Stern neben der Stufe. Die Truppendetails nennen unter `Name` den Veteranennamen beziehungsweise beim Gegner `Veteran`.

## Schlachtfeld und Roster

- Das Feld besteht aus `BOARD_ROWS = 16` Reihen für die Tiefe und `BOARD_COLS = 10` Spalten für die Breite; `MAX_COMBAT_ROUNDS = 20`.
- Jede Seite hat drei eigene Aufstellungsreihen: Der Gegner steht in Reihe 0 bis 2 rechts, Rom in Reihe 13 bis 15 links. Vorn ist für Rom `row - 1` und damit nach rechts, für den Gegner `row + 1` und damit nach links; `col` läuft von 0 bis 9.
- Die logische Zeichenfläche ist 1024 × 640 px bei 64 px je Zelle. A–J stehen am linken Rand, die Zahlen 1–16 von links nach rechts am oberen Rand. Beide Aufstellungszonen sind leicht getönt und haben einen gestrichelten Rand.
- Ab 1200 px enthält eine schmale Kopfzeile Partie, Spielstand, Phase, Initiative und 20 Rundenzellen. Das Feld links ist höchstens 1100 px breit und wird bei geringer Viewport-Höhe zusätzlich begrenzt, damit es mit der Kopfzeile auch bei 800 px ohne Scrollen passt. Direkt darunter liegt die feste `#commandTable`; rechts stehen Truppendetails, Armeen & Erfahrung und Kampfbericht separat scrollbar. Unter 1200 px stehen alle Bereiche untereinander.
- Pro Seite stehen immer genau 8 Einheiten auf dem Feld. Rom startet mit zwei Plätzen je Klasse, darf diese aber frei auf alle acht römischen Einheiten verteilen; jede Klasse braucht danach mindestens `ROMAN_CLASS_MIN = 1` und darf höchstens `ROMAN_CLASS_MAX = 4` Einheiten haben. Die Zusammensetzung einer gegnerischen Fraktion kommt aus deren `army` und unterliegt diesen römischen Klassenlimits nicht.
- Die gallische Startarmee verwendet zweimal jede Klasse; dies ist keine allgemeine Regel für weitere Fraktionen. Nervier sind definiert, aber nicht Teil dieser Startarmee.
- Es gibt keine Karten, kein Training und keine Flankenbefehle.
- Vor Partie 1 dürfen alle römischen Plätze frei besetzt und die Einheiten innerhalb der drei eigenen Aufstellungsreihen auf freie Felder verlegt werden.
- Ab Partie 2 beginnt Rom mit der Armee und Formation vom vorherigen Initiative-Wurf. Die Formation darf weiterhin frei verlegt werden; `Standardaufstellung` setzt nur die Positionen zurück.
- `deploysFirst` ist in Partie 1 `enemy`. `prepareNextBattle` setzt es nach einem entschiedenen Parteisieg auf `player` oder `enemy`; nach `draw` bleibt es unverändert. Über dem Feld steht immer, wer warum zuerst aufstellt.
- Stellt der Gegner zuerst auf, plant und deckt er seine Formation wie bisher vor der römischen Aufstellung auf. Stellt Rom zuerst auf, gilt `enemyRevealed = false`: Der Renderer lässt gegnerische Einheiten sowie deren Bewegungs-, Angriffs-, EP- und Trümmer-Feedback weg und zeichnet über den drei rechten gegnerischen Aufstellungsreihen einen Schleier mit `<Feldherr> wartet deine Aufstellung ab`. Auch Einheiten mit nicht ganzzahligen Koordinaten werden nicht gezeichnet.
- Das gegnerische Roster bleibt mit Armee, Stufen und Werten auswählbar, aber die Detailansicht lässt `Feld` weg. Nach `Aufstellung beenden` wechselt die App in `aiPlanning`; römische Verlegungen, Loadout-Wechsel, Formationszuweisungen und Initiative-Würfe sind dann unzulässig. Die KI plant gegen die echte aktuelle Formation, deckt auf, meldet einen möglichen Tausch und erst danach folgt der normale Initiative-Wurf.

## Einheiten und Fraktionen

- `src/units.js` definiert konkrete Einheiten mit `unitKey`, Fraktion, Klasse, Namen, Kurzname, Grundwerten, Fähigkeit und Beschreibung. Jeder `shortName` hat höchstens 12 Zeichen und ist innerhalb seiner Fraktion eindeutig. `getUnitDef` nutzt bei fehlendem `unitKey` weiterhin die Klassenwerte aus `UNIT_TYPES`.
- `getMaxHp` und `getUnitStats` lesen die Werte über `getUnitDef`; Stufen- und Klassenboni bleiben davon unberührt. `getEffectiveClass` liegt in `src/units.js` und wird aus `src/engine.js` weiter exportiert, damit `src/formations.js` ohne Kreisimport dieselbe wirksame Klasse verwendet.
- `src/factions.js` enthält Name, Adjektiv, Land, Palette, Feldherr, Zeit, Schauplatz, Intro, taktischen Hinweis, Schwierigkeit, Armeeplätze und Limits. `FACTION_ORDER` bestimmt die Anzeigereihenfolge der gegnerischen Fraktionen.
- `createCampaign({ enemyFaction, difficulty, veterans, enemyVeterans })` speichert die gewählte Fraktion und den KI-Grad; Standards sind `gauls`, `normal`, eine leere Veteranenliste und 0 Gegner-Veteranen. Unbekannte Grade werden mit einer deutschen Fehlermeldung abgelehnt. Das gegnerische Roster und seine Startplätze entstehen aus deren `army`, anschließend werden die Optionen aus `src/veterans.js` angewendet.
- Jede Roster- und Feld-Einheit trägt `unitKey` und `type`. Aktive Einheiten erhalten zusätzlich eine Kopie der Fähigkeit aus ihrer Definition.
- `setUnitLoadout(state, unitId, unitKey)` wechselt einen eigenen römischen Platz nur in der Aufstellungsphase, aber in jede beliebige römische Einheit und damit auch in eine andere Klasse. ID, Position, EP, Stufe und Kills bleiben gleich; die ID behält ihren alten Namen. `unitKey`, `type` in Roster und aktiver Einheit, Fähigkeitskopie und volle LP werden aus der neuen Definition übernommen. Unterschreitet die Quellklasse das Minimum, lautet der Fehler `Jede Klasse braucht mindestens eine Einheit.`; überschreitet die Zielklasse das Maximum, lautet er `Höchstens vier Einheiten je Klasse.` Ein Platz mit `veteran` wird unabhängig davon nicht getauscht.
- `battleStartLoadout` speichert die römische Besetzung zu Partiebeginn. Vor Partie 1 sind beliebig viele Änderungen erlaubt. Ab Partie 2 darf genau ein Platz vom Ausgangswert abweichen, auch in eine andere Klasse; jeder weitere Wechsel wird abgelehnt. Nur die Rückkehr zu diesem Wert nimmt den Tausch zurück und gibt den einen Tausch wieder frei. `loadoutChange` enthält `unitId`, `from` und `to` für die Oberfläche.
- Ohne Veteranenoptionen erstellt eine neue Serie beide Roster erneut auf Stufe 1 ohne EP und Kills. Mit Veteranen gelten die festen Anfangsplätze und `startXp` aus dem Abschnitt „Veteranen und Serienübernahme“.

## Einheiten und Grundwerte

| Einheit | Leben | Schaden | Reichweite | Bewegung | Rolle |
| --- | ---: | ---: | ---: | ---: | --- |
| Leichte Infanterie | 6 | 2 | 1 | 1 | Plänkler vorne und an den Flanken |
| Schwere Infanterie | 10 | 3 | 1 | 1 | Frontlinie im Zentrum |
| Fernkämpfer | 5 | 2 | 3 | 1 | Fernkampf hinter der Front |
| Kavallerie | 8 | 3 | 1 | 2 | Mobile Reserve und Flanken |

Die Klassenwerte bleiben der Fallback ohne `unitKey`. Für Rom gelten folgende konkrete Grundwerte in der Reihenfolge LP, Schaden, Reichweite, Bewegung:

| `unitKey` | Name | Kurzname | Klasse | Werte | Fähigkeit | Beschreibung |
| --- | --- | --- | --- | --- | --- | --- |
| `rome_javelin` | Hilfstruppen-Speerwerfer | Speerwerfer | light | 7, 2, 2, 1 | Plänkeln | Werfen aus der Distanz und weichen aus. Gut gegen schwere Infanterie. |
| `rome_antesignani` | Antesignani | Vorkämpfer | light | 8, 3, 1, 1 | Begleitläufer | Junge, leicht gerüstete Kämpfer. Stark direkt neben eigener Kavallerie. |
| `rome_legionary` | Legionäre | Legionär | heavy | 10, 3, 1, 1 | Wurfsalve +1 | Werfen das Pilum und greifen dann mit dem Schwert an. |
| `rome_fourth_line` | Kohorte der vierten Linie | Vierte Linie | heavy | 11, 3, 1, 1 | Speerwall | Caesars Reserve von Pharsalos. Stoppt Reiter und Anstürme. |
| `rome_cretan_archer` | Kretische Bogenschützen | Kreter | archer | 4, 2, 4, 1 | keine | Größte Reichweite im Spiel, aber zerbrechlich. |
| `rome_balearic_slinger` | Balearische Schleuderer | Balearer | archer | 5, 2, 3, 1 | Bleigeschosse | Bleigeschosse durchschlagen schwere Rüstung. |
| `rome_gallic_rider` | Gallische Hilfsreiter | Gall. Reiter | cavalry | 7, 3, 1, 2 | Ansturm +1 | Harter erster Stoß aus der Bewegung. |
| `rome_german_rider` | Germanische Söldnerreiter | Germ. Reiter | cavalry | 7, 3, 1, 2 | Absitzen | Steigen nach dem ersten Angriff ab und halten lange stand. |

Die Standardbesetzung verwendet je zweimal `rome_javelin`, `rome_legionary`, `rome_cretan_archer` und `rome_gallic_rider`. Alle acht Einheiten stehen von Anfang an auf jedem Platz zur Wahl; doppelte Besetzungen sind erlaubt. Die Truppendetails zeigen alle acht Einheiten gruppiert nach Klasse mit Bild, Name, Kurzwerten und Fähigkeit. Über jeder Gruppe steht die aktuelle Anzahl, zum Beispiel `Schwer 3 von 4`; die aktive Einheit ist hervorgehoben, nicht erlaubte Einheiten sind deaktiviert und nennen den Grund als `title`.

Für die Gallier gelten folgende konkrete Werte; jede Einheit hat Höchstzahl 3:

| `unitKey` | Name | Kurzname | Klasse | Werte | Fähigkeit |
| --- | --- | --- | --- | --- | --- |
| `gaul_javelin` | Gallische Speerwerfer | Speerwerfer | light | 6, 2, 2, 1 | Plänkeln |
| `gaul_warrior` | Stammeskrieger | Krieger | heavy | 10, 3, 1, 1 | Lockere Ordnung |
| `gaul_nervian` | Nervische Krieger | Nervier | heavy | 11, 3, 1, 1 | Kampfrausch +2 |
| `gaul_archer` | Gallische Bogenschützen | Bogenschütze | archer | 5, 2, 3, 1 | keine |
| `gaul_noble_rider` | Adelsreiter | Adelsreiter | cavalry | 8, 3, 1, 2 | Ansturm +1 |

Die Fraktion steht unter Vercingetorix in Alesia im Jahr 52 v. Chr. und hat Schwierigkeit 1. Intro und Hint sind in `src/factions.js` hinterlegt. Die Startarmee enthält in dieser Reihenfolge zwei `gaul_archer` auf 0,5/0,6, zwei `gaul_noble_rider` auf 1,4/1,7, zwei `gaul_warrior` auf 1,5/1,6 und zwei `gaul_javelin` auf 2,3/2,8. `gaul_nervian` fehlt dort, kann aber ab Partie 2 durch den gegnerischen Truppentausch in die Armee kommen.

Für die Germanen gelten folgende Werte; jede Einheit hat Höchstzahl 3:

| `unitKey` | Name | Kurzname | Klasse | Werte | Fähigkeit |
| --- | --- | --- | --- | --- | --- |
| `german_runner` | Begleitläufer | Läufer | light | 8, 3, 1, 1 | Begleitläufer |
| `german_spearman` | Suebische Speerträger | Speerträger | heavy | 12, 3, 1, 1 | Speerwall |
| `german_thrower` | Framenwerfer | Framenwerfer | archer | 8, 3, 2, 1 | keine |
| `german_rider` | Suebische Reiter | Suebenreiter | cavalry | 11, 3, 1, 2 | Absitzen |

Ariovist führt sie im Elsass im Jahr 58 v. Chr. mit Schwierigkeit 2; `germans` ist der zweite Eintrag in `FACTION_ORDER`. Die Palette ist P `#8a6a44`, M `#b9b3a6`, W `#e0b088`, B `#4e3b2a`. Die Startarmee enthält zwei `german_thrower` auf 1,5/1,6, zwei `german_rider` auf 2,2/2,9, zwei `german_spearman` auf 2,5/2,6 und zwei `german_runner` auf 2,3/2,8. Beide Läufer sind zu Rundenbeginn benachbart zu einem Reiter und erhalten Escort. Die Prüfung verwendet weiterhin `type === 'cavalry'`, daher bleibt der Bonus auch nach dem Absitzen bestehen; das Sprite bleibt mit `ZU FUSS` sichtbar.

Für die Britannier gelten folgende Werte:

| `unitKey` | Name | Kurzname | Klasse | Werte | Fähigkeit | Höchstzahl |
| --- | --- | --- | --- | --- | --- | ---: |
| `briton_warrior` | Waidkrieger | Waidkrieger | light | 7, 3, 1, 1 | Lockere Ordnung (`cover`) | 3 |
| `briton_noble` | Adelsgefolge | Gefolgsmann | heavy | 10, 3, 1, 1 | keine | 3 |
| `briton_slinger` | Hügelfort-Schleuderer | Schleuderer | archer | 5, 2, 3, 1 | keine | 3 |
| `briton_chariot` | Streitwagen | Streitwagen | cavalry | 6, 3, 2, 2 | Absitzen | 4 |

Cassivellaunus führt sie an der Themse im Jahr 54 v. Chr. mit Schwierigkeit 3; `britons` folgt auf `germans` in `FACTION_ORDER`. Die Palette ist P `#3f74a8`, M `#c3ccd2`, W `#e3bd98`, B `#6d4a2f`. Das optionale `abilityName` der Waidkrieger lautet `Lockere Ordnung` und ersetzt nur den Anzeigenamen von `cover`. Die Startarmee enthält einen `briton_slinger` auf 0,6, vier `briton_chariot` auf 2,1/2,3/2,8/2,9, einen `briton_noble` auf 1,5 und zwei `briton_warrior` auf 2,5/2,6. Streitwagen greifen mit Reichweite 2 an und behalten diese nach dem Absitzen. Vor dem Absitzen erhalten berittene Angreifer den Reiterbonus gegen sie, danach leichte Angreifer ihren Bonus gegen die effektive schwere Infanterie; die Werte stehen ausschließlich in der zentralen Schadenstabelle. Der Renderer wechselt nach dem ersten Angriff von `briton_chariot` zu `briton_chariot_dismounted`.

Für die Pompeianer gelten folgende Werte:

| `unitKey` | Name | Kurzname | Klasse | Werte | Fähigkeit | Höchstzahl |
| --- | --- | --- | --- | --- | --- | ---: |
| `pompey_thracian` | Thrakische Söldner | Thraker | light | 7, 2, 2, 1 | Plänkeln | 3 |
| `pompey_legionary` | Pompeianische Legionäre | Legionär | heavy | 10, 3, 1, 1 | Wurfsalve +1 | 4 |
| `pompey_archer` | Östliche Bogenschützen | Bogenschütze | archer | 5, 2, 3, 1 | keine | 3 |
| `pompey_rider` | Reiter des Labienus | Pomp. Reiter | cavalry | 7, 3, 1, 2 | Ansturm +2 | 3 |

Gnaeus Pompeius Magnus führt sie in Pharsalos im Jahr 48 v. Chr. mit Schwierigkeit 3; `pompeians` folgt auf `britons` in `FACTION_ORDER`. Die Palette ist P `#d8d0bd`, M `#9aa3a8`, W `#d7a06b`, B `#5f4630` und hebt sich mit hellem P vom Rot Caesars ab. Die Startarmee enthält einen `pompey_archer` auf 1,8, drei `pompey_rider` auf 2,9/2,8/1,9, drei `pompey_legionary` auf 1,4/1,5/1,6 und einen `pompey_thracian` auf 2,2. Nach einer Bewegung kommen Ansturm und Reiterbonus der Reiter gegen `rome_legionary` zusammen; `rome_fourth_line` hebt mit Speerwall beide sowie einen Reiterkeil auf.

Für die Pontier gelten folgende Werte:

| `unitKey` | Name | Kurzname | Klasse | Werte | Fähigkeit | Höchstzahl |
| --- | --- | --- | --- | --- | --- | ---: |
| `pontus_javelin` | Pontische Speerwerfer | Speerwerfer | light | 7, 2, 2, 1 | Plänkeln | 3 |
| `pontus_phalanx` | Pontische Phalanx | Phalangit | heavy | 11, 3, 1, 1 | Speerwall | 4 |
| `pontus_archer` | Bosporanische Bogenschützen | Bosporaner | archer | 6, 2, 3, 1 | keine | 3 |
| `pontus_scythed_chariot` | Sichelwagen | Sichelwagen | cavalry | 5, 5, 1, 2 | Sichelräder | 2 |

Pharnakes II. führt sie in Zela im Jahr 47 v. Chr. mit Schwierigkeit 2; `pontus` folgt auf `pompeians` in `FACTION_ORDER`. Die Palette ist P `#7d3f86`, M `#d0b45c`, W `#c9956a`, B `#5a3b2a`. Die Startarmee enthält zwei `pontus_archer` auf 0,5/0,6, zwei `pontus_scythed_chariot` auf 2,3/2,8, drei `pontus_phalanx` auf 1,4/1,5/1,6 und einen `pontus_javelin` auf 2,5. Ein Sichelwagen wird nach seinem ersten Angriff zerstört. Orthogonale Nachbarn des Hauptziels werden nur bei direktem Nachbarfeld getroffen; ein freies Feld dazwischen schützt. Sterben die letzten Gegner allein durch ihre eigenen Sichelräder, gewinnt Rom durch Vernichtung. Jeder Getroffene erhält einen eigenen Pfeil; nach der Angriffsanimation bleiben für 250 ms Trümmer in M und B auf dem Wagenfeld sichtbar.

Für die Numider gelten folgende Werte:

| `unitKey` | Name | Kurzname | Klasse | Werte | Fähigkeit | Höchstzahl |
| --- | --- | --- | --- | --- | --- | ---: |
| `numidia_runner` | Numidische Läufer | Läufer | light | 7, 3, 1, 1 | Begleitläufer | 3 |
| `numidia_legionary` | Jubas Legionäre | Legionär | heavy | 10, 3, 1, 1 | Wurfsalve +1 | 3 |
| `numidia_archer` | Numidische Bogenschützen | Bogenschütze | archer | 4, 2, 3, 1 | keine | 3 |
| `numidia_rider` | Numidische Reiter | Num. Reiter | cavalry | 4, 2, 2, 2 | Plänkeln | 3 |
| `numidia_elephant` | Kriegselefant | Elefant | cavalry | 11, 3, 1, 1 | Durchgehen | 2 |

Juba I. führt sie in Thapsus im Jahr 46 v. Chr. mit Schwierigkeit 4; `numidians` folgt auf `pontus` in `FACTION_ORDER`. Die Palette ist P `#cfa35a`, M `#b8b8ae`, W `#8a5a3a`, B `#6f6a66`. Die Startarmee enthält einen `numidia_archer` auf 0,5, zwei `numidia_elephant` auf 2,1/2,9, zwei `numidia_rider` auf 1,2/1,9, zwei `numidia_legionary` auf 1,5/1,6 und einen `numidia_runner` auf 2,3. Ein Reiter weicht bei direktem Nachbargegner und freiem Hinterfeld aus und kann danach aus Abstand 2 angreifen. Elefanten gehen bei höchstens halben maximalen LP durch, nicht darüber; eigene Vernichtungen durch Durchgehen geben niemandem EP. Sie zählen als Kavallerie für Escort und den Reiterbonus. Durchgehende Elefanten zeigen PANIK und wackeln während ihres Angriffs deterministisch um höchstens 4 % einer Feldbreite.

Für die Parther gelten folgende Werte:

| `unitKey` | Name | Kurzname | Klasse | Werte | Fähigkeit | Höchstzahl |
| --- | --- | --- | --- | --- | --- | ---: |
| `parthia_horse_archer` | Berittene Bogenschützen | Bogenreiter | archer | 4, 1, 3, 2 | Parthischer Schuss (`skirmish`) | 4 |
| `parthia_cataphract` | Kataphrakten | Kataphrakt | cavalry | 10, 3, 1, 2 | Ansturm +1 | 5 |

Orodes II. führt sie im Jahr 44 v. Chr. im Szenario „Was wäre wenn“ mit Schwierigkeit 5; `parthians` folgt auf `numidians` in `FACTION_ORDER`. Die Palette ist P `#2f8f86`, M `#d9c27a`, W `#c99a6c`, B `#6b4a35`. Die Startarmee enthält vier `parthia_horse_archer` auf 2,1/2,4/2,7/2,9 und vier `parthia_cataphract` auf 1,6/1,3/1,5/1,8. Sie besitzt keine leichte oder schwere Infanterie. `abilityName: 'Parthischer Schuss'` ersetzt nur den Anzeigenamen von `skirmish`: Bei einem Gegner auf Abstand 1 weicht der Reiter auf ein freies Hinter- oder Seitenfeld aus und kann anschließend mit seiner Grundreichweite 3 aus Abstand 2 oder 3 schießen. Kataphrakten erhalten nach einer Bewegung ihren Ansturm-Bonus; Speerwall hebt diesen und den Reiterbonus auf.

Reichweite und Zielabstand verwenden die Manhattan-Distanz. Nahkampf erreicht orthogonale Nachbarfelder, nicht diagonal benachbarte Felder. Jeder Typ besitzt eine eigene Silhouette und Akzentfarbe.

Auf dem Feld zeigt `drawUnit` den konkreten `shortName` statt einer Klassenabkürzung. Der Name steht in einem dunkel halbtransparenten Streifen über dem Lebensbalken; Name und Balken belegen gemeinsam die unteren 14 px der Zelle. Die helle, fette Sans-serif-Schrift beginnt bei 64 px Zellgröße mit 10 px und wird in 0,5-px-Schritten bis mindestens 7 px verkleinert, bis der Name passt. Ein 7 px großes Quadrat mit dunklem Rand links oben zeigt die Klasse in `TYPE_ACCENTS`. Die Stufe steht erst ab Stufe 2 rechts oben; bei einem Veteranen erscheint sie mit goldenem Stern bereits ab Stufe 1. `ZU FUSS` und `PANIK` erscheinen zusätzlich zum Namen in einem 10 px hohen Streifen am oberen Rand. Die Truppendetails zeigen unter dem vollständigen Namen weiterhin die Klasse.

Die Spielfeld-Canvas ist logisch 1024 × 640 px und intern 2048 × 1280 px groß, eine Zelle misst 64 px. `boardCellRect` enthält die einzige Vorwärtsumrechnung `x = (15 - row) × 64`, `y = col × 64`; `getCellFromEvent` kehrt sie mit `col = floor(y / 64)` und `row = 15 - floor(x / 64)` um. Einheiten, Pfeile, Markierungen, Schadenszahlen, EP-Texte, Trümmer und Animationen verwenden ausschließlich diese Umrechnung. Von unten nach oben bestehen Einheiten aus der Seitentönung `rgba(201, 79, 69, 0.20)` für Rom beziehungsweise `rgba(140, 180, 90, 0.18)` für den Gegner, einer 42 × 8 px großen Ellipse bei `y + 47` und dem 56 × 48 px großen Bild bei `x + 4`, `y + 1`. Rom blickt nach rechts, der Gegner wird waagerecht gespiegelt. Name und Lebensbalken beginnen bei `y + 50`; Klassenquadrat und Stufe bleiben oben.

## Formationen

Vor Partie 1 und nach `Standardaufstellung` verwendet Rom die Formation aus `getStandardFormation(units)`. Ab Partie 2 werden stattdessen zunächst die Plätze vom vorherigen Initiative-Wurf übernommen; Bonusverschiebungen nach dem Wurf gehören nicht dazu. Die `army` einer Fraktion definiert ihre Startformation und einen der Kandidaten der KI-Suche; die finale Formation kann davon abweichen.

`getStandardFormation` erhält die acht römischen Einheiten und liefert eine Map von ID zu `{ row, col }`. Innerhalb einer Klasse zählt die Reihenfolge der Plätze, nicht die alte ID oder `variant`. Schwere stehen in Reihe 14 lückenlos ab `floor((BOARD_COLS - Anzahl) / 2)`, Fernkämpfer ebenso in Reihe 15. Kavallerie steht in Reihe 14 abwechselnd links und rechts direkt neben dem schweren Block, danach jeweils ein Feld weiter außen; die erste Reitereinheit steht links. Leichte stehen in Reihe 13 in der Reihenfolge der Plätze auf den Spalten 3, 6, 2 und 7. Ein Tausch verändert zunächst kein Feld; erst der Button berechnet die Positionen neu. Serienbeginn, Button, `knownPlayerFormations` und `scripts/balance.mjs` verwenden dieselbe Funktion.

Bei der Anfangsverteilung 2/2/2/2 ergeben die gallische Startarmee und die römische Standardformation folgende Positionen als `(row, col)`:

| Einheit | Gallische Positionen | Römische Standardpositionen |
| --- | --- | --- |
| Leichte Infanterie | (2,3), (2,8) | (13,3), (13,6) |
| Schwere Infanterie | (1,5), (1,6) | (14,4), (14,5) |
| Kavallerie | (1,4), (1,7) | (14,3), (14,6) |
| Fernkämpfer | (0,5), (0,6) | (15,4), (15,5) |

`Standardaufstellung` verändert weder `unitKey` noch EP, Stufe, Kills oder den verbrauchten Platztausch. Die Loadout-Schaltflächen, ihre Rücknahme und der Reset sind native HTML-Buttons und damit mit Tastatur bedienbar.

### Kampfformationen

- Ein Frontalangriff hat Abstand 1 und das Ziel genau auf dem Feld vor dem Angreifer aus Sicht seiner Seite, unabhängig von `facing`. Gedeckte Schützen prüfen ihre eigene Infanterie ebenfalls seitenausgerichtet direkt vor sich. `facing` entscheidet dagegen über Flanke und Rücken. Für Formationen zählt bei Reihe und Deckung die Klasse `type`; beim Reiterkeil zusätzlich die wirksame Klasse aus `getEffectiveClass`.
- `getBattleLine(unit, units)` enthält die Einheit selbst und sucht zuerst links, dann rechts. In der nächsten Spalte prüft sie ausgehend von der zuletzt gefundenen Einheit zuerst dieselbe Zeile, dann eine Zeile vorn und zuletzt eine Zeile hinten. Nur lebende eigene Einheiten mit `type === 'heavy'` setzen die Reihe fort; die erste Spalte ohne Treffer beendet sie. Nachbarspalten dürfen deshalb um höchstens eine Zeile versetzt sein. Die Schadenwerte für Länge 1, 2 sowie 3 und mehr stehen ausschließlich in der zentralen Tabelle unter „Angriff und Schadensrechnung“.
- Angriffe aus Abstand 2 oder mehr auf dichte Reihen und der Großschild folgen derselben Tabelle. `largeShield` ist standardmäßig false und nur bei `rome_legionary`, `gaul_warrior`, `gaul_nervian`, `briton_noble`, `pompey_legionary` und `numidia_legionary` true; insbesondere bleiben `rome_fourth_line`, `german_spearman` und `pontus_phalanx` ohne Großschild.
- **Reiterkeil:** Eine Einheit mit `type === 'cavalry'`, die über `getEffectiveClass` noch beritten ist und eine eigene lebende berittene Kavallerie auf einem der acht Nachbarfelder hat, erfüllt mit `movedThisRound` die Bedingung aus der zentralen Tabelle. Speerwall beim Ziel hebt ihn auf.
- **Gedeckte Schützen:** Eine Einheit mit `type === 'archer'` und einer eigenen lebenden Einheit mit `type === 'light'` oder `type === 'heavy'` direkt vor sich erfüllt die Schutzbedingung aus der zentralen Tabelle.
- `explainFormationDamage(attacker, target, units)` liefert die Formationszeilen für `explainDamage`; `computeDamage` bildet daraus mit allen anderen Zeilen genau eine Summe mit Minimum 1. `createFormationSnapshot` berechnet die Formation jeder Einheit einmal je Angriffsphase; der Rundumschlag durchgehender Elefanten verwendet nur Grundschaden und Stufe.
- Schlachtreihen ab Länge 2 zeigen ein goldenes Band mit 3 px Breite über die volle Zellhöhe: für Rom am rechten Zellrand, für den Gegner am linken. Unter dem Klassenquadrat zeigen selbst gezeichnete Pixel-Schwerter und -Schilde die Werte aus der zentralen Tabelle; Reiterkeil zeigt nur das Schwert, gedeckte Schützen nur das Schild. Nicht frontale Blicke erhalten eine helle Kerbe am Zellrand. Die Anzeige folgt Verschiebungen bereits während der Animation.
- Die Truppendetails enthalten eine Zeile `Formation` mit Reihenlänge, Bonus, Schutz und Großschild beziehungsweise `Keine`. Während der Aufstellung fasst derselbe Detailbereich jede Schlachtreihe in einer Zeile sowie jeden Reiterkeil und jede gedeckte Einheit zusammen. In Bonusphase und Kampf zeigt er stattdessen „So rechnet sich der Angriff“ mit Explanation, Summe und gegebenenfalls „außer Reichweite“.

Die KI wählt die Formation durch Probekämpfe und anschließende Verbesserungsschritte aus; Details stehen unter „Computergegner“. Auf Leicht bewerten ihre Bonusverschiebungen Abstand, Reichweite und Vorrücken; Normal prüft vier deterministisch gesampelte legale Verschiebungen je Zug und Schwer alle höchstens 32 mit einer vollständigen Probekampf-Simulation.

## Initiative-Wurf und Bonusverschiebungen

Nach der Spieleraufstellung würfeln beide Seiten mit je einem sechsseitigen Würfel. Die Ergebnisse werden gemeinsam angezeigt. Hat Rom zuerst aufgestellt, erfolgt vor diesem Wurf noch die gesperrte gegnerische Antwortplanung und das Aufdecken der Formation.

Die `#initiativeBar` liegt in der schmalen Kopfzeile über Feld und `#commandTable`, ist in jeder Phase sichtbar und hat eine Höhe von mindestens 48 px. Dieselbe Kopfzeile enthält Partie, Spielstand, Phase und `#roundTrack` mit 20 Zellen; vergangene Runden sind gefüllt. Sie enthält das Wort „Initiative“, beide Würfel und `initiativeDescription()`. Vor dem Wurf zeigen beide Würfel „–“ und der Text lautet „Noch nicht gewürfelt.“. Nach dem Wurf erhält die Leiste einen goldenen Rand; während der Bonusphase zählt der Text die verbleibenden Verschiebungen herunter. Im Kampf und nach der Partie steht dort nur „Wurf x : y“. Auf schmalen Bildschirmen steht der Text in einer festen zweiten Zeile. Kein Würfelelement liegt über dem Feld; nur das Ergebnisfenster am Parteiende darf es verdecken.

- Der höhere Wurf gewinnt die Initiative.
- Mit dem Wurf ist die Armee für diese Partie fest. `lastPlayerFormation` speichert zugleich die römischen Einheiten und Positionen vor allen Bonusverschiebungen und dient als Startformation der nächsten Partie.
- `formationHistory` speichert zu diesem Zeitpunkt für beide Seiten je eine Liste aus `unitId`, `row` und `col`. Pro Seite bleiben nur die letzten drei Formationen erhalten; Bonusverschiebungen gehören nicht dazu.
- Der Unterschied der Augenzahlen bestimmt die Zahl der Bonusverschiebungen. Bei 6 gegen 2 sind es beispielsweise 4.
- Jede bonusberechtigte Einheit darf genau einmal um ein orthogonales Feld verschoben werden. Dasselbe Sprite darf nicht mehrfach vom Bonus profitieren.
- Zielfelder müssen frei und innerhalb des Schlachtfelds liegen. Diagonale Züge sind nicht erlaubt.
- Der Spieler darf restliche Bonuszüge überspringen und sofort zum Kampf übergehen.
- Bei einem Würfelgleichstand gibt es keine Bonusverschiebung.
- Die KI führt ihren Bonus automatisch aus und berücksichtigt die öffentliche Spielerformation. Mit `bonusSamples: 0` gilt die bisherige Heuristik. Bei 4 oder 32 sammelt sie nach einem eigenen Wurfgewinn alle legalen Verschiebungen noch nicht bewegter eigener Einheiten, sampelt bei Bedarf deterministisch mit `aiRngState` und bewertet die Stichprobe mit `simulateBattle`. Nur die beste strikt verbessernde Variante wird ausgeführt und die Prüfung für die verbleibenden Züge wiederholt; ohne Verbesserung bricht sie vorzeitig ab.

Mit dem Initiative-Wurf endet die Aufstellung. Nach den Bonusverschiebungen beginnt der automatische Kampf.

## Automatischer Kampf

Nach der Initiative und den Bonusverschiebungen werden höchstens 20 Kampfrunden nacheinander sichtbar abgespielt. Der Spieler kann Bewegung, Zielauswahl und Kampf nicht mehr beeinflussen. Jede Kampfrunde besteht aus Bewegung und anschließendem simultanem Angriff.

### Blickrichtung und Marschtempo

Jede aktive Einheit hat `facing: 'vor' | 'links' | 'zurueck' | 'rechts'`, immer aus Sicht ihrer eigenen Seite. Start ist `vor`. Nach einem tatsächlichen Schritt blickt die Einheit in die Schrittrichtung; nach einem eigenen Angriff aus Abstand 1 blickt sie zum Ziel. Diese Blickrichtung bestimmt Flanke und Rücken; frontale Schlachtreihenboni und gedeckte Schützen bleiben davon getrennt seitenausgerichtet.

| Richtung | Rom | Gegner |
| --- | --- | --- |
| `vor` | `row - 1` | `row + 1` |
| `links` | `col - 1` | `col + 1` |
| `zurueck` | `row + 1` | `row - 1` |
| `rechts` | `col + 1` | `col - 1` |

Zu Beginn der Bewegungsphase wird die Bewegung jeder Einheit für diese Runde festgelegt: Hat sie mehr als 1 effektive Bewegung und ist der nächste Gegner weiter als `CHARGE_DISTANCE = 4` Felder entfernt, hat sie nur 1 Bewegung. Abstand ist weiterhin Reihen plus Spalten. Das gilt auch für durch Begleitläufer erhöhte Bewegung und für Bogenreiter. Bei genau 4 Feldern bleibt die volle Bewegung erhalten.

### Bewegung in Teilschritten

In Teilschritt n darf jede lebende Einheit ein Feld ziehen, deren für diese Runde festgelegte Bewegung mindestens n beträgt. Die Teilschritte werden so lange wiederholt, bis keine Einheit mehr ziehen will oder darf.

Pro Teilschritt gelten folgende Regeln:

1. Zu Beginn werden die tatsächlich belegten Felder aller lebenden Einheiten gemerkt. Für jede Seite existiert eine eigene Kopie dieser Belegung, im Folgenden `blockiert` genannt.
2. Die Einheiten planen von vorn nach hinten: Rom mit der kleinsten Reihe zuerst, der Gegner mit der größten Reihe zuerst. Innerhalb derselben Reihe bleibt die Reihenfolge aus `state.units` erhalten.
3. Jede Einheit, deren Bewegung für den Teilschritt reicht, entscheidet in dieser Reihenfolge:
   - **Plänkler:** Steht ein Gegner direkt daneben, prüft die Einheit `zurueck, links, rechts`. Erlaubt sind freie Felder mit danach mindestens Abstand 2 zum nächsten Gegner. Gewählt wird das Feld mit dem größten Abstand, bei Gleichstand das zuerst genannte. Ohne ein solches Feld bleibt sie stehen.
   - **Reichweite:** Ist ein Gegner in Reichweite, bleibt die Einheit stehen.
   - **Reihe halten:** Hat eine schwere Einheit selbst keinen Gegner in Reichweite, aber ein anderes Mitglied ihrer Schlachtreihe, bleibt sie stehen. Ein Schritt direkt nach vorn ist nur erlaubt, wenn das Feld für ihre Seite nicht blockiert ist, danach ein Gegner in ihrer Reichweite ist und danach noch eine eigene lebende schwere Einheit in einer Nachbarspalte mit höchstens einer Zeile Versatz steht.
   - **Zugriff:** Käme nach genau einem Schritt ein Gegner in Reichweite, macht die Einheit diesen Schritt. Einheiten mit wirksamer Reichweite 1 prüfen `vor, links, rechts`, alle anderen nur `vor`. Eine unverbrauchte Wurfsalve zählt dabei als Reichweite 2. Nur die in ungeraden Runden römische beziehungsweise in geraden Runden gegnerische Seite führt diesen Zugriff aus; die andere bleibt in diesem Teilschritt stehen.
   - **Marsch:** Steht in irgendeiner Reihe weiter vorn noch ein lebender Gegner, geht die Einheit ein Feld vor. Für Rom bedeutet das einen Gegner mit kleinerer Reihe, für den Gegner einen mit größerer Reihe. Ist das Feld für ihre Seite blockiert, wartet sie.
   - **Durchbruch:** Steht kein Gegner mehr weiter vorn, geht die Einheit immer auf den nächsten Gegner zu. Bei gleichem Abstand zählt die Reihenfolge in `state.units`. Trennen sie mehr Reihen als Spalten, geht sie entlang der Reihen, bei mehr Spalten entlang der Spalten. Bei gleich vielen gilt `vor, links, zurueck, rechts`. Es zählen nur Richtungen, die näher heranführen. Ist das Feld blockiert, nimmt sie die andere Richtung, die näher heranführt.
4. Sobald eine Einheit einen Schritt plant, wird ihr bisheriges Feld in der Kopie ihrer eigenen Seite frei. Das geplante Zielfeld wird nicht als blockiert eingetragen. So darf die Einheit dahinter dasselbe frei werdende Feld einplanen.
5. Wollen mehrere Einheiten dasselbe Feld betreten, hat in ungeraden Runden Rom und in geraden Runden der Gegner den Vorrang, danach entscheidet die ID.
6. Will eine Einheit auf ein Feld, auf dem noch eine Einheit steht, die in diesem Teilschritt doch nicht zieht, wird auch ihr Zug verworfen. Diese Prüfung wird wiederholt, bis sich nichts mehr ändert. Dadurch entstehen keine doppelten Felder und keine Züge auf stehen gebliebene Einheiten.
7. Alle verbleibenden erlaubten Schritte werden gleichzeitig ausgeführt. Darf niemand ziehen, endet die Bewegungsphase.

Seitwärts gehen Einheiten also nur bei Plänkeln, Zugriff und Durchbruch. Für jede bewegte Einheit entsteht genau ein `move`-Event vom Startfeld der gesamten Bewegungsphase zu ihrem Endfeld.

### Angriff und Schadensrechnung

Alle lebenden Einheiten wählen gleichzeitig ein gegnerisches Ziel in Reichweite. Bevorzugt werden das nächstgelegene Ziel, danach das Ziel mit den wenigsten Lebenspunkten und dann die ID. Der gesamte Schaden wird erst nach allen Angriffen angewendet; gleichzeitig tödliche Treffer sind daher möglich.

`explainDamage(attacker, target, context)` liefert den Grundschaden und jeden nicht null betragenden Zu- oder Abschlag als `{ key, label, value }`. Diese eine Tabelle enthält alle möglichen Einträge; `computeDamage` bildet ausschließlich ihre Summe mit Minimum 1. Ein optionales `abilityName` ersetzt bei Fähigkeiten das angezeigte Label.

| Label | Bedingung | Wert |
| --- | --- | ---: |
| Grundschaden | Konkreter Schadenswert der angreifenden Einheit | `damage` |
| Stufe | Bonus aus `LEVEL_DAMAGE_BONUS` | +0/+1/+2 |
| Reiter gegen Fußtruppen | Angreifer wirksam Kavallerie, Ziel nicht Kavallerie und kein Speerwall | +2 |
| Speere gegen Reiter | Angreifer mit `brace` gegen wirksame Kavallerie | +2 |
| Leichte gegen Schwere | Angreifer wirksam leicht, Ziel wirksam schwer | +1 |
| Angriff in die Flanke | Abstand 1 und Angreifer links oder rechts vom Blick des Ziels | +2 |
| Angriff in den Rücken | Abstand 1 und Angreifer hinter dem Blick des Ziels | +3 |
| Lockere Ordnung | Abstand ab 2, Ziel wirksam leicht oder mit `cover`; bei beidem nur einmal | −1 |
| Eigene Schlachtreihe | Frontaler Angriff aus eigener Reihe der Länge 2 beziehungsweise ab 3 | +1/+2 |
| Ziel in Schlachtreihe | Frontal getroffene Zielreihe der Länge 2 beziehungsweise ab 3 | −1/−2 |
| Dichtes Ziel ohne Großschild | Abstand ab 2 auf eine Reihe ab Länge 2 ohne `largeShield` | +1 |
| Reiterkeil | Nach Bewegung mit berittener Nachbar-Kavallerie, Ziel ohne Speerwall | +1 |
| Gedeckte Schützen | Abstand ab 2 und eigene leichte oder schwere Infanterie direkt vor dem Ziel-Fernkämpfer | −1 |
| Wurfsalve | Erster Angriff der Partie | `+bonus` |
| Ansturm | In dieser Runde gezogen, Ziel ohne Speerwall | `+bonus` |
| Bleigeschosse | Ziel wirksam schwer | +1 |
| Begleitläufer | `escortActive` | +1 |
| Kampfrausch | Eigene LP bei höchstens der Hälfte des Maximums | `+bonus` |
| Absitzen | Ziel hat bereits angegriffen | −1 |

Speerwall beim Ziel hebt zusätzlich Reiter gegen Fußtruppen, Ansturm und Reiterkeil auf. Frontal ist bei Schlachtreihe und Deckung unabhängig von `facing` das Feld vor der Einheit aus Sicht ihrer Seite; `facing` entscheidet dagegen über Flanke und Rücken. `explainFormationDamage` liefert die Formationszeilen aus dem gemeinsamen Schnappschuss nach der Bewegung. Durchgehen verwendet mit `baseOnly` nur Grundschaden und Stufe.

### Fähigkeiten

Jede Einheit hat höchstens eine Fähigkeit. `src/abilities.js` enthält Name und Oberflächentext der elf Bausteine. Die römischen, gallischen, germanischen, britannischen, pompeianischen, pontischen, numidischen und parthischen Einheiten verwenden die in ihren Tabellen genannten Fähigkeiten; nur `gaul_archer`, `german_thrower`, `briton_noble`, `briton_slinger`, `pompey_archer`, `pontus_archer` und `numidia_archer` haben keine Fähigkeit.

| ID | Name | Regel |
| --- | --- | --- |
| `salvo` | Wurfsalve | Der erste Angriff der Partie hat mindestens Reichweite 2; sein Schadensbonus steht in der zentralen Tabelle. Danach gilt die normale Reichweite. |
| `charge` | Ansturm | Bewegungsbedingung und Aufhebung durch Speerwall stehen in der zentralen Tabelle. |
| `cover` | Lockere Ordnung | Leichte und Einheiten mit dieser Fähigkeit erhalten den dortigen Schutz aus Abstand 2 oder mehr, höchstens einmal. |
| `brace` | Speerwall | Gegenangriff sowie Aufhebung von Reiterbonus, Ansturm und Reiterkeil stehen in der zentralen Tabelle. |
| `lead` | Bleigeschosse | Der Bonus gegen wirksame schwere Infanterie steht in der zentralen Tabelle. |
| `frenzy` | Kampfrausch | Ab höchstens halben eigenen LP gilt der dortige Bonus. |
| `skirmish` | Plänkeln | Weicht bei einem Gegner auf Abstand 1 nach hinten, links oder rechts auf das freie Feld mit dem größten Gegnerabstand aus. |
| `escort` | Begleitläufer | Erhält +1 Bewegung und den dortigen Schadensbonus, wenn zu Rundenbeginn eine eigene Kavallerie auf einem der acht Nachbarfelder steht. |
| `dismount` | Absitzen | Zählt nach dem ersten Angriff als schwere Infanterie und hat Bewegung 1; seine Schadensreduktion steht in der zentralen Tabelle. |
| `scythe` | Sichelräder | Der erste Angriff trifft auch orthogonale Gegnernachbarn des Ziels mit jeweils eigener Schadenberechnung nach der zentralen Tabelle; danach wird die Einheit zerstört. |
| `rampage` | Durchgehen | Greift bei höchstens halben LP alle orthogonalen Nachbarn mit nur Grundschaden plus Stufenbonus an, auch eigene Einheiten. |

Aktive Einheiten starten jede Partie mit `facing = 'vor'`, `hasAttacked = false`, `movedThisRound = false`, `escortActive = false`, `rampageActive = false` und `destroyedByScythe = false`. Nach dem ersten Angriff wird `hasAttacked` true. `movedThisRound` wird zu Beginn jeder Runde false und nach einem tatsächlichen Zug true. `getEffectiveRange` wird sowohl für Bewegung als auch für Zielwahl verwendet; `getEffectiveClass` und die effektive Bewegung bilden Absitzen und Begleitläufer ab.

`computeDamage` wertet ausschließlich den Zustand vor der Angriffsphase aus. `explainDamage` beginnt mit Grundschaden und Stufe, ergänzt dann Klassen-, Flanken-, Fähigkeiten-, Abstands- und Formationszeilen und endet mit der Summe aus genau diesen Einträgen, mindestens 1; es gibt keine zweite Schadenformel. Der Schaden wird simultan angewendet. Die Truppendetails zeigen Name und Text der Fähigkeit sowie dieselbe Explanation mit Summe für den per Mauszeiger oder Tipp gewählten Gegner, auch außer Reichweite und während des automatischen Kampfs. Ein optionales `abilityName` der Einheit ersetzt ihren Anzeigenamen, etwa `Lockere Ordnung` für `cover` oder `Parthischer Schuss` für `skirmish`. Jeder Verlust nennt im Kampfbericht seine Verursacher und deren Rechnungen; die eigene Zerstörung durch Sichelräder bleibt als solche bezeichnet.

### Bewegungs- und Zustandssonderregeln

- **Plänkeln:** Steht zu Beginn eines Teilschritts ein Gegner auf Abstand 1, werden nur `zurueck`, `links` und `rechts` aus Sicht der eigenen Seite geprüft. Das freie Feld mit dem größten Abstand zum nächsten Gegner und mindestens Abstand 2 wird gewählt; bei Gleichstand gilt `zurueck` vor `links` vor `rechts`. Ohne ein solches Feld bleibt die Einheit stehen. Danach greift sie normal an.
- **Begleitläufer:** Einmal zu Beginn jeder Runde wird auf den acht Nachbarfeldern nach einer eigenen lebenden Einheit mit `type === 'cavalry'` gesucht. Auch abgesessene Reiter zählen. Der Bonus auf Bewegung und Schaden gilt für die ganze Runde, auch wenn die Kavallerie danach wegzieht. Die zusätzliche Bewegung unterliegt wie jede andere Bewegung über 1 dem Tempo-Limit `CHARGE_DISTANCE = 4`.
- **Absitzen:** Nach der ersten Angriffsphase gilt die Einheit über `getEffectiveClass` als schwere Infanterie, behält ihre Reichweite, hat Bewegung 1 und erleidet die Schadensreduktion aus der zentralen Tabelle. `unit.type` bleibt unverändert. Das Feld-Label lautet `ZU FUSS`. Nach dem Absitzen verwendet der Renderer bei `briton_chariot`, `german_rider` und `rome_german_rider` das eigene Bild `<unitKey>_dismounted` aus dem Sprite-Sheet; der Text-Fallback nutzt das entsprechende vorhandene Text-Sprite.
- **Sichelräder:** Der erste Angriff erzeugt für das Hauptziel und jeden orthogonalen Gegnernachbarn dieses Ziels ein eigenes `attack`-Event mit individuell berechnetem Schaden. Nach der Angriffsphase wird die angreifende Einheit zerstört. Gegner, die sie in derselben Runde getroffen haben, erhalten dafür die üblichen EP; ohne einen solchen Treffer gibt es keine EP.
- **Durchgehen:** Liegen die LP vor der Angriffsphase bei höchstens der Hälfte des Maximums, entfällt die normale Zielwahl. Alle Einheiten auf orthogonalen Nachbarfeldern, auch eigene, erhalten je ein `attack`-Event mit nur Grundschaden plus Stufenbonus. Für vernichtete eigene Einheiten erhält der Verursacher keine EP. Das Feld-Label lautet `PANIK`.

Absitzen, die Zerstörung durch Sichelräder und Durchgehen werden je Ereignis einmal im Kampfbericht gemeldet.

### Visuelles Kampffeedback

- Bewegungen werden interpoliert animiert. Startfelder und Bewegungspfeile zeigen Herkunft und Ziel. Die Figur wippt dreimal je Feld abwechselnd um 0 und 2 px nach oben.
- Angriffe werden mit Pfeilen vom Angreifer zum tatsächlichen Ziel angezeigt. Angriffe aus Abstand 2 oder mehr werden unabhängig von der Klasse gestrichelt dargestellt. Die angreifende Figur macht einen Ausfallschritt von höchstens 5 px zum Gegner hin und zurück, für Rom nach rechts und für den Gegner nach links. Wippen und Ausfallschritt hängen nur vom Animationsfortschritt ab und entfallen bei `prefers-reduced-motion: reduce`.
- Nach einem Sichelwagen-Angriff zeigt die App die Trümmer aller durch `destroyedByScythe` zerstörten Wagen abschließend für 250 ms; der Renderer zeichnet drei Rechtecke in den Fraktionsfarben M und B auf jedem Wagenfeld.
- Durchgehende Einheiten zeigen PANIK. Beim eigenen Angriff wackelt ihre gesamte Feldzeichnung deterministisch mit `sin(progress * 6π)` um höchstens 4 % der Feldbreite; auch der erste Angriff wird anhand der LP vor der Angriffsphase erkannt.
- Schadenszahlen erscheinen schwebend über den getroffenen Einheiten. Mehrere Treffer auf dasselbe Ziel werden summiert; der größte positive Nicht-Grundschaden-/Stufe-Zuschlag wird als Kurzname genannt, ohne positiven Zuschlag steht nur die Zahl.
- Verlustmeldungen nennen die verursachenden Einheiten und deren vollständige Explanation mit Summe. Die Truppendetails zeigen dieselbe Rechnung vor dem Angriff, während der Aufstellung stattdessen die gruppierte Formationsübersicht.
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

Jede Stufe erhöht die maximalen Lebenspunkte um weitere 2. Der Schadensbonus folgt der Tabelle `LEVEL_DAMAGE_BONUS = [0, 0, 1, 1, 2]` und ist nicht kumulativ. Stufenaufstiege werden nach der Partie in das persistente Roster übernommen und sind ab der folgenden Partie wirksam. EP und Kills bleiben ebenfalls erhalten.

## Rückkehr zwischen den Partien

Vernichtete Einheiten werden nicht dauerhaft aus der Serie entfernt. Zu Beginn jeder neuen Partie:

- werden dieselben 8 Armeeplätze pro Seite mit ihren persistenten IDs wieder erstellt,
- werden alle Lebenspunkte vollständig aufgefüllt,
- bleiben EP, Kills und Stufen an den Plätzen erhalten,
- übernimmt Rom Armee und Formation vom vorherigen Initiative-Wurf,
- kann der Spieler die Formation erneut frei innerhalb seiner drei Aufstellungsreihen ändern,
- ist ab Partie 2 genau ein Platztausch erlaubt; seine Rücknahme auf den Wert aus `battleStartLoadout` gibt den Tausch wieder frei,
- setzt `deploysFirst` auf den Sieger der gerade beendeten Partie und lässt es nach einem Unentschieden unverändert,
- ist die Armee nach dem nächsten Initiative-Wurf wieder fest.

## Sieg und Serienwertung

Eine Partie endet durch die vollständige Vernichtung einer Armee. Vernichten sich beide Armeen gleichzeitig vollständig, endet sie unentschieden.

Danach und vor dem Rundenlimit wird die Flucht geprüft: Leben noch beide Seiten, hat eine höchstens 2 lebende Einheiten und die andere mindestens doppelt so viele, flieht die kleinere. Die größere gewinnt mit `winReason = 'rout'`; die Meldung lautet beispielsweise „Die Gallier fliehen.“ Fliehende Einheiten werden nicht als vernichtet gewertet und geben keine EP. Bei 2 gegen 3 läuft die Partie weiter.

Ist nach 20 Kampfrunden noch keine Armee vernichtet oder geflohen, gewinnt die höhere Summe verbleibender Lebenspunkte. Bei Gleichstand endet die Partie unentschieden.

Nach 10 Partien gewinnt die Seite mit mehr gewonnenen Partien. Bei Gleichstand entscheidet die Summe von `xp - startXp` aller acht Einheiten, also nur die in dieser Serie gesammelten EP. Bleibt auch diese gleich, endet die Serie unentschieden.

## Computergegner

Die KI plant vor jeder Partie eine Formation, die nach ihrer Planung sichtbar wird. Sie erhält keine besseren Werte oder heimlichen Würfe. Stellt der Gegner zuerst auf, verwendet sie für ihre Bewertung keine aktuelle Spielerposition, die noch nicht durch einen Initiative-Wurf gezeigt wurde. Stellt Rom zuerst auf, kennt die Antwortplanung dagegen genau die eine echte aktuelle römische Formation und verwendet nicht das Gedächtnis.

### Probekämpfe und Bewertung

- `simulateBattle(state)` in `src/simulation.js` kopiert den gesamten Zustand, schaltet in der Kopie den Kampfbericht ab, setzt sie in die Kampfphase und spielt mit `resolveCombatRound` bis zum Ende. Das Original bleibt unverändert; es gibt keine zweite Kampflogik.
- Zurückgegeben werden `winner`, `playerShare`, `enemyShare` und `rounds`. Ein Share ist die Summe der verbleibenden LP geteilt durch die Summe der maximalen LP aller Einheiten dieser Seite.
- Der Einzelwert aus Sicht des Computers lautet `enemyShare - playerShare`, zusätzlich +1 bei einem computergegnerischen Sieg und -1 bei einer Niederlage.
- `formationHistory` enthält pro Seite die letzten drei Formationen zum Initiative-Zeitpunkt. Bei Gegner zuerst spielt die KI eigene Kandidaten gegen alle bekannten Spielerformationen mit deren aktueller Armee und aktuellen Stufen. In Partie 1 nimmt sie die römische Standardformation an. Bei Rom zuerst und `enemyRevealed === false` besteht die Liste der bekannten Formationen aus genau der aktuellen realen Spielerformation.
- Der Gesamtwert eines Kandidaten ist `0,7 × Durchschnitt + 0,3 × schlechtester Einzelwert` über alle bekannten Formationen und Würfelproben.

### Suche und Zufall

1. Bewertet werden die Formation der vorigen Partie, sofern vorhanden, die Startformation aus der Fraktions-`army` und `randomTries` Kandidaten in Reihe 0 bis 2. Die Versuche mit Index 0, 2, 4 und so weiter verwenden `patternAssignments`, die dazwischenliegenden bleiben frei zufällig.
2. Die beste Formation wird `improveTries` mal verändert. Bei aktivem `swap` sind dies zu 1/2 ein Umsetzen auf ein zufälliges eigenes Feld, zu 1/4 ein Platztausch zweier Einheiten und zu 1/4 ein geprüfter Truppentausch. Ist ein besetztes Zielfeld gewählt, tauschen die beiden Einheiten ihre Plätze. Ohne `swap` entfallen auf Umsetzen und Platztausch 2/3 beziehungsweise 1/3.
3. Eine Veränderung wird nur bei einem echt höheren Gesamtwert behalten. Die gefundene Formation ist daher nach derselben Bewertung nie schlechter als die Startformation. Verbesserungen, Bewertung und Tauschregeln bleiben gegenüber der bisherigen Suche unverändert.

#### Musteraufstellungen

`patternAssignments(units, side, randomSource)` wird aus `src/ai.js` exportiert und liefert die Zuweisungen in der Reihenfolge der übergebenen Einheiten. Tiefe 0 bezeichnet die eigene Grundlinie, Tiefe 2 die eigene Front; für den Gegner gilt `row = depth`, für Rom `row = BOARD_ROWS - 1 - depth`. Alle Zufallsentscheidungen kommen aus `randomSource`, beim Computer also aus `aiRngState`.

1. Die schwere Infanterie wählt zufällig Tiefe 1 oder 2. Es gilt `breite = max(Anzahl Schwere, 3)`; die erste Spalte wird zufällig von 0 bis `BOARD_COLS - breite` gewählt. Die Schweren stehen ab dort lückenlos nebeneinander auf dieser Tiefe.
2. Fernkämpfer stehen eine Tiefe hinter den Schweren, beginnend in der ersten Spalte und dann nach rechts.
3. Leichte Infanterie steht auf der Tiefe der Schweren abwechselnd links und rechts neben dem Block der gewählten `breite`, beginnend links; jedes weitere Paar liegt ein Feld weiter außen.
4. Kavallerie steht am Rand. Zufall entscheidet, ob alle auf einer Seite oder hälftig auf beiden Seiten stehen, und welche Seite zuerst kommt; bei ungerader Zahl erhält die erste Seite die zusätzliche Einheit. Die Folgen als `(depth, column)` lauten links `(2,0), (2,1), (1,0), (1,1)` und rechts `(2,9), (2,8), (1,9), (1,8)`.
5. Ist ein Wunschfeld belegt oder außerhalb des Bretts, wird das nächste Feld derselben Folge geprüft. Ist kein Folgefeld frei, wählt der Zufall ein freies Feld aus allen drei eigenen Reihen. Dadurch bleiben acht Einheiten auf acht verschiedenen legalen Feldern.

Bei `diceTrials = 1` läuft jede Probe ohne Würfel. Bei `diceTrials = 2` laufen zwei Proben mit je zwei gedachten W6. Der Würfelgewinner verschiebt so viele verschiedene zufällige eigene Einheiten um ein freies Feld vorwärts, wie der Unterschied beträgt. Alle Gedankenwürfe und Zufallsentscheidungen verwenden ausschließlich `state.aiRngState`; der echte Initiative-Wurf verwendet weiterhin getrennt `state.rngState`.

Die Grade unterscheiden nur die Rechentiefe, nicht die Kampfregeln:

| Grad | Anzeige | `randomTries` | `improveTries` | `diceTrials` | `swap` | `bonusSamples` |
| --- | --- | ---: | ---: | ---: | --- | ---: |
| `easy` | Leicht | 8 | 12 | 1 | nein | 0 |
| `normal` | Normal | 24 | 72 | 1 | ja | 4 |
| `hard` | Schwer | 60 | 180 | 1 | ja | 32 |

`DIFFICULTIES` in `src/data.js` hält diese Werte; `createCampaign` übernimmt den gewählten Grad für die gesamte Serie. `planAiDeployment` und `planAiDeploymentAsync` lesen ihn und durchlaufen denselben Generator und liefern bei gleichem Startwert dasselbe Ergebnis. Die asynchrone Fassung unterbricht nach kurzen Rechenschritten mit `setTimeout(0)`. Die Oberfläche zeigt „<Feldherr> berät sich mit seinen Offizieren ...“ und misst die Dauer; die Zeit steht in der Statusmeldung, nicht im deterministischen Spielzustand. Drei synchrone Messungen von Schwer mit 60/180/1 gegen drei bekannte Spielerformationen dauerten 805,036 ms, 839,366 ms und 901,536 ms und blieben damit unter 3 Sekunden.

### Gegnerischer Truppentausch

- Ab Partie 2 darf die finale Armee höchstens eine Einheit gegenüber `battleStartEnemyLoadout` verändern. Der Tausch ist auch zwischen verschiedenen Klassen möglich und muss die `limits` der Fraktion einhalten. In Partie 1 ist er ausgeschlossen. Plätze mit `veteran` sind davon ausgenommen; die KI filtert sie bereits bei der Kandidatenerzeugung heraus.
- `setEnemyUnitLoadout` erhält ID, EP, Stufe und Kills am Armeeplatz. `unitKey`, `type`, Fähigkeit und maximale LP kommen aus der neuen Definition; die aktiven LP werden aufgefüllt.
- `enemyLoadoutChange` hält den Tausch der Partie fest. `swappedIn` markiert die neue Einheit im Roster als „Diese Partie neu“ und wird zu Beginn der nächsten Partie zurückgesetzt.
- Der Kampfbericht nennt Feldherr und beide Namen, zum Beispiel: „Vercingetorix ersetzt Gallische Bogenschützen durch Nervische Krieger.“

Für echte Bonusverschiebungen nach dem Initiative-Wurf verwendet die KI bei `bonusSamples: 0` weiterhin die öffentliche Formation und bevorzugt je nach Klasse sinnvolle Abstände und Vorrücken. Einheiten mit `type === 'archer'` prüfen dabei nur noch das Feld direkt vor sich; die anderen Klassen prüfen weiter alle vier Richtungen. Bei einem eigenen Initiative-Sieg und `bonusSamples > 0` sammelt `planExactAdjustment` zunächst alle freien orthogonalen Zielfelder aller noch nicht bewegten eigenen Einheiten. Gibt es mehr Möglichkeiten als `bonusSamples`, mischt `shuffled` die Liste mit `aiRngState` und nur die erste Stichprobe wird ausgewertet. Jede Möglichkeit wird über eine Zustandskopie und `simulateBattle` bewertet. Der Wert bleibt `enemyShare - playerShare` plus Siegsbonus; nur ein strikt höherer Wert als der aktuelle Stand wird ausgeführt. Danach beginnt die Prüfung vom neuen Stand erneut, höchstens so oft wie Bonuszüge verbleiben. Da acht Einheiten höchstens 32 legale orthogonale Verschiebungen haben, prüft Schwer mit 32 weiter alle ohne Zufallsziehung. Während des automatischen Kampfes trifft die KI keine weiteren Entscheidungen. Die automatische Bewegung und die Probekämpfe verwenden dieselbe Gerademarsch-Engine wie das sichtbare Spiel.

## Balance-Messung

`scripts/balance.mjs` ist ein reines Messwerkzeug und verändert keine Regeln oder Werte. `npm run balance` verwendet standardmäßig 40 Serien, `k = 6` und `normal`; `--series`, `--k`, `--level` und `--faction` überschreiben diese Angaben. `--veterans 0|1|2` startet Rom mit `rome_gallic_rider` und bei 2 zusätzlich `rome_legionary` als Veteranen mit je 50 EP. `--enemy-veterans 0|1|2` übergibt die direkte Gegnerzahl nach den Veteranenregeln aus Auftrag 24, unabhängig von Roms Anzahl. Beide Optionen sind standardmäßig 0 und erscheinen im Ausgabekopf. Das Skript importiert die echte Engine, Simulation und KI und spielt jede Partie einschließlich Aufstellungsreihenfolge, Initiative, Bonuszügen, EP und Stufen wie das Browser-Spiel ab.

Der simulierte Spieler prüft pro Partie `k` Kandidaten: zuerst die aktuelle eigene Formation und Armee, dann die Standardformation, danach abwechselnd `patternAssignments` für die jeweilige Kandidatenarmee und frei zufällige eindeutige Felder in Reihe 13 bis 15. Der dritte Kandidat ist der erste Musterkandidat, der vierte wieder frei zufällig. In Partie 1 macht jeder Nicht-Erstkandidat genau acht unabhängige Versuche mit zufälligem Platz und zufälliger römischer Einheit. Ein Versuch, der die Klassenlimits von 1 bis 4 verletzen würde oder einen Veteranenplatz tauschen würde, entfällt ohne Ersatzversuch. Die Standardformation des zweiten Kandidaten wird aus dessen eigener Kandidatenarmee mit `getStandardFormation` berechnet. Ab Partie 2 wird bei jedem Nicht-Erstkandidaten mit Wahrscheinlichkeit 1/3 höchstens ein auch klassenübergreifender legaler Tausch versucht; Veteranenplätze bleiben ausgenommen. Sechs Gedankenkämpfe pro Kandidat verwenden eigene W6 und zufällige legale Bonusverschiebungen. Bei sichtbarer Gegneraufstellung wird gegen diese getestet, sonst reihum gegen die letzten höchstens drei Einträge aus `formationHistory.enemy`.

Die Kandidatenbewertung ist eine Designentscheidung des Messwerkzeugs, keine neue Spielregel: Aus Romer Sicht zählt `playerShare - enemyShare` plus 1 für einen Sieg und -1 für eine Niederlage; über die sechs Proben gilt `0,7 × Durchschnitt + 0,3 × schlechtester Wert`. Im echten Bonuszug des simulierten Spielers werden je verbleibendem Zug vier verschiedene zufällige legale Verschiebungen mit `simulateBattle` geprüft. Nur die beste strikt verbessernde Variante wird über `moveAdjustedUnit` ausgeführt; ohne Verbesserung endet die Bonusphase vorzeitig. Der Computergegner verwendet dagegen `planAiDeployment` und `planAiAdjustment` aus `src/ai.js` einschließlich der Musterkandidaten und gradabhängigen `bonusSamples`.

Der eigene LCG startet bei `12648430`; ein fraktionsabhängiger Startwert macht Einzel- und Gesamtläufe reproduzierbar. Die Ausgabe enthält Seriensiegquote, mittlere Siege/Niederlagen, Partie-Siegquoten für 1–3 und 8–10, mittlere Endstufen, Tauschsummen über alle Serien sowie Richtwert und Abweichung der mittleren Rom-Siege. `TARGET_WINS` enthält nur die Richtwerte aus Auftrag 25 für Leicht 0:0, Normal 0:0, Normal 2:2 und Schwer 0:1; andere Kombinationen zeigen `–`. Eine absolute Abweichung über 1,0 wird mit `*` markiert, ist aber kein Testkriterium und führt zu keiner automatischen Änderung. Die Zusatztabelle misst die Häufigkeit von 1 bis 4 Schweren in Roms finaler Armee und rekonstruiert aus den echten Kampf-Events, wie viele Angriffe schwerer Einheiten beider Seiten frontal aus einer Schlachtreihe ab Länge 2 erfolgten.

## Präsentation und Technik

- 8-Bit-Pixel-Art mit lokalem Sprite-Sheet `assets/units.png` (448 × 240 Pixel, 8 Spalten und 5 Reihen) und 39 eindeutig zugeordneten 56 × 48-Bildern
- `src/sprites.js` enthält `SPRITE_WIDTH = 56`, `SPRITE_HEIGHT = 48` und `SPRITE_FRAMES` als feste Code-Tabelle exakt nach `assets/units.json`; `loadSpriteSheet()` lädt `./assets/units.png` genau einmal und löst bei fehlendem `Image` oder Ladefehler mit `false` auf
- Intern doppelt aufgelöste Canvas bei logischen 1024 × 640 Pixeln und intern 2048 × 1280 Pixeln; dynamisch skalierte Bilder, konkrete Einheitennamen und Lebensbalken, Klassenquadrat, Stufenanzeige ab Stufe 2 sowie separate Streifen für `ZU FUSS` und `PANIK`; goldene Schlachtreihen-Bänder mit 3 px über die volle Zellhöhe an der jeweiligen Vorderkante, selbst gezeichnete Pixel-Schwerter und -Schilde für Reihe, Reiterkeil und Deckung, helle Blickkerben und ein goldener Veteranenstern neben der Stufe auch ab Stufe 1
- Die bisherigen 16×16-Text-Sprites aus den Zeichen `.`, `P`, `M`, `W`, `B` und `A` bleiben mit Fraktionspaletten und Klassen-Fallback erhalten, wenn das Bild fehlt oder nicht lädt; ihre Form- und Fallback-Tests bleiben unverändert
- Dynamische Fraktionsnamen, Feldherr, Schauplatz und Zeit in der Oberfläche
- HTML/CSS für Fraktionskarten mit Grad-Auswahl und Gegner-Veteranenzahl, reloadsichere Veteranenauswahl und „Deine Veteranen“, Aufstellungsreihenfolge, schmale Kopfzeile mit Initiative und 20 Rundenzellen, höhenabhängig begrenztes Querfeld, feste `#commandTable`, Zehn-Partien-Leiste, Serienstände und persistente Armee-Roster; ab 1200 px zweispaltig mit separat scrollbarer rechter Spalte, darunter gestapelt
- Canvas-Schleier über den gegnerischen Aufstellungsreihen; verdeckte Gegner werden auch bei fehlenden Koordinaten nicht gezeichnet
- Canvas-Sprite-Vorschauen über dieselben `unitKey`-Bilder wie im Kampf: Startkarten mit 112 × 96 px Zeichenfläche und 60 × 52 px Anzeige bei mindestens 74 px je Einheit, Roster mit 112 × 96 px und 56 × 48 px Anzeige plus 3 px Klassenlinie sowie Truppendetails mit 112 × 96 px neben dem Namen; der Name im Roster steht vollbreit in eigener Zeile; die acht Loadout-Optionen verwenden ebenfalls 112 × 96 px große Bilder, gruppiert nach Klasse mit aktueller Anzahl und deaktivierten ungültigen Optionen einschließlich `title`-Grund
- `loadSpriteSheet()` wird beim App-Start aufgerufen; danach werden Startbildschirm und vorhandenes Spielfeld neu gezeichnet
- Interpolierte Bewegungen mit Wippen, Startmarker, Bewegungs- und Angriffspfeile mit Ausfallschritt sowie Schadens-, EP-, kurze Trümmer- und PANIK-Wackel-Anzeigen
- Fehlersicherer lokaler Spielstand in `src/storage.js`; die Kampf-Engine bleibt frei von DOM- und Speicherzugriffen
- Vanilla JavaScript ohne Build-Schritt und ohne externe Abhängigkeiten
- Deterministische Spiellogik mit separat setzbarem Seed
- Getrennte Module für Daten, Engine, Probekampf-Simulation, KI, DOM-freie Veteranenlogik, Darstellung und Browser-Steuerung; `src/veterans.js` ist im Check-Skript enthalten
- Separate, gespeicherte Zufallszustände `rngState` und `aiRngState` für echte Würfe beziehungsweise KI-Suche
- Automatisierte Tests mit dem integrierten Node.js Test Runner

## Bewusst spätere Erweiterungen

- Weitere Grafikdetails und überarbeitete Einheitenmodelle
- Wald-, Fluss- und Hügelfelder mit taktischen Auswirkungen
- Zusätzliche Befehlskarten oder weitere Kampffähigkeiten
- Weitere Einheitentypen und Fraktionen
