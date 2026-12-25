# Auftrag 23: Computergegner nutzt Formationen

Voraussetzung: Die Aufträge 21 und 22 sind umgesetzt. Betroffen sind src/ai.js, src/data.js, src/units.js und Tests.

## Warum
Der Computer probiert heute rein zufällige Aufstellungen aus. Geschlossene Reihen findet er so fast nie. Er bekommt Muster, die er wie jede andere Aufstellung im Probekampf prüft.

## Muster-Aufstellung
patternAssignments(units, side, randomSource) liefert für acht Einheiten verschiedene Felder in den drei eigenen Reihen. Tiefe 0 ist die eigene Grundlinie, Tiefe 2 die vorderste Reihe. Für den Gegner ist die Tiefe gleich row, für Rom gleich 11 - row. Die Funktion wird exportiert, weil scripts/balance.mjs sie für Rom benutzt.

1. Wähle zufällig Tiefe 1 oder 2 für die Schweren. breite = max(Anzahl Schwere, 3). Wähle die erste Spalte zufällig von 0 bis 12 - breite.
2. Schwere stehen lückenlos ab der ersten Spalte in dieser Tiefe.
3. Fernkämpfer stehen eine Tiefe dahinter, ab der ersten Spalte nach rechts.
4. Leichte stehen in der Tiefe der Schweren abwechselnd links und rechts neben dem Block der gewählten breite, dann jeweils ein Feld weiter außen.
5. Kavallerie steht am Rand. Wähle zufällig, ob alle auf einer Seite stehen oder je zur Hälfte auf beiden, und zufällig die erste Seite. Feldfolge links als (Tiefe, Spalte): (2,0), (2,1), (1,0), (1,1). Rechts gespiegelt: (2,11), (2,10), (1,11), (1,10).
6. Ist ein Wunschfeld belegt oder außerhalb des Bretts, nimm das nächste der Folge. Ist keines frei, nimm ein zufälliges freies Feld in den drei Reihen.

Aller Zufall kommt aus randomSource, beim Computer also aus aiRngState.

## Suche
In deploymentPlan ist bei den randomTries jeder zweite Versuch, beginnend mit dem ersten, eine Muster-Aufstellung. Die anderen bleiben rein zufällig. Verbesserungsschritte, Bewertung und Tausch bleiben gleich.

## Bonusverschiebungen
Heute rechnet nur der Grad Schwer seine Bonuszüge mit Probekämpfen aus. Künftig tut es Normal in kleinem Umfang auch.
- Ersetze in DIFFICULTIES das Feld exactBonus durch bonusSamples: Leicht 0, Normal 4, Schwer 32.
- bonusSamples 0: planHeuristicAdjustment wie bisher.
- Sonst planExactAdjustment: Sammle je Bonuszug alle erlaubten Verschiebungen. Sind es mehr als bonusSamples, mische sie mit aiRngState und prüfe nur die ersten bonusSamples. Jede wird mit simulateBattle bewertet. Die beste zählt, wenn sie besser ist als keine Verschiebung. Weil es höchstens 32 Möglichkeiten gibt, prüft Schwer weiterhin alle.

## Werte
- Grad Normal: randomTries 24 und improveTries 72. Leicht und Schwer behalten ihre Versuche.
- Grad Schwer: diceTrials 1 statt 2. Die gedachten Würfel machen die Bewertung ungenauer und den Computer in der Messung schwächer.
- parthia_cataphract: 9 statt 10 Lebenspunkte.
Marsch und Formationen helfen dem Spieler mehr als dem Computer. Die neuen Werte gleichen das aus.

## Tempo
Grad Schwer (60/180/1) mit drei bekannten Aufstellungen bleibt unter 3 Sekunden. Miss es und nenne die Zeit im Bericht. Ist sie länger, beschleunige zuerst die Berechnung der Formationen, ohne Ergebnisse zu ändern.

## Tests
1. 200 Muster für jede Fraktion und für Rom: immer acht verschiedene Felder in den eigenen drei Reihen.
2. Gibt es mindestens zwei Schwere, haben alle Schweren im Muster dieselbe Reihe und lückenlose Spalten.
3. Gleicher Startwert, gleiche Muster. Synchrone und asynchrone Planung liefern dasselbe Ergebnis.
4. Auf Normal führt derselbe Zustand mit demselben Startwert immer zu denselben Bonuszügen. Kein Bonuszug verschlechtert das Ergebnis des Probekampfs.
5. Auf Schwer wird bei jedem Bonuszug jede erlaubte Verschiebung geprüft.
6. Die Tests für die Schwierigkeitsgrade und den Kataphrakt erwarten die neuen Werte. Tests, die exactBonus setzen, nutzen stattdessen bonusSamples 32.
Ein bestehender Test erwartet mit Seed 1 einen Truppentausch in Partie 2. Durch die neue Zufallsfolge kann ein anderer Seed nötig sein. Du darfst dort nur den Seed ändern, nicht die Prüfung.

## Fertig, wenn
- die Tests bestehen,
- README.md und docs/GAME_DESIGN.md die Muster und die neuen Werte nennen.
