# Auftrag 28: Geradeaus marschieren

Voraussetzung: Auftrag 27. Betroffen sind src/data.js, src/engine.js, src/formations.js, Tests und Dokumentation. Dieser Auftrag ersetzt die Bewegungsregeln aus den Aufträgen 01, 18 und 21 vollständig. Die Wegsuche findMovementStep entfällt.

## Warum
Einheiten laufen heute seitwärts über das Feld und suchen sich selbst Ziele. Künftig marschiert jede Einheit geradeaus. Sie weicht nur ab, wenn ein Gegner direkt daneben steht, wenn du es ihr befiehlst oder wenn sie die gegnerische Linie durchbrochen hat.

## Richtungen und Blick
Jede Einheit hat facing: vor, links, zurueck oder rechts, immer aus Sicht ihrer eigenen Seite. Start ist vor.
| Richtung | Rom | Gegner |
| vor | row - 1 | row + 1 |
| links | col - 1 | col + 1 |
| zurueck | row + 1 | row - 1 |
| rechts | col + 1 | col - 1 |
- Nach einem Schritt blickt die Einheit in die Schrittrichtung.
- Nach einem eigenen Angriff aus Abstand 1 blickt sie zum Ziel.

## Marschtempo
Die Armee bleibt beim Anmarsch zusammen. Lege CHARGE_DISTANCE = 4 in src/data.js an.
Zu Beginn der Bewegungsphase: Hat eine Einheit mehr als 1 Bewegung und ist der nächste Gegner weiter als 4 Felder entfernt, hat sie in dieser Runde nur 1 Bewegung. Das gilt auch für Begleitläufer und Bogenreiter. Abstand ist wie immer Reihen plus Spalten.

## Ablauf eines Teilschritts
Planung von vorn nach hinten, blockierte Felder je Seite, frei werdende Felder, Konflikte und Kettenprüfung bleiben wie in Auftrag 18, Regel 2. Vorrang hat in ungeraden Runden Rom, in geraden der Gegner. Die Entscheidung je Einheit ist neu. Es gilt der erste Punkt, der zutrifft:
1. Plänkler neben einem Gegner: Prüfe zurueck, links, rechts. Erlaubt sind freie Felder, deren Abstand zum nächsten Gegner danach mindestens 2 ist. Nimm das mit dem größten Abstand, bei Gleichstand das zuerst genannte. Gibt es keines, bleibt die Einheit stehen.
2. Ein Gegner ist in Reichweite: Sie bleibt stehen.
3. Reihe halten: Ist sie schwer und hat eine andere Einheit ihrer Schlachtreihe einen Gegner in Reichweite, gilt die Regel aus Auftrag 21. Sie geht nur ein Feld vor, wenn danach ein Gegner in Reichweite ist und eine schwere Einheit in der Nachbarspalte höchstens eine Zeile versetzt steht. Sonst bleibt sie stehen.
4. Zugriff: Käme nach genau einem Schritt ein Gegner in Reichweite, macht sie diesen Schritt. Einheiten mit wirksamer Reichweite 1 prüfen vor, links, rechts in dieser Reihenfolge, alle anderen nur vor. Eine unverbrauchte Wurfsalve zählt dabei als Reichweite 2. Nur die Seite mit Vorrang führt den Schritt aus. Die andere bleibt in diesem Teilschritt stehen und erwartet den Gegner. Ohne diese Regel tanzen zwei schräg stehende Einheiten endlos aneinander vorbei.
5. Marsch: Steht in irgendeiner Reihe weiter vorn noch ein lebender Gegner, geht sie ein Feld vor. Ist das Feld für ihre Seite blockiert, wartet sie.
6. Durchbruch: Steht kein Gegner mehr weiter vorn, geht die Einheit immer auf den nächsten Gegner zu. Bei Gleichstand zählt die Reihenfolge in state.units. Trennen sie mehr Reihen als Spalten, geht sie entlang der Reihen, bei mehr Spalten entlang der Spalten. Bei gleich vielen gilt die Reihenfolge vor, links, zurueck, rechts. Es zählen nur Richtungen, die näher heranführen. Ist das Feld blockiert, nimmt sie die andere Richtung, die näher heranführt. Beispiele für Rom auf (4,2): Gegner auf (9,2) ergibt (5,2). Gegner auf (6,7) ergibt (4,3). Gegner auf (8,6) ergibt (5,2).
Seitwärts gehen Einheiten also nur bei 1, 4 und 6.

## Flucht
Prüfe am Ende jeder Runde: Leben noch beide Seiten, hat eine höchstens 2 lebende Einheiten und die andere mindestens doppelt so viele, dann flieht die kleinere. Die Partie endet mit winReason rout, die größere gewinnt. Text: "Die Gallier fliehen." Für geflohene Einheiten gibt es keine EP. Die Flucht wird nach der Vernichtung und vor dem Rundenlimit geprüft.

## Tests
Stelle zusätzlich auf jeder Seite drei Speerwerfer weit entfernt auf, damit niemand flieht: Rom (15,0), (15,1), (14,0), Gegner (0,9), (0,8), (1,9). Angaben sind (Reihe, Spalte), Start in Runde 1.
1. rome_legionary (13,4), gaul_warrior (2,4): Nach vier Runden (9,4) und (6,4). Nach Runde 5 (8,4) und (7,4).
2. rome_cretan_archer (14,4), rome_legionary (13,4), gaul_warrior (2,8): Nach drei Runden (11,4), (10,4), (5,8).
3. rome_gallic_rider (13,5) neben rome_legionary (13,4), gaul_archer (2,5): Nach drei Runden stehen beide in Reihe 10.
4. rome_gallic_rider (9,5), gaul_warrior (5,5): Nach einer Runde (7,5) und (6,5). Der Reiter zieht 2 Felder.
5. rome_fourth_line (8,3), gaul_warrior (6,6): Nach drei Runden (5,3) und (9,6). Sie marschieren aneinander vorbei.
6. rome_fourth_line (8,3), gaul_warrior (7,4): In Runde 1 zieht nur Rom, danach (7,3) und (7,4). Mit state.round = 2 zieht nur der Gegner, danach (8,3) und (8,4).
7. rome_fourth_line (8,3), (8,4), (8,5), gaul_nervian (7,3): Nach einer Runde (8,3), (7,4), (8,5).
8. rome_fourth_line (4,2), gaul_archer (9,2). Hier andere Zusatzeinheiten: Rom (2,8), (2,9), (1,9), Gegner (13,8), (13,9), (12,9). Nach einer Runde steht Rom auf (5,2), der Bogenschütze auf (8,2), weil beide sich umdrehen.
9. Rom hat 2 Einheiten, der Gegner 4, alle weit entfernt: Nach der Runde gewinnt der Gegner durch Flucht. Bei 2 gegen 3 läuft die Partie weiter.
10. Zehn vollständige simulierte Serien: Bis zum ersten Schaden einer Partie ändert keine Einheit ihre Spalte, außer bei Zugriff. Nie stehen zwei Einheiten auf einem Feld.

## Fertig, wenn
- die Tests bestehen und findMovementStep nicht mehr vorkommt,
- README.md, docs/GAME_DESIGN.md und der Hilfetext den Marsch, das Tempo und die Flucht erklären.
