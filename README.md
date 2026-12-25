# Caesars Feldzüge – Autobattler

Ein rundenbasierter Autobattler im 8-Bit-Pixel-Art-Look, der direkt im Browser läuft. Du wählst eine gegnerische Fraktion und führst Rom in einer Serie aus zehn Partien gegen sie. Jede Seite hat einen **Kader aus 12 Einheiten** und stellt vor dem Initiative-Wurf genau **8** davon auf; die anderen vier bilden die Reserve. EP, Stufe und Kills bleiben am Kaderplatz, auch wenn eine Einheit aussetzt. Nach der Aufstellung entscheiden W6-Würfe über die Initiative und ihre Bonusverschiebungen. Vor Runde 1 und nach Runde 5, 10 und 15 lenkst du deine Einheiten in einer Befehlspause mit Karten; dazwischen laufen jeweils fünf Kampfrunden automatisch.

## Projektstatus

Die aktuelle Version umfasst 16×10-Kämpfe in Queransicht, Zwölferkader mit echter Reserve, acht zusammenhängende Schlachtordnungen, römischen Kaderumbau vor Partie 1, persistente Erfahrung und Stufen, serienübergreifende Veteranen, lokale Speicherstände, deterministische Ordnungs-KI, Gerademarsch, Zugriff, Durchbruch und Flucht, Schlachtreihen, Reiterkeil, gedeckte Schützen, Flanken- und Rückenschaden, Ziehen und Ablegen per Pointer Events sowie ausführliches Kampf-Feedback. Vier Befehlspausen pro Partie und acht Kartenarten mit 26 Karten je Seite lassen dich einzelne Einheiten lenken. Ein Einheitentausch zwischen Partien oder durch den Computer existiert nicht mehr; die Reserve ersetzt ihn. Der Computer plant seine Karten in derselben Pause anhand deterministischer Probekämpfe und deckt die bestätigten Befehle kurz grün auf. Jede Partie erhält eine neue, vor der Aufstellung sichtbare Gelände-Karte mit pixelgenauer Grafik; bis das asynchrone Bild bereit ist und ohne Zeichenfläche dienen einfache Farbflächen als Fallback. Training ist noch nicht enthalten.

## Kader und Spielumfang

### Verbindliche Kader

| Seite | Zusammensetzung in Kaderreihenfolge |
| --- | --- |
| Rom | 2 `rome_javelin`, 1 `rome_antesignani`, 2 `rome_legionary`, 1 `rome_fourth_line`, 2 `rome_cretan_archer`, 1 `rome_balearic_slinger`, 2 `rome_gallic_rider`, 1 `rome_german_rider` |
| Gallier | 2 `gaul_javelin`, 3 `gaul_warrior`, 2 `gaul_nervian`, 2 `gaul_archer`, 3 `gaul_noble_rider` |
| Germanen | 3 `german_runner`, 4 `german_spearman`, 2 `german_thrower`, 3 `german_rider` |
| Britannier | 3 `briton_warrior`, 3 `briton_noble`, 2 `briton_slinger`, 4 `briton_chariot` |
| Pompeianer | 2 `pompey_thracian`, 4 `pompey_legionary`, 3 `pompey_archer`, 3 `pompey_rider` |
| Pontier | 3 `pontus_javelin`, 4 `pontus_phalanx`, 3 `pontus_archer`, 2 `pontus_scythed_chariot` |
| Numider | 2 `numidia_runner`, 3 `numidia_legionary`, 2 `numidia_archer`, 3 `numidia_rider`, 2 `numidia_elephant` |
| Parther | 6 `parthia_horse_archer`, 6 `parthia_cataphract` |

- `KADER_SIZE = 12`, `MAX_UNITS_PER_SIDE = 8`: `state.roster[side]` enthält zwölf persistente Einheiten, `state.units` nur die aktiven Feldeinheiten.
- In Partie 1 wählen beide Seiten je Klasse die ersten zwei Kadereinheiten. Fehlen Klassen oder Plätze, wird in Kaderreihenfolge mit den nächsten Einheiten auf acht aufgefüllt. Bei den Parthern ergibt das sechs Bogenreiter und zwei Kataphrakten.
- Die Startfelder kommen aus der mittig und vorn ausgerichteten `line`-Ordnung. Ab Partie 2 kommen dieselben acht IDs auf den Feldern des vorherigen Initiative-Wurfs zurück, nicht auf den Durchbruch- oder Bonusfeldern.
- Vor dem Wurf sind genau acht levende Einheiten je Seite Pflicht. `rollInitiative` wirft sonst `Stelle zuerst acht Einheiten auf.` Ein Speicherstand mit sieben Feldeinheiten bleibt dagegen ladbar.
- Auf dem Feld gibt es keine Klassengrenze. `fillOrder` unterstützt alle 165 Verteilungen von acht Einheiten auf die vier Klassen mit eindeutigen, zusammenhängenden Feldern.

### Römischer Kaderumbau

Vor dem Wurf von Partie 1 trägt jeder der zwölf römischen Plätze eine der acht römischen Einheiten. Jede Klasse braucht mindestens `ROMAN_CLASS_MIN = 1` und höchstens `ROMAN_CLASS_MAX = 5` Plätze. `setCadreUnit(state, rosterId, unitKey)` erhält ID, Position, EP, Stufe und Kills und aktualisiert aktive Einheiten einschließlich Fähigkeit und vollen LP. Reserven lassen sich ebenfalls umbauen. Veteranen behalten ihre Einheit. Nach dem Wurf und in allen späteren Partien ist der Umbau gesperrt.

Der letzte römische Kader wird als `progress.romanCadre` gespeichert und beim nächsten Serienstart als Vorschlag übernommen. Beim ersten Start gilt der oben genannte Startkader.

### Reserve und verdeckte Auswahl

- `deployUnit(state, side, rosterId, target)` stellt eine Reserve auf ein freies eigenes Feld. Bei einem eigenen besetzten Zielfeld wechseln aktive und Reserveeinheit den Platz. Bei bereits acht aktiven Einheiten und freiem Ziel lautet der Fehler exakt `Es stehen schon acht Einheiten auf dem Feld.`
- `benchUnit(state, side, unitId)` nimmt eine aktive Einheit heraus; `getReserveUnits(state, side)` liefert die nicht aktiven Kaderplätze.
- In der Oberfläche wählst du eine Reservekarte und klickst ein eigenes Feld, oder ziehst sie direkt dorthin. Auf eine eigene Feldeinheit gezogen tauscht die Reserve mit ihr den Platz. Feldeinheiten lassen sich auf freie Felder ziehen, auf eigene Einheiten zum Platztausch oder in die Reserve ablegen. Wählst du zuerst eine Feldeinheit und danach eine Reservekarte, geht die Feldeinheit weiterhin per Klick in die Reserve.
- Der gegnerische Zwölferkader ist immer sichtbar. Aktiv markierte Gegner und ihre Felder siehst du nur, wenn der Gegner zuerst aufstellt oder seine Auswahl bereits aufgedeckt ist. Auch Feldklicks und Speicherstände verraten die verdeckte Achterauswahl nicht.

### Schlachtordnungen

Die erste Skizzenreihe ist die vorderste. `S` = schwer, `L` = leicht, `F` = Fernkämpfer, `R` = Reiter, `.` = frei; jede Ordnung hat genau acht besetzte und über die acht Nachbarfelder zusammenhängende Plätze.

| Schlüssel | Name | Skizze |
| --- | --- | --- |
| `line` | Schlachtlinie | `RSSSSR` / `..FF..` |
| `double` | Zwei Treffen | `SSSS` / `RFFR` |
| `wedge` | Keil | `.SS.` / `RSSR` / `.FF.` |
| `oblique` | Schiefe Ordnung | `RSS...` / `.FFSS.` / `.....R` |
| `wing` | Starker Flügel | `SSSRR` / `FF.R.` |
| `screen` | Plänklerschirm | `.L.L.` / `RSSSR` / `..F..` |
| `pincer` | Zangen | `RRSSRR` / `..FF..` |
| `block` | Block | `SSS` / `LFL` / `RF.` |

`fillOrder(order, units, noise)` geht zeilenweise von links nach rechts vor. Je Platz gilt die Wunschreihenfolge `S: heavy, light, cavalry, archer`, `L: light, heavy, cavalry, archer`, `F: archer, light, heavy, cavalry`, `R: cavalry, light, heavy, archer`; der Klassenrang plus `noise()` entscheidet, bei Gleichstand die Kaderreihenfolge. Spiegelung kehrt jede Reihe samt Besetzung um. Die Verschiebung liegt zwischen 0 und `10 - Breite`, mittig wird abgerundet. Tiefe 2 ist die vorderste Reihe der Aufstellungszone, Tiefe 0 die Grundlinie; weitere Ordnungsreihen liegen je eine Tiefe dahinter. Erlaubt ist jede Tiefe, mit der alle Reihen in die eigene Zone passen.

Die acht Buttons stehen während der Aufstellung im eigenen Ordnungsbereich der `commandTable` und zeigen Name sowie farbige Punktskizzen. Ein Klick stellt die aktuellen acht ohne Zufall mittig und so weit vorn wie möglich auf; bei weniger als acht wird aus dem ganzen Kader aufgefüllt, ohne bereits stehende Einheiten auszutauschen. Ein unmittelbarer zweiter Klick auf dieselbe Ordnung spiegelt sie. Danach bleibt jede freie Einzelverschiebung möglich. Die frühere Reset-Schaltfläche ist entfallen; `line` ist die Startordnung.

### Oberfläche

- `index.html` und `styles.css` entsprechen bytegenau den beiden Vorlagen aus Auftrag 38. Die linke `command-column` enthält `commandTable` und darunter das scrollbare `unit-panel`; das Feld steht als eigene `battle-panel` rechts daneben und nicht in dieser Spalte. Darunter spannt sich `lower-panels` über beide Spalten und enthält Kader, Serienübersicht, Kampfbericht und Hilfe.
- Ab 1100 px Breite verwendet das Raster `minmax(412px, 560px) max(640px, var(--field))` mit `--field: min(100vw - 460px, (100vh - 150px) * 1.6)`. `commandTable` hat keine feste Höhe. Unter 1100 px stehen alle Bereiche untereinander und das Feld kommt zuerst; bei höchstens 760 px werden Kopfzeile, Kader und Karten zusätzlich kompakter. Bei niedrigen Fenstern ab 1100 px Breite erscheinen die Karten als zweispaltige, flache Zeilen mit 52 × 52 px großen Bildern.
- Die Befehlstabelle enthält Anweisungs- und Statuszeile, Kartenhand, Reserve, acht Schlachtordnungen und die Aktionsknöpfe. Die Hand nutzt standardmäßig drei Spalten; Karten haben keine feste Gesamtgröße mehr, ihre Grafiken bleiben 78 × 78 px mit `image-rendering: pixelated`. Reservekarten zeigen Bild, Kurzname, Stufe und die gemeinsame Zeile `<LP> LP · <Schaden> Schaden`; die Reserve steht in zwei, die Ordnungen in vier Spalten.
- `deploymentOrder` nennt immer `<Kartenname> · <Lage>`, etwa `Hügelland · Befehlspause 2 vor Runde 6`, `Flusstal · Kampfrunde 7 von 20` oder `Ebene · Partie beendet`. Nach gegnerischer Aufstellungsplanung, zu Beginn jeder Befehlspause und bei der Schwenk-Richtungswahl ist die Statusmeldung leer und wird durch CSS ausgeblendet. Beim Wechsel zum Spielbildschirm wird nach oben gescrollt.
- Die Aufstellungsanweisung lautet `Zieh Einheiten aus der Reserve aufs Feld oder wähle eine Schlachtordnung.`, im automatischen Kampf `Der Kampf läuft bis zur nächsten Befehlspause.` Der letzte Bonuszug verwendet `Noch eine Verschiebung.` Engine-Meldungen nutzen Kurznamen ohne „wird“, beispielsweise `Römer: Legionär aus der Reserve auf I2.`, `Römer: Legionär vernichtet.` und `Pontier: Sichelwagen zerschellt im Sichelangriff.`
- In den Truppendetails stehen Formationsübersicht beziehungsweise Schadensrechnung unmittelbar nach `unit-title` und vor `unit-stats`; das Angriffsziel beginnt mit `gegen`. Die neuen Kurztexte lauten: Schwenken „3 Felder nach links oder rechts, dann geradeaus“, Halten „Bleibt stehen, 1 Schaden weniger von vorn“, Eilmarsch „1 Feld je Runde mehr“, Zurückfallen „2 Felder zurück, dann warten“, Sturmangriff „Nächster Nahkampf: 2 Schaden mehr“, Ansporn „Einheit und direkte Nachbarn: 1 Schaden mehr“, Schilde hoch „2 Schaden weniger aus der Ferne, 1 im Nahkampf“ und Versorgen „Heilt 3 LP, wenn kein Gegner daneben steht“.
- Logisch ist das Canvas 1024×640 px, intern 2048×1280 px bei 64 px je Zelle. Die einzige Zellumrechnung ist `x = (15 - row) × 64`, `y = col × 64`; Klicks und Pointer-Ziele verwenden ihre Umkehrung. Formationsboni erscheinen als gelbe Schwert- und blaue Schildplaketten mit Zahlen; eine Dreierreihe zeigt `+2` und `−2`, Deckung allein `−1`. Namensband und Lebensbalken sind breiter, geplante Wege 5 px stark. Schwenk-Nachbarfelder erhalten eine goldene, halbtransparente Fläche mit 6 px Abstand zum Zellrand, ihre Richtungspfeile sind `#fff3cf` und 6 px stark.
- Ein Drag beginnt nach 6 px Pointer-Bewegung; davor bleibt es ein Klick. Das halbtransparente, leicht vergrößerte Einheitenbild folgt Maus, Stift oder Finger. Erlaubte Ziele sind schwach markiert, das aktuelle Ziel golden oder bei Verbotsfall rot, der alte Platz bleibt blass umrandet. Die Formationsbänder und Bonusschilder zeigen schon die Vorschau des Drop-Zustands. Verbotsfall, `Esc` und `pointercancel` brechen ohne Fehlermeldung ab.

## Spielstart

Voraussetzungen sind ein aktueller Browser und Python 3. Ein `npm install` oder Build ist nicht erforderlich:

```sh
npm start
```

oder:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Danach öffnest du [http://localhost:8000](http://localhost:8000). Wegen der nativen ES-Module bitte den Server statt `file://` verwenden. Der Server bindet ausschließlich an Loopback.

## Steuerung

1. Wähle Fraktion und Grad `Leicht`, `Normal` oder `Schwer`. Der Grad gilt für die Serie und Revanche. Eine offene Veteranenwahl sperrt neue Serien; `Fortschritt löschen` fragt vor dem Löschen nach.
2. In Partie 1 ist die gegnerische Formation zunächst sichtbar. Prüfe deinen Zwölferkader und wähle bei Bedarf unter `Kader umbauen` neue römische Einheiten. Der Bereich verschwindet nach dem Wurf und ab Partie 2 vollständig.
3. Verteile acht Einheiten auf deine drei linken Reihen. Reservekarte und Zielfeld stellen auf, Feldeinheit und Reservekarte nehmen heraus; dasselbe geht per Ziehen, einschließlich Platztausch auf einer eigenen Einheit. Flussfelder sind verboten, Wald und Hügel erlaubt. Die acht Ordnungsbuttons stellen mittig und vorn auf; ein zweiter Klick auf dieselbe Ordnung spiegelt sie. Der Wurfknopf ist erst bei genau acht aktiven Einheiten aktiv.
4. Stellst du zuerst auf, bleibt die gegnerische Achterauswahl verdeckt. `Aufstellung beenden` lässt den Computer erst jetzt gegen deine echte Formation planen und deckt danach auf. Während `aiPlanning` sind alle römischen Änderungen gesperrt.
5. Der höhere W6-Wurf darf so viele verschiedene Einheiten wie der Unterschied beträgt je um ein orthogonales Feld verschieben. Klicke Einheit und Nachbarfeld oder ziehe die Einheit dorthin; jeder Drag zählt genau einmal. Auch Bonusverschiebungen dürfen nicht in den Fluss führen. Bei Gleichstand gibt es keinen Bonus. Restliche eigene Bonuszüge kannst du überspringen.
6. Nach Wurf und Bonusverschiebungen beginnt die erste Befehlspause; weitere folgen nach Runde 5, 10 und 15. Zu Pausenbeginn füllt sich deine Hand auf fünf Karten auf. Du spielst höchstens drei Karten, höchstens eine je Einheit, oder spielst keine. Ziehe eine Karte auf eine eigene Einheit oder klicke erst die Karte und dann die Einheit. Bei `Schwenken` wählst du anschließend einen der beiden Richtungspfeile. Ein Klick auf eine bereits gespielte Karte nimmt den Befehl vor der Bestätigung vollständig zurück.
7. `Weiter kämpfen` bestätigt die Befehle beider Seiten, zuerst Roms, dann die des Gegners. Danach laufen fünf Kampfrunden automatisch, insgesamt höchstens 20. Ohne Karte marschiert eine Einheit geradeaus; nur eine haltende Einheit darfst du in jeder Pause kostenlos über `Weitermarschieren` wieder freigeben. Rom marschiert nach rechts, der Gegner nach links. Es gelten Plänkeln, Stehen in Reichweite, Reihe halten, Vorrang-Zugriff, Gerademarsch, Durchbruch und die Karten-Bewegungsregeln. Hover oder Gegner-Tipp zeigt die aktuelle Schadensrechnung auch während des Kampfes.
8. Nach einer Partie starten dieselben acht Einheiten mit vollen LP und der Formation vom vorherigen Initiative-Wurf. Reserve und Feld kannst du vor dem nächsten Wurf erneut ändern. Nach zehn Partien entscheiden Siege, bei Gleichstand nur die in dieser Serie gesammelte EP.

`Esc` bricht ein laufendes Ziehen ohne Fehlermeldung ab und hebt sonst die Auswahl auf. Der Zwei-Klick-Weg bleibt vollständig erhalten; Reserve, Kaderumbau, Schlachtordnungen und Befehlskarten sind über `Tab` und `Enter` bedienbar. Während Computerplanung und der automatischen Kampfsequenz beginnt kein Drag. `Serie aufgeben` fragt vor der Wertung als Niederlage nach.

## Speicherstand und Altversionen

- `src/storage.js` kapselt alle `localStorage`-Zugriffe unter `caesars-feldzuege-v1`. Gespeichert werden Fortschritt, `romanCadre`, Veteranen, offene Veteranenwahl und die laufende Serie einschließlich RNG-, KI-, Kader-, Reserve- und Formationsdaten. Die aktuelle Karte steht als `terrain = { kind, cells, seed }` im Spielstand; ihr eigener Zufallszustand heißt `mapRngState`. Für Karten kommen beide Stapel und Hände, offene Spielzüge sowie der eigene Zufallszustand `cardRngState` hinzu. `aiOrdersPause` merkt sich die bereits geplante Computerseite, damit Save/Load keine Neuplanung und keinen zusätzlichen KI-Zufall auslöst.
- `STORAGE_VERSION` bleibt 1; die Serie trägt jetzt `rulesVersion = 6`, weil das neue Kartenformat mit `terrain` und `mapRngState` nicht mit Version 5 kompatibel ist. Fehlt die Versionsangabe oder ist sie kleiner, wird nur die Serie mit `Die laufende Serie stammt aus einer älteren Version und wurde beendet.` verworfen. Fraktionsfortschritt, Bestwerte, Veteranen und offene Auswahl bleiben erhalten.
- Alte offene Veteranenwahlen mit acht Kandidaten werden um die vier neuen Start-Reserven `rome_antesignani`, `rome_fourth_line`, `rome_balearic_slinger` und `rome_german_rider` mit jeweils 0 EP und Stufe 1 auf zwölf Kandidaten ergänzt.
- Bei verdeckter Gegnerauswahl enthält das JSON für die acht Gegner nur neutrale Platzhalter `hidden-enemy-1` bis `hidden-enemy-8` ohne echte ID, `unitKey`, Typ oder Koordinaten. `formationHistory.enemy` und das Kampfprotokoll werden in dieser Speicherkopie geleert. Der Originalzustand bleibt unverändert; beim Laden wird die verdeckte Start-Auswahl in der Schlachtlinie intern wiederhergestellt, ohne sie aufzudecken.
- Gespeichert wird während der Aufstellung, in einer Befehlspause einschließlich offener, noch zurücknehmbarer Spielzüge und nach Partien, nicht mitten in der automatischen Kampfsequenz. Auch sieben oder weniger Feldeinheiten und die zugehörige Reserve bleiben beim Laden erhalten. Nach dem Neuladen geht es in derselben Pause weiter; die gegnerische Hand erscheint nirgends in der Oberfläche. Beim Laden hat `unitKey` Vorrang vor einem abweichenden `type`.

## Veteranen

- Nach einem Seriensieg stehen **alle zwölf** Kadereinheiten zur Auswahl. Bei ein oder zwei besiegten Fraktionen ist ein Veteran wählbar, ab drei sind es zwei. Die EP-stärksten Plätze sind vorausgewählt; auch weniger oder keine Auswahl ist möglich.
- Pro Veteran werden höchstens `VETERAN_XP_CAP = 50` EP mitgenommen. Die neue Auswahl ersetzt die vorherige Liste vollständig. Niederlage, Unentschieden und Aufgeben ändern sie nicht.
- Jeder Veteran belegt den ersten freien Platz seiner Klasse und behält Name und Einheit. Zwei Veteranen derselben Klasse belegen dadurch die ersten beiden Plätze dieser Klasse. `startXp` sorgt dafür, dass mitgebrachte EP die Stufe, aber nicht den Serien-Tiebreak erhöhen.
- Gegnerische Veteranen folgen weiterhin den besiegten Fraktionen und dem Grad. Der erste belegt die erste Kavallerie des Kaders, der zweite die erste schwere oder fernkämpfende Einheit. Auf Schwer gibt es einen zusätzlichen, höchstens zwei.

## Einheitenwerte

Die folgenden 36 Zeilen werden aus den zentralen Definitionen in `src/units.js` übernommen; Klassenwerte dienen nur als Fallback ohne konkrete `unitKey`.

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
| Gallische Speerwerfer (`gaul_javelin`) | light | 6 | 2 | 2 | 1 | Plänkeln |
| Stammeskrieger (`gaul_warrior`) | heavy | 10 | 3 | 1 | 1 | Lockere Ordnung |
| Nervische Krieger (`gaul_nervian`) | heavy | 11 | 3 | 1 | 1 | Kampfrausch +2 |
| Gallische Bogenschützen (`gaul_archer`) | archer | 5 | 2 | 3 | 1 | keine |
| Adelsreiter (`gaul_noble_rider`) | cavalry | 8 | 3 | 1 | 2 | Ansturm +1 |
| Begleitläufer (`german_runner`) | light | 8 | 3 | 1 | 1 | Begleitläufer |
| Suebische Speerträger (`german_spearman`) | heavy | 12 | 3 | 1 | 1 | Speerwall |
| Framenwerfer (`german_thrower`) | archer | 8 | 3 | 2 | 1 | keine |
| Suebische Reiter (`german_rider`) | cavalry | 11 | 3 | 1 | 2 | Absitzen |
| Waidkrieger (`briton_warrior`) | light | 7 | 3 | 1 | 1 | Lockere Ordnung |
| Adelsgefolge (`briton_noble`) | heavy | 10 | 3 | 1 | 1 | keine |
| Hügelfort-Schleuderer (`briton_slinger`) | archer | 5 | 2 | 3 | 1 | keine |
| Streitwagen (`briton_chariot`) | cavalry | 6 | 3 | 2 | 2 | Absitzen |
| Thrakische Söldner (`pompey_thracian`) | light | 7 | 2 | 2 | 1 | Plänkeln |
| Pompeianische Legionäre (`pompey_legionary`) | heavy | 10 | 3 | 1 | 1 | Wurfsalve +1 |
| Östliche Bogenschützen (`pompey_archer`) | archer | 5 | 2 | 3 | 1 | keine |
| Reiter des Labienus (`pompey_rider`) | cavalry | 7 | 3 | 1 | 2 | Ansturm +2 |
| Pontische Speerwerfer (`pontus_javelin`) | light | 7 | 2 | 2 | 1 | Plänkeln |
| Pontische Phalanx (`pontus_phalanx`) | heavy | 11 | 3 | 1 | 1 | Speerwall |
| Bosporanische Bogenschützen (`pontus_archer`) | archer | 6 | 2 | 3 | 1 | keine |
| Sichelwagen (`pontus_scythed_chariot`) | cavalry | 5 | 5 | 1 | 2 | Sichelräder |
| Numidische Läufer (`numidia_runner`) | light | 7 | 3 | 1 | 1 | Begleitläufer |
| Jubas Legionäre (`numidia_legionary`) | heavy | 10 | 3 | 1 | 1 | Wurfsalve +1 |
| Numidische Bogenschützen (`numidia_archer`) | archer | 4 | 2 | 3 | 1 | keine |
| Numidische Reiter (`numidia_rider`) | cavalry | 4 | 2 | 2 | 2 | Plänkeln |
| Kriegselefant (`numidia_elephant`) | cavalry | 11 | 3 | 1 | 1 | Durchgehen |
| Berittene Bogenschützen (`parthia_horse_archer`) | archer | 4 | 1 | 3 | 2 | Parthischer Schuss |
| Kataphrakten (`parthia_cataphract`) | cavalry | 10 | 3 | 1 | 2 | Ansturm +1 |

## Befehlspausen und Karten

`PHASE_ROUNDS = 5`, `HAND_SIZE = 5` und `CARD_PLAYS = 3` steuern die Pausen vor Runde 1/6/11/16. Zu Beginn jeder Partie mischt jede Seite denselben vollen Stapel aus 26 einzelnen `{ id, key }`-Karten neu; `state.cardRngState` ist vom Würfel- und KI-Zufall getrennt und wird gespeichert. `state.cards[side] = { deck, hand }`, `state.orders = { number, plays: { player, enemy } }` und `unit.order` beziehungsweise `unit.cardEffects` halten den aktuellen Stand. Gespielte Karten bleiben bis zur Bestätigung in der Hand und in `orders.plays`, deshalb stellt `undoCard` den vollständigen Ausgangszustand wieder her.

| Schlüssel | Name | Anzahl | Wirkung |
| --- | --- | ---: | --- |
| `schwenken` | Schwenken | 8 | Bis zu 3 Felder aus Sicht der Einheit nach links oder rechts, danach geradeaus; am Feldrand nicht spielbar. |
| `halten` | Halten | 3 | Stehen bleiben, bis kostenlos weitermarschiert wird; frontale Angriffe aus Abstand 1 machen 1 Schaden weniger. |
| `eilmarsch` | Eilmarsch | 3 | Bis zur nächsten Pause +1 Bewegung nach der Marschtempo-Berechnung. |
| `zurueckfallen` | Zurückfallen | 2 | Bis zu 2 Felder rückwärts ohne Umdrehen, auch aus dem Nahkampf; danach bis zur Pause warten. |
| `sturmangriff` | Sturmangriff | 3 | +2 Schaden beim nächsten eigenen Angriff aus Abstand 1; verfällt spätestens in der nächsten Pause. |
| `ansporn` | Ansporn | 3 | Die Einheit und ihre vier orthogonalen Nachbarn in der Stellung bei Bestätigung machen bis zur Pause +1 Schaden. |
| `schilde_hoch` | Schilde hoch | 2 | Bis zur Pause −2 Schaden aus Abstand 2 oder mehr und −1 im Nahkampf. |
| `versorgen` | Versorgen | 2 | Heilt 3 LP bis höchstens zum Maximum; nur verwundet und ohne Gegner auf einem Nachbarfeld. |

Schwenken, Eilmarsch und Zurückfallen beenden Halten. Nur durchgehende Elefanten (`rampageActive === true`) nehmen keine Befehle an; ein gesunder Elefant darf beispielsweise Eilmarsch erhalten. Zurückfallen hat Vorrang vor allen anderen Bewegungspunkten; Halten und Warten setzen nach der Reichweitenprüfung aus. Bei laufendem Schwenken prüft der Zugriff zuerst die Schwenkrichtung, Fernkämpfer mit Reichweite über 1 danach nur diese; blockierte Schwenkfelder lassen die Einheit warten, am Feldrand endet der Schwenk mit einem Vorrückschritt. Erlaubte Ziele leuchten bereits beim Greifen der Karte. Geplante Bewegungen erscheinen als 5 px starker goldener Pfeil, andere Befehle als kleines Kartenbild; haltende Einheiten tragen weiterhin ein Schildsymbol. Beim Schwenken markieren goldene Nachbarflächen und 6 px starke `#fff3cf`-Pfeile die Richtungswahl.

## Gelände

Jede Partie erzeugt vor der Aufstellung eine neue Karte mit `generateTerrain` aus `src/terrain.js`. Beide Seiten sehen sie; die obere Zeile nennt eine der sechs Arten `Ebene`, `Hügelland`, `Waldrand`, `Flusstal`, `Flussufer` oder `Wald und Hügel`. Der Generator und seine Zahlen stammen unverändert aus Teil 1 der Geländevorlage. `state.terrain = { kind, cells, seed }` enthält 16 Reihen mit je zehn Zeichen aus `.`, `W`, `H`, `~` und `f`; der separate gespeicherte LCG-Zustand `mapRngState` macht Karte und Folgezufall reproduzierbar.

| Gelände | Wirkung |
| --- | --- |
| Hügel `H` | Angriffe auf ein Ziel außerhalb des Hügels machen +1 Schaden. Fernkämpfer haben auf dem Hügel +1 Reichweite, auch bei Bewegungsvergleichen. |
| Wald `W` | Angriffe aus Abstand 2 oder mehr auf eine Einheit im Wald machen 1 Schaden weniger; leichte Einheiten im Wald machen +1. Steht Angreifer oder Ziel im Wald, entfallen Reiterbonus, Ansturm und Reiterkeil. Schwere im Wald zählen nicht zur Schlachtreihe. Kavallerie hat zu Rundenbeginn im Wald nur 1 Bewegung, auch mit Eilmarsch; das Betreten eines Waldfelds beendet ihre Bewegung für diese Runde. |
| Fluss `~` | Das Betreten beendet die Bewegung; in der nächsten Runde kann die Einheit nicht ziehen. Angriffe aus dem Fluss machen 1 weniger, Angriffe auf eine Einheit im Fluss 1 mehr Schaden. Aufstellung, Ordnungsbuttons, Drag und Bonusverschiebungen dürfen nicht auf Flussfeldern enden. |
| Furt `f` | Keine Wirkung und frei passierbar; sie ist der schnelle Weg über den Fluss. |

Wegen des Geländes weicht niemand von selbst aus; die Marschregeln bleiben unverändert. Übernimmt eine neue Partie eine gespeicherte Formation mit Flussfeldern, rückt die ganze Formation um die kleinstmögliche freie seitliche Verschiebung. Passt keine, gilt die Schlachtlinie `line`. Der Computer verwirft ungültige Ordnungslagen und bekannte historische Formationen auf der neuen Karte und verwendet ebenfalls die nächste gültige Linie als Fallback. Alle Probekämpfe verwenden die aktuelle Karte.

`src/terrain-art.js` übernimmt `toScreenCells` und `paintTerrain` aus Teil 2 der Vorlage mit unveränderten Farben, Schwellen und Rauschwerten. Ein direkter Vergleich bestätigt identische Pixel. Die App lässt die 1024 × 640 große Karte während der Partievorbereitung asynchron genau einmal auf eine eigene unsichtbare Canvas malen und zeichnet sie danach mit ausgeschalteter Bildglättung in jedem Frame. Bis dahin und ohne `document`/`ImageData` bleiben die vier Farbflächen aus Auftrag 35 sichtbar; Pixel werden nicht gespeichert. Das Schachbrett ist entfernt. Gelände, feines Raster `rgba(10, 20, 12, 0.22)` mit 1 px, Aufstellungszonen, Markierungen, Einheiten, Befehlspfeile und Schadenszahlen liegen in dieser Reihenfolge übereinander; im Kampf entfallen die Zonen. Auch unter dem Schleier verborgener Gegner bleibt die öffentliche Karte sichtbar. Truppendetails nennen Gelände und Wirkung, Hover zeigt den Kurzhint und der Hilfetext erklärt jede Geländeart in einer eigenen Zeile.

## Kampf und Serienwertung

- Bewegung: `CHARGE_DISTANCE = 4`; bei mehr als 1 effektiver Bewegung und mehr als 4 Feldern zum nächsten Gegner gilt für diese Runde nur 1 Bewegung. Eilmarsch addiert danach +1. `facing` startet auf `vor` und folgt Schritten sowie eigenen Nahangriffen; Zurückfallende blicken weiter nach vorn.
- Durchbruch: immer zum nächsten Gegner, größere Reihen-/Spaltendifferenz bestimmt die Achse; bei Gleichstand gilt `vor, links, zurueck, rechts`, bei Blockierung die andere näherführende Richtung.
- Flucht: Nach der Vernichtungsprüfung und vor dem Rundenlimit flieht eine Seite mit höchstens 2 Einheiten, wenn die andere mindestens doppelt so viele hat. Geflohene Einheiten geben keine EP.
- Schlachtreihe: Lebende schwere Infanterie in Nachbarspalten mit höchstens einer Reihe Versatz bildet ab Länge 2 eine Reihe. Frontal gibt +1/+2 Schaden und ebenso viel Schutz. Das sichtbare Band ist 3 px breit über die volle Zellhöhe an der Vorderkante; gelbe Schwert- und blaue Schildplaketten zeigen die Zahlen. Bei Rom beginnen sie bei `x + size - 27 * scale`, beim Gegner bei `x + 5 * scale`, jeweils bei `y + 15 * scale` mit 14 * scale Abstand.
- Reiterkeil gibt nach Bewegung +1 und zeigt eine gelbe Schwertplakette mit `+1`, gedeckte Schützen erhalten ab Abstand 2 einen Schutzpunkt und eine blaue Schildplakette mit `−1`. Großschilde tragen genau `rome_legionary`, `gaul_warrior`, `gaul_nervian`, `briton_noble`, `pompey_legionary` und `numidia_legionary`.
- pro vernichteter gegnerischer Einheit erhält jede beteiligte eigene Einheit 10 EP. Stufen 2–5 beginnen bei 20/50/90/140 EP; jede Stufe gibt +2 maximale LP, der Schadensbonus steht in der zentralen Tabelle.
- Nach 20 Runden entscheiden verbleibende LP. Nach zehn Partien entscheiden Siege, danach nur `xp - startXp` aller zwölf Kadereinheiten.

### Zentrale Schadensrechnung

`explainDamage` liefert alle Zeilen, `computeDamage` bildet ausschließlich deren Summe mit Minimum 1.

| Label | Wert |
| --- | ---: |
| Grundschaden | `damage` |
| Stufe | +0/+1/+2 |
| Reiter gegen Fußtruppen | +2 |
| Speere gegen Reiter | +2 |
| Leichte gegen Schwere | +1 |
| Angriff in die Flanke | +2 |
| Angriff in den Rücken | +3 |
| Lockere Ordnung | −1 |
| Eigene Schlachtreihe | +1/+2 |
| Ziel in Schlachtreihe | −1/−2 |
| Dichtes Ziel ohne Großschild | +1 |
| Reiterkeil | +1 |
| Gedeckte Schützen | −1 |
| Wurfsalve | `+bonus` |
| Ansturm | `+bonus` |
| Bleigeschosse | +1 |
| Begleitläufer | +1 |
| Kampfrausch | `+bonus` |
| Absitzen | −1 |
| Sturmangriff | +2 aus Abstand 1 |
| Ansporn | +1 |
| Schilde hoch | −2 ab Abstand 2, sonst −1 |
| Steht fest | −1 bei frontalem Angriff aus Abstand 1 auf Haltende |
| Hügel | +1 bei Angriff vom Hügel auf ein Ziel außerhalb |
| Kampf im Wald | +1 für leichte Angreifer im Wald |
| Schutz des Waldes | −1 ab Abstand 2 auf ein Ziel im Wald |
| Im Wasser | −1 für Angriffe aus dem Fluss |
| Ziel im Wasser | +1 gegen ein Ziel im Fluss |

Speerwall hebt Reiter gegen Fußtruppen, Ansturm und Reiterkeil auf; dasselbe gilt für diese drei Reiterboni, wenn Angreifer oder Ziel im Wald steht. Durchgehen verwendet mit `baseOnly` weiterhin nur Grundschaden und Stufe, also keine Gelände- oder sonstigen Modifikatoren. Verlustmeldungen nennen Verursacher und vollständige Rechnung.

## Computergegner

- `simulateBattle` spielt eine minimale Kampfkopie mit der echten Engine und der aktuellen Gelände-Karte ohne weitere Befehlspausen und ohne neue Karten zu ziehen. `cloneBattleState` kopiert nur Einheiten samt Fähigkeiten, Befehlen und Karteneffekten sowie die für den Kampf nötigen Felder; Bericht, Historie und offene Spielzüge bleiben außen vor. `finishGame` überspringt in dieser ausdrücklich als `simulation` markierten Kopie Serienwertung und Kampfeintrag. Laufende Wirkungen enden trotzdem vor Runde 6, 11 und 16; Halten bleibt bis zu seiner ausdrücklichen Freigabe bestehen. Die Bewertung bleibt `enemyShare - playerShare` plus Siegsbonus und `0,7 × Durchschnitt + 0,3 × schlechtester Wert`. Der erste Kandidat ist die letzte eigene Initiative-Formation, falls vorhanden; in Partie 1 ohne Gedächtnis rechnet die KI gegen Roms aktuelle Achterauswahl in `line`.
- Jeder Zufallskandidat zieht eine gewichtete Ordnung, Tiefe, Verschiebung und Spiegelung gleichverteilt und besetzt acht Plätze aus **allen zwölf** Gegnereinheiten mit `noise = 0 … 1,3`. Kader, `unitKey`, EP, Stufe und Kills bleiben unverändert; aktive IDs dürfen sich ändern. Sämtlicher Zufall kommt aus `aiRngState`. Kandidaten und bekannte historische Formationen, die auf der aktuellen Karte ein Flussfeld belegen, werden verworfen; ohne gültigen Kandidaten dient die nächste freie `line` als Fallback.
- Die Verbesserung ändert genau eines von fünf Dingen: 30 % um 1 oder 2 Spalten verschieben, 10 % spiegeln, 10 % eine andere erlaubte Tiefe wählen, 25 % zwei Plätze tauschen, 25 % einen Platz mit einer Reserveeinheit besetzen. Ist keine andere Tiefe ausführbar, spiegelt der Tiefenschritt stattdessen. `formationHistory` speichert höchstens drei Initiative-Formationen je Seite; stellt Rom zuerst auf, bewertet die Antwort ausschließlich die echte aktuelle römische Formation.

| Fraktion | Zusätzliche Ordnungsgewichte |
| --- | --- |
| Gallier | `wedge 2`, `line 2` |
| Germanen | `wedge 3` |
| Britannier | `pincer 3`, `screen 2` |
| Pompeianer | `wing 3`, `double 2` |
| Pontier | `line 3`, `block 2` |
| Numider | `pincer 3`, `screen 2` |
| Parther | `pincer 3`, `wing 2` |

Alle nicht genannten Ordnungen haben Gewicht 1. `diceTrials` bleibt überall 1. Auf Leicht verschiebt der Computer nichts. Normal und Schwer prüfen nur strikt verbessernde orthogonale Bonuszüge, nach denen die bewegte Einheit und jede andere eigene Einheit mindestens eine eigene Einheit auf einem der acht Nachbarfelder behält.

### Befehlskarten des Computers

Beide Seiten besitzen denselben 26-Karten-Stapel, dieselbe Handgröße 5 und dieselben Spielregeln. Der Computer erhält weder mehr Karten noch bessere Werte. `planAiOrders` und `planAiOrdersAsync` durchlaufen denselben Generator und liefern daher dasselbe Ergebnis. Die Kopie für die Planung enthält nur Gegnerstapel, -hand und -spielzüge; Spielerhand und Spieler-Spielzüge werden nicht gelesen.

Zuerst bewertet ein Probekampf den aktuellen Stand. Danach prüft die KI kostenlose Freigaben haltender eigener Einheiten und anschließend legale eigene Karten. Für jeden Kartenschlüssel wird die erste Handkarte verwendet; erlaubte Einheiten ohne bereits erteilten Befehl und beide Schwenkrichtungen werden mit `canPlay` gesammelt. Eine deterministische Stichprobe mit `aiRngState` umfasst je Pause höchstens `cardSamples` Kandidaten. Jeder Kandidat wird auf einer Kopie mit `playCard`, `confirmOrders` und `simulateBattle` bewertet. Nur strikt bessere Spielzüge werden übernommen, höchstens `cardPlays` pro Pause. Die gefundenen Freigaben und gegnerischen Spielzüge werden erst am Ende auf den realen Zustand übertragen; `aiOrdersPause = state.orders.number` verhindert eine doppelte Planung derselben Pause.

| Grad | `randomTries` | `improveTries` | `diceTrials` | `bonusSamples` | `cardSamples` | `cardPlays` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Leicht | 6 | 0 | 1 | 0 | 2 | 2 |
| Normal | 24 | 72 | 1 | 8 | 3 | 3 |
| Schwer | 60 | 180 | 1 | 32 | 4 | 3 |

Die App startet die asynchrone Planung bereits während der Spielerauswahl. Wer früher auf `Weiter kämpfen` klickt, sieht `Der gegnerische Feldherr überlegt.` und wartet auf dieselbe Planung. Nach der Bestätigung werden vorhandene gegnerische Befehle für 1000 ms grün aufgedeckt: Schwenken und Zurückfallen als grüne Pfade, andere Karten als Kartenbild mit grünem 25 × 25 px großen Rahmen. Bei `prefers-reduced-motion: reduce` entfällt diese Wartezeit. `releaseHold` und `confirmOrders` protokollieren die tatsächlichen Freigaben und Kartennamen beider Seiten. Veraltete Hintergrundplanungen werden über Partie-, Pausen- und Zustandsversion verworfen.

### Gemessene Rechenzeiten

Eine isolierte Node-Messung in dieser Sandbox ergab für 1000 vergleichbare Ausgangs-Probekämpfe durchschnittlich **0,501 ms** statt zuvor **0,852 ms**; 500 Mittelkampf-Zustände lagen bei **0,368 ms**. Die Aufstellungsplanung dauerte im Mittel **137,6 ms** auf Normal (Maximum 192,8 ms) und **254,4 ms** auf Schwer (Maximum 264,0 ms). Befehlspausen dauerten synchron im Mittel **3,34 ms** auf Normal beziehungsweise **3,58 ms** auf Schwer; asynchron einschließlich Timer waren es **6,04 ms** beziehungsweise **8,69 ms**. Damit liegen Probekämpfe unter 3 ms, Aufstellungen unter 1,5 s beziehungsweise 5 s und Befehlspausen unter 1 s. Es wurden keine Bewegungs- oder Angriffsregeln für diese Messung geändert.

## Balance-Messung

```sh
npm run balance
npm run balance -- --series 40 --level normal
npm run balance -- --series 20 --level hard --enemy-veterans 1
npm run balance -- --series 10 --level normal --player search
```

Das Skript verwendet echte Engine und KI und verändert keine Spielwerte. Standard sind 40 Serien, `k = 3`, Normal und der Spieler `thumb`; `--series`, `--k`, `--level`, `--faction`, `--veterans`, `--enemy-veterans` und `--player` überschreiben diese Angaben. `thumb` vergleicht seine letzte Formation mit `k` zufälligen zusammenhängenden Ordnungen aus allen zwölf Kadereinheiten, alle Ordnungen mit Gewicht 1. Sechs Probekämpfe je Kandidat werden mit `0,7 × Durchschnitt + 0,3 × schlechtester Wert` bewertet. Gegen eine sichtbare Gegneraufstellung wird direkt geprüft, sonst gegen höchstens drei bekannte historische Formationen; in Partie 1 dient ein zufälliger gegnerischer Kaderkandidat als unbekannter Vergleich. Bonusverschiebungen verwenden vier Proben je Schritt und die Nachbarregel. Armeevarianten und Tauschsummen entfallen.

In Befehlspausen wählt `thumb` legale Karten nach den acht dokumentierten Faustregeln ohne Probekampf, höchstens drei und nur mit mehr als 0,5 Punkten. `--player search` setzt ohne ausdrückliches `--k` auf `k = 6` und lässt Rom stattdessen durch `planAiOrders` mit `cardSamples = 12` und höchstens drei Karten planen; der Computergegner verwendet weiterhin seine gradabhängige KI. Die Ausgabe enthält Seriensiege, Siege/Niederlagen, Früh- und Spätquoten, mittlere Endstufen, Richtwert und Abweichung sowie Ordnungswahl und Siegquoten, römische Einheiten und Klassen, Kartenhand gegen gespielte Karten, Gelände-Siege, Partieenden, Runden und Messzeiten. `TARGET_WINS` enthält die Richtwerte der dritten Runde; nur eine absolute Abweichung **strikt über 1,2** wird mit `*` markiert. `docs/BALANCE_REPORT.md` enthält die Messung mit fünf echten Läufen, deren reduzierter Serienzahl und begründeten Änderungsvorschlägen sowie den in Auftrag 38 vorgegebenen Nachmessabschnitt mit 14 Serien je Fraktion ohne Markierung. Umgesetzt wurden diese Vorschläge nicht; Auftrag 38 veränderte keine Balance-Werte.

## Tests und Prüfungen

```sh
npm test
npm run check
```

Die Node-Suite deckt alle Kader und Startfelder, Reservefunktionen, Acht-Einheiten-Pflicht, EP und Stufen von Reserven, Kaderumbau und Sperren, Veteranenplätze, Speichern/Laden mit Reserve und sieben Feldeinheiten, verdeckte Platzhalter, alte Veteranenwahlen, alle 165 Klassenverteilungen in `line`, 200 Zufallsaufstellungen je Fraktion und Grad, zusammenhängende KI-Pläne, nachbarschaftserhaltende Bonuszüge, Sync/Async-Determinismus sowie die bisherigen Kampf-, Schadens-, Formations-, Marsch-, Renderer- und App-Regeln ab. Der App-Test prüft zusätzlich den Keil und seine Spiegelung per zweitem Klick. Die Drag-Tests prüfen 5/7 px, alle fünf Aufstellungs-Drops, Verbotsfall, Escape, `pointercancel`, Pointer Capture, genau einen Bonuszug, Sperren während Computerplanung/Kampf und den weiteren Zwei-Klick-Weg; ein Renderer-Test prüft die Live-Formationsvorschau und Zielmarkierungen.

Die Gelände-Tests prüfen 1.000 Karten und alle sechs Arten, Determinismus bei gleichem Startwert, Fluss- und Furtbewegung, Wald-Kavallerie, Hügel-Reichweite, sämtliche Schadenmodifikatoren und Explanation-Labels, 200 legale Computeraufstellungen auf Flussufer-Karten, Save/Load einschließlich `mapRngState`, Aufstellungs-/Bonusverbote, Formationsverschiebungen und Schlachtreihen im Wald. UI-Tests decken Farbflächen, Karte unter dem Gegnerschleier, Kartennamen, Details, Hover und Hilfetext ab.

Die Geländebild-Tests vergleichen die Pixel zusätzlich direkt mit der Vorlage und prüfen Startwert-Determinismus, 1024 × 640 sowie vollständige Deckkraft, blauen Fluss und grünes Gras, genau ein Offscreen-Malen pro Partie trotz mehrerer Frames, den Farbflächen-Fallback ohne Zeichenfläche und die neue Raster-/Zonenreihenfolge.

Die neuen Befehls-KI-Tests decken Sync/Async-Determinismus, idempotente und gespeicherte Pausenmarken, den Ausschluss der Spielerhand und Spieler-Spielzüge, legale und strikt verbessernde Spielzüge, exakte Gradlimits, 100 variierte Zustände mit identischem Sieger und exakt gleichen LP sowie zehn vollständige Serien mit Karten auf beiden Seiten ohne Fehler oder Doppelbelegung ab. App-Tests prüfen Hintergrundplanung, frühes Bestätigen mit Wartehinweis, 1000 ms Reveal und Reduced Motion; Renderer-Tests prüfen grüne Pfade und Kartenrahmen.

Die Karten-Tests decken alle zwölf Auftragsfälle ab: Schwenkrichtungen und Feldrand, Halten über Pausen, Eilmarsch, Zurückfallen auch aus dem Nahkampf, Sturmangriff, Ansporn, Schilde hoch, Versorgen, Elefantenverbot, 26-Karten-Stapel, Hand- und Zuglimits, vollständige Rücknahme, Save/Load mitten in der Pause, simulationsseitige Wirkungsenden und den eigenen Karten-RNG. Auftrag 38 prüft zusätzlich alle acht exakten Kurztexte sowie dass ein gesunder Elefant Eilmarsch annimmt und nur ein durchgehender Elefant gesperrt ist. App-Tests spielen eine Karte, nehmen sie zurück, spielen sie erneut und bestätigen bis zur Pause nach Runde 5; ein weiterer Pointer-Test zieht Schwenken auf eine Einheit und wählt den Richtungspfeil. Renderer-Tests prüfen alle acht JSON-Frames, 78 × 78 px, Zielmarkierungen, 5 px starke geplante Wege, 6 px starke Richtungspfeile, Kartenicons und Halten-Schild. Layouttests vergleichen HTML und CSS bytegenau mit den unveränderten Vorlagen, prüfen eindeutige IDs und den neuen Spaltenaufbau sowie das Fehlen einer festen `commandTable`-Höhe.

Die 20 Balance-Tests decken Standardwerte und Richtwerte, die strikte 1,2-Grenze, Kaderkandidaten und Veteranen, Nachbarregeln, alle acht thumb-Heuristiken samt Schwelle und Tiebreak, deterministische legale Search-Züge sowie vollständige Serien und Detailstatistiken ab. Ein Regressionstest verhindert, dass die Ordnungsauswertung geometrisch gleiche Kandidaten wie `pincer` und `line` vertauscht.

Ein grafischer Browser ist in der Sandbox nicht verfügbar. Geprüft wird über Node-, DOM-/Canvas-Tests, deterministische Simulationen und Loopback-HTTP; eine visuelle Browser- oder Konsolenprüfung wird nicht behauptet.

## Projektstruktur

- `index.html`, `styles.css`: unveränderte Vorlagen aus Auftrag 38 mit Start- und Veteranenauswahl, linker Befehls-/Detailspalte, separatem Querfeld, Reserve, acht Ordnungsbuttons, Kaderumbau, Kartenhand und unteren Kader-, Serien-, Berichts- und Hilfebereichen
- `src/data.js`: Feld, `KADER_SIZE`, Klassen- und EP-Werte, Pausen-/Kartenlimits und KI-Grade
- `src/terrain.js`: deterministischer Kartengenerator, Geländearten, Feldabfragen und Regeltexte ohne DOM
- `src/terrain-art.js`: pixelidentische Umrechnung und Pixelroutine aus Vorlagenteil 2 ohne DOM
- `src/factions.js`: Fraktionsmetadaten und zwölfteilige `cadre`-Listen
- `src/orders-of-battle.js`: acht Ordnungen, Lagen, Spiegelung, `fillOrder` und Kandidaten
- `src/engine.js`: Kader, Reserve, Ordnungszuweisung, Initiative, Bewegung, Schaden, EP und Serienwertung ohne DOM
- `src/cards.js`: Kartenstapel, Hände, Spielzüge, Rücknahme, Bestätigung und Kartenwirkungen ohne DOM
- `src/ai.js`, `src/simulation.js`: gewichtete Ordnungs- und Befehlskarten-KI sowie minimale Probekampf-Kopien ohne weitere Befehlspausen
- `src/veterans.js`, `src/storage.js`: Veteranen, letzter Kader, sichere Speicherstände und Altmigration
- `src/formations.js`, `src/renderer.js`, `src/sprites.js`: Formationen, Canvas und lokale Grafiken
- `src/drag.js`: DOM-freie Drag-Schwelle, erlaubte Ziele, Aktionen und Vorschau-Einheiten für Einheiten und Karten
- `src/app.js`: Pointer- und Klickbedienung, Reserve und Kader, Kartenhand und Richtungswahl, asynchrone Gegnerplanung mit Reveal, Details, Speicherfortsetzung und Animationen
- `scripts/balance.mjs`: deterministische Messung mit echten Serien
- `tests/`: Engine-, Kader-, Fraktions-, KI-, Speicher-, Balance-, Renderer- und UI-Tests

Die verbindlichen Einzelregeln stehen im [Game Design Document](docs/GAME_DESIGN.md).
