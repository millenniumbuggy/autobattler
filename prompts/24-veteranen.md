# Auftrag 24: Veteranen

Voraussetzung: Die Aufträge 21 bis 23 sind umgesetzt. Betroffen sind src/data.js, src/engine.js, src/storage.js, src/app.js, src/renderer.js, index.html, styles.css, Tests und Dokumentation.

## Warum
Nach einer gewonnenen Serie nimmst du erfahrene Einheiten in die nächste Serie mit, zum Beispiel von den Galliern zu den Germanen. Damit das Spiel nicht immer leichter wird, bringen spätere Gegner eigene Veteranen mit.

## Regeln
1. Gewinnst du eine Serie, wählst du aus den acht Einheiten dieser Armee deine Veteranen. Die Zahl der Plätze hängt von den insgesamt besiegten Fraktionen ab, die gerade besiegte zählt mit: bei 1 oder 2 besiegten Fraktionen ein Platz, ab 3 zwei Plätze.
2. Ein Veteran nimmt höchstens VETERAN_XP_CAP = 50 EP mit. Das ist Stufe 3. Hat er weniger, behält er seinen Wert.
3. Die neue Wahl ersetzt die alte vollständig. Wer schon Veteran war, steht als Teil der Armee wieder zur Wahl. Wer nicht gewählt wird, verlässt die Truppe.
4. Niederlage, Unentschieden und Aufgeben ändern deine Veteranen nicht. Sie gehen mit ihrem alten Stand in die nächste Serie.
5. Zu Beginn einer Serie besetzt jeder Veteran den ersten freien Platz seiner Klasse mit seiner Einheit und seinen EP. Alle anderen Plätze beginnen mit 0 EP.
6. Ein Veteran behält seine Einheit die ganze Serie. Sein Platz lässt sich nicht tauschen.
7. Veteranen des Gegners: Maßgeblich ist die Zahl der besiegten Fraktionen vor Beginn der Serie, ohne die aktuelle Fraktion.

| Besiegt | Veteranen des Gegners |
| 0 bis 2 | 0 |
| 3 bis 4 | 1 |
| 5 und mehr | 2 |

   Auf Leicht und Normal hat der Gegner nie mehr Veteranen als du in dieser Serie. Auf Schwer hat er immer einen mehr als in der Tabelle, höchstens zwei, auch wenn du weniger hast. Jeder hat 50 EP. Der erste ist die erste Einheit mit type cavalry in seiner Startarmee. Der zweite ist die erste mit type heavy, gibt es keine, die erste mit type archer. Der Computer darf auch seine Veteranen nicht tauschen.
8. Bei Gleichstand nach Siegen entscheiden wie bisher die EP. Es zählen nur die in dieser Serie gesammelten EP. Speichere dafür je Rosterplatz startXp. getRosterXp zieht es ab. Die Stufe richtet sich weiter nach allen EP.

## Namen
Wird eine Einheit zum ersten Mal Veteran, bekommt sie einen Namen aus der Liste ihrer Klasse, der Reihe nach. Ist die Liste durch, beginnt sie von vorn. Aktive Veteranen tragen nie denselben Namen. Lege die Listen in src/data.js an.
- heavy: Titus Pullo, Lucius Vorenus, Publius Sextius Baculus, Cassius Scaeva, Gaius Crastinus
- light: Lucius Fabius, Marcus Petronius, Quintus Lucanius, Titus Balventius
- cavalry: Gaius Volusenus, Quintus Atius Varus, Lucius Aemilius, Piso der Aquitanier
- archer: Kydon, Nikandros, Aristion, Dexion
Die ersten drei Listen nennen Männer aus Caesars Berichten, die vierte ist erfunden. Die Einheiten müssen historisch nicht zu ihnen passen.

## Daten
- progress.veterans: höchstens zwei Einträge { unitKey, name, xp, kills, series }. kills und series zählen über alle Serien.
- progress.veteranNameCount: Zahl der vergebenen Namen je Klasse.
- progress.pendingVeteranChoice: null oder { factionKey, slots, candidates }. candidates enthält die acht Einheiten mit unitKey, xp, level, kills und, falls vorhanden, dem Namen.
- createCampaign bekommt die Optionen veterans (Standard leere Liste) und enemyVeterans (Standard 0). Ohne diese Optionen verhält sich alles wie bisher.
- Rosterplätze und aktive Einheiten von Veteranen tragen veteran: { name }. Beim Gegner ist name null.
- normalizeProgress ergänzt fehlende Felder. Alte Speicherstände laden ohne Verlust, STORAGE_VERSION bleibt 1. Ungültige Einträge werden einzeln verworfen.
- Lege die reine Logik (Plätze, Zahl gegnerischer Veteranen, Kandidaten, Übernahme) in src/veterans.js ohne DOM an.

## Ablauf in der Oberfläche
1. Nach einer gewonnenen Serie steht im Ergebnisfenster: "Wähle, wer dich in die nächste Serie begleitet." Der Hauptknopf heißt "Veteranen wählen" und führt zum Startbildschirm.
2. Der Startbildschirm zeigt oben den Bereich "Veteranen wählen", solange pendingVeteranChoice gesetzt ist: acht Karten mit Bild, Name, Stufe, EP und Kills, sortiert nach EP. Eine Zeile nennt, mit wie vielen EP die Einheit mitgeht. Vorausgewählt sind die Einheiten mit den meisten EP. Darunter steht "1 von 1 gewählt" und der Knopf "Übernehmen".
3. Du darfst auch weniger Einheiten mitnehmen oder keine.
4. Solange die Wahl offen ist, sind "Herausfordern" und "Revanche" gesperrt und nennen den Grund. Die Wahl übersteht das Neuladen der Seite.
5. Danach zeigt der Startbildschirm "Deine Veteranen" mit Bild, Name, Einheit, Stufe, Serien und Kills. Jede Fraktionskarte nennt für den gewählten Grad, wie viele Veteranen der Gegner mitbringt.
6. Auf dem Feld und in Armeen & Erfahrung tragen Veteranen einen goldenen Stern neben der Stufe. Truppendetails nennen den Namen, beim Gegner "Veteran".
7. "Fortschritt löschen" entfernt auch die Veteranen. Der Rückfragetext sagt das.

## Tests
1. Plätze nach Zahl besiegter Fraktionen: 1 → 1, 2 → 1, 3 → 2, 7 → 2. Gegnerische Veteranen auf Normal: 0, 2 → 0; 3, 4 → 1; 5, 6 → 2, nie mehr als eigene. Auf Schwer: 0 → 1, 3 → 2, 6 → 2, auch ohne eigene Veteranen.
2. Eine Einheit mit 90 EP geht mit 50 EP und Stufe 3 mit, eine mit 20 EP mit 20 EP.
3. Neue Serie mit einem Legionär mit 50 EP: Er steht auf player-heavy-1, hat Stufe 3 und 14 LP. getRosterXp ist zu Beginn 0.
4. Gegen die Parther mit zwei gegnerischen Veteranen sind es ein Kataphrakt (13 LP) und ein Bogenreiter (7 LP), gegen die Numider ein Elefant und ein Legionär.
5. Tausch eines Veteranen wird abgelehnt, auch beim Computer. Die Suche der KI schlägt ihn nie vor.
6. Niederlage und Aufgeben lassen progress.veterans unverändert.
7. Ein alter Speicherstand ohne die neuen Felder lädt mit leerer Veteranenliste.
8. App-Test: Serie gewinnen, Veteran wählen, neue Serie gegen eine andere Fraktion starten. Name, EP und Stern sind da.
9. Neuladen während der offenen Wahl zeigt die Wahl wieder.

## Fertig, wenn
- die Tests bestehen,
- README.md, docs/GAME_DESIGN.md und der Hilfetext das System erklären,
- src/veterans.js im Skript "check" steht.
