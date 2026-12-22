# Auftrag: Computergegner Teil 2 (Reihenfolge und Schwierigkeit)

Voraussetzung: Computergegner Teil 1 ist umgesetzt.

## Warum
Bisher sieht der Spieler die gegnerische Aufstellung immer, bevor er selbst aufstellt. Dieser Vorteil ist so groß, dass auch ein klug rechnender Gegner verliert. Deshalb wechselt künftig, wer zuerst aufstellen muss.

## Regel: Der Sieger stellt zuerst auf
- In Partie 1 stellt der Gegner zuerst auf, sichtbar wie heute.
- Ab Partie 2 stellt zuerst auf, wer die letzte Partie gewonnen hat. Der Verlierer sieht diese Aufstellung und antwortet darauf.
- Nach einem Unentschieden bleibt die Reihenfolge wie in der Partie davor.
Speichere das in state.deploysFirst mit den Werten 'enemy' oder 'player'.

## Ablauf, wenn Rom zuerst aufstellt
1. Das Feld zeigt nur Rom. Über den gegnerischen Reihen liegt ein Schleier mit dem Text "Vercingetorix wartet deine Aufstellung ab" und dem Namen des Feldherrn.
2. Das gegnerische Roster zeigt die Armee der letzten Partie mit Stufen, aber keine Felder.
3. Der Spieler tauscht, stellt auf und klickt "Aufstellung beenden".
4. Jetzt plant der Computer. Er kennt die echte Aufstellung und bewertet nur gegen sie, nicht gegen das Gedächtnis. Danach darf der Spieler nichts mehr ändern.
5. Der Schleier hebt sich, ein Truppentausch wird gemeldet, dann folgt der Initiative-Wurf wie gewohnt.
Vor dem Aufdecken dürfen weder Spielfeld noch Tooltips, Roster, Kampfbericht oder Speicherstand die gegnerischen Felder verraten.

Stellt der Gegner zuerst auf, bleibt alles wie heute. Über dem Feld steht immer, wer warum zuerst aufstellt, zum Beispiel "Du hast gewonnen und stellst zuerst auf".

## Bonusverschiebungen
Bei settings.exactBonus prüft der Computer nach einem gewonnenen Initiative-Wurf jede erlaubte Verschiebung mit simulateBattle. Er führt die beste aus, wenn sie das Ergebnis gegenüber dem aktuellen Stand verbessert, und wiederholt das für jeden verbleibenden Bonuszug. Sonst gilt die bisherige Heuristik in planAiAdjustment.

## Schwierigkeitsgrade
Der Spieler wählt den Grad beim Herausfordern einer Fraktion. Er gilt für die ganze Serie und wird mit dem Endstand gespeichert. Vorgabe ist Normal. Alle Grade spielen nach denselben Regeln, sie denken nur unterschiedlich gründlich.

| Grad | Anzeige | randomTries | improveTries | diceTrials | swap | exactBonus |
| easy | Leicht | 8 | 12 | 1 | nein | nein |
| normal | Normal | 15 | 45 | 1 | ja | nein |
| hard | Schwer | 60 | 180 | 2 | ja | ja |

Der Startbildschirm zeigt je Fraktion den höchsten Grad, auf dem sie besiegt wurde.

## Tests
1. deploysFirst ist in Partie 1 'enemy', nach einem römischen Sieg 'player', nach einer Niederlage 'enemy' und nach einem Unentschieden unverändert.
2. Stellt Rom zuerst auf, enthält weder die Zeichenausgabe des Renderers noch der Speicherstand gegnerische Felder, bevor aufgedeckt wird.
3. Nach "Aufstellung beenden" wirft jede weitere Änderung der römischen Aufstellung einen Fehler.
4. Mit exactBonus ist das Ergebnis von simulateBattle nach den Bonuszügen nie schlechter für den Computer als davor.
5. Der Grad bleibt über Speichern und Laden erhalten.
6. Eine vollständige Serie läuft auf allen drei Graden fehlerfrei durch.
