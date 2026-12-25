# Game Design Document

## Vision

Eine kompakte Browser-Serie aus zehn Partien zwischen Rom und einer am Startbildschirm gewählten gegnerischen Fraktion. Es gibt keine erzählte Kampagne; der übergeordnete Fortschritt besteht darin, alle Fraktionen aus `FACTION_ORDER` zu besiegen. Jede Seite hat einen persistenten **Kader aus zwölf Einheiten** und stellt vor dem Initiative-Wurf genau **acht** davon auf; die übrigen vier bilden die Reserve. EP, Stufe und Kills gehören zum Kaderplatz, auch wenn seine Einheit aussetzt. Vor dem Wurf von Partie 1 darf Rom seinen Kader innerhalb der Klassengrenzen umbauen, danach bleibt er für die Serie fest. Der Einheitentausch ist vollständig durch die Reserve ersetzt. In Partie 1 ist der gegnerische Kader sichtbar, seine gewählte Achterauswahl aber nur, wenn der Gegner zuerst aufstellt. Ab Partie 2 stellt der Sieger der letzten Partie zuerst auf; nach einem Unentschieden bleibt die Reihenfolge gleich. Stellt Rom zuerst auf, bleibt der Gegner bis zur fertig gemeldeten eigenen Aufstellung verdeckt und antwortet dann auf die echte Formation. Nach der Aufstellung wird um die Initiative gewürfelt; danach läuft der Kampf sichtbar und vollständig automatisch ab. Nach einem Seriensieg können ausgewählte Veteranen mit höchstens 50 EP und ihrem Namen in die nächste Serie mitgehen; spätere Gegner erhalten nach festen Regeln eigene Veteranen.

## Fraktionsauswahl und Gesamtfortschritt

- Der Startbildschirm erzeugt für jeden Eintrag aus `FACTION_ORDER` eine Karte mit Name, Feldherr, Schauplatz, Zeit, `intro`, `hint`, Schwierigkeit, Einheitensprites, bisherigem Ergebnis und einer Auswahl für den KI-Grad `easy`, `normal` oder `hard`. Die Fraktions-`difficulty` wird getrennt davon als jeweils so viele `●`-Symbole wie der Zahlenwert von 1 bis 5 angezeigt. Nach Auftrag 38 haben die Germanen Schwierigkeit 1, die Gallier 2, die Britannier 3, die Pompeianer und Numider je 4 sowie die Pontier und Parther je 5; `FACTION_ORDER` bleibt davon unberührt.
- Oben steht die Zahl besiegter Fraktionen aus `FACTION_ORDER.length`. Der Status lautet `Noch nicht gespielt`, `Besiegt <Rom> : <Gegner>` oder nach einer Niederlage `Zuletzt verloren <Rom> : <Gegner>`; auch ein Unentschieden kann als letzter Stand erscheinen. Nach einem Sieg zeigt die Karte außerdem den höchsten Grad, auf dem die Fraktion besiegt wurde. Ein späterer Sieg auf einem niedrigeren Grad ersetzt weder diesen Höchstgrad noch dessen gespeicherten Endstand.
- Nur `campaignWinner === 'player'` setzt eine Fraktion auf `defeated`. Eine spätere verlorene Revanche löscht weder diesen Sieg noch dessen gespeicherten Endstand. Besiegte Fraktionen bleiben auswählbar.
- `isGameCompleted` ist genau dann true, wenn `FACTION_ORDER` nicht leer ist und jeder Eintrag besiegt ist. Der erste Sieg, der diesen Zustand herstellt, öffnet statt des normalen Serienendes einen Triumph-Bildschirm mit allen Endständen.
- Das normale Serienende zeigt Endstand, Schwierigkeitsgrad, die römische Einheit mit den meisten Kills und einen Schlusssatz mit dem gegnerischen Feldherrn. Nach einem Sieg führt `Veteranen wählen` zur Veteranenauswahl auf dem Startbildschirm; nach Niederlage oder Unentschieden startet `Revanche` dieselbe Fraktion mit demselben Grad neu. `Zur Auswahl` kehrt in beiden Fällen zum Startbildschirm zurück.

## Laufende Serie und Speicherstand

- Die Serienübersicht enthält immer zehn Einträge. Siege tragen ✓, Niederlagen ✕ und Unentschieden ═ zusätzlich zu ihren Farben; offene und aktuelle Partien haben eigene Symbole.
- Der gegnerische `hint` und der gesamte zwölfteilige gegnerische Kader bleiben sichtbar. Gegnereinheiten im Roster zeigen Name, Klasse, Werte, Fähigkeit oder `Keine Fähigkeit`, Beschreibung sowie die Regeln ihrer wirksamen Klasse. Aktiv markierte Gegner und ihre Felddetails sind erst sichtbar, wenn ihre Auswahl aufgedeckt sein darf. Mit einer ausgewählten eigenen Einheit zeigt derselbe Detailbereich die Schadens-Explanation für einen per Mauszeiger oder Tipp gewählten sichtbaren Gegner.
- Regulär werden immer zehn Partien gespielt. `Serie aufgeben` fragt mit `confirm` nach, verbucht die Serie für die gewählte Fraktion als verloren und kehrt zur Auswahl zurück. Ein neuer Herausforderung-Klick bei einer gespeicherten laufenden Serie fragt ebenfalls und verwirft sie nicht still.
- `src/storage.js` kapselt alle Zugriffe auf `localStorage` unter `caesars-feldzuege-v1`. Das Datenobjekt enthält Version, normalisierten Fortschritt je Fraktion einschließlich `bestDefeatedDifficulty`, `romanCadre`, `veterans`, `veteranNameCount`, `pendingVeteranChoice` und die laufende Serie einschließlich `difficulty`, `deploysFirst`, `enemyRevealed`, `rngState`, `aiRngState`, `cardRngState`, `mapRngState`, `terrain`, `formationHistory`, `startXp`, zwölf Rosterplätze je Seite, aktiven Feldeinheiten, `cards`, `orders` und die optionale Pausenmarke `aiOrdersPause`. `STORAGE_VERSION` bleibt 1; jede Serie speichert `rulesVersion = 6`, weil das neue Kartenformat mit `terrain` und `mapRngState` nicht mit Version 5 kompatibel ist.
- Fehlt `rulesVersion` oder ist der Wert kleiner als 6, wird nur die laufende Serie verworfen und einmal „Die laufende Serie stammt aus einer älteren Version und wurde beendet.“ gemeldet; besiegte Fraktionen, Bestwerte, letzter Kader, Veteranen und eine offene Veteranenwahl bleiben erhalten. Beim Laden hat `unitKey` Vorrang vor einem abweichenden `type`; `type` wird auf `UNITS[unitKey].type` gesetzt.
- Gespeichert wird zu Beginn jeder Aufstellung, nach Reserve- und Kaderänderungen, in Befehlspausen einschließlich Stapel, Hand und offener Spielzüge sowie nach jeder beendeten Partie, nicht mitten in einer automatischen Kampfsequenz. Nach dem Laden geht es in derselben Pause weiter. Deployment-Speicherstände dürfen null bis acht aktive Einheiten je Seite enthalten; nur `rollInitiative` verlangt genau acht. Gameover erwartet acht Einträge je Seite. Positions-Eindeutigkeit wird für lebende Einheiten geprüft, weil Gefallene ihre Felder mit später nachrückenden Lebenden teilen dürfen.
- Ist `deploysFirst === 'player'` und `enemyRevealed === false`, ersetzt `campaignForSave` in ausschließlich der serialisierten Kopie die aktiven gegnerischen Einheiten durch acht neutrale Platzhalter `hidden-enemy-1` bis `hidden-enemy-8` mit `unitKey: null`, `type: null`, `row: null`, `col: null`, `hp: 0` und `maxHp: 0`. `formationHistory.enemy` und `log` werden in dieser Kopie geleert. Weder aktive IDs noch Einheitentypen oder Koordinaten der gewählten acht Gegner werden gespeichert; der Originalzustand und das KI-Gedächtnis bleiben unverändert.
- Beim Laden einer solchen verdeckten Serie stellt `restoreConcealedEnemyUnits` intern die deterministische Start-Achterauswahl in der Schlachtlinie wieder her, ohne `enemyRevealed` zu ändern oder sie anzuzeigen. Die spätere explizite Gegnerwahl bleibt davon unberührt und wird weiterhin nicht serialisiert.
- Alte offene Veteranenwahlen mit acht Kandidaten werden vor der Normalisierung um `rome_antesignani`, `rome_fourth_line`, `rome_balearic_slinger` und `rome_german_rider` mit jeweils 0 EP und Stufe 1 auf zwölf Kandidaten ergänzt. Ihre Sortierung und Auswahl bleiben erhalten.
- Beim Start wird `Serie fortsetzen` nur für eine laufende, nicht abgeschlossene Serie angeboten. `Fortschritt löschen` fragt nach und entfernt Fortschritt, letzten Kader, Veteranen, offene Veteranenwahl sowie laufende Serie. Lese-, Schreib- und Löschfehler sowie ungültiges JSON oder strukturell ungültige Spielstände werden abgefangen; das Spiel läuft ohne Speicherstand weiter und meldet das Problem nur einmal.

## Veteranen und Serienübernahme

### Auswahl nach einem Seriensieg

1. Nach einem Sieg durch Rom wird `progress.pendingVeteranChoice` mit `factionKey`, `slots` und **zwölf** `candidates` gefüllt. Die gerade besiegte Fraktion zählt mit: Bei insgesamt 1 oder 2 besiegten Fraktionen ist `slots = 1`, ab 3 ist `slots = 2`.
2. Jeder Kandidat enthält `unitKey`, `xp`, `level` und `kills` sowie bei einem bereits aktiven Veteranen dessen `name`. Die Kandidaten sind absteigend nach EP sortiert; bei Gleichstand bleibt die Kaderreihenfolge erhalten. Die obersten `slots` Kandidaten sind in der Oberfläche vorausgewählt.
3. Ein Veteran nimmt höchstens `VETERAN_XP_CAP = 50` EP mit. Darunter bleibt der Wert unverändert. Die Stufe richtet sich weiter nach allen EP; 50 EP ergeben Stufe 3.
4. `takeVeterans` ersetzt mit der neuen Auswahl die komplette bisherige Liste. Nicht gewählte bisherige Veteranen verlassen die Truppe. Auch weniger als `slots` oder keine Auswahl ist erlaubt. Kills und `series` werden bei Wiederwahl fortgeschrieben.
5. Niederlage, Unentschieden und Aufgeben verändern `progress.veterans` und `veteranNameCount` nicht. Sie gehen mit dem alten Stand in die nächste Serie.

Das Ergebnisfenster enthält nach einem Sieg „Wähle, wer dich in die nächste Serie begleitet.“ und den Hauptknopf `Veteranen wählen`. Der Startbildschirm zeigt solange die Wahl offen ist oben `Veteranen wählen`, zwölf Karten mit Bild, Name, Stufe, EP und Kills, die mitgehende EP-Zeile, den Stand `x von y gewählt` und `Übernehmen`. `Herausfordern` und ein neuer Serienstart sind gesperrt und nennen den Grund. Die offene Wahl wird mit Version 1 gespeichert und nach einem Neuladen wieder angezeigt. Nach `Übernehmen` erscheint `Deine Veteranen` mit Bild, Name, Einheit, Stufe, Serien und Kills.

### Anfangsplätze und feste Einheiten

- `createCampaign({ enemyFaction, difficulty, veterans, enemyVeterans, romanCadre })` verwendet `gauls`, `normal`, leere Veteranen, 0 Gegner-Veteranen und den römischen Startkader als Standards. `progress.romanCadre` übergibt den zuletzt gespeicherten römischen Kader als Vorschlag für die nächste Serie.
- Zu Serienbeginn besetzt jeder römische Veteran den ersten freien Platz seiner Klasse im Zwölferkader mit `unitKey` und EP. Zwei Veteranen derselben Klasse belegen dadurch ihre ersten beiden Plätze. Alle anderen Plätze beginnen mit 0 EP. Rosterplatz und aktive Einheit tragen `veteran: { name }`; beim Gegner lautet der Name `null`.
- Ein Veteran behält seine Einheit die ganze Serie; `setCadreUnit` lehnt einen Wechsel seines Platzes ab. Die Computer-Suche darf acht andere Kader-IDs auswählen, verändert aber niemals Kaderplätze, `unitKey`, EP, Stufe oder Kills. EP, Stufe und Kills bleiben auch in der Reserve am Kaderplatz.
- Jeder Rosterplatz speichert `startXp`. `getRosterXp` summiert `xp - startXp` über alle zwölf Plätze; damit zählen für den Gleichstand nach Siegen nur die in dieser Serie gesammelten EP. Die Stufe wird weiterhin aus dem gesamten `xp`-Wert gebildet.

### Gegnerische Veteranen

Maßgeblich ist die Zahl besiegter Fraktionen vor Serienbeginn ohne die aktuelle Fraktion. Jeder gegnerische Veteran hat 50 EP und damit Stufe 3. Der erste ist die erste Einheit mit `type === 'cavalry'` im Zwölferkader. Der zweite ist die erste mit `type === 'heavy'`; gibt es keine, die erste mit `type === 'archer'`.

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

`progress.veterans` enthält höchstens zwei Einträge der Form `{ unitKey, name, xp, kills, series }`. `progress.pendingVeteranChoice` ist `null` oder `{ factionKey, slots, candidates }` mit zwölf Kandidaten. `normalizeProgress` ergänzt fehlende Felder mit leerer Liste, genullten Namenzählern, `romanCadre` und `null`. Ungültige Veteraneneinträge werden einzeln verworfen; doppelte aktive Namen und mehr als zwei Einträge werden nicht übernommen. Alte Fortschritts- und Veteranendaten bleiben mit `STORAGE_VERSION = 1` lesbar; laufende Serien werden nur ab `rulesVersion = 6` übernommen. `normalizeCampaign` ergänzt fehlendes `startXp` mit 0 und verwirft ungültige `veteran`-Marker einzelner Einheiten.

Auf dem Feld und in `Armeen & Erfahrung` steht ein goldener Stern neben der Stufe. Die Truppendetails nennen unter `Name` den Veteranennamen beziehungsweise beim Gegner `Veteran`.

## Schlachtfeld, Kader und Reserve

- Das Feld besteht aus `BOARD_ROWS = 16` Reihen für die Tiefe und `BOARD_COLS = 10` Spalten für die Breite; `MAX_COMBAT_ROUNDS = 20`, `KADER_SIZE = 12` und `MAX_UNITS_PER_SIDE = 8`.
- Jede Seite hat drei eigene Aufstellungsreihen: Der Gegner steht in Reihe 0 bis 2 rechts, Rom in Reihe 13 bis 15 links. Vorn ist für Rom `row - 1` und damit nach rechts, für den Gegner `row + 1` und damit nach links; `col` läuft von 0 bis 9.
- `state.roster[side]` enthält immer zwölf persistente Kaderplätze. `state.units` enthält nur die derzeit auf dem Feld stehenden Einheiten; nicht aktive Kaderplätze bilden die Reserve. EP, Stufe und Kills bleiben bei `deployUnit`, `benchUnit` und über Partien hinweg am Rosterplatz.
- `getInitialActiveRoster` wählt in Partie 1 je Klasse die ersten zwei Kadereinheiten. Fehlen Klassen oder Plätze, füllt ein zweiter Durchlauf in Kaderreihenfolge mit den nächsten nicht gewählten Einheiten auf acht auf. Bei den Parthern ergibt das sechs `parthia_horse_archer` und zwei `parthia_cataphract`; die übrigen vier Kataphrakten starten in der Reserve.
- Die aktiven Starteinheiten erhalten die mittig und vorn ausgerichtete Ordnung `line`; Gegner und Rom verwenden dabei ihre eigene Zonenabbildung. Auf dem Feld gibt es keine Klassengrenze. `rollInitiative` verlangt von beiden Seiten genau acht lebende aktive Einheiten und wirft sonst exakt `Stelle zuerst acht Einheiten auf.`
- `deployUnit(state, side, rosterId, target)` stellt eine Reserve auf ein freies eigenes Feld. Steht dort eine eigene Einheit, gehen die Reserve auf das Feld und die bisherige aktive Einheit in die Reserve. Sind bereits acht aktiv und ist das Ziel frei, lautet der Fehler exakt `Es stehen schon acht Einheiten auf dem Feld.` `benchUnit(state, side, unitId)` nimmt eine aktive Einheit heraus; `getReserveUnits(state, side)` liefert alle nicht aktiven Kaderplätze.
- Vor dem Wurf von Partie 1 trägt jeder der zwölf römischen Kaderplätze eine der acht römischen Einheiten. Jede Klasse braucht mindestens `ROMAN_CLASS_MIN = 1` und höchstens `ROMAN_CLASS_MAX = 5` Plätze. `setCadreUnit(state, rosterId, unitKey)` erhält ID, Position, EP, Stufe und Kills und aktualisiert eine aktive Einheit einschließlich Typ, Fähigkeit und voller LP. Nach dem Wurf und ab Partie 2 lautet der Fehler `Der Kader kann nur vor dem Wurf von Partie 1 umgebaut werden.` Veteranenplätze bleiben unverändert.
- Der letzte römische Kader wird als `progress.romanCadre` gespeichert und beim nächsten `createCampaign({ romanCadre })` verwendet. Die gegnerischen Kader bleiben in jeder Partie ihre festen zwölf Einträge aus `src/factions.js`.
- Die logische Zeichenfläche ist 1024 × 640 px bei 64 px je Zelle, intern 2048 × 1280 px. A–J stehen am linken Rand, die Zahlen 1–16 von links nach rechts am oberen Rand. Beide Aufstellungszonen sind leicht getönt und haben einen gestrichelten Rand.
- Über dem Feld stehen keine Überschriften „Das Schlachtfeld“ oder „Alea iacta est“; `deploymentOrder` und `boardInstruction` bleiben. Die Kopfzeile enthält Partie, Spielstand, Phase, Runde, Initiative und 20 Rundenzellen. Ab 1100 px Breite bildet `.game-layout` zwei Spalten mit `minmax(412px, 560px) max(640px, var(--field))` und `--field: min(100vw - 460px, (100vh - 150px) * 1.6)`. Die linke `command-column` enthält `#commandTable` und das flexibel hohe, intern scrollbare `unit-panel`; die `battle-panel` mit dem Feld ist ein eigener rechter Rasterbereich. `#commandTable` hat ausdrücklich keine feste Höhe.
- `lower-panels` liegt mit `grid-column: 1 / -1` unter beiden Spalten und verwendet `minmax(0, 2fr) minmax(300px, 1fr)`; der Kaderbereich erstreckt sich über drei Zeilen, Serienübersicht, Kampfbericht und Hilfe stehen daneben. Unter 1100 px wird alles einspaltig und die `battle-panel` mit `order: -1` zuerst gezeigt; `unit-panel` ist dann auf höchstens 320 px begrenzt. Unter 760 px umbricht die Feldkopfzeile, die Rundenleiste nutzt zehn Spalten, die Kader werden einspaltig und EP/Kills werden in den kompakten Kaderzeilen ausgeblendet.
- `#commandTable` enthält Anweisung, Zähler und Status, danach Kartenhand, Reserve, acht Ordnungsbuttons und Aktionsknöpfe. Die Reserve nutzt zwei Spalten, die Ordnungen vier; ihre Buttons zeigen Namen und farbige Punktskizzen. In Befehlspausen zeigt die Hand standardmäßig drei Kartenspalten ohne feste Karten-Gesamtgröße, `Gespielt x von 3` und `Weiter kämpfen`; bei niedrigen Fenstern ab 1100 px Breite werden daraus zwei Spalten mit flachen Kartenzeilen und 52 × 52 px Bildern. Die Reservekarte zeigt Bild, Kurzname, Stufe und gemeinsam `<LP> LP · <Schaden> Schaden`; ihre Überschrift lautet bei vier Reserven exakt `Reserve: 4 Einheiten bleiben draußen`. Ein Klick auf eine Reservekarte und danach auf ein eigenes Feld stellt sie auf; ein Klick auf eine Feldeinheit und danach auf eine Reservekarte nimmt sie herunter.
- Derselbe Aufstellungszustand ist per Pointer Events ziehbar: Reserve auf freies Feld, Reserve auf eigene Feldeinheit zum Tausch, Feldeinheit auf freies Feld, Feldeinheit auf eigene Feldeinheit zum Platztausch und Feldeinheit in die Reserve. Auch der eigene Bonuszug auf ein freies orthogonales Nachbarfeld ist ziehbar und zählt genau einmal. Die Engine-Regeln und der Zwei-Klick-Weg einschließlich Tastatur bleiben unverändert.
- `src/drag.js` enthält ohne DOM den Drag-Zustand, die Schwelle von 6 px, erlaubte Ziele, die Aktion und die Vorschau-Einheiten. Quellen sind Feldeinheiten, Reservekarten und in der Pause Befehlskarten; letztere besitzen die Aktion `play-card` und Ziele vom Typ `unit`. `src/app.js` verbindet `pointerdown`, `pointermove`, `pointerup` und `pointercancel`, setzt `setPointerCapture` auf der Quelle und führt ein halbtransparentes, um 1,08 skaliertes Bild-Ghost. Unter 6 px bleibt die Bewegung ein Klick. `touch-action: none` gilt für Spielfeld und ziehbare Karten; während `aiPlanning`, gegnerischem Bonus oder der automatischen Kampfsequenz beginnt kein Drag.
- Während des Ziehens markiert der Renderer erlaubte Felder schwach und das aktuelle Ziel golden oder rot. Der alte Feldplatz bleibt blass gestrichelt umrandet, bei Karten übernimmt die Quelle diesen Zustand. Die Formationen werden aus den Vorschau-Einheiten berechnet und zeigen bereits die Bänder und Bonusschilder des Drop-Zustands. Verbotenes Ablegen, `Esc` und `pointercancel` stellen ohne Fehlermeldung den unveränderten Ausgangszustand wieder her.
- `deploysFirst` ist in Partie 1 `enemy`. `prepareNextBattle` setzt es nach einem entschiedenen Parteisieg auf `player` oder `enemy`; nach `draw` bleibt es unverändert. `deploymentOrder` steht über dem Feld und lautet immer `<Kartenname> · <Lage>`: in Aufstellung und KI-Planung `Du stellst zuerst auf` oder `<Kommandant> stellt zuerst auf`, danach `Bonusverschiebung nach dem Wurf`, `Befehlspause <n> vor Runde <r>`, `Kampfrunde <r> von 20` oder `Partie beendet`. Nach der gegnerischen Aufstellungsplanung entfällt auch die frühere Rechenzeitanzeige; dann, zu Beginn jeder Befehlspause und bei der Schwenk-Richtungswahl wird `setStatus('')` aufgerufen; `.status-message:empty` blendet die leere Meldung aus. `showGameScreen()` scrollt beim Öffnen des Spiels nach oben.
- Stellt der Gegner zuerst auf, plant und deckt er seine Formation vor der römischen Aufstellung auf. Stellt Rom zuerst auf, gilt `enemyRevealed = false`: Der Renderer lässt gegnerische Einheiten sowie deren Bewegungs-, Angriffs-, EP- und Trümmer-Feedback weg und zeichnet über den drei rechten gegnerischen Aufstellungsreihen einen Schleier mit `<Feldherr> wartet deine Aufstellung ab`. Auch aktive Markierungen, Details, Feldklicks und Speicherstände identificieren die verdeckte Auswahl nicht.
- Der gegnerische Zwölferkader bleibt mit Stufen und Werten als kleine Bilderleiste auswählbar; nicht sichtbare aktive Gegner erhalten keine Feldangabe und keine aktive Hervorhebung. Nach `Aufstellung beenden` wechselt die App in `aiPlanning`; römische Verlegungen, Reservewechsel, Kaderumbau, Formationszuweisungen und Initiative-Würfe sind dann unzulässig. Die KI plant gegen die echte aktuelle Formation, deckt auf, und erst danach folgt der normale Initiative-Wurf.
- Es gibt kein Training und keine freien Flankenbefehle. Einheiten werden ausschließlich über die acht Befehlskarten gelenkt; der Computer plant seine eigene Hand nach denselben Regeln wie der Spieler. Die neue Gelände-Karte und ihre Regeln stehen im folgenden Abschnitt.

## Gelände

- Vor jeder Partie erzeugt `prepareBattle` mit `generateTerrain` aus `src/terrain.js` eine neue für beide Seiten sichtbare Karte. Generator und `TERRAIN_KINDS` aus Teil 1 von `prompts/vorlage-gelaende.js` bleiben einschließlich ihrer Zahlen unverändert. Die sechs Arten sind `plain`/Ebene, `hills`/Hügelland, `woods`/Waldrand, `river`/Flusstal, `bank`/Flussufer und `mixed`/Wald und Hügel. `state.terrain = { kind, cells, seed }` speichert 16 Zeichenketten mit je zehn Feldern aus `.`, `W`, `H`, `~` und `f`; `seed` ist der Karten-RNG-Wert vor der Erzeugung. Der eigene gespeicherte LCG-Zustand `mapRngState` ist von Würfel-, KI- und Karten-Zufall getrennt. `terrainAt(state, row, col)` liefert das Feldzeichen, außerhalb des Felds `.`.
- **Hügel `H`:** Ein Angriff von einem Hügel auf ein Ziel außerhalb macht +1 Schaden. Fernkämpfer haben auf dem Hügel +1 Reichweite; dieselbe effektive Reichweite gilt für Zielwahl, Zugriff und virtuelle Bewegungsschritte. Der Regeltext nennt keine interne Typbezeichnung mehr.
- **Wald `W`:** Angriffe aus Abstand 2 oder mehr auf eine Einheit im Wald machen 1 Schaden weniger. Leichte im Wald machen +1 Schaden. Steht Angreifer oder Ziel im Wald, gibt es keinen Reiterbonus, Ansturm und Reiterkeil. Schwere im Wald zählen weder als Mitglied noch als Haltende einer Schlachtreihe. Kavallerie, die eine Runde im Wald beginnt, hat unabhängig von Eilmarsch nur 1 Bewegung; betritt sie ein Waldfeld, endet ihre Bewegung für diese Runde.
- **Fluss `~`:** Beim Betreten bleibt die Einheit stehen und setzt `riverRestUntil = state.round + 1`; auch in der nächsten Runde kann sie nicht ziehen. Angriffe aus dem Fluss machen 1 Schaden weniger, Angriffe auf eine Einheit im Fluss 1 mehr. Auf Flussfeldern sind manuelle und computergestützte Aufstellung, Reservewechsel, Ordnungszuweisung, Drag-Ziele und Bonusverschiebungen verboten. Wald, Hügel und Furt sind erlaubt.
- **Furt `f`:** keine Wirkung, frei passierbar und der schnelle Weg über den Fluss. Gelände verursacht kein automatisches Ausweichen; geradeaus, Plänkeln, Zugriff und Durchbruch folgen weiterhin ihren bisherigen Regeln.
- `explainDamage` ergänzt die Zeilen `Hügel`, `Kampf im Wald`, `Schutz des Waldes`, `Im Wasser` und `Ziel im Wasser`. `baseOnly` für Durchgehen kehrt vor allen Gelände-Modifikatoren zurück und bleibt auf Grundschaden plus Stufe begrenzt.
- Liegt ein Platz einer Schlachtordnung im Fluss, verwirft der Computer diese Lage. Der Ordnungsbutton wählt die nächste freie Verschiebung zur Mitte. Eine ungültig gewordene übernommene Formation bleibt nicht unverändert stehen: Die ganze Formation rückt um die kleinstmögliche freie seitliche Verschiebung; gibt es keine, gilt `line`. Bereits gültige Formationen werden nicht zentriert oder sonst verschoben. Bekannte historische Formationen prüft die KI auf der neuen Karte; ungültige Kandidaten entfallen und die nächste gültige Linie ist der Fallback. Probekämpfe und Bonusbewertungen verwenden immer die aktuelle Karte.
- `src/terrain-art.js` enthält `toScreenCells` und `paintTerrain` aus Teil 2 von `prompts/vorlage-gelaende.js`; Farben, Schwellen und Rauschwerte sind unverändert und per direktem Pixelvergleich mit der Vorlage bestätigt. `BoardRenderer.prepareTerrain` malt mit `paintTerrain(toScreenCells(terrain.cells), terrain.seed)` asynchron genau einmal je Partie auf eine eigene unsichtbare 1024 × 640-Canvas. Die App startet dies bei neuer, nächster und fortgesetzter Partie, zeigt zunächst die Farbflächen aus Auftrag 35 und rendert nach Fertigstellung neu. Wiederholte Aufrufe für dieselbe Terrain-Instanz und alle Einzelframes verwenden denselben Cache; eine neue Partie mit neuer Terrain-Instanz erhält eine neue Fläche. Veraltete asynchrone Ergebnisse werden über Terrain-Instanz und App-Version verworfen. Pixel werden nicht in den Spielstand geschrieben. Ohne `document`, `ImageData` oder nutzbaren 2D-Kontext bleibt der Farbflächen-Fallback aktiv. Die obere Zeile nennt die Kartenart, Truppendetails zeigen `Gelände` mit Name und Wirkung, Hover zeigt `Name: Kurzhint`, und die Hilfe erklärt alle vier Geländearten je Zeile. Der Schleier über verdeckten Gegnern zeichnet die öffentliche Karte in seinen Reihen erneut, ohne Einheiten aufzudecken.

## Einheiten und Fraktionen

- `src/units.js` definiert konkrete Einheiten mit `unitKey`, Fraktion, Klasse, Namen, Kurzname, Grundwerten, Fähigkeit und Beschreibung. Jeder `shortName` hat höchstens 12 Zeichen und ist innerhalb seiner Fraktion eindeutig. `getUnitDef` nutzt bei fehlendem `unitKey` weiterhin die Klassenwerte aus `UNIT_TYPES`.
- `getMaxHp` und `getUnitStats` lesen die Werte über `getUnitDef`; Stufen- und Klassenboni bleiben davon unberührt. `getEffectiveClass` liegt in `src/units.js` und wird aus `src/engine.js` weiter exportiert, damit `src/formations.js` ohne Kreisimport dieselbe wirksame Klasse verwendet.
- `src/factions.js` enthält Name, Adjektiv, Land, Palette, Feldherr, Zeit, Schauplatz, Intro, taktischen Hinweis, Schwierigkeit und die feste zwölfteilige `cadre`-Liste. Alte `army`- und `limits`-Daten existieren nicht mehr. `FACTION_ORDER` bestimmt die Anzeigereihenfolge der gegnerischen Fraktionen.
- `createCampaign` erstellt aus `romanCadre` beziehungsweise der gegnerischen `cadre`-Liste zwölf Rosterplätze, wendet die Optionen aus `src/veterans.js` auf diese Kaderplätze an und erstellt danach die acht aktiven Feldeinheiten. Unbekannte Fraktionen, Grade und ungültige römische Kader werden mit deutschen Fehlermeldungen abgelehnt.
- Jede Roster- und Feld-Einheit trägt `unitKey` und `type`. Aktive Einheiten erhalten zusätzlich eine Kopie der Fähigkeit aus ihrer Definition. Reserven besitzen keine aktive Fähigkeitskopie; ihre Detailansicht liest die Fähigkeit direkt aus der Unit-Definition.
- Ohne Veteranenoptionen erstellt eine neue Serie beide Kader erneut auf Stufe 1 ohne EP und Kills. Mit Veteranen gelten die festen Anfangsplätze und `startXp` aus dem Abschnitt „Veteranen und Serienübernahme“.

## Einheiten und Grundwerte

| Einheit | Leben | Schaden | Reichweite | Bewegung | Rolle |
| --- | ---: | ---: | ---: | ---: | --- |
| Leichte Infanterie | 6 | 2 | 1 | 1 | Plänkler vorne und an den Flanken |
| Schwere Infanterie | 10 | 3 | 1 | 1 | Frontlinie im Zentrum |
| Fernkämpfer | 5 | 2 | 3 | 1 | Fernkampf hinter der Front |
| Kavallerie | 8 | 3 | 1 | 2 | Mobile Reserve und Flanken |

Die Klassenwerte bleiben der Fallback ohne `unitKey`. Die folgende Tabelle enthält alle 36 konkreten Einheiten aus `src/units.js`; sie definiert keine zusätzliche Höchstzahl. Die Anzahl jeder Einheit steht ausschließlich in der jeweiligen zwölfteiligen Kaderliste.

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

Die Reihenfolge in diesen Listen ist verbindlich: Sie bestimmt Kader-IDs, die ersten zwei Plätze je Klasse, das deterministische Auffüllen auf acht und bei Gleichstand die Besetzungsreihenfolge in `fillOrder`. Rom darf seinen Kader vor dem Wurf von Partie 1 innerhalb von 1 bis 5 Plätzen je Klasse umbauen; für die Gegner gibt es keinen Einheitentausch und keine separaten Höchstzahlen.

### Fraktionen und Sonderregeln

- **Gallier:** Vercingetorix, Alesia, 52 v. Chr., Schwierigkeit 2; Palette P `#4f7d4a`, M `#c8ced0`, W `#d7a06b`, B `#69452d`. Der Hinweis lautet exakt `Die Adelsreiter überrennen Fußtruppen. Die Vierte Linie hält sie mit ihrem Speerwall auf.` Nervier sind feste Kaderplätze und können von Anfang an in der Reserve stehen. Lockere Ordnung und Kampfrausch folgen der zentralen Tabelle.
- **Germanen:** Ariovist, Elsass, 58 v. Chr., Schwierigkeit 1; Palette P `#8a6a44`, M `#b9b3a6`, W `#e0b088`, B `#4e3b2a`. Der Hinweis lautet exakt `Die Speerträger halten deine Reiter auf. Greif sie mit Infanterie oder von der Seite an.` Begleitläufer prüfen zu Rundenbeginn eine eigene Kavallerie auf den acht Nachbarfeldern; auch abgesessene Reiter zählen, und das Sprite bleibt mit `ZU FUSS` sichtbar.
- **Britannier:** Cassivellaunus, an der Themse, 54 v. Chr., Schwierigkeit 3; Palette P `#3f74a8`, M `#c3ccd2`, W `#e3bd98`, B `#6d4a2f`. `abilityName: 'Lockere Ordnung'` ersetzt nur den Anzeigenamen von `cover`. Streitwagen greifen mit Reichweite 2 an und behalten diese nach dem Absitzen. Vor dem Absitzen erhalten berittene Angreifer den Reiterbonus gegen sie, danach leichte Angreifer ihren Bonus gegen die effektive schwere Infanterie. Der Renderer wechselt nach dem ersten Angriff zu `briton_chariot_dismounted`.
- **Pompeianer:** Gnaeus Pompeius Magnus, Pharsalos, 48 v. Chr., Schwierigkeit 4; Palette P `#d8d0bd`, M `#9aa3a8`, W `#d7a06b`, B `#5f4630`. Nach einer Bewegung kommen Ansturm und Reiterbonus der Reiter gegen `rome_legionary` zusammen; `rome_fourth_line` hebt mit Speerwall beide sowie einen Reiterkeil auf.
- **Pontier:** Pharnakes II., Zela, 47 v. Chr., Schwierigkeit 5; Palette P `#7d3f86`, M `#d0b45c`, W `#c9956a`, B `#5a3b2a`. Ein Sichelwagen wird nach seinem ersten Angriff zerstört. Orthogonale Nachbarn des Hauptziels werden nur bei direktem Nachbarfeld getroffen; ein freies Feld dazwischen schützt. Sterben die letzten Gegner allein durch ihre eigenen Sichelräder, gewinnt Rom durch Vernichtung. Jeder Getroffene erhält einen eigenen Pfeil; nach der Angriffsanimation bleiben für 250 ms Trümmer in M und B auf dem Wagenfeld sichtbar.
- **Numider:** Juba I., Thapsus, 46 v. Chr., Schwierigkeit 4; Palette P `#cfa35a`, M `#b8b8ae`, W `#8a5a3a`, B `#6f6a66`. Ein Reiter weicht bei direktem Nachbargegner und freiem Hinterfeld aus und kann danach aus Abstand 2 angreifen. Elefanten gehen bei höchstens halben maximalen LP durch, nicht darüber; eigene Vernichtungen durch Durchgehen geben niemandem EP. Sie zählen als Kavallerie für Escort und den Reiterbonus. Durchgehende Elefanten zeigen PANIK und wackeln während ihres Angriffs deterministisch um höchstens 4 % einer Feldbreite.
- **Parther:** Orodes II., 44 v. Chr., Szenario „Was wäre wenn“, Schwierigkeit 5; Palette P `#2f8f86`, M `#d9c27a`, W `#c99a6c`, B `#6b4a35`. Sie besitzen keine leichte oder schwere Infanterie. `abilityName: 'Parthischer Schuss'` ersetzt nur den Anzeigenamen von `skirmish`: Bei einem Gegner auf Abstand 1 weicht der Reiter auf ein freies Hinter- oder Seitenfeld aus und kann anschließend mit seiner Grundreichweite 3 aus Abstand 2 oder 3 schießen. Kataphrakten erhalten nach einer Bewegung ihren Ansturm-Bonus; Speerwall hebt diesen und den Reiterbonus auf.

Reichweite und Zielabstand verwenden die Manhattan-Distanz. Nahkampf erreicht orthogonale Nachbarfelder, nicht diagonal benachbarte Felder. Jeder Typ besitzt eine eigene Silhouette und Akzentfarbe.

Auf dem Feld zeigt `drawUnit` den konkreten `shortName` statt einer Klassenabkürzung. Das dunkel halbtransparente Namensband liegt bei `y + size - 16`, ist 11 px hoch; der Name steht bei `y + size - 10.5`. Der Lebensbalken-Hintergrund liegt bei `x + 2`, `y + size - 5`, ist `size - 4` breit und 5 px hoch; die Füllung beginnt bei `x + 3`, `y + size - 4` und ist 3 px hoch. Die helle, fette Sans-serif-Schrift beginnt bei 64 px Zellgröße mit 10 px und wird in 0,5-px-Schritten bis mindestens 7 px verkleinert, bis der Name passt. Ein 7 px großes Quadrat mit dunklem Rand links oben zeigt die Klasse in `TYPE_ACCENTS`. Die Stufe steht erst ab Stufe 2 rechts oben; bei einem Veteranen erscheint sie mit goldenem Stern bereits ab Stufe 1. `ZU FUSS` und `PANIK` erscheinen zusätzlich zum Namen in einem 10 px hohen Streifen am oberen Rand. In den Truppendetails stehen Formationsübersicht beziehungsweise Schadensrechnung unmittelbar nach `unit-title` und vor `unit-stats`; der Zieltext der Schadensrechnung beginnt mit `gegen`.

Die Spielfeld-Canvas ist logisch 1024 × 640 px und intern 2048 × 1280 px groß, eine Zelle misst 64 px. `boardCellRect` enthält die einzige Vorwärtsumrechnung `x = (15 - row) × 64`, `y = col × 64`; `getCellFromEvent` kehrt sie mit `col = floor(y / 64)` und `row = 15 - floor(x / 64)` um. Einheiten, Pfeile, Markierungen, Schadenszahlen, EP-Texte, Trümmer und Animationen verwenden ausschließlich diese Umrechnung. Von unten nach oben bestehen Einheiten aus der Seitentönung `rgba(201, 79, 69, 0.20)` für Rom beziehungsweise `rgba(140, 180, 90, 0.18)` für den Gegner, einer 42 × 8 px großen Ellipse bei `y + 47` und dem 56 × 48 px großen Bild bei `x + 4`, `y + 1`. Rom blickt nach rechts, der Gegner wird waagerecht gespiegelt. Namensband und Lebensbalken verwenden die oben genannten neuen Positionen und Breiten; Klassenquadrat und Stufe bleiben oben.

## Schlachtordnungen

Die erste Skizzenreihe ist die vorderste. `S` = schwer, `L` = leicht, `F` = Fernkämpfer, `R` = Reiter, `.` = frei. Jede Ordnung hat genau acht besetzte Plätze, die über die acht Nachbarfelder zusammenhängend sind.

| Schlüssel | Name | Reihen |
| --- | --- | --- |
| `line` | Schlachtlinie | `RSSSSR` / `..FF..` |
| `double` | Zwei Treffen | `SSSS` / `RFFR` |
| `wedge` | Keil | `.SS.` / `RSSR` / `.FF.` |
| `oblique` | Schiefe Ordnung | `RSS...` / `.FFSS.` / `.....R` |
| `wing` | Starker Flügel | `SSSRR` / `FF.R.` |
| `screen` | Plänklerschirm | `.L.L.` / `RSSSR` / `..F..` |
| `pincer` | Zangen | `RRSSRR` / `..FF..` |
| `block` | Block | `SSS` / `LFL` / `RF.` |

### Plätze besetzen

`fillOrder(order, units, noise)` aus `src/orders-of-battle.js` geht die Plätze zeilenweise von links nach rechts durch. Für jeden Platz wählt es die noch freie Einheit mit dem kleinsten Wert aus Klassenrang plus `noise()`; bei Gleichstand zählt die Kaderreihenfolge. Die Wunschreihenfolgen mit Rängen 0 bis 3 sind:

| Symbol | Wunschreihenfolge |
| --- | --- |
| `S` | heavy, light, cavalry, archer |
| `L` | light, heavy, cavalry, archer |
| `F` | archer, light, heavy, cavalry |
| `R` | cavalry, light, heavy, archer |

Ohne Zufall stehen bei je zwei Einheiten pro Klasse in `line` die beiden Reiter außen vorn, innen zuerst die beiden Schweren und danach die beiden Leichten; hinten stehen die beiden Fernkämpfer. Die römischen Standardplätze sind damit `(13,2)` und `(13,7)` für die Reiter, `(13,3)`/`(13,4)` für die Schweren, `(13,5)`/`(13,6)` für die Leichten sowie `(14,4)`/`(14,5)` für die Fernkämpfer. Die gegnerische `line` verwendet dieselben Spalten in Reihe 2 beziehungsweise 1. Alle 165 Verteilungen von acht Einheiten auf vier Klassen bleiben ohne Klassengrenze auf acht eindeutigen, zusammenhängenden Feldern möglich.

### Lage und Spielerbedienung

Eine Aufstellung besteht aus Ordnung, Spiegelung, Verschiebung, vorderster Tiefe und Besetzung. Spiegelung kehrt jede Reihe um; die Besetzung wandert mit ihrem Platz. Die erste Spalte liegt zwischen 0 und `BOARD_COLS - Breite`, mittig wird mit `floor((BOARD_COLS - Breite) / 2)` abgerundet. Tiefe 2 ist die vorderste Reihe der Aufstellungszone, Tiefe 0 die Grundlinie. Die erste Ordnungsreihe steht auf der gewählten Tiefe, jede weitere eine Tiefe dahinter. Erlaubt ist jede Tiefe, bei der sämtliche Reihen in die Zone passen; bei Höhe `h` sind das `h - 1` bis 2. Für den Gegner gilt `row = Tiefe`, für Rom `row = 15 - Tiefe`.

Vor Partie 1 stehen die nach der Kaderregel ausgewählten ersten zwei je Klasse beziehungsweise die deterministisch aufgefüllten acht in `line`. Während der Aufstellung zeigt der Ordnungsbereich der `commandTable` acht native Buttons mit Namen und farbigen Punktskizzen. Die sichtbare Aufstellungsanweisung lautet `Zieh Einheiten aus der Reserve aufs Feld oder wähle eine Schlachtordnung.` Ein Klick stellt die aktuellen acht ohne Zufall mittig und so weit vorn wie möglich auf. Stehen weniger als acht auf dem Feld, bleiben sie erhalten und werden aus dem ganzen Kader auf acht ergänzt. Ein unmittelbarer zweiter Klick auf dieselbe Ordnung spiegelt ihre aktuelle Besetzung. Danach ist jede freie Einzelverschiebung weiter möglich. Die frühere Reset-Schaltfläche und ihre Standardformation sind entfallen; `line` ersetzt sie.

## Formationen

### Kampfformationen

- Ein Frontalangriff hat Abstand 1 und das Ziel genau auf dem Feld vor dem Angreifer aus Sicht seiner Seite, unabhängig von `facing`. Gedeckte Schützen prüfen ihre eigene Infanterie ebenfalls seitenausgerichtet direkt vor sich. `facing` entscheidet dagegen über Flanke und Rücken. Für Formationen zählt bei Reihe und Deckung die Klasse `type`; beim Reiterkeil zusätzlich die wirksame Klasse aus `getEffectiveClass`.
- `getBattleLine(unit, units, terrain)` enthält die Einheit selbst und sucht zuerst links, dann rechts. In der nächsten Spalte prüft sie ausgehend von der zuletzt gefundenen Einheit zuerst dieselbe Zeile, dann eine Zeile vorn und zuletzt eine Zeile hinten. Nur lebende eigene Einheiten mit `type === 'heavy'`, die nicht im Wald stehen, setzen die Reihe fort; die erste Spalte ohne Treffer beendet sie. Nachbarspalten dürfen deshalb um höchstens eine Zeile versetzt sein. Die Schadenwerte für Länge 1, 2 sowie 3 und mehr stehen ausschließlich in der zentralen Tabelle unter „Angriff und Schadensrechnung“.
- Angriffe aus Abstand 2 oder mehr auf dichte Reihen und der Großschild folgen derselben Tabelle. `largeShield` ist standardmäßig false und nur bei `rome_legionary`, `gaul_warrior`, `gaul_nervian`, `briton_noble`, `pompey_legionary` und `numidia_legionary` true; insbesondere bleiben `rome_fourth_line`, `german_spearman` und `pontus_phalanx` ohne Großschild.
- **Reiterkeil:** Eine Einheit mit `type === 'cavalry'`, die über `getEffectiveClass` noch beritten ist und eine eigene lebende berittene Kavallerie auf einem der acht Nachbarfelder hat, erfüllt mit `movedThisRound` die Bedingung aus der zentralen Tabelle. Speerwall beim Ziel hebt ihn auf.
- **Gedeckte Schützen:** Eine Einheit mit `type === 'archer'` und einer eigenen lebenden Einheit mit `type === 'light'` oder `type === 'heavy'` direkt vor sich erfüllt die Schutzbedingung aus der zentralen Tabelle.
- `explainFormationDamage(attacker, target, units)` liefert die Formationszeilen für `explainDamage`; `computeDamage` bildet daraus mit allen anderen Zeilen genau eine Summe mit Minimum 1. `createFormationSnapshot` berechnet die Formation jeder Einheit einmal je Angriffsphase; der Rundumschlag durchgehender Elefanten verwendet nur Grundschaden und Stufe.
- Schlachtreihen ab Länge 2 zeigen weiterhin ein goldenes Band mit 3 px Breite über die volle Zellhöhe: für Rom am rechten Zellrand, für den Gegner am linken. `drawBonusPlate` zeichnet `22 * scale × 12 * scale` große Plaketten mit dunklem Rand: gelbe Schwertplaketten für Schaden und blaue Schildplaketten für Schutz, jeweils mit Zahlen. Bei Rom beginnen sie bei `x + size - 27 * scale`, beim Gegner bei `x + 5 * scale`; die Startposition ist `y + 15 * scale`, der Abstand 14 * scale. Die Schlachtreihe zeigt Schwert und Schild mit +1/+2 beziehungsweise −1/−2, der Reiterkeil nur das Schwert mit +1 und gedeckte Schützen nur das Schild mit −1; eine Dreierreihe zeigt daher `+2` und `−2`. Nicht frontale Blicke erhalten eine helle Kerbe am Zellrand. Die Anzeige folgt Verschiebungen bereits während der Animation.
- Die Truppendetails enthalten eine Zeile `Formation` mit Reihenlänge, Bonus, Schutz und Großschild beziehungsweise `Keine`. Während der Aufstellung fasst derselbe Detailbereich jede Schlachtreihe in einer Zeile sowie jeden Reiterkeil und jede gedeckte Einheit zusammen. In Bonusphase und Kampf zeigt er stattdessen „So rechnet sich der Angriff“ mit Explanation, Summe und gegebenenfalls „außer Reichweite“.

Die KI wählt die Schlachtordnung durch Probekämpfe und anschließende Verbesserungsschritte aus; Details stehen unter „Computergegner“. Auf Leicht verschiebt sie nach dem Wurf nichts; Normal prüft acht und Schwer höchstens 32 deterministisch gesampelte nachbarschaftserhaltende Verschiebungen je Zug mit einer vollständigen Probekampf-Simulation.

## Initiative-Wurf und Bonusverschiebungen

Nach der Spieleraufstellung prüft `rollInitiative`, dass beide Seiten genau acht lebende Feldeinheiten haben; andernfalls wirft es `Stelle zuerst acht Einheiten auf.` Erst danach würfeln beide Seiten mit je einem sechsseitigen Würfel. Die Ergebnisse werden gemeinsam angezeigt. Hat Rom zuerst aufgestellt, erfolgt vor diesem Wurf noch die gesperrte gegnerische Antwortplanung und das Aufdecken der Formation.

Die `#initiativeBar` liegt in der schmalen Kopfzeile über Feld und `#commandTable`, ist in jeder Phase sichtbar und hat eine Höhe von mindestens 48 px. Dieselbe Kopfzeile enthält Partie, Spielstand, Phase und `#roundTrack` mit 20 Zellen; vergangene Runden sind gefüllt. Sie enthält das Wort „Initiative“, beide Würfel und `initiativeDescription()`. Vor dem Wurf zeigen beide Würfel „–“ und der Text lautet „Noch nicht gewürfelt.“. Nach dem Wurf erhält die Leiste einen goldenen Rand; während der Bonusphase zählt der Text die verbleibenden Verschiebungen herunter. Im Kampf und nach der Partie steht dort nur „Wurf x : y“. Auf schmalen Bildschirmen steht der Text in einer festen zweiten Zeile. Kein Würfelelement liegt über dem Feld; nur das Ergebnisfenster am Parteiende darf es verdecken.

- Der höhere Wurf gewinnt die Initiative.
- Mit dem Wurf ist die Achterauswahl für diese Partie fest; der zwölfteilige Kader bleibt persistent. `lastPlayerFormation` speichert zugleich die römischen Einheiten und Positionen vor allen Bonusverschiebungen und dient als Startformation der nächsten Partie.
- `formationHistory` speichert zu diesem Zeitpunkt für beide Seiten je eine Liste aus `unitId`, `row` und `col`. Pro Seite bleiben nur die letzten drei Formationen erhalten; Bonusverschiebungen gehören nicht dazu.
- Der Unterschied der Augenzahlen bestimmt die Zahl der Bonusverschiebungen. Bei 6 gegen 2 sind es beispielsweise 4.
- Jede bonusberechtigte Einheit darf genau einmal um ein orthogonales Feld verschoben werden. Dasselbe Sprite darf nicht mehrfach vom Bonus profitieren.
- Zielfelder müssen frei und innerhalb des Schlachtfelds liegen. Diagonale Züge sind nicht erlaubt.
- Der Spieler darf restliche Bonuszüge überspringen und sofort zur ersten Befehlspause übergehen. Bei genau einem verbleibenden eigenen Zug lauten Initiative und Anweisung singularisch `du darfst eine Einheit verschieben` beziehungsweise `Noch eine Verschiebung.`
- Bei einem Würfelgleichstand gibt es keine Bonusverschiebung.
- Die KI führt ihren Bonus automatisch aus und berücksichtigt die öffentliche Spielerformation. Mit `bonusSamples: 0` verschiebt sie nichts. Bei 8 oder 32 sammelt sie nach einem eigenen Wurfgewinn alle orthogonalen Verschiebungen noch nicht bewegter eigener Einheiten, nach denen weder die bewegte Einheit noch eine andere eigene Einheit allein steht. Bei Überzahl sampelt sie deterministisch mit `aiRngState` und bewertet die Stichprobe mit `simulateBattle`. Nur die beste strikt verbessernde Variante wird ausgeführt und die Prüfung für die verbleibenden Züge wiederholt; ohne Verbesserung bricht sie vorzeitig ab. Für den Spieler bleiben die manuellen Bonusregeln unverändert.

Mit dem Initiative-Wurf endet die Aufstellung. Nach den Bonusverschiebungen beginnt die erste Befehlspause.

## Befehlspausen und Karten

1. `PHASE_ROUNDS = 5`: Vor Runde 1 sowie nach Runde 5, 10 und 15 setzt `beginOrders` die Phase `orders`. Damit entstehen Pausen vor Runde 1, 6, 11 und 16. Zu Beginn jeder Pause enden die Wirkungen der letzten Pause; allein `halten` bleibt bestehen.
2. Jede Seite füllt ihre Hand auf `HAND_SIZE = 5` auf. Nicht gespielte Karten bleiben auf der Hand. Zu Beginn jeder Partie mischt jede Seite denselben vollen Stapel aus 26 Karten neu. Dafür dient ausschließlich der gespeicherte eigene LCG-Zustand `cardRngState`, nicht `rngState` oder `aiRngState`.
3. Beide Seiten dürfen höchstens `CARD_PLAYS = 3` Karten spielen, höchstens eine je Einheit, und dürfen auch keine spielen. Der Computer spielt höchstens das gradabhängige `cardPlays`-Limit, also zwei oder drei Karten. Ein Spielzug ist `{ cardId, unitId, direction }`; `direction` ist nur bei Schwenken gesetzt. Gespielte Spielerkarten bleiben bis zur Bestätigung in der Hand und in `state.orders.plays[side]`, sodass `undoCard` Hand, Einheiten und Spielzüge vollständig wiederherstellt.
4. `Weiter kämpfen` ruft `confirmOrders` auf, nachdem eine noch laufende Gegnerplanung abgeschlossen ist. Erst jetzt wirken die Karten beider Seiten, zuerst Roms, dann die des Gegners. Bestätigte Karten verlassen die Hand, die offenen Spielzüge werden geleert und die Phase wird `resolving`. `confirmOrders` protokolliert jeden tatsächlich gespielten Kartennamen mit Seite; `releaseHold` protokolliert ebenso die Freigabe. Danach laufen fünf Runden.
5. Karten sind der einzige Weg, eine Einheit zu lenken. Ohne Karte marschiert sie geradeaus. Einzige Ausnahme: `releaseHold` gibt eine haltende Einheit in jeder Pause kostenlos zum Weitermarschieren frei. Schwenken, Eilmarsch und Zurückfallen beenden Halten ebenfalls. Die Kartenprüfung sperrt nur `rampageActive === true`: Ein gesunder Elefant nimmt beispielsweise Eilmarsch an, ein durchgehender keine Befehle.

`state.cards[side]` enthält `{ deck, hand }` mit einzelnen Kartenobjekten `{ id, key }`; `state.orders` enthält `{ number, plays: { player: [], enemy: [] } }`. Jede aktive Einheit hat `order: null` oder `{ type, direction, steps }`. Zusätzliche dauerhafte oder von Nachbarn übertragene Wirkungen stehen in `unit.cardEffects`, damit beispielsweise Ansporn eine direkte Order nicht überschreibt. `src/cards.js` enthält ohne DOM `beginOrders`, `canPlay`, `playCard`, `undoCard`, `releaseHold` und `confirmOrders` sowie die Target- und Effektabfragen.

| Schlüssel | Name | Anzahl | Wirkung |
| --- | --- | ---: | --- |
| `schwenken` | Schwenken | 8 | Bis zu 3 Felder aus Sicht der Einheit nach links oder rechts, danach geradeaus. Am Feldrand nicht spielbar. |
| `halten` | Halten | 3 | Stehen bleiben, bis die Einheit weiterschickt wird. Frontale Angriffe aus Abstand 1 machen 1 Schaden weniger. |
| `eilmarsch` | Eilmarsch | 3 | Bis zur nächsten Pause +1 Bewegung nach der Berechnung des Marschtempos, auch beim Anmarsch. |
| `zurueckfallen` | Zurückfallen | 2 | Bis zu 2 Felder rückwärts ohne Umdrehen, auch aus dem Nahkampf. Danach wartet die Einheit bis zur nächsten Pause. |
| `sturmangriff` | Sturmangriff | 3 | +2 Schaden beim nächsten eigenen Angriff aus Abstand 1. Verfällt in der nächsten Pause. |
| `ansporn` | Ansporn | 3 | Die Einheit und alle eigenen Einheiten auf den vier Nachbarfeldern machen bis zur Pause +1 Schaden. Es zählt die Stellung beim Bestätigen. |
| `schilde_hoch` | Schilde hoch | 2 | Bis zur Pause 2 Schaden weniger aus Abstand 2 oder mehr und 1 Schaden weniger im Nahkampf. |
| `versorgen` | Versorgen | 2 | Heilt 3 LP bis höchstens zum Maximum. Nur für verwundete Einheiten ohne Gegner auf einem orthogonalen Nachbarfeld. |

### Karten und Bewegung

Die Reihenfolge aus dem Gerademarsch wird wie folgt ergänzt:

- Ganz am Anfang steht Zurückfallen: Solange Schritte übrig sind und das Feld dahinter frei ist, geht die Einheit zurück, sonst steht sie. Kein anderer Bewegungspunkt gilt. Nach dem letzten Schritt wartet sie; ihr Blick bleibt `vor`.
- Plänkeln gilt nicht für haltende Einheiten. Nach der Reichweitenprüfung bleiben haltende und wartende Einheiten stehen.
- Bei laufendem Schwenken prüft der Zugriff zuerst die Schwenkrichtung. Einheiten mit Reichweite über 1 prüfen danach nur diese Richtung.
- Vor dem normalen Marsch geht eine schwenkende Einheit in ihre Schwenkrichtung; jeder Schritt dorthin zählt. Ist das Feld blockiert, wartet sie. Am Feldrand endet der Schwenk und sie geht in diesem Teilschritt nach vorn.
- Eilmarsch addiert ein Feld erst nach der Berechnung des Marschtempos.

### Karten in Oberfläche und Speicherstand

Die Karten in `commandTable` haben keine feste Gesamtgröße mehr und zeigen Bild, Name und einen kurzen Text in einem dreizeiligen Raster (`78px auto minmax(3.6em, 1fr)`). Die Hand nutzt standardmäßig `repeat(3, minmax(0, 1fr))`. `assets/cards.png` ist 416 × 52 px groß; `assets/cards.json` ordnet jeder Karte einen 52 × 52 px großen Frame zu. Die Bilder erscheinen standardmäßig mit 78 × 78 px und `image-rendering: pixelated`, in kompakten Ansichten mit 52 × 52 px. Die acht Texte lauten exakt: Schwenken „3 Felder nach links oder rechts, dann geradeaus“; Halten „Bleibt stehen, 1 Schaden weniger von vorn“; Eilmarsch „1 Feld je Runde mehr“; Zurückfallen „2 Felder zurück, dann warten“; Sturmangriff „Nächster Nahkampf: 2 Schaden mehr“; Ansporn „Einheit und direkte Nachbarn: 1 Schaden mehr“; Schilde hoch „2 Schaden weniger aus der Ferne, 1 im Nahkampf“; Versorgen „Heilt 3 LP, wenn kein Gegner daneben steht“.

Ohne Kartenauswahl lautet die Anweisung `Zieh bis zu 3 Karten auf deine Einheiten, höchstens eine je Einheit. Ohne Karte marschieren sie geradeaus.` Bei Auswahl endet sie mit `Ein Klick auf eine gespielte Karte nimmt sie zurück.` Während `resolving` steht `Der Kampf läuft bis zur nächsten Befehlspause.` Eine Karte wird auf eine Einheit gezogen oder erst angeklickt und dann die Einheit. Erlaubte Einheiten leuchten ab dem Greifen. Bei Schwenken erscheinen goldene Nachbarflächen mit 6 px Randabstand und `#fff3cf`-Pfeile der Stärke 6; ist nur eine Richtung möglich, gilt sie sofort. Gespielte Bewegungen zeigen einen 5 px starken goldenen Pfeil über den geplanten Weg, andere Befehle ein kleines Kartenbild über der Einheit. Ein Klick auf eine gespielte Karte nimmt sie zurück. Haltende Einheiten zeigen weiterhin ein Schildsymbol und in den Truppendetails `Weitermarschieren`. Es stehen `Gespielt x von 3` und `Weiter kämpfen` bereit; die Rundenleiste markiert die Pausen. Vor der ersten Pause der ersten Serie erscheint einmal der wegklickbare Hinweis „Deine Truppen marschieren geradeaus. Mit Karten lenkst du sie. Zieh eine Karte auf eine Einheit.“ Die gegnerische Hand erscheint nirgends in der Oberfläche.

Speicherstand und Neuladen erhalten Stapel, Hände, offene Spielzüge, `cardRngState` und die Pausenmarke `aiOrdersPause`; die gleiche Pause wird fortgesetzt, ohne den Computer neu planen zu lassen oder zusätzlichen KI-Zufall zu verbrauchen. `simulateBattle` kämpft ohne weitere Befehlspausen und ohne neue Hände zu Ende, beendet laufende Wirkungen aber weiterhin vor Runde 6, 11 und 16.

### Computer-Befehle in der Pause

Beide Seiten verwenden denselben vollen 26-Karten-Stapel, dieselbe Handgröße 5 und dieselben Target-, Zug- und Wirkungsregeln. Der Computer erhält keine zusätzlichen Karten, Werte oder heimlichen Würfe. `planAiOrders(state)` und `planAiOrdersAsync(state)` durchlaufen denselben Generator und liefern bei gleichem Startwert exakt dasselbe Ergebnis. Ihre Planungskopie enthält nur Gegnerstapel, -hand und -spielzüge; Spielerhand und Spieler-Spielzüge werden durch leere Platzhalter ersetzt und nicht gelesen.

1. Ein Probekampf mit `simulateBattle` liefert den Grundwert aus Gegner- und Spieler-LP-Anteil sowie Siegsbonus.
2. Kostenlose Freigaben haltender eigener Einheiten werden vor Karten geprüft. Nur eine strikt bessere Bewertung wird übernommen.
3. Für jeden Kartenschlüssel wird die erste Karte der gegnerischen Hand verwendet. `canPlay` sammelt erlaubte eigene Einheiten ohne Befehl in dieser Pause und bei Schwenken beide Richtungen. Eine deterministische Stichprobe mit `aiRngState` ist auf `cardSamples` Kandidaten begrenzt.
4. Jeder Kandidat wird auf einer Kopie mit `playCard`, `confirmOrders` und `simulateBattle` bewertet. Nur strikt verbessernde Spielzüge werden in bester Reihenfolge übernommen, höchstens `cardPlays` pro Pause. Ohne Verbesserung endet die Suche vorzeitig.
5. Erst am Ende werden Freigaben und gegnerische Spielzüge auf den realen Zustand übertragen. `state.aiOrdersPause = state.orders.number` macht die Planung idempotent; `prepareBattle` setzt die Marke für eine neue Partie zurück.

| Grad | `cardSamples` | `cardPlays` |
| --- | ---: | ---: |
| Leicht | 2 | 2 |
| Normal | 3 | 3 |
| Schwer | 4 | 3 |

Die App startet `planAiOrdersAsync` bereits während der Spielerauswahl, ohne die Spielerauswahl zu sperren. Bei `Weiter kämpfen` vor deren Ende lautet der Hinweis exakt `Der gegnerische Feldherr überlegt.`; die Bestätigung wartet auf denselben Planungs-Promise. Partie-, Pausen- und Zustandsversion sowie `isCurrent` verwerfen veraltete Hintergrundplanungen. Nach `confirmOrders` sichert die App die gegnerischen Karten samt Schlüsseln vor dem Leeren der Spielzüge. Vorhandene Befehle erscheinen für 1000 ms mit `Die gegnerischen Befehle werden aufgedeckt.`: Schwenken und Zurückfallen als grüne Pfade `#a9c46c`, andere Karten als Kartenbild mit grünem 25 × 25 px großem Rahmen. Doppelte normale Gegner-Icons werden währenddessen unterdrückt; die Spieler-Darstellung bleibt unverändert. Bei `prefers-reduced-motion: reduce` entfällt die Reveal-Wartezeit, nicht jedoch der Kampfablauf.

## Automatischer Kampf

Nach jeder Bestätigung werden fünf Kampfrunden nacheinander sichtbar abgespielt, insgesamt höchstens 20. Zwischen den Befehlspausen kann der Spieler Bewegung, Zielauswahl und Kampf nicht beeinflussen. Jede Kampfrunde besteht aus Bewegung und anschließendem simultanem Angriff.

### Blickrichtung und Marschtempo

Jede aktive Einheit hat `facing: 'vor' | 'links' | 'zurueck' | 'rechts'`, immer aus Sicht ihrer eigenen Seite. Start ist `vor`. Nach einem tatsächlichen Schritt blickt die Einheit in die Schrittrichtung; nach einem eigenen Angriff aus Abstand 1 blickt sie zum Ziel. Diese Blickrichtung bestimmt Flanke und Rücken; frontale Schlachtreihenboni und gedeckte Schützen bleiben davon getrennt seitenausgerichtet.

| Richtung | Rom | Gegner |
| --- | --- | --- |
| `vor` | `row - 1` | `row + 1` |
| `links` | `col - 1` | `col + 1` |
| `zurueck` | `row + 1` | `row - 1` |
| `rechts` | `col + 1` | `col - 1` |

Zu Beginn der Bewegungsphase wird die Bewegung jeder Einheit für diese Runde festgelegt: Hat sie mehr als 1 effektive Bewegung und ist der nächste Gegner weiter als `CHARGE_DISTANCE = 4` Felder entfernt, hat sie nur 1 Bewegung. Abstand ist weiterhin Reihen plus Spalten. Das gilt auch für durch Begleitläufer erhöhte Bewegung und für Bogenreiter. Bei genau 4 Feldern bleibt die volle Bewegung erhalten. Eilmarsch addiert erst nach dieser Berechnung +1 Bewegung.

### Bewegung in Teilschritten

In Teilschritt n darf jede lebende Einheit ein Feld ziehen, deren für diese Runde festgelegte Bewegung mindestens n beträgt. Die Teilschritte werden so lange wiederholt, bis keine Einheit mehr ziehen will oder darf.

Pro Teilschritt gelten folgende Regeln:

1. Zu Beginn werden die tatsächlich belegten Felder aller lebenden Einheiten gemerkt. Für jede Seite existiert eine eigene Kopie dieser Belegung, im Folgenden `blockiert` genannt.
2. Die Einheiten planen von vorn nach hinten: Rom mit der kleinsten Reihe zuerst, der Gegner mit der größten Reihe zuerst. Innerhalb derselben Reihe bleibt die Reihenfolge aus `state.units` erhalten.
3. Jede Einheit, deren Bewegung für den Teilschritt reicht, entscheidet in dieser Reihenfolge:
   - **Zurückfallen:** Hat die Einheit noch Schritte dieses Befehls übrig, geht sie bei freiem Hinterfeld genau ein Feld zurück, ohne sich umzudrehen; kein anderer Punkt gilt. Ist das Feld blockiert oder am Rand, steht sie. Nach dem letzten Schritt wartet sie bis zur nächsten Pause.
   - **Plänkler:** Steht ein Gegner direkt daneben und hält die Einheit nicht, prüft sie `zurueck, links, rechts`. Erlaubt sind freie Felder mit danach mindestens Abstand 2 zum nächsten Gegner. Gewählt wird das Feld mit dem größten Abstand, bei Gleichstand das zuerst genannte. Ohne ein solches Feld bleibt sie stehen.
   - **Reichweite:** Ist ein Gegner in Reichweite, bleibt die Einheit stehen.
   - **Halten und Warten:** Haltende Einheiten und Einheiten nach abgeschlossenem Zurückfallen bleiben stehen.
   - **Reihe halten:** Hat eine schwere Einheit selbst keinen Gegner in Reichweite, aber ein anderes Mitglied ihrer Schlachtreihe, bleibt sie stehen. Ein Schritt direkt nach vorn ist nur erlaubt, wenn das Feld für ihre Seite nicht blockiert ist, danach ein Gegner in ihrer Reichweite ist und danach noch eine eigene lebende schwere Einheit in einer Nachbarspalte mit höchstens einer Zeile Versatz steht.
   - **Zugriff:** Käme nach genau einem Schritt ein Gegner in Reichweite, macht die Einheit diesen Schritt. Einheiten mit wirksamer Reichweite 1 prüfen `vor, links, rechts`, alle anderen nur `vor`. Bei laufendem Schwenken wird zuerst die Schwenkrichtung geprüft; Fernkämpfer mit Reichweite über 1 prüfen danach nur diese. Eine unverbrauchte Wurfsalve zählt dabei als Reichweite 2. Nur die in ungeraden Runden römische beziehungsweise in geraden Runden gegnerische Seite führt diesen Zugriff aus; die andere bleibt in diesem Teilschritt stehen.
   - **Schwenken:** Vor dem normalen Marsch geht eine schwenkende Einheit in ihre gewählte Richtung, jeder Schritt zählt. Ist das Zielfeld blockiert, wartet sie. Am Feldrand endet der Schwenk und sie geht in diesem Teilschritt nach vorn.
   - **Marsch:** Steht in irgendeiner Reihe weiter vorn noch ein lebender Gegner, geht die Einheit ein Feld vor. Für Rom bedeutet das einen Gegner mit kleinerer Reihe, für den Gegner einen mit größerer Reihe. Ist das Feld für ihre Seite blockiert, wartet sie.
   - **Durchbruch:** Steht kein Gegner mehr weiter vorn, geht die Einheit immer auf den nächsten Gegner zu. Bei gleichem Abstand zählt die Reihenfolge in `state.units`. Trennen sie mehr Reihen als Spalten, geht sie entlang der Reihen, bei mehr Spalten entlang der Spalten. Bei gleich vielen gilt `vor, links, zurueck, rechts`. Es zählen nur Richtungen, die näher heranführen. Ist das Feld blockiert, nimmt sie die andere Richtung, die näher heranführt.
4. Sobald eine Einheit einen Schritt plant, wird ihr bisheriges Feld in der Kopie ihrer eigenen Seite frei. Das geplante Zielfeld wird nicht als blockiert eingetragen. So darf die Einheit dahinter dasselbe frei werdende Feld einplanen.
5. Wollen mehrere Einheiten dasselbe Feld betreten, hat in ungeraden Runden Rom und in geraden Runden der Gegner den Vorrang, danach entscheidet die ID.
6. Will eine Einheit auf ein Feld, auf dem noch eine Einheit steht, die in diesem Teilschritt doch nicht zieht, wird auch ihr Zug verworfen. Diese Prüfung wird wiederholt, bis sich nichts mehr ändert. Dadurch entstehen keine doppelten Felder und keine Züge auf stehen gebliebene Einheiten.
7. Alle verbleibenden erlaubten Schritte werden gleichzeitig ausgeführt. Darf niemand ziehen, endet die Bewegungsphase.

Vor der normalen Schrittwahl sperrt ein bestehender Fluss-Rastzustand die Bewegung für die aktuelle Runde. Kavallerie im Wald erhält unabhängig von Eilmarsch nur einen Bewegungspunkt. Nach der simultanen Ausführung stoppt das Betreten von `~` die Einheit mit Rast bis einschließlich der nächsten Runde; das Betreten von `W` beendet bei Kavallerie die weitere Bewegung dieser Runde. Ein Hügel verändert über die gemeinsame effektive Reichweite auch Zugriff und Zielwahl.

Seitwärts gehen Einheiten also nur bei Plänkeln, Zugriff, Schwenken und Durchbruch. Für jede bewegte Einheit entsteht genau ein `move`-Event vom Startfeld der gesamten Bewegungsphase zu ihrem Endfeld.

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
| Sturmangriff | Angreifer mit dieser Karte, Abstand 1 | +2 |
| Ansporn | Angreifer selbst oder in der Bestätigungsstellung auf einem Nachbarfeld der angespornten Einheit | +1 |
| Schilde hoch | Ziel mit dieser Karte | −2 ab Abstand 2, sonst −1 |
| Steht fest | Frontaler Angriff aus Abstand 1 auf eine haltende Einheit | −1 |
| Hügel | Angreifer auf `H`, Ziel nicht auf `H` | +1 |
| Kampf im Wald | Angreifer wirksam leicht und auf `W` | +1 |
| Schutz des Waldes | Abstand ab 2 und Ziel auf `W` | −1 |
| Im Wasser | Angreifer auf `~` | −1 |
| Ziel im Wasser | Ziel auf `~` | +1 |

Speerwall beim Ziel hebt zusätzlich Reiter gegen Fußtruppen, Ansturm und Reiterkeil auf. Wald beim Angreifer oder Ziel unterdrückt diese drei Reiterboni ebenfalls. Die fünf Geländezeilen werden in derselben einzigen Explanation summiert; `baseOnly` kehrt vor ihnen zurück. Frontal ist bei Schlachtreihe und Deckung unabhängig von `facing` das Feld vor der Einheit aus Sicht ihrer Seite; `facing` entscheidet dagegen über Flanke und Rücken. `explainFormationDamage` liefert die Formationszeilen aus dem gemeinsamen Schnappschuss nach der Bewegung. Durchgehen verwendet mit `baseOnly` nur Grundschaden und Stufe.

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

Aktive Einheiten starten jede Partie mit `facing = 'vor'`, `hasAttacked = false`, `movedThisRound = false`, `escortActive = false`, `rampageActive = false`, `destroyedByScythe = false`, `order = null` und `cardEffects = []`. Nach dem ersten Angriff wird `hasAttacked` true. `movedThisRound` wird zu Beginn jeder Runde false und nach einem tatsächlichen Zug true. `getEffectiveRange` wird sowohl für Bewegung als auch für Zielwahl verwendet; `getEffectiveClass` und die effektive Bewegung bilden Absitzen und Begleitläufer ab.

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
- Die betroffenen Engine-Meldungen verwenden `shortName` und keine „wird“-Form mehr. Beispiele sind `Römer: Legionär auf I2.`, `Römer: Legionär aus der Reserve auf I2.`, `Römer: Legionär auf I2, Kreter in die Reserve.`, `Römer: Legionär auf I2. Noch übrig: 2.`, `Römer: Legionär vernichtet.` und `Pontier: Sichelwagen zerschellt im Sichelangriff.` Auch Reservenahme, Durchgehen, Absitzen, Stufenaufstieg und Verursachernennungen verwenden den Kurznamen.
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

Jede Stufe erhöht die maximalen Lebenspunkte um weitere 2. Der Schadensbonus folgt der Tabelle `LEVEL_DAMAGE_BONUS = [0, 0, 1, 1, 2]` und ist nicht kumulativ. Stufenaufstiege werden nach der Partie in das persistente Roster übernommen und sind ab der folgenden Partie wirksam. EP und Kills bleiben ebenfalls erhalten. Das gilt für alle zwölf Kaderplätze: Eine aussetzende Reserveeinheit behält ihre Erfahrung und kommt bei erneutem Aufstellen mit vollen LP zurück.

## Rückkehr zwischen den Partien

Vernichtete Einheiten werden nicht dauerhaft aus der Serie entfernt. Zu Beginn jeder neuen Partie:

- werden zunächst dieselben acht aktiven Kader-IDs pro Seite mit ihren persistenten IDs wieder erstellt,
- erhalten sie die Felder vom vorherigen Initiative-Wurf, nicht die Bonus- oder Bewegungsfelder des beendeten Kampfes,
- werden alle Lebenspunkte vollständig aufgefüllt,
- bleiben EP, Kills und Stufen an allen zwölf Kaderplätzen einschließlich der Reserve erhalten,
- können aktive Einheiten und Reserve vor dem nächsten Wurf über `deployUnit` und `benchUnit` erneut getauscht werden; der Kader selbst bleibt ab Partie 2 unverändert,
- setzt `deploysFirst` auf den Sieger der gerade beendeten Partie und lässt es nach einem Unentschieden unverändert,
- ist die Achterauswahl nach dem nächsten Initiative-Wurf wieder fest.

Eine aussetzende Einheit behält ihre EP, Stufe und Kills und kommt bei einem späteren `deployUnit` mit vollen LP zurück.

## Sieg und Serienwertung

Eine Partie endet durch die vollständige Vernichtung einer Armee. Vernichten sich beide Armeen gleichzeitig vollständig, endet sie unentschieden.

Danach und vor dem Rundenlimit wird die Flucht geprüft: Leben noch beide Seiten, hat eine höchstens 2 lebende Einheiten und die andere mindestens doppelt so viele, flieht die kleinere. Die größere gewinnt mit `winReason = 'rout'`; die Meldung lautet beispielsweise „Die Gallier fliehen.“ Fliehende Einheiten werden nicht als vernichtet gewertet und geben keine EP. Bei 2 gegen 3 läuft die Partie weiter.

Ist nach 20 Kampfrunden noch keine Armee vernichtet oder geflohen, gewinnt die höhere Summe verbleibender Lebenspunkte. Bei Gleichstand endet die Partie unentschieden.

Nach 10 Partien gewinnt die Seite mit mehr gewonnenen Partien. Bei Gleichstand entscheidet die Summe von `xp - startXp` aller zwölf Kadereinheiten einschließlich Reserve, also nur die in dieser Serie gesammelten EP. Bleibt auch diese gleich, endet die Serie unentschieden.

## Computergegner

Die KI plant vor jeder Partie eine zusammenhängende Schlachtordnung mit acht verschiedenen Einheiten aus ihrem Zwölferkader, die nach ihrer Planung sichtbar wird. Sie erhält keine besseren Werte oder heimlichen Würfe. Kader, Reserve, `unitKey`, EP, Stufen und Kills bleiben nachweislich unverändert; die acht aktiven IDs dürfen sich dagegen ändern. Es gibt keinen separaten Einheitentausch und keine Armeevarianten. Stellt der Gegner zuerst auf, verwendet sie keine noch nicht gezeigte aktuelle Spielerposition. Stellt Rom zuerst auf, kennt die Antwortplanung genau die eine echte aktuelle römische Formation.

### Probekämpfe und Bewertung

- `simulateBattle(state)` in `src/simulation.js` verwendet immer die aktuelle Karte und erzeugt mit `cloneBattleState` eine minimale Kampfkopie: Einheiten einschließlich kopierter Fähigkeit, Order und Karteneffekte sowie `round`, `phase`, `winner`, `winReason`, `enemyFaction` und `terrain`. Bericht, Historie, Roster, Kartenstapel und offene Spielzüge werden nicht kopiert. Die Kopie trägt `logEnabled: false` und `simulation: true`; `simulateClonedBattle` setzt außerdem `skipOrderPauses = true` und spielt mit `resolveCombatRound` bis zum Ende. `finishGame` setzt Winner und Phase weiterhin, kehrt bei `state.simulation` aber vor `recordBattle` und Serienmeldungen zurück. Es werden keine neuen Hände gezogen und keine weiteren Befehlspausen geöffnet; laufende Wirkungen enden dennoch vor Runde 6, 11 und 16, Halten bleibt bis zur Freigabe bestehen. Das Original bleibt unverändert; es gibt keine zweite Kampflogik. `cloneState` bleibt für Nicht-Kampf-Kopien bestehender Aufrufer erhalten.
- Zurückgegeben werden `winner`, `playerShare`, `enemyShare` und `rounds`. Ein Share ist die Summe der verbleibenden LP geteilt durch die Summe der maximalen LP aller aktiven Einheiten dieser Seite.
- Der Einzelwert aus Sicht des Computers lautet `enemyShare - playerShare`, zusätzlich +1 bei einem computergegnerischen Sieg und -1 bei einer Niederlage.
- `formationHistory` enthält pro Seite die letzten drei Formationen zum Initiative-Zeitpunkt einschließlich ihrer damaligen acht IDs. Bei Gegner zuerst spielt die KI eigene Kandidaten gegen alle bekannten Spielerformationen. In Partie 1 ohne Gedächtnis nimmt sie Roms aktuelle Achterauswahl in `line` an. Bei Rom zuerst und `enemyRevealed === false` besteht die Liste aus genau der aktuellen realen Spielerformation.
- Der Gesamtwert eines Kandidaten ist `0,7 × Durchschnitt + 0,3 × schlechtester Einzelwert` über alle bekannten Formationen und Würfelproben.

### Suche und Zufall

1. Der erste Kandidat ist die eigene Formation der letzten Partie, falls eine als Ordnung rekonstruiert werden kann und auf der aktuellen Karte keinen Flussplatz belegt; danach folgt die aktuelle Startformation. Ungültige Ordnungslagen und bekannte historische Formationen werden verworfen, ohne gültigen Kandidaten dient die nächste freie `line` als Fallback. Jeder der `randomTries` Zufallskandidaten zieht eine Ordnung nach Fraktionsgewicht, eine erlaubte Tiefe, eine Verschiebung und eine Spiegelung gleichverteilt. `fillOrder` besetzt die acht Plätze aus **allen zwölf** Gegnereinheiten mit `noise = Zufall von 0 bis 1,3`.
2. Die beste Formation wird `improveTries` mal mit genau einer Änderung versehen: 30 % um 1 oder 2 Spalten verschieben am Rand begrenzt, 10 % spiegeln, 10 % eine andere erlaubte Tiefe wählen, 25 % die Einheiten zweier Plätze tauschen und 25 % einem Platz eine zufällige Einheit aus der Reserve geben. Ist bei einer dreireihigen Ordnung keine andere Tiefe erlaubt, spiegelt der Tiefenschritt stattdessen. Diese Ausweichregel wurde ausdrücklich festgelegt, damit genau eine Änderung erhalten bleibt.
3. Eine Veränderung wird nur bei einem echt höheren Gesamtwert behalten. Auch auf Leicht besteht jeder Kandidat und das Ergebnis aus einer zusammenhängenden Ordnung. Alle Zufallsentscheidungen verwenden ausschließlich `state.aiRngState`; der echte Initiative-Wurf verwendet getrennt `state.rngState`.

| Fraktion | Zusätzliche Gewichte |
| --- | --- |
| Gallier | `wedge 2`, `line 2` |
| Germanen | `wedge 3` |
| Britannier | `pincer 3`, `screen 2` |
| Pompeianer | `wing 3`, `double 2` |
| Pontier | `line 3`, `block 2` |
| Numider | `pincer 3`, `screen 2` |
| Parther | `pincer 3`, `wing 2` |

Alle nicht genannten Ordnungen haben Gewicht 1. Die Grade unterscheiden nur die Rechentiefe, nicht die Kampfregeln oder den Kader:

| Grad | Anzeige | `randomTries` | `improveTries` | `diceTrials` | `bonusSamples` | `cardSamples` | `cardPlays` |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `easy` | Leicht | 6 | 0 | 1 | 0 | 2 | 2 |
| `normal` | Normal | 24 | 72 | 1 | 8 | 3 | 3 |
| `hard` | Schwer | 60 | 180 | 1 | 32 | 4 | 3 |

`DIFFICULTIES` in `src/data.js` hält diese Werte; `createCampaign` übernimmt den gewählten Grad für die gesamte Serie. `planAiDeployment` und `planAiDeploymentAsync` durchlaufen denselben Generator und liefern bei gleichem Startwert dasselbe Ergebnis. Die asynchrone Fassung unterbricht nach kurzen Rechenschritten mit `setTimeout(0)`. Die Oberfläche zeigt „<Feldherr> berät sich mit seinen Offizieren ...“ und misst die Dauer; die Zeit steht nur in der Statusmeldung, nicht im deterministischen Spielzustand.

### Bonusverschiebungen

Nach einem eigenen Initiative-Sieg sammelt die KI freie orthogonale Zielfelder aller noch nicht bewegten eigenen Einheiten. Eine Verschiebung ist nur zulässig, wenn danach die bewegte Einheit mindestens eine eigene Einheit auf einem der acht Nachbarfelder hat und auch keine andere eigene Einheit durch den Zug allein steht. Bei `bonusSamples: 0` unterbleibt jeder Zug; die frühere Heuristik ist entfallen. Bei 8 oder 32 wird eine überzählige Liste deterministisch mit `aiRngState` gesampelt. Jede Möglichkeit wird über eine Zustandskopie und `simulateBattle` bewertet; der Wert bleibt `enemyShare - playerShare` plus Siegsbonus. Nur die beste strikt verbessernde Variante wird ausgeführt, danach beginnt die Prüfung vom neuen Stand erneut. Ohne Verbesserung bricht die Bonusphase vorzeitig ab. Für den Spieler bleiben die manuellen Verschiebungsregeln unverändert. Während der automatischen Kampfsequenzen trifft die KI keine weiteren Entscheidungen; in den Befehlspausen plant sie ihre Karten nach dem oben beschriebenen Verfahren.

## Balance-Messung

`scripts/balance.mjs` ist ein reines Messwerkzeug und verändert keine Regeln oder Werte. `npm run balance` verwendet standardmäßig 40 Serien, `k = 3`, `normal` und `--player thumb`; `--series`, `--k`, `--level`, `--faction` und `--player` überschreiben diese Angaben. `--veterans 0|1|2` startet Rom mit `rome_gallic_rider` und bei 2 zusätzlich `rome_legionary` als Veteranen mit je 50 EP. `--enemy-veterans 0|1|2` übergibt die direkte Gegnerzahl nach den Veteranenregeln, unabhängig von Roms Anzahl. Beide Optionen sind standardmäßig 0 und erscheinen im Ausgabekopf. Das Skript importiert die echte Engine, Simulation und KI und spielt jede Partie einschließlich Gelände, Aufstellungsreihenfolge, Initiative, Bonuszügen, Befehlspausen, EP und Stufen wie das Browser-Spiel ab.

Der simulierte Spieler behält seinen Startkader und prüft pro Partie seine letzte Formation plus `k` Zufallskandidaten, also `k + 1` Kandidaten. Die Zufallskandidaten wählen acht Plätze aus allen zwölf Kadereinheiten, alle acht Ordnungen mit Gewicht 1 sowie gleichverteilt erlaubte Tiefe, Verschiebung und Spiegelung; sie bleiben zusammenhängend; unzulässige Flusslagen werden durch die vorhandene Formationskorrektur behandelt. Sechs Gedankenkämpfe pro Kandidat verwenden eigene W6 und zufällige legale Bonusverschiebungen. Ist die Gegneraufstellung sichtbar, wird gegen diese geprüft. Sonst dienen höchstens drei gültige letzte Einträge aus `formationHistory.enemy` als bekannte Vergleichsformationen; in Partie 1 ohne Historie wird ein zufälliger Kandidat aus dem gegnerischen Kader erzeugt. Aus Romer Sicht zählt `playerShare - enemyShare` plus 1 für einen Sieg und -1 für eine Niederlage; über die sechs Proben gilt `0,7 × Durchschnitt + 0,3 × schlechtester Wert`.

Im echten Bonuszug des simulierten Spielers werden je verbleibendem Zug vier verschiedene zufällige legale Verschiebungen mit `simulateBattle` geprüft. Jeder Zug erhält die Nachbarregel aus Auftrag 31. Nur die beste strikt verbessernde Variante wird über `moveAdjustedUnit` ausgeführt; ohne Verbesserung endet die Bonusphase vorzeitig. Der Computergegner verwendet dagegen `planAiDeployment`, `planAiAdjustment` und `planAiOrders` aus `src/ai.js` einschließlich der gewichteten Ordnungskandidaten und gradabhängigen `bonusSamples`, `cardSamples` und `cardPlays`.

### Simulierte Befehlsspieler

`thumb` spielt Karten nach Faustregeln ohne Probekampf. Es bewertet jede legale Verbindung aus Handkarte, Einheit und gegebenenfalls Schwenkrichtung, spielt den besten Zug und wiederholt das bis zu drei Mal. Nur Werte strikt über 0,5 werden gespielt; bei Gleichstand gewinnt die im Kader frühere Einheit. `d` ist der Abstand zum nächsten Gegner, die Lücke der kleinste Spaltenabstand zu einem weiter vorn stehenden Gegner:

| Karte | Bedingung | Punkte |
|---|---|---:|
| Schwenken | Lücke mindestens Reichweite und nach höchstens drei Feldern kleiner | 1,2 × Verkleinerung |
| Halten | Speerwall und ein Reiter in Abstand höchstens 5 | 1 |
| Eilmarsch | Reiter und ein Fernkämpfer in Abstand höchstens 9 | 1 |
| Zurückfallen | Fernkämpfer und d = 1 | 2 |
| Sturmangriff | Reichweite 1 und d höchstens 7 | 2, Reiter 3, ab d > 4 je Schritt −0,5 |
| Ansporn | d höchstens 8 | 1,1 × gestärkte Einheiten mit nächstem Gegner in Abstand höchstens 8 |
| Schilde hoch | d höchstens 7 | 1,5 + 0,05 × (8 − d), für Schwere +1 |
| Versorgen | legal und tatsächlich heilbar | 0,8 × geheilte LP |

`--player search` setzt ohne ausdrückliches `--k` auf `k = 6`. Für Karten erzeugt das Skript eine Kopie, dreht Einheiten und Gelände um 180° und vertauscht dort die Seiten. Das unveränderte `planAiOrders` plant auf dieser Kopie mit `cardSamples = 12` und `cardPlays = 3`; legale Spielzüge und Halten-Freigaben werden zurückübertragen. Der externe Balance-Zufall steuert die Kopie, ohne den ursprünglichen KI-Zufallszustand oder die Gegnerhand zu verändern.

Der eigene LCG startet bei `12648430`; ein fraktionsabhängiger Startwert macht Einzel- und Gesamtläufe reproduzierbar. Die Ausgabe enthält Seriensiegquote, mittlere Siege/Niederlagen, Partie-Siegquoten für 1–3 und 8–10, mittlere Endstufen über alle zwölf Kaderplätze sowie Richtwert und Abweichung der mittleren Rom-Siege. `TARGET_WINS` enthält die neuen Richtwerte für Leicht 0:0, Normal 0:0, Normal 2:2 und Schwer 0:1; andere Kombinationen und `search` zeigen `–`. Nur eine absolute Abweichung **strikt über 1,2** wird mit `*` markiert, ist aber kein Testkriterium und führt zu keiner automatischen Änderung.

Die Zusatztabelle gruppiert den finalen römischen Zwölferkader nach 1 bis 5 schweren Einheiten und rekonstruiert aus den echten Kampf-Events frontale Angriffe beider Seiten aus Schlachtreihen ab Länge 2. Die Detailauswertung enthält zusätzlich Auswahl und Siegquote jeder Schlachtordnung, Feldeinsätze und Beteiligung jeder römischen Einheit sowie ihrer Klassen, gespielte Karten relativ zu ihren Hand-Vorkommen, Rom-Siege je Geländeart, Runden und ersten Schaden, Enden durch Vernichtung/Flucht/Rundenlimit sowie Zeiten für Probekämpfe, Aufstellungen und Befehlspausen. `docs/BALANCE_REPORT.md` enthält die Messung mit fünf echten Läufen über 63 Serien und 630 Partien sowie den eigenen Abschnitt zur in Auftrag 38 vorgegebenen Nachmessung mit 14 Serien je Fraktion auf Normal 0:0 mit `thumb`: Gallier 4,57, Germanen 5,14, Britannier 4,36, Pompeianer 3,64, Pontier 3,07, Numider 4,29 und Parther 3,93 Siege ohne Markierung. Damit werden die zwölf früheren Markierungen der kleinen Stichprobe zugeordnet. Die dortigen älteren Änderungsvorschläge wurden nicht umgesetzt; auch Auftrag 38 änderte keine Balance-Werte.

## Präsentation und Technik

- 8-Bit-Pixel-Art mit lokalem Sprite-Sheet `assets/units.png` (448 × 240 Pixel, 8 Spalten und 5 Reihen) und 39 eindeutig zugeordneten 56 × 48-Bildern; Assets wurden in diesem Auftrag nicht verändert.
- `assets/cards.png` (416 × 52 Pixel) enthält acht Kartenframes zu je 52 × 52 Pixeln in der Reihenfolge aus `assets/cards.json`. `loadCardSheet()` lädt das Bild genau einmal; `drawCardImage` und `drawCardPreview` zeichnen die Frames ohne Glättung, in der Hand mit 78 × 78 Pixeln. Bei fehlendem Bild steht ein beschrifteter Fallback bereit.
- `src/sprites.js` enthält `SPRITE_WIDTH = 56`, `SPRITE_HEIGHT = 48` und `SPRITE_FRAMES` als feste Code-Tabelle exakt nach `assets/units.json`; `loadSpriteSheet()` lädt `./assets/units.png` genau einmal und löst bei fehlendem `Image` oder Ladefehler mit `false` auf.
- Die endgültige Gelände-Pixelgrafik liegt als gecachte Offscreen-Canvas vor und wird mit `imageSmoothingEnabled = false` gezeichnet. Bis zur asynchronen Fertigstellung oder ohne Zeichenfläche gelten weiter Wald `rgba(38, 66, 43, 0.58)`, Hügel `rgba(112, 131, 74, 0.48)`, Fluss `rgba(39, 85, 123, 0.68)` und Furt `rgba(95, 143, 156, 0.58)` auf einfarbigem Grund `#3d5a39`. Das alte Schachbrett und seine Farben `#263d35`/`#2d473b` sind entfernt. Die Ebenung ist Gelände, Raster `rgba(10, 20, 12, 0.22)` mit 1 px, Zonen, Markierungen, Einheiten, Befehlspfeile und Schadenszahlen. Die Zonen behalten 10 % Tönung und gestrichelte Ränder in `deployment`, `aiPlanning` und `adjustment`, entfallen aber in `orders`, `resolving` und `gameover`. Einheiten und ihre lesbaren Namen/LP-Balken liegen immer über den Bäumen.
- Intern doppelt aufgelöste Canvas bei logischen 1024 × 640 Pixeln und intern 2048 × 1280 Pixeln; dynamisch skalierte Bilder, konkrete Einheitennamen und die neuen breiten Lebensbalken, Klassenquadrat, Stufenanzeige ab Stufe 2 sowie separate Streifen für `ZU FUSS` und `PANIK`. Goldene Schlachtreihen-Bänder bleiben 3 px über die volle Zellhöhe an der jeweiligen Vorderkante; gelbe Schwert- und blaue Schildplaketten mit Zahlen zeigen Reihe, Reiterkeil und Deckung. Helle Blickkerben und ein goldener Veteranenstern neben der Stufe auch ab Stufe 1 bleiben erhalten.
- Die bisherigen 16×16-Text-Sprites aus den Zeichen `.`, `P`, `M`, `W`, `B` und `A` bleiben mit Fraktionspaletten und Klassen-Fallback erhalten, wenn das Bild fehlt oder nicht lädt.
- Dynamische Fraktionsnamen, Feldherr, Schauplatz und Zeit in der Oberfläche. Der Hilfetext erklärt Zwölferkader, Achterpflicht, Reserve, acht Schlachtordnungen mit Spiegelung per zweitem Klick, Kaderumbau vor Partie 1, letzten Kader als Vorschlag, verdeckte Gegnerauswahl, persistente EP auch in der Reserve, Ziehen und Ablegen mit 6-pixel-Schwelle, Live-Formationsvorschau und Abbruch über `Esc` sowie die Befehlspausen vor Runde 1/6/11/16, Handgröße 5, höchstens drei Karten, Rücknahme, Richtungswahl und `Weiter kämpfen`. Die Karten-KI nutzt denselben Stapel und dieselbe Hand; ihre Proben und Zuglimits je Grad sowie Hintergrundplanung und grünes Aufdecken werden ebenfalls erklärt.
- `index.html` und `styles.css` werden unverändert aus `prompts/vorlage-index.html` und `prompts/vorlage-styles.css` übernommen; ein Layouttest sichert die Byteidentität. HTML/CSS enthält Fraktionskarten mit Grad-Auswahl und Gegner-Veteranenzahl, reloadsichere Veteranenauswahl mit zwölf Karten und „Deine Veteranen“, Kopfzeile mit Initiative und 20 Rundenzellen, die variable Zweispaltenstruktur aus linker `command-column` und rechter `battle-panel` sowie `lower-panels` darunter. `#commandTable` hat keine feste Höhe und enthält Reservekarten, acht Ordnungsbuttons mit farbigen Punktskizzen oder die Kartenhand. Über dem Feld entfallen die beiden alten Überschriften, die Hinweiszeilen bleiben.
- „Armeen & Erfahrung“ zeigt pro Seite zwölf Kaderplätze in jeweils einer eigenen Zeile mit Bild, Name, Stufe, EP, Kills und LP. Aktive Einheiten werden nur sichtbar hervorgehoben, wenn ihre Auswahl aufgedeckt sein darf. Die Kaderzeile nutzt `48px minmax(0, 1fr) repeat(4, auto)` und `white-space: nowrap`; lange Namen werden mit Ellipse gekürzt. Unter 760 px werden EP und Kills ausgeblendet.
- Ab 1100 px steht die Befehls-/Detailspalte neben dem Feld; `unit-panel` scrollt bei Bedarf intern. Darunter liegen Kader, Serie, Bericht und Hilfe in `lower-panels`. Unter 1100 px wird alles gestapelt und das Feld zuerst gezeigt. Bei niedriger Fensterhöhe ab 1100 px Breite wechselt die Kartenhand auf zwei Spalten mit flachen Zeilen und 52 × 52 px Bildern; unter 760 px werden weitere kompakte Karten-, Reserve- und Kaderregeln aktiv.
- Canvas-Sprite-Vorschauen über dieselben `unitKey`-Bilder wie im Kampf für Startkarten, zwölfteilige Roster, Reservekarten, Kaderumbau und Truppendetails. Reserven-Details lesen ihre Fähigkeit aus der Definition, da sie keine aktive Fähigkeitskopie besitzen.
- Canvas-Schleier über den gegnerischen Aufstellungsreihen; verdeckte Gegner werden auch bei fehlenden Koordinaten nicht gezeichnet und über aktive Markierungen, Details, Feldklicks oder Speicherplatzhalter nicht identifiziert.
- `loadSpriteSheet()` und `loadCardSheet()` werden beim App-Start aufgerufen; danach werden Startbildschirm und vorhandenes Spielfeld neu gezeichnet. Interpolierte Bewegungen mit Wippen, Startmarker, Bewegungs- und Angriffspfeile mit Ausfallschritt sowie Schadens-, EP-, kurze Trümmer- und PANIK-Wackel-Anzeigen bleiben erhalten. Kartenfeedback ergänzt Zielleuchten, 5 px starke geplante goldene Wege, Kartenicons, golden markierte Schwenk-Nachbarfelder mit `#fff3cf`-Richtungspfeilen der Stärke 6 und das weiterhin separate Halten-Schild. Bestätigte Gegner-Befehle werden für 1000 ms grün aufgedeckt; bei Reduced Motion entfällt die Wartezeit.
- Fehlersicherer lokaler Spielstand in `src/storage.js` mit `rulesVersion = 6`, aktueller Gelände-Karte und `mapRngState`, letztem römischen Kader, Reserve, sieben oder weniger Feldeinheiten während der Aufstellung, Kartenstapeln, Händen, offenen Spielzügen, `cardRngState` und `aiOrdersPause` in der Pause, neutralen verdeckten Gegnerplatzhaltern und Migration alter offener 8er-Veteranenwahlen; die Kampf-Engine bleibt frei von DOM- und Speicherzugriffen.
- Vanilla JavaScript ES Modules ohne Build-Schritt und ohne externe Abhängigkeiten; deterministische Engine und KI mit separat setzbarem Seed; `Math.random` und `Date` werden in Engine, KI und Balance-Skript nicht für Spielzufall verwendet.
- Getrennte Module für Daten, Gelände, acht Schlachtordnungen, Engine, Karten, Probekampf-Simulation, KI, DOM-freie Veteranen-, Karten- und Drag-Logik, Darstellung und Browser-Steuerung. `src/terrain.js`, `src/terrain-art.js`, `src/orders-of-battle.js`, `src/drag.js` und `src/cards.js` sind in das Check-Skript aufgenommen; dieses prüft weiterhin alle Produktivmodule.
- Separate, gespeicherte Zufallszustände `rngState`, `aiRngState`, `cardRngState` und `mapRngState` für echte Würfe, KI-Suche, Kartenmischen beziehungsweise Kartengenerierung; automatisierte Tests mit dem integrierten Node.js Test Runner.

### Gemessene Rechenzeiten

Die isolierte Node-Messung in dieser Sandbox ergab für 1000 vergleichbare Ausgangs-Probekämpfe im Mittel **0,501 ms** gegenüber **0,852 ms** vor der minimalen Kampfkopie; 500 variierte Mittelkampf-Zustände maßen **0,368 ms**. Drei Aufstellungspläne maßen auf Normal **192,825 / 113,400 / 106,563 ms** (Mittel **137,596 ms**) und auf Schwer **260,604 / 238,752 / 263,972 ms** (Mittel **254,443 ms**). Zehn synchrone Befehlsplanungen maßen auf Normal im Mittel **3,335 ms** (Maximum **5,022 ms**) und auf Schwer **3,576 ms** (Maximum **4,426 ms**); drei asynchrone Pläne maßen im Mittel **6,042 ms** beziehungsweise **8,688 ms**. Alle Vorgaben sind damit erfüllt: Probekampf höchstens 3 ms im Mittel, Aufstellung Normal höchstens 1,5 s und Schwer höchstens 5 s, Befehlspause höchstens 1 s. Die vorhandenen Belegungstabellen und gemeinsamen Schnappschüsse bleiben bestehen; Bewegung und Angriff wurden nicht regeländernd optimiert.

## Bewusst spätere Erweiterungen

- Weitere Grafikdetails und überarbeitete Einheitenmodelle
- Zusätzliche Befehlskarten oder weitere Kampffähigkeiten
- Weitere Einheitentypen und Fraktionen
