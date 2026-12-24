# Caesars Feldzüge – Autobattler

Ein rundenbasierter Autobattler im 8-Bit-Pixel-Art-Look, der direkt im Browser läuft. Du wählst am Startbildschirm eine gegnerische Fraktion und führst Rom in einer Serie aus zehn Partien gegen sie. Konkrete Einheiten, Armeeplätze, Farben und Fraktionstexte stammen aus zentralen Daten; derzeit sind die gallischen, germanischen, britannischen, pompeianischen, pontischen, numidischen und parthischen Armeen hinterlegt. Vor Partie 1 stellst du deine acht römischen Plätze frei zusammen, ab Partie 2 ist ein rücknehmbarer, auch klassenübergreifender Platztausch erlaubt. Wer die letzte Partie gewonnen hat, stellt zuerst auf; bei einem Unentschieden bleibt die Reihenfolge gleich. Nach der Aufstellung entscheidest du mit einem W6 die Initiative und siehst den automatischen Kampf.

## Projektstatus

Die aktuelle Version umfasst 16×10-Kämpfe in Queransicht, datendefinierte 8er-Armeen, römischen Armeebau mit Platztausch, persistente Erfahrungspunkte und Stufen, serienübergreifende Veteranen mit Namen und gegnerischen Veteranen, Fraktionsauswahl mit drei KI-Graden und Gesamtfortschritt, lokale Speicherstände, simulierende KI mit Formationsgedächtnis und taktischen Musteraufstellungen, Truppentausch und wechselnder Aufstellungsreihenfolge, Gerademarsch, Zugriff, Durchbruch und Flucht, Schlachtreihen, Reiterkeil und gedeckte Schützen, konkrete Feldnamen, eine feste Initiative-Leiste, lokale Einheitengrafiken mit Text-Fallback sowie ausführliches Kampf-Feedback. Karten, Training und Flankenbefehle wurden entfernt; der W6-Wurf und seine Bonusverschiebungen bleiben erhalten.

## Aktueller Umfang

- 16×10-Schlachtfeld mit drei Aufstellungsreihen pro Seite: Der Gegner steht in Reihe 0 bis 2 rechts, Rom in Reihe 13 bis 15 links; Rom marschiert nach rechts, der Gegner nach links
- Startbildschirm mit Fraktionskarten, Feldherr, Schauplatz, Zeit, Intro, Hint, Schwierigkeit, Einheitensprites, wählbarem KI-Grad und bisherigem Ergebnis einschließlich höchstem besiegtem Grad; dazu reloadsichere Veteranenauswahl, „Deine Veteranen“ und die Gegner-Veteranenzahl je Grad
- Serienfortschritt über `FACTION_ORDER`: Siege bleiben nach verlorenen Revanchen erhalten; alle besiegten Fraktionen ergeben den Triumph-Bildschirm
- Symbolleiste für alle zehn Partien, jederzeit abrufbare Gegnerhints, Einheitendetails mit nachvollziehbarer Schadensrechnung und gruppierter Formationsübersicht
- Lokaler Spielstand unter `caesars-feldzuege-v1` mit Fortsetzen, RNG-Zustand, Veteranen, offener Veteranenwahl und fehlersicherem Umgang mit beschädigten Daten
- Acht konkrete Einheiten pro Seite: Rom aus acht wählbaren Definitionen in `src/units.js`, der Gegner zunächst aus der `army` seiner Fraktion
- Gallische Startarmee mit Speerwerfern, Stammeskriegern, Bogenschützen und Adelsreitern; Nervier mit Kampfrausch +2 sind als Reserve definiert und noch nicht in der Startarmee
- Germanische Startarmee mit Läufern, Speerträgern, Framenwerfern und Reitern; benachbarte Läufer erhalten Escort auch neben abgesessenen Reitern
- Britannische Startarmee mit vier Streitwagen; diese behalten nach dem Absitzen Reichweite 2 und wechseln zu einem eigenen Fuß-Sprite
- Pompeianische Startarmee mit drei Legionären und drei Reitern des Labienus; Speerwall hebt deren Ansturm-Bonus von 2 auf
- Pontische Startarmee mit zwei Sichelwagen; jedem Getroffenen folgt ein Pfeil, nach dem Angriff erscheinen kurz Trümmer auf dem Wagenfeld
- Numidische Startarmee mit zwei Kriegselefanten; ab halben LP gehen sie durch, zeigen PANIK und wackeln beim Angriff
- Parthische Startarmee mit vier berittenen Bogenschützen und vier Kataphrakten, aber ohne leichte oder schwere Infanterie
- Acht frei besetzbare römische Plätze mit Anfangsverteilung 2/2/2/2; jeder Platz darf jede der acht Einheiten tragen, jede Klasse bleibt bei mindestens `ROMAN_CLASS_MIN = 1` und höchstens `ROMAN_CLASS_MAX = 4` Einheiten, doppelte Einheiten sind erlaubt
- Vor Partie 1 beliebig viele Änderungen, ab Partie 2 höchstens ein auch klassenübergreifender Platztausch mit Rücknahme vor dem Initiative-Wurf
- ID, Feld, EP, Stufe und Kills bleiben beim Tausch am jeweiligen Platz erhalten; `type` in Roster und aktiver Einheit folgt der neuen Definition, die ID behält ihren alten Namen; Veteranenplätze sind davon ausgenommen und behalten ihre Einheit die ganze Serie
- Nach einem Seriensieg werden ein oder zwei Veteranen gewählt; höchstens `VETERAN_XP_CAP = 50` EP werden mitgenommen, die neue Auswahl ersetzt die vorherige vollständig
- Ab Partie 2 Start mit der eigenen Formation vom vorherigen Initiative-Wurf; freie Verlegung und Reset auf die Standardplätze bleiben möglich
- `getStandardFormation(units)` richtet sich nach der aktuellen Verteilung: Schwere stehen zentriert und lückenlos in Reihe 14, Fernkämpfer ebenso in Reihe 15, Kavallerie abwechselnd links und rechts außerhalb der Schweren in Reihe 14 und Leichte in Reihe 13 auf den Spalten 3, 6, 2 und 7; alle Mitten und Lücken verwenden `BOARD_COLS`, innerhalb einer Klasse zählt die Platzreihenfolge
- Sichtbare KI-Formation aus einer Simulation mit der echten Kampf-Engine; bewertet werden die vorige Formation, die Fraktions-Startformation sowie abwechselnd taktische Muster und frei zufällige Kandidaten
- `patternAssignments(units, side, randomSource)` bildet geschlossene schwere Blöcke, dahinter stehende Fernkämpfer, seitlich alternierende Leichte und Kavallerie auf den festen Randfolgen; jeder zweite Zufallsversuch ab dem ersten nutzt dieses Muster
- Formationsgedächtnis für die letzten drei Initiative-Zeitpunkte je Seite; aktuelle Armee und Stufen des Spielers, aber keine ungesehenen Positionen
- Drei KI-Grade: Leicht mit 8/12 Suchversuchen, Normal mit 24/72 und Schwer mit 60/180; alle verwenden eine gedachte Würfelprobe, denselben separaten `aiRngState` und `bonusSamples` 0/4/32
- In Partie 1 stellt der Gegner zuerst auf, danach der Sieger der letzten Partie; nach einem Unentschieden bleibt die Reihenfolge unverändert
- Stellst du zuerst auf, bleiben gegnerische Einheiten, Felder, Details und Feedback bis zu deiner fertig gemeldeten Aufstellung verdeckt; auch der Speicherstand enthält dann keine aktiven gegnerischen Koordinaten
- Ab Partie 2 höchstens ein gegnerischer Truppentausch pro Partie, auch klassenübergreifend und innerhalb der Fraktionslimits; ID, EP, Stufe und Kills bleiben am Platz
- Asynchrone KI-Planung in kurzen Häppchen mit Feldherrn-Status, Zeitangabe und Markierung neu getauschter Einheiten im Roster; bei Rom zuerst reagiert sie erst nach `Aufstellung beenden` auf die echte Formation
- Je ein W6 für Spieler und Computer mit Bonusverschiebungen in Höhe des Würfelunterschieds; Leicht bleibt heuristisch, Normal prüft vier deterministisch gesampelte Verschiebungen je Zug und Schwer alle höchstens 32 mit `simulateBattle`, ausgeführt wird nur eine strikte Verbesserung
- Immer sichtbare Initiative-Leiste in der schmalen Kopfzeile über dem Feld: vor dem Wurf mit „–“ und „Noch nicht gewürfelt.“, nach dem Wurf mit goldenem Rand und während der Bonusphase mit herunterzählenden Verschiebungen; im Kampf und nach der Partie nur noch „Wurf x : y“
- Kopfzeile mit Partie, Spielstand, Phase, Initiative und 20 Rundenzellen; vergangene Runden sind gefüllt. Links steht das höchstens 1100 px breite Feld, bei 800 px Viewport-Höhe höhenabhängig schmaler, darunter die feste `#commandTable`. Rechts stehen Truppendetails, Armeen & Erfahrung und Kampfbericht in einem separat scrollbaren Bereich; unter 1200 px werden alle Bereiche gestapelt
- Konkrete `shortName`-Beschriftung statt Klassenabkürzungen auf dem Feld, Klassenfarbe als kleines Quadrat links oben, Stufe erst ab Stufe 2 rechts oben, goldener Veteranenstern neben der Stufe sowie zusätzliche Streifen für `ZU FUSS` und `PANIK`
- Bis zu 20 automatisch abgespielte Kampfrunden ohne weitere Eingriffe
- `facing` startet bei jeder Einheit auf `vor`; nach einem Schritt blickt sie in Schrittrichtung, nach einem eigenen Angriff aus Abstand 1 zum Ziel. Richtungen werden immer aus Sicht der eigenen Seite ausgewertet
- Marschtempo: Bei mehr als 1 effektiver Bewegung und mehr als `CHARGE_DISTANCE = 4` Feldern zum nächsten Gegner gilt für diese Runde nur 1 Bewegung, auch für Begleitläufer und Bogenreiter
- Die Entscheidung folgt feste Regeln: Plänkler ausweichen, bei Reichweite stehen bleiben, Schlachtreihe halten, Vorrang-Zugriff, gerader Marsch zu einem weiter vorn stehenden Gegner und zuletzt Durchbruch zum nächsten Gegner
- Beim Zugriff darf nur die in dieser Runde bevorrechtigte Seite den Schritt ausführen; Reichweite 1 prüft `vor, links, rechts`, alle anderen nur `vor`, eine unverbrauchte Wurfsalve zählt als Reichweite 2
- Beim Durchbruch bevorzugt die Einheit die Achse mit dem größeren Reihen- oder Spaltenabstand und nur Richtungen, die näher heranführen; bei Gleichstand gilt `vor, links, zurueck, rechts`, bei Blockierung die andere näherführende Richtung
- Blockierte Felder je Seite, frei werdende Felder, rundenabhängiger Vorrang und die Kettenprüfung bleiben erhalten; seitwärts gehen Einheiten nur bei Plänkeln, Zugriff und Durchbruch
- Reihe halten: Schwere Infanterie ohne eigenes Ziel in Reichweite bleibt stehen, wenn ein anderes Reihenmitglied ein Ziel in Reichweite hat; ein Vorschritt ist nur auf ein freies Feld mit anschließendem Gegner in Reichweite und weiterhin eigener schwerer Infanterie in einer Nachbarspalte erlaubt
- Flucht: Leben beide Seiten und hat eine höchstens 2 Einheiten, während die andere mindestens doppelt so viele hat, flieht die kleinere; die größere gewinnt mit `winReason = 'rout'`, geflohene Einheiten geben keine EP
- Schlachtreihe: Lebende schwere Infanterie derselben Seite in Nachbarspalten mit höchstens einer Zeile Versatz bildet ab Länge 2 eine Reihe; frontal bedeutet hier unabhängig von `facing` genau auf dem Feld vor dem Angreifer aus Sicht seiner Seite. Angriffe ab Abstand 2 auf dichte Reihen und der Großschild folgen der zentralen Schadenstabelle
- Großschilde tragen genau `rome_legionary`, `gaul_warrior`, `gaul_nervian`, `briton_noble`, `pompey_legionary` und `numidia_legionary`; alle anderen konkreten Einheiten haben `largeShield: false`
- Reiterkeil: Noch berittene Kavallerie mit eigener berittener Kavallerie auf einem der acht Nachbarfelder erhält den Bonus nach einer Bewegung nur gegen Ziele ohne Speerwall
- Gedeckte Schützen: Fernkämpfer mit eigener lebender leichter oder schwerer Infanterie direkt vor sich erhalten den Schutz aus Abstand 2 oder mehr; Blickrichtung und Flankenbonus sind davon getrennt
- Formationsanzeigen erscheinen schon in Aufstellung und Bewegung: Schlachtreihen als 3 px breites Band über die volle Zellhöhe an der Vorderkante, dazu selbst gezeichnete Pixel-Schwerter und -Schilde mit ihren Werten; Reiterkeil zeigt nur das Schwert, gedeckte Schützen nur das Schild. Nicht frontale Blicke erhalten eine helle Kerbe am Zellrand
- Sämtliche Schadensmodifikatoren stehen ausschließlich in der zentralen Tabelle unter „Schadensrechnung“; alte allgemeine Klassenvorteile entfallen
- Sieg durch Vernichtung oder Flucht; die Flucht wird nach der Vernichtung und vor dem Rundenlimit geprüft. Nach zwanzig Runden entscheiden die verbleibenden Lebenspunkte
- Animierte Bewegungen, Startmarker, Bewegungs- und Angriffspfeile
- Schwebende Schadenszahlen nennen den größten positiven Zuschlag, sichtbare EP-Gewinne und Verlustmeldungen mit Verursacher und vollständiger Rechnung
- 10 EP für jede an einer Vernichtung beteiligte Einheit, auch bei gleichzeitigem Schaden
- Persistente EP, Kills und Stufen über alle 10 Partien
- Stufen 1–5 mit besseren Lebenspunkten und Schaden; Aufstiege werden nach der Partie wirksam
- Vernichtete Einheiten kehren in der nächsten Partie mit vollen Lebenspunkten zurück
- Serienwertung nach Siegen, bei Gleichstand nach der in dieser Serie gesammelten EP; `getRosterXp` zieht dafür je Platz `startXp` ab
- Lokales Sprite-Sheet `assets/units.png` mit 448 × 240 Pixeln und 39 eindeutig zugeordneten 56 × 48-Bildern aus `src/sprites.js`, einschließlich drei abgesessener Einheiten; Gegner werden auf dem Feld waagerecht gespiegelt
- Die bisherigen 16×16-Text-Sprites bleiben bei fehlendem oder fehlerhaftem Bild als Fallback erhalten
- Logisch 1024 × 640 Pixel und intern 2048 × 1280 Pixel bei 64 px je Zelle; die zentrale Umrechnung lautet `x = (15 - row) × 64`, `y = col × 64`, Klicks verwenden ihre Umkehrung. Feldnamen sind A–J links und 1–16 von links nach rechts oben, Aufstellungszonen sind leicht getönt und gestrichelt. Seitentönung, Ellipsenschatten, deterministisches Wippen und horizontale Ausfallschritte bleiben erhalten; der Ausfallschritt geht für Rom nach rechts und für den Gegner nach links, bei `prefers-reduced-motion: reduce` entfallen Wippen und Ausfallschritt
- Einheitengrafiken auf Startkarten, im Roster und in den Truppendetails; lokale Assets ohne externe Abhängigkeiten, Bibliotheken oder Build-Schritt

Geländefelder und zusätzliche Befehlskarten sind nicht enthalten. Weitere Grafikdetails sind als spätere Erweiterung vorgesehen.

## Spielstart

Voraussetzungen sind ein aktueller Browser und Python 3. Ein `npm install` oder Build ist nicht erforderlich. Starte im Projektverzeichnis einen der beiden lokalen Server:

```sh
npm start
```

oder:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Öffne danach [http://localhost:8000](http://localhost:8000). Wegen der nativen JavaScript-Module sollte das Spiel über den Server und nicht direkt über eine `file://`-Adresse gestartet werden.

## Steuerung

1. Wähle am Startbildschirm eine Fraktion und den Grad `Leicht`, `Normal` oder `Schwer` und klicke `Herausfordern`. Der Grad gilt für die ganze Serie und bleibt bei einer Revanche erhalten. Jede Karte nennt die Zahl gegnerischer Veteranen für den gewählten Grad. Ist eine Serie gespeichert, bietet `Serie fortsetzen` den gespeicherten Stand mit demselben nächsten Würfelwurf. Solange eine Veteranenwahl offen ist, sind neue Herausforderungen gesperrt; der Grund steht an den Knöpfen. `Fortschritt löschen` fragt vor dem Löschen von Fortschritt, Veteranen und laufender Serie nach.
2. In Partie 1 siehst du die bereits sichtbare Formation des Computergegners. Ab Partie 2 steht über dem Feld, wer als Sieger der letzten Partie zuerst aufstellt; nach einem Unentschieden bleibt die vorige Reihenfolge bestehen. Wähle eine deiner acht Einheiten auf dem Feld oder im Roster aus. In den Truppendetails stehen alle acht römischen Einheiten gruppiert nach Klasse mit Bild, Werten und Fähigkeit; über jeder Gruppe steht die aktuelle Anzahl von höchstens vier. Vor Partie 1 wechselst du jeden Platz frei, sofern jede Klasse mindestens eine Einheit behält; ab Partie 2 ist nur ein auch klassenübergreifender Tausch erlaubt und über `Tausch zurücknehmen` wieder frei. Nicht erlaubte Auswahlen sind deaktiviert und nennen den Grund als `title`.
3. Klicke ein freies Feld in deinen drei linken Aufstellungsreihen, um die Einheit zu verlegen. Ab Partie 2 steht zunächst die Formation vom vorherigen Initiative-Wurf. `Standardaufstellung` setzt nur die Positionen auf die Standardplätze zurück, nicht die Einheitenwahl. Stellst du zuerst auf, bedeckt ein Schleier die gegnerischen Reihen; Roster und Details zeigen die Armee mit Stufen, aber keine Felder.
4. Klicke auf `Aufstellung beenden & würfeln`. Stellst du zuerst auf, heißt die Schaltfläche `Aufstellung beenden`: Erst jetzt plant der Computer gegen deine echte Formation, danach hebt sich der Schleier und es wird gewürfelt. Während seiner Planung sind alle weiteren römischen Änderungen gesperrt. Mit dem Wurf ist die Armee für diese Partie fest.
5. Der höhere Wurf darf so viele verschiedene eigene Einheiten wie der Würfelunterschied beträgt jeweils um ein orthogonales Feld verschieben. Bei Gleichstand gibt es keinen Bonus. Die Leiste über dem Feld zeigt beide Würfel und zählt deine restlichen Verschiebungen herunter, ohne die gegnerische Aufstellung zu verdecken. Nach einem Spielerwurf wählst du Einheit und Nachbarfeld oder überspringst restliche Züge.
6. Verfolge bis zu zwanzig automatische Kampfrunden. Rom rückt nach rechts, der Gegner nach links vor. Einheiten mit mehr als 1 Bewegung und mehr als 4 Feldern Abstand zum nächsten Gegner bewegen sich in dieser Runde nur ein Feld. Es gelten der Reihe nach Plänkeln, Stehen bei Reichweite, Reihe halten, Zugriff der bevorrechtigten Seite, gerader Marsch und Durchbruch zum nächsten Gegner. Pfeile, Schadenszahlen mit größtem Zuschlag, EP-Anzeigen und Verlustrechnungen zeigen die Aktionen. Bei höchstens 2 Einheiten gegen mindestens die doppelte Zahl flieht die kleinere Armee nach der Vernichtungsprüfung und vor dem Rundenlimit. Gegnerhint und Gegnerdetails bleiben über das Roster abrufbar. Mit einer ausgewählten Einheit zeigt „So rechnet sich der Angriff“ in Bonusphase und Kampf per Mauszeiger oder Gegner-Tipp die Rechnung ab der jetzigen Position, auch außer Reichweite.
7. Nach einer Partie öffnet `Nächste Partie` die neue Aufstellung. Nach der zehnten Partie zeigt das Ergebnis Endstand, Schwierigkeitsgrad, beste Einheit und Feldherr-Schlusssatz. Nach einem Sieg führt `Veteranen wählen` zur Auswahl der Einheiten für die nächste Serie; nach Niederlage oder Unentschieden bleibt `Revanche` der Hauptknopf. `Zur Auswahl` führt in beiden Fällen zum Startbildschirm.

Vor einer gegnerischen Planung zeigt die Oberfläche „<Feldherr> berät sich mit seinen Offizieren ...“. Danach sind die Formation sichtbar und die Rechenzeit in Millisekunden genannt. Ein gegnerischer Truppentausch erscheint im Kampfbericht und als „Diese Partie neu“ im Roster.

`Esc` hebt die Auswahl während der Aufstellung oder deiner Bonusphase auf. Einheitenwahl, Tausch-Rücknahme und Standardaufstellung sind über `Tab` und `Enter` bedienbar. Nach dem Kampfstart sind Bewegung und Zielwahl gesperrt; Schadensdetails bleiben per Mauszeiger oder Gegner-Tipp abrufbar. `Serie aufgeben` fragt nach, beendet die Serie als verloren und führt zur Auswahl.

## Fraktionsfortschritt und Speicherstand

- Jede Karte in `FACTION_ORDER` zeigt Name, Feldherr, Schauplatz, Zeit, Intro, Hint, Schwierigkeitssymbole, Einheitensprites, die Grade-Auswahl und den Stand `Noch nicht gespielt`, `Besiegt …` oder `Zuletzt verloren …`. Nach einem Sieg steht dort zusätzlich `Höchster Grad: Leicht`, `Normal` oder `Schwer`; ein späterer Sieg auf einem niedrigeren Grad ersetzt diesen Höchstwert nicht.
- Nur ein Seriensieg setzt `defeated` für die Fraktion. Eine spätere Niederlage ändert diesen Sieg nicht. Das Spiel ist genau dann geschafft, wenn alle Fraktionen aus `FACTION_ORDER` besiegt sind.
- Der Sieg über die letzte offene Fraktion öffnet einen Triumph-Bildschirm mit allen Endständen. Besiegte Fraktionen können jederzeit erneut herausgefordert werden.
- `src/storage.js` kapselt sämtliche `localStorage`-Zugriffe unter `caesars-feldzuege-v1`. Gespeichert werden der Fortschritt je Fraktion mit höchstem besiegtem Grad, `veterans`, `veteranNameCount`, `pendingVeteranChoice` und die laufende Serie einschließlich `difficulty`, `deploysFirst`, `enemyRevealed`, `rngState`, `aiRngState`, `formationHistory` und `startXp`. Solange die gegnerische Aufstellung verdeckt bleiben muss, werden nur in der serialisierten Kopie die aktiven gegnerischen Koordinaten auf `null` gesetzt; der laufende Spielzustand bleibt unverändert. `STORAGE_VERSION` bleibt 1 und jede Serie speichert `rulesVersion = 3`. Fehlt der Wert oder ist er kleiner, wird nur die laufende Serie verworfen und einmal „Die laufende Serie stammt aus einer älteren Version und wurde beendet.“ gemeldet; besiegte Fraktionen, Bestwerte, Veteranen und eine offene Veteranenwahl bleiben erhalten. `normalizeProgress` ergänzt leere Veteranenfelder und verwirft ungültige Veteraneneinträge einzeln, und beim Laden wird ein abweichendes `type` jeweils durch die Klasse aus `unitKey` ersetzt.
- Gespeichert wird zu Beginn jeder Aufstellung und nach jeder beendeten Partie, nicht mitten im Kampf. Beim Laden einer unterbrochenen Partie steht deshalb wieder ihre Aufstellung mit dem unveränderten nächsten Wurf bereit.
- Nicht verfügbarer oder beschädigter Speicher verhindert das Spiel nicht und wird nur einmal gemeldet. `Serie aufgeben` wird nach Rückfrage als verlorene Serie verbucht.

## Veteranen

- Nach einem Seriensieg zählt die gerade besiegte Fraktion für die Platzzahl mit: Bei insgesamt 1 oder 2 besiegten Fraktionen darf ein Veteran gewählt werden, ab 3 sind es zwei. Die acht Armeemitglieder werden nach EP sortiert angezeigt; die EP-stärksten Plätze sind vorausgewählt. Auch weniger oder keine Auswahl ist möglich. `Übernehmen` ersetzt die bisherige Veteranenliste vollständig, Nichtgewählte verlassen die Truppe.
- Pro Veteran werden höchstens 50 EP mitgenommen; niedrigere Werte bleiben unverändert. Die Stufe wird weiterhin aus den gesamten EP berechnet, 50 EP entsprechen Stufe 3. Niederlage, Unentschieden und Aufgeben verändern die vorhandene Liste nicht.
- Die offene Wahl liegt in `progress.pendingVeteranChoice` und übersteht das Neuladen. `Herausfordern` und ein neuer Serienstart sind bis `Übernehmen` gesperrt und nennen den Grund. Danach zeigt der Startbildschirm `Deine Veteranen` mit Bild, Name, Einheit, Stufe, Serien und Kills.
- Zu Serienbeginn besetzt jeder Veteran den ersten freien Platz seiner Klasse mit seiner Einheit und seinen EP; alle anderen Plätze starten mit 0 EP. Roster und aktive Einheit tragen `veteran: { name }`, beim Gegner ist der Name `null`. Der Platz behält seine Einheit die ganze Serie und kann weder vom Spieler noch vom Computer getauscht werden; die KI nimmt Veteranen auch nicht in ihre Tauschkandidaten auf.
- Neue Veteranen erhalten der Reihe nach einen Namen aus `VETERAN_NAMES` ihrer Klasse; nach dem Listenende beginnt die Vergabereihe vorn. Bereits vergebene Namen bleiben bei Wiederwahl erhalten, aktive Veteranen tragen nie denselben Namen. `progress.veteranNameCount` zählt die vergebenen Namen je Klasse. Die Listen sind: Schwer – Titus Pullo, Lucius Vorenus, Publius Sextius Baculus, Cassius Scaeva, Gaius Crastinus; Leicht – Lucius Fabius, Marcus Petronius, Quintus Lucanius, Titus Balventius; Kavallerie – Gaius Volusenus, Quintus Atius Varus, Lucius Aemilius, Piso der Aquitanier; Fernkampf – Kydon, Nikandros, Aristion, Dexion.
- `progress.veterans` enthält höchstens zwei Einträge mit `unitKey`, `name`, `xp`, `kills` und `series`; Kills und Serien werden über die Serien hinweg fortgeschrieben. `createCampaign` akzeptiert `veterans` und `enemyVeterans`, Standard ist jeweils eine leere Liste beziehungsweise 0.

Gegnerische Veteranen richten sich nach den vor der Serie besiegten Fraktionen ohne die aktuelle Fraktion. Jeder hat 50 EP. Der erste ist die erste Kavallerie der Startarmee, der zweite die erste schwere Einheit oder, falls keine existiert, die erste Fernkampfeinheit.

| Besiegt vor der Serie | Leicht / Normal | Schwer |
| --- | ---: | ---: |
| 0 bis 2 | 0, höchstens so viele wie eigene Veteranen | 1 |
| 3 bis 4 | 1, höchstens so viele wie eigene Veteranen | 2 |
| 5 und mehr | 2, höchstens so viele wie eigene Veteranen | 2 |

Für den Gleichstand nach Siegen zählt nur die in der aktuellen Serie gesammelte EP. Jeder Rosterplatz speichert deshalb `startXp`; `getRosterXp` zieht diesen Ausgangswert ab, während Stufen weiterhin aus allen EP entstehen. Auf Feld und in `Armeen & Erfahrung` markiert ein goldener Stern den Veteranen neben der Stufe, die Truppendetails nennen seinen Namen beziehungsweise beim Gegner `Veteran`.

## Römische Armee

Jeder der acht Plätze darf jede der acht aufgeführten Einheiten tragen. Die Anfangsbesetzung ist je zweimal Speerwerfer, Legionär, Kreter und Gall. Reiter; danach muss jede Klasse mindestens eine und darf höchstens vier Einheiten enthalten.

| Einheit | Klasse | LP | Schaden | Reichweite | Bewegung | Fähigkeit |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| Hilfstruppen-Speerwerfer (`rome_javelin`) | light | 7 | 2 | 2 | 1 | Plänkeln |
| Antesignani (`rome_antesignani`) | light | 8 | 3 | 1 | 1 | Begleitläufer |
| Legionäre (`rome_legionary`) | heavy | 10 | 3 | 1 | 1 | Wurfsalve +1 |
| Kohorte der vierten Linie (`rome_fourth_line`) | heavy | 11 | 3 | 1 | 1 | Speerwall |
| Kretische Bogenschützen (`rome_cretan_archer`) | archer | 4 | 2 | 4 | 1 | keine |
| Balearische Schleuderer (`rome_balearic_slinger`) | archer | 5 | 2 | 3 | 1 | Bleigeschosse |
| Gallische Hilfsreiter (`rome_gallic_rider`) | cavalry | 7 | 3 | 1 | 2 | Ansturm +1 |
| Germanische Söldnerreiter (`rome_german_rider`) | cavalry | 7 | 3 | 1 | 2 | Absitzen |

`setUnitLoadout(state, unitId, unitKey)` ändert eigene Plätze während der Aufstellung auch über Klassengrenzen hinweg. Vor Partie 1 sind beliebig viele Änderungen erlaubt; ab Partie 2 ist genau ein Tausch erlaubt, ein zweiter wird abgelehnt und die Rückkehr zum Ausgangswert nimmt den ersten zurück. `battleStartLoadout` hält die Armee zu Partiebeginn fest, `loadoutChange` den aktuell rücknehmbaren Tausch. Die Fehler lauten `Jede Klasse braucht mindestens eine Einheit.` und `Höchstens vier Einheiten je Klasse.` Ein Platz mit `veteran` wird dagegen nicht getauscht; die Fehlermeldung erklärt, dass Veteranen ihre Einheit die ganze Serie behalten.

ID, Position, EP, Stufe und Kills bleiben erhalten, die ID behält auch nach einem Klassenwechsel ihren alten Namen. `type` in Roster und aktiver Einheit, Fähigkeit und maximale LP folgen der neuen Definition. Der Tausch verschiebt das Feld nicht; `Standardaufstellung` berechnet es erst auf Knopfdruck neu. Die Oberfläche zeigt alle acht Einheiten gruppiert nach Klasse mit Bild, Werten, Fähigkeit und aktueller Klassenanzahl; ungültige Optionen sind deaktiviert und tragen den Grund als `title`.

`getStandardFormation(units)` liefert eine Map von ID zu `{ row, col }` und verwendet innerhalb jeder Klasse die Reihenfolge der Plätze. Schwere stehen in Reihe 14 und Fernkämpfer in Reihe 15 lückenlos ab `floor((BOARD_COLS - Anzahl) / 2)`. Kavallerie steht in Reihe 14 abwechselnd links und rechts direkt neben dem schweren Block und anschließend je ein Feld weiter außen, beginnend links. Leichte stehen in Reihe 13 in dieser Reihenfolge auf den Spalten 3, 6, 2 und 7. Dieselbe Funktion verwenden Serienbeginn, Standardaufstellung, KI-Wissensstand und Balance-Skript.

## Gallische Armee

Vercingetorix führt die Gallier in Alesia im Jahr 52 v. Chr.; die Schwierigkeit ist 1. Alle fünf Einheiten haben eine Höchstzahl von 3. Die Startarmee enthält je zwei Bogenschützen, Adelsreiter, Stammeskrieger und Speerwerfer, aber keine Nervier.

| Einheit | Klasse | LP | Schaden | Reichweite | Bewegung | Fähigkeit |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| Gallische Speerwerfer (`gaul_javelin`) | light | 6 | 2 | 2 | 1 | Plänkeln |
| Stammeskrieger (`gaul_warrior`) | heavy | 10 | 3 | 1 | 1 | Lockere Ordnung |
| Nervische Krieger (`gaul_nervian`) | heavy | 11 | 3 | 1 | 1 | Kampfrausch +2 |
| Gallische Bogenschützen (`gaul_archer`) | archer | 5 | 2 | 3 | 1 | keine |
| Adelsreiter (`gaul_noble_rider`) | cavalry | 8 | 3 | 1 | 2 | Ansturm +1 |

Die Startplätze sind Bogenschützen auf 0,5 und 0,6, Adelsreiter auf 1,4 und 1,7, Stammeskrieger auf 1,5 und 1,6 sowie Speerwerfer auf 2,3 und 2,8. Die Nervier können ab Partie 2 durch den gegnerischen Truppentausch in die Armee kommen.

## Germanische Armee

Ariovist führt die Germanen im Elsass im Jahr 58 v. Chr.; die Schwierigkeit ist 2 und `germans` steht an zweiter Stelle in `FACTION_ORDER`. Alle vier Einheiten haben Höchstzahl 3.

| Einheit | Klasse | LP | Schaden | Reichweite | Bewegung | Fähigkeit |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| Begleitläufer (`german_runner`) | light | 8 | 3 | 1 | 1 | Begleitläufer |
| Suebische Speerträger (`german_spearman`) | heavy | 12 | 3 | 1 | 1 | Speerwall |
| Framenwerfer (`german_thrower`) | archer | 8 | 3 | 2 | 1 | keine |
| Suebische Reiter (`german_rider`) | cavalry | 11 | 3 | 1 | 2 | Absitzen |

Die Startplätze sind Framenwerfer auf 1,5/1,6, Suebenreiter auf 2,2/2,9, Speerträger auf 2,5/2,6 und Läufer auf 2,3/2,8. Beide Läufer starten neben einem Reiter und erhalten daher in Runde 1 +1 Bewegung und +1 Schaden. Da Escort die ursprüngliche Klasse `cavalry` prüft, bleibt der Bonus auch bestehen, wenn der Reiter nach dem ersten Angriff abgesessen ist. Das Reiter-Sprite bleibt dann mit dem Label `ZU FUSS` sichtbar.

## Britannische Armee

Cassivellaunus führt die Britannier an der Themse im Jahr 54 v. Chr.; die Schwierigkeit ist 3 und `britons` folgt auf `germans` in `FACTION_ORDER`.

| Einheit | Klasse | LP | Schaden | Reichweite | Bewegung | Fähigkeit | Höchstzahl |
| --- | --- | ---: | ---: | ---: | ---: | --- | ---: |
| Waidkrieger (`briton_warrior`) | light | 7 | 3 | 1 | 1 | Lockere Ordnung (`cover`) | 3 |
| Adelsgefolge (`briton_noble`) | heavy | 10 | 3 | 1 | 1 | keine | 3 |
| Hügelfort-Schleuderer (`briton_slinger`) | archer | 5 | 2 | 3 | 1 | keine | 3 |
| Streitwagen (`briton_chariot`) | cavalry | 6 | 3 | 2 | 2 | Absitzen | 4 |

Die Startplätze sind ein Schleuderer auf 0,6, vier Streitwagen auf 2,1/2,3/2,8/2,9, ein Adelsgefolge auf 1,5 und zwei Waidkrieger auf 2,5/2,6. `abilityName: 'Lockere Ordnung'` ändert bei den Waidkriegern nur den Anzeigenamen der Regel `cover`. Die Streitwagen greifen aus Abstand 2 an und behalten diese Reichweite nach dem Absitzen. Vor dem Absitzen erhalten Reiter gegen sie den Reiterbonus, danach greifen Leichte gegen die effektive schwere Infanterie mit ihrem Bonus an; alle Werte stehen in der zentralen Schadenstabelle. Nach dem ersten Angriff zeigt der Renderer statt `briton_chariot` das eigene Sprite `briton_chariot_dismounted`.

## Pompeianische Armee

Gnaeus Pompeius Magnus führt die Pompeianer in Pharsalos im Jahr 48 v. Chr.; die Schwierigkeit ist 3 und `pompeians` folgt auf `britons` in `FACTION_ORDER`.

| Einheit | Klasse | LP | Schaden | Reichweite | Bewegung | Fähigkeit | Höchstzahl |
| --- | --- | ---: | ---: | ---: | ---: | --- | ---: |
| Thrakische Söldner (`pompey_thracian`) | light | 7 | 2 | 2 | 1 | Plänkeln | 3 |
| Pompeianische Legionäre (`pompey_legionary`) | heavy | 10 | 3 | 1 | 1 | Wurfsalve +1 | 4 |
| Östliche Bogenschützen (`pompey_archer`) | archer | 5 | 2 | 3 | 1 | keine | 3 |
| Reiter des Labienus (`pompey_rider`) | cavalry | 7 | 3 | 1 | 2 | Ansturm +2 | 3 |

Die Startplätze sind ein Bogenschütze auf 1,8, drei Pomp. Reiter auf 2,9/2,8/1,9, drei Legionäre auf 1,4/1,5/1,6 und ein Thraker auf 2,2. Die helle Palette P `#d8d0bd` unterscheidet die Pompeianer von Caesars Rot. Nach einer Bewegung kommen Ansturm und Reiterbonus gegen `rome_legionary` zusammen; `rome_fourth_line` hebt mit Speerwall beide sowie einen Reiterkeil auf.

## Pontische Armee

Pharnakes II. führt die Pontier in Zela im Jahr 47 v. Chr.; die Schwierigkeit ist 2 und `pontus` folgt auf `pompeians` in `FACTION_ORDER`.

| Einheit | Klasse | LP | Schaden | Reichweite | Bewegung | Fähigkeit | Höchstzahl |
| --- | --- | ---: | ---: | ---: | ---: | --- | ---: |
| Pontische Speerwerfer (`pontus_javelin`) | light | 7 | 2 | 2 | 1 | Plänkeln | 3 |
| Pontische Phalanx (`pontus_phalanx`) | heavy | 11 | 3 | 1 | 1 | Speerwall | 4 |
| Bosporanische Bogenschützen (`pontus_archer`) | archer | 6 | 2 | 3 | 1 | keine | 3 |
| Sichelwagen (`pontus_scythed_chariot`) | cavalry | 5 | 5 | 1 | 2 | Sichelräder | 2 |

Die Startplätze sind zwei Bogenschützen auf 0,5/0,6, zwei Sichelwagen auf 2,3/2,8, drei Phalanx auf 1,4/1,5/1,6 und ein Speerwerfer auf 2,5. Ein Sichelwagen wird nach seinem ersten Angriff zerstört. Nur direkte orthogonale Nachbarn des Hauptziels werden mitgetroffen; ein freies Feld dazwischen schützt. Sterben die letzten Gegner allein durch ihre eigenen Sichelräder, gewinnt Rom durch Vernichtung. Jedem Getroffenen folgt ein eigener Pfeil; nach der Angriffsanimation bleiben Trümmer in den Fraktionsfarben M und B für 250 ms auf dem Wagenfeld sichtbar.

## Numidische Armee

Juba I. führt die Numider in Thapsus im Jahr 46 v. Chr.; die Schwierigkeit ist 4 und `numidians` folgt auf `pontus` in `FACTION_ORDER`.

| Einheit | Klasse | LP | Schaden | Reichweite | Bewegung | Fähigkeit | Höchstzahl |
| --- | --- | ---: | ---: | ---: | ---: | --- | ---: |
| Numidische Läufer (`numidia_runner`) | light | 7 | 3 | 1 | 1 | Begleitläufer | 3 |
| Jubas Legionäre (`numidia_legionary`) | heavy | 10 | 3 | 1 | 1 | Wurfsalve +1 | 3 |
| Numidische Bogenschützen (`numidia_archer`) | archer | 4 | 2 | 3 | 1 | keine | 3 |
| Numidische Reiter (`numidia_rider`) | cavalry | 4 | 2 | 2 | 2 | Plänkeln | 3 |
| Kriegselefant (`numidia_elephant`) | cavalry | 11 | 3 | 1 | 1 | Durchgehen | 2 |

Die Startplätze sind ein Bogenschütze auf 0,5, zwei Elefanten auf 2,1/2,9, zwei Num. Reiter auf 1,2/1,9, zwei Legionäre auf 1,5/1,6 und ein Läufer auf 2,3. Reiter weichen bei direktem Nachbargegner und freiem Hinterfeld aus und können danach aus Abstand 2 angreifen. Elefanten gehen bei höchstens halben maximalen LP durch, nicht darüber; eigene Vernichtungen durch Durchgehen geben niemandem EP. Sie zählen als Kavallerie für Escort und den Reiterbonus. Durchgehende Elefanten zeigen PANIK und wackeln während ihres Angriffs deterministisch um höchstens 4 % einer Feldbreite.

## Parthische Armee

Orodes II. führt die Parther im Jahr 44 v. Chr. im Szenario „Was wäre wenn“; die Schwierigkeit ist 5 und `parthians` folgt auf `numidians` in `FACTION_ORDER`.

| Einheit | Klasse | LP | Schaden | Reichweite | Bewegung | Fähigkeit | Höchstzahl |
| --- | --- | ---: | ---: | ---: | ---: | --- | ---: |
| Berittene Bogenschützen (`parthia_horse_archer`) | archer | 4 | 1 | 3 | 2 | Parthischer Schuss (`skirmish`) | 4 |
| Kataphrakten (`parthia_cataphract`) | cavalry | 10 | 3 | 1 | 2 | Ansturm +1 | 5 |

Die Startplätze sind vier Bogenreiter auf 2,1/2,4/2,7/2,9 und vier Kataphrakten auf 1,6/1,3/1,5/1,8. Die Armee hat keine leichte oder schwere Infanterie. `abilityName: 'Parthischer Schuss'` ändert nur den Anzeigenamen von `skirmish`: Ein berittener Bogenschütze weicht bei direktem Nachbargegner auf ein freies Hinter- oder Seitenfeld aus und kann danach aus Abstand 2 oder 3 schießen. Kataphrakten erhalten nach einer Bewegung ihren Ansturm-Bonus, den Speerwall zusammen mit dem Reiterbonus aufhebt.

## Computergegner

- `src/simulation.js` kopiert für `simulateBattle(state)` den vollständigen Zustand, schaltet den Bericht in der Kopie ab und spielt mit der echten Engine bis zum Ende. Zurückgegeben werden Sieger, Runden und die LP-Anteile beider Seiten; das Original bleibt unverändert.
- Der Einzelwert für den Computer ist `enemyShare - playerShare`, mit +1 für einen eigenen Sieg und -1 für eine Niederlage. Über alle bekannten Spielerformationen und Würfelproben gilt `0,7 × Durchschnitt + 0,3 × schlechtester Einzelwert`.
- `formationHistory` speichert pro Seite die letzten drei Formationen zum Initiative-Zeitpunkt als `unitId`, `row` und `col`. Bei Gegner zuerst werden die aktuelle Armee und die aktuellen Stufen des Spielers, aber keine noch nicht gezeigte neue Position verwendet. In Partie 1 gilt die römische Standardformation; bei Rom zuerst wird ausschließlich die echte aktuelle Formation bewertet.
- Die Suche bewertet die vorige eigene Formation, die Fraktions-Startformation und `randomTries` Kandidaten. Jeder zweite Kandidat ab dem ersten wird von `patternAssignments` gebildet, die anderen bleiben frei zufällig. Danach verbessern Umsetzen, Platztausche und optional Truppentausche die beste Formation nur bei echtem Wertzuwachs. Ohne `swap` beträgt das Verhältnis von Umsetzen zu Platztausch 2:1, mit `swap` ist die Verteilung 1/2, 1/4 und 1/4.
- Im Muster ist Tiefe 0 die eigene Grundlinie und Tiefe 2 die Front. Die Schweren wählen zufällig Tiefe 1 oder 2 und stehen ab einer zufälligen ersten Spalte lückenlos; `breite = max(Anzahl Schwere, 3)`. Fernkämpfer stehen eine Tiefe dahinter ab der ersten Spalte nach rechts, Leichte auf Schweren-Tiefe abwechselnd links und rechts neben dem Block der gewählten `breite`. Kavallerie steht auf den Randfolgen links `(2,0), (2,1), (1,0), (1,1)` oder rechts `(2,9), (2,8), (1,9), (1,8)`, zufällig vereint auf einer oder geteilt auf beiden Seiten. Belegte oder ungültige Wunschfelder werden in der jeweiligen Folge übersprungen; ohne freies Folgefeld wählt der gespeicherte Zufall ein freies Feld in den drei eigenen Reihen.
- Vor jeder Partie gilt: In Partie 1 plant der Computer zuerst und deckt seine Formation auf. Ab Partie 2 setzt `deploysFirst` den Sieger der letzten Partie als zuerst aufstellende Seite; bei einem Unentschieden bleibt der bisherige Wert erhalten. Stellt Rom zuerst auf, verwendet die Antwortplanung ausschließlich die echte aktuelle Spielerformation statt des Formationsgedächtnisses.
- Der gewählte Grad gilt für die ganze Serie: **Leicht** mit 8/12 Versuchen, einer Würfelprobe, ohne Tausch und `bonusSamples: 0`; **Normal** mit 24/72, einer Würfelprobe, Tausch und `bonusSamples: 4`; **Schwer** mit 60/180, einer Würfelprobe, Tausch und `bonusSamples: 32`. Der echte Wurf bleibt von den Gedankenproben unabhängig.
- Bei `bonusSamples: 0` gilt die bisherige Heuristik; darin prüfen Fernkämpfer nur das Feld direkt vor sich, alle anderen Klassen weiterhin alle vier Richtungen. Andernfalls sammelt der Computer nach eigenem Initiative-Sieg alle legalen orthogonalen Verschiebungen je Bonuszug. Bei mehr Möglichkeiten als `bonusSamples` mischt `aiRngState` die Liste und nur die ersten Stichproben werden mit `simulateBattle` bewertet. Die beste strikt verbessernde Verschiebung wird ausgeführt und die Prüfung wiederholt; ohne Verbesserung bricht sie vorzeitig ab. Bei Schwer gibt es höchstens 32 legale Züge, daher werden weiter alle geprüft.
- Tempo: Drei synchrone Schwer-Planungen mit 60/180/1 gegen drei bekannte Spielerformationen dauerten in der Entwicklungsmessung 805,036 ms, 839,366 ms und 901,536 ms, jeweils unter 3 Sekunden.
- Ab Partie 2 darf die finale gegnerische Armee höchstens eine Einheit gegenüber `battleStartEnemyLoadout` tauschen, auch die Klasse wechseln und niemals ein Limit überschreiten. ID, EP, Stufe und Kills bleiben erhalten. Veteranen sind von direktem Tausch und KI-Kandidaten ausdrücklich ausgenommen. Der Bericht nennt die Namen; `swappedIn` zeigt „Diese Partie neu“ im Roster.
- `planAiDeploymentAsync` verwendet denselben Suchgenerator wie die synchrone Fassung und ergibt bei gleichem Startwert dasselbe Ergebnis. Während der kurzen Rechenschritte zeigt die Oberfläche den Feldherrn-Status und anschließend die gemessene Zeit in Millisekunden.

## Fähigkeiten

Jede Einheit kann höchstens eine Fähigkeit besitzen. Die römischen, gallischen, germanischen, britannischen, pompeianischen, pontischen, numidischen und parthischen Definitionen aus den Tabellen verwenden die hier beschriebenen Bausteine; nur `gaul_archer`, `german_thrower`, `briton_noble`, `briton_slinger`, `pompey_archer`, `pontus_archer` und `numidia_archer` haben keine Fähigkeit.

| Fähigkeit | Regel |
| --- | --- |
| Wurfsalve (`salvo`) | Der erste Angriff der Partie hat mindestens Reichweite 2; sein Schadensbonus steht in der zentralen Tabelle. |
| Ansturm (`charge`) | Die Bewegungsbedingung und die Aufhebung durch Speerwall stehen in der zentralen Tabelle. |
| Lockere Ordnung (`cover`) | Leichte und Einheiten mit dieser Fähigkeit erhalten den dortigen Schutz aus Abstand 2 oder mehr, höchstens einmal. |
| Speerwall (`brace`) | Gegenangriff sowie Aufhebung von Reiterbonus, Ansturm und Reiterkeil stehen in der zentralen Tabelle. |
| Bleigeschosse (`lead`) | Der Bonus gegen wirksame schwere Infanterie steht in der zentralen Tabelle. |
| Kampfrausch (`frenzy`) | Ab höchstens halben eigenen LP gilt der dortige Bonus. |
| Plänkeln (`skirmish`) | Weicht bei einem Gegner auf Abstand 1 nach hinten, links oder rechts auf das freie Feld mit dem größten Gegnerabstand aus. |
| Begleitläufer (`escort`) | Erhält +1 Bewegung und den dortigen Schadensbonus, wenn zu Rundenbeginn eine eigene Kavallerie auf einem der acht Nachbarfelder steht. |
| Absitzen (`dismount`) | Zählt nach dem ersten Angriff als schwere Infanterie und hat Bewegung 1; seine Schadensreduktion steht in der zentralen Tabelle. |
| Sichelräder (`scythe`) | Der erste Angriff trifft auch orthogonale Gegnernachbarn des Ziels mit jeweils eigener Schadenberechnung nach der zentralen Tabelle; danach wird die Einheit zerstört. |
| Durchgehen (`rampage`) | Greift bei höchstens halben LP alle orthogonalen Nachbarn mit nur Grundschaden plus Stufenbonus an, auch eigene Einheiten. |

`hasAttacked` bleibt für die ganze Partie erhalten, `movedThisRound` wird zu Beginn jeder Runde zurückgesetzt. Bewegung und Zielwahl verwenden gemeinsam `getEffectiveRange`; `getEffectiveClass` bildet das Absitzen ab. Die Truppendetails zeigen Name und Text der Fähigkeit; ein optionales `abilityName` ersetzt den Namen, wie bei `Lockere Ordnung` für `cover` und `Parthischer Schuss` für `skirmish`. Absitzende Einheiten tragen zusätzlich zu ihrem Namen das Label `ZU FUSS`, durchgehende Einheiten `PANIK`. Angriffe aus Abstand 2 oder mehr werden unabhängig von der Klasse gestrichelt dargestellt.

## Schadensrechnung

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

Speerwall beim Ziel hebt zusätzlich Reiter gegen Fußtruppen, Ansturm und Reiterkeil auf. Frontal ist bei Schlachtreihe und Deckung unabhängig von `facing` das Feld vor der Einheit aus Sicht ihrer Seite; `facing` entscheidet dagegen über Flanke und Rücken. Durchgehen verwendet mit `baseOnly` nur Grundschaden und Stufe. Die Truppendetails zeigen dieselbe Explanation mit Summe auch außer Reichweite; während der Aufstellung zeigt der Bereich stattdessen jede Schlachtreihe, jeden Reiterkeil und jede gedeckte Einheit. Verlustmeldungen nennen Verursacher und Rechnung.

## Formationen

Jede Einheit startet mit `facing = 'vor'`; nach einem Schritt blickt sie in Schrittrichtung, nach einem eigenen Angriff aus Abstand 1 zum Ziel. `vor` ist für Rom `row - 1`, für den Gegner `row + 1`; `links`, `zurueck` und `rechts` werden seitenabhängig umgerechnet. `getBattleLine` sucht ausgehend von der Einheit zuerst links und dann rechts in der nächsten Spalte zuerst auf derselben Zeile, dann eine Zeile vorn und zuletzt eine Zeile hinten. `explainFormationDamage` liefert die Formationszeilen für die zentrale Explanation. Maßgeblich ist der Schnappschuss nach der Bewegung und vor den Angriffen; `createFormationSnapshot` berechnet jede Einheit einmal je Angriffsphase.

Die Details nennen Reihenlänge, Frontalbonus, Schutz und Großschild; ohne Formation steht dort `Keine`. Rom zeichnet das goldene Reihenband 3 px breit über die volle Zellhöhe am rechten Zellrand, der Gegner am linken. Unter dem Klassenquadrat erscheinen selbst gezeichnete Pixel-Schwerter und -Schilde mit den Werten aus der zentralen Tabelle, bei nicht frontalem Blick eine helle Kerbe am Zellrand.

## Erfahrung und Serienwertung

- Jede Einheit, die an der Vernichtung einer gegnerischen Einheit beteiligt war, erhält 10 EP.
- Gegner, die eine Einheit mit Sichelrädern in derselben Runde getroffen haben, erhalten die üblichen EP für deren Zerstörung. Für eigene Einheiten, die durch Durchgehen vernichtet werden, erhält der Verursacher keine EP.
- Stufenschwellen: Stufe 2 ab 20 EP, Stufe 3 ab 50 EP, Stufe 4 ab 90 EP und Stufe 5 ab 140 EP.
- Jede Stufe erhöht die maximalen Lebenspunkte um 2. Der zusätzliche Schaden steht in der zentralen Schadenstabelle; neue Stufen gelten ab der folgenden Partie.
- Sämtliche Schadensmodifikatoren folgen ausschließlich `explainDamage` und `computeDamage` aus der zentralen Tabelle, nicht mehr allgemeinen Klassenvorteilen.
- Nach zehn Partien gewinnt die Seite mit mehr Siegen. Bei Gleichstand entscheidet nur die in dieser Serie gesammelte EP aus `xp - startXp`; bleibt auch diese gleich, endet die Serie unentschieden. Mitgebrachte Veteranen-EP erhöhen die Stufe, nicht diesen Tiebreak.

## Balance-Messung

Das Skript `scripts/balance.mjs` spielt ganze Serien mit der echten Engine und der echten Computergegner-KI. Es verändert keine Spielregeln oder Einheitenwerte und benötigt außer Node.js 18 oder neuer keine Abhängigkeiten. Standardmäßig startet es mit leerer Veteranenliste und `enemyVeterans = 0`.

```sh
npm run balance
npm run balance -- --series 40 --k 6 --level normal
npm run balance -- --series 40 --k 6 --level easy
npm run balance -- --series 20 --k 6 --level hard --enemy-veterans 1
npm run balance -- --series 40 --k 6 --level normal --veterans 2 --enemy-veterans 2
```

Standard sind 40 Serien pro Fraktion, `k = 6` und Grad Normal. `--faction` akzeptiert einen Schlüssel aus `FACTION_ORDER` und misst nur diese Fraktion. `--veterans 0|1|2` gibt Rom den gallischen Hilfsreiter und bei 2 zusätzlich den Legionär als Veteranen mit je 50 EP; `--enemy-veterans 0|1|2` wendet die gegnerischen Veteranenregeln aus Auftrag 24 direkt für die Messung an. Der Kopf nennt beide Werte. Der eigene Zufallsgenerator startet fest bei `12648430`; daraus wird für jede Fraktion ein eigener deterministischer Teilstartwert abgeleitet. Engine- und KI-Zufall bleiben davon getrennt.

Pro Partie vergleicht der simulierte Spieler seine letzte Aufstellung, die Standardaufstellung und weitere Formationen in Reihe 13 bis 15. Ab dem dritten Kandidaten wechseln sich `patternAssignments` für die jeweilige Kandidatenarmee und frei zufällige Felder ab; auch hier beginnt die Musterfolge mit dem ersten dieser Kandidaten. In Partie 1 macht jede Variante außer der ersten acht unabhängige Versuche mit zufälligem Platz und zufälliger römischer Einheit; ungültige Änderungen und Tauschversuche auf Veteranenplätzen entfallen ohne Ersatz. Die Standardaufstellung wird aus derselben Kandidatenarmee berechnet. Ab Partie 2 enthält jede solche Variante mit Wahrscheinlichkeit 1/3 höchstens einen auch klassenübergreifenden Tausch. Jede Variante durchläuft sechs Gedankenkämpfe mit gedachten W6 und zufälligen legalen Bonuszügen. Sichtbare Gegnerformationen werden direkt verwendet, verdeckte durch die letzten höchstens drei bekannten Formationen ersetzt. Die Bewertung lautet aus Romer Sicht `0,7 × Durchschnitt + 0,3 × schlechtester Einzelwert` mit LP-Anteil und Siegsbonus. Im echten Spieler-Bonuszug sampelt das Skript je Zug vier verschiedene legale Verschiebungen, simulateBattle bewertet sie und nur eine strikt Verbesserung wird ausgeführt.

Die Tabelle zeigt Seriensiege in Prozent, mittlere Siege und Niederlagen, Siegquoten in Partie 1–3 und 8–10, mittlere Endstufen beider Seiten sowie die Tauschsummen über alle gemessenen Serien. `Soll Ø` ist der Prototyp-Richtwert für die Kombination aus Grad und Veteranenzahlen, `Δ` die Differenz; `*` markiert mehr als 1,0 Siege Abweichung und `–` eine Kombination ohne Richtwert. Eine zweite Tabelle zeigt die Verteilung von 1 bis 4 Schweren in Roms Armee am Serienende sowie frontale Angriffe aus Schlachtreihen ab Länge 2 an allen schweren Angriffen beider Seiten. Die Richtwerte sind kein Testkriterium. Besonders der Grad Schwer ist wegen der echten KI-Suche rechenintensiv. Messergebnisse und Ursachenanalyse stehen im [Balance-Bericht](docs/BALANCE_REPORT.md).

## Tests und Prüfungen

Für die Tests wird Node.js 18 oder neuer benötigt; es gibt keine Testabhängigkeiten.

```sh
npm test
npm run check
```

Die Tests decken Fraktionsarmeen und Limits, alle acht römischen, fünf gallischen, vier germanischen, vier britannischen, vier pompeianischen, vier pontischen, fünf numidischen und zwei parthischen Definitionen einschließlich Nervier-Serie, Escort-Paaren, Streitwagen-Regeln, Ansturm gegen Speerwall, Sichelwagen- und Elefanten-Feedback, Parthischem Schuss und deterministischen Zehn-Partien-Serien, Platztausch und Rücknahme, Formationsübernahme zum Initiative-Wurf, 16×16-Sprites, Roster und Reset, alle elf Fähigkeiten und ihre Zustandswerte, Aufstellung, Formationen, W6-Würfe, Bonuszüge, Gerademarsch und Teilschritte, Zielkonflikte, einheitliche Schadensberechnung, zwanzig Kampfrunden, EP-Vergabe, Stufenaufstiege, Heilung zwischen Partien, Serienwertung, Angriffspfeile und Schadenssummen ab. Weitere Tests prüfen Fraktionsfortschritt, Revanchen, Gesamtabschluss, Speicherung und RNG-Wiederherstellung, beschädigte Daten, Startkarten, Gegnerdetails, Aufgabe, Fortsetzen und Triumph-Oberfläche. Eigene Simulationstests decken unveränderte Originale, echte Kampfgleichheit, synchrone und asynchrone KI-Gleichheit, Gedankenwürfe, Bewertungsgrenzen, ungesehene Formationen, das Drei-Partien-Gedächtnis, Tauschlimits und klassenübergreifende Tauschs sowie die Unabhängigkeit der beiden Zufallsgeneratoren ab. Weitere Tests prüfen die Aufstellungsreihenfolge nach Sieg, Niederlage und Unentschieden, Renderer- und Speicherschleier, gesperrte römische Änderungen während der Gegnerplanung, die ausschließliche Bewertung der echten Formation, deterministische, nicht verschlechternde Bonus-Stichproben, alle drei Grade einschließlich voller Serien sowie Grad- und Höchstgrad-Speicherstände. Die Balance-Tests decken CLI-Standardwerte und Validierung, Kandidatenerzeugung, freie, limitgeprüfte Armeevarianten, höchstens einen späteren Tausch, nicht verschlechternde Spieler-Bonuszüge sowie deterministische volle Serien und alle Ausgabe-Kennzahlen ab. Die Marsch-Tests prüfen die zehn Szenarien aus Auftrag 28, Gerademarsch, Tempo an der Grenze 4, Vorrang-Zugriff, Reihe halten, achsenbasierten Durchbruch, Blickrichtung, Flucht in beide Richtungen, zehn volle Serien ohne doppelte Felder und die Vorwärtsbeschränkung heuristischer Fernkämpfer. Die Tests zu Auftrag 19 prüfen außerdem kurze und fraktionsintern eindeutige Kurznamen, konkrete Feldnamen neben `ZU FUSS` und `PANIK` sowie die Initiative-Leiste vor dem Wurf, während der Bonuszüge, im Kampf und nach der Partie. Die Grafik-Tests gleichen alle Frame-Einträge mit `assets/units.json` ab, lesen die PNG-Maße aus dem Dateikopf und prüfen Node-Fallback, genau einmaliges Laden, Quellausschnitte, gegnerische Spiegelung, Wippen, Ausfallschritt, reduzierte Bewegung und die Klickzuordnung in beide Richtungen für alle 160 Felder. Die Formations-Tests decken alle zwölf Kampf- und Reihenbeispiele aus Auftrag 21, die sechs Großschilde, direkte Schadensmodifikatoren und Klartexte sowie goldene Linienmaße, Pixelmarken, Blickkerben und die Anzeige während einer Verschiebung ab. Die Tests zur freien Armee decken Klassenwechsel mit erhaltenen Platzdaten, beide Klassenlimits, den genau einen rücknehmbaren Tausch ab Partie 2, alle drei Beispielverteilungen und alle 31 erlaubten Verteilungen auf eindeutigen Standardfeldern sowie Speicherstand und `unitKey`-Vorrang ab. Die Tests zu Auftrag 23 prüfen 200 Muster je Fraktion und für Rom, geschlossene schwere Blöcke, beide Kavallerie-Randfolgen und Seitentiefen, Sync/Async-Determinismus, deterministische Normal-Stichproben mit strikt verbessernden Einzelzügen sowie die vollständige Schwer-Prüfung ohne Sampling. Der Balance-Test prüft zusätzlich die schweren Blöcke der Musterkandidaten mit geradem Index. Die Tests zu Auftrag 24 decken Platz- und Gegnerzahlen, EP-Kappung, Anfangsplätze und LP, `startXp` im Tiebreak, beide Tauschsperren und KI-Kandidaten, Namensvergabe und Ersetzung, Niederlage und Aufgeben, alte sowie ungültige Speicherstände und die vollständige App-Auswahl einschließlich Reload und neuer Serie ab.

Die Tests zu Auftrag 27 prüfen zusätzlich alle 160 Zellumrechnungen und Klickziele, die Eckfelder (15,0) und (0,9), alle 31 Standardverteilungen, gültige und eindeutige Fraktionsstartfelder, zehn volle Serien ohne Doppelbelegung sowie alte Speicherstände mit zwei besiegten Fraktionen, erhaltenen Veteranen und offener Veteranenwahl.

Die Tests zu Auftrag 28 prüfen zusätzlich alle zehn vorgegebenen Marsch- und Fluchtszenarien, `facing` nach Bewegung und Nahangriff, die drei Durchbruch-Beispiele und die blockierte Alternativrichtung. Die alten Wegsuch- und Fernkämpfer-Vorzugstests wurden durch gleichwertige Tests der neuen Regeln ersetzt; der heuristische KI-Test bleibt erhalten.

Die Tests zu Auftrag 29 prüfen alle 15 direkten Schadensbeispiele, vier Kampfrunden, 1.000 deterministische Angriffe gegen die Summe aus `explainDamage`, genau einmalige Lockere Ordnung, Rundumschlag und Verlustrechnungen. App-Tests decken die gruppierte Formationsübersicht sowie Hover und Gegner-Tipp in Bonusphase und laufendem Kampf einschließlich Summe und „außer Reichweite“ ab. Renderer-Tests prüfen Pixel-Schwerter und -Schilde statt der alten Goldrahmen, Blickkerben und den größten positiven Schadenszuschlag. Die alten Klassenvorteils- und LP-Erwartungen wurden dabei ausdrücklich auf Auftrag 29 umgestellt.

## Projektstruktur

- `index.html`, `styles.css`: Fraktionsauswahl, Veteranenauswahl und -übersicht, quer ausgerichtete Serienoberfläche mit Kopfzeile, 20 Rundenzellen, fester `#commandTable`, höhenabhängig begrenztem Feld und separat scrollbarer rechter Spalte
- `src/data.js`: Feldgröße, Klassenwerte, EP-Schwellen, `ROMAN_CLASS_MIN`/`ROMAN_CLASS_MAX`, `VETERAN_XP_CAP`, `VETERAN_NAMES`, `getStandardFormation`, `CHARGE_DISTANCE` und KI-Schwierigkeitsgrade
- `src/abilities.js`: Namen und Texte der wiederverwendbaren Fähigkeiten
- `src/units.js`: konkrete Einheiten einschließlich `largeShield`, Definitions-Fallback, effektive Klasse und Stufen-Stats
- `src/veterans.js`: DOM-freie Platz- und Gegnerzahlen, Kandidaten, Auswahl, Namensvergabe, Normalisierung und Roster-Übernahme
- `src/factions.js`: Fraktionsmetadaten, Schwierigkeit, Paletten, Armeeplätze und Limits
- `src/storage.js`: Fortschrittslogik einschließlich Höchstgrad und Veteranen sowie gekapselte, fehlersichere und bei verdeckter Aufstellung koordinatenbereinigte Speicherzugriffe
- `src/formations.js`: Schlachtreihen, Reiterkeil, gedeckte Schützen, Richtungs- und `facing`-Hilfen, gemeinsamer Formation-Schnappschuss, `explainFormationDamage` und Klartexte
- `src/engine.js`: Partien, Loadout mit Veteranensperre, Initiative, Gerademarsch mit Zugriff und Durchbruch, Flucht, `explainDamage`/`computeDamage`, EP mit `startXp`, Formationsgedächtnis und persistente Serienwertung
- `src/simulation.js`: vollständige Zustandskopien und Probekämpfe mit der echten Engine
- `src/ai.js`: gradabhängige Formationssuche mit `patternAssignments`, synchrone/asynchrone Planung, separater KI-Zufall, Antwort auf die echte Formation sowie heuristische oder mit `bonusSamples` simulierte Bonusverschiebungen
- `src/sprites.js`: feste Frame-Tabelle, genau einmaliges Laden von `assets/units.png` und gespiegeltes Zeichnen der 56 × 48-Bilder
- `src/renderer.js`: doppelt aufgelöstes 16×10-Canvas mit zentraler Zellenumrechnung, lokale Einheitengrafiken mit 16×16-Text-Fallback, Feldnamen, Klassensymbole, Formationsbänder, Pixelmarken, Blickkerben und Veteranensterne, Gegnerschleier, Pfeile, Schadens-, EP-, Trümmer- und PANIK-Anzeigen
- `src/app.js`: Fraktions- und Grad-Auswahl, reloadsichere Veteranenauswahl und -übersicht, wechselnde Aufstellungsreihenfolge, Loadout-UI, Bild-Roster, Formationsübersicht und Schadens-Explanation per Hover/Tipp, Speicherfortsetzung und animierte Partie-Wiedergabe
- `assets/units.png`, `assets/units.json`: fertige lokale Grafik und ihre Frame-Metadaten; werden von den Tests gelesen, aber nicht verändert
- `scripts/balance.mjs`: deterministische Serienmessung mit simuliertem Spieler, echter Engine/KI, Richtwerten und Markierungen
- `tests/`: Fähigkeits-, Formations-, Freie-Armee-, Veteranen-, Fraktions-, Römer-, Gallier-, Germanen-, Britannier-, Pompeianer-, Pontier-, Numider-, Parther-, Speicher-, Serien-, Engine-, KI-, Balance-, Initiative-, Renderer- und UI-Tests

Die ausführlichen Regeln stehen im [Game Design Document](docs/GAME_DESIGN.md).
