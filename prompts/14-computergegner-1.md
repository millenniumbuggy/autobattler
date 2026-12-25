# Auftrag: Computergegner Teil 1 (Nachdenken, Erinnern, Tauschen)

Voraussetzung: Die Aufträge 01 bis 13 sind umgesetzt.

## Ziel
Heute stellt der Computer immer dieselbe Formation auf und verliert fast jede Serie. Künftig probiert er viele Aufstellungen in Gedanken durch und lernt aus deinen letzten Partien.

Grundsatz: Der Computer schummelt nicht. Er bekommt keine besseren Werte, keine heimlichen Würfe und kein Wissen, das der Spieler ihm nicht gezeigt hat.

## Probekampf
Lege src/simulation.js an mit simulateBattle(state).
- Die Funktion kopiert den Zustand vollständig, setzt die Kopie in die Kampfphase und spielt sie mit resolveCombatRound zu Ende. Das Original bleibt unverändert.
- Schreibe keine eigene Kampflogik. Es gilt immer die echte Engine.
- In der Kopie ist der Kampfbericht abgeschaltet, damit es schnell geht.
- Rückgabe: winner, playerShare, enemyShare und rounds. Ein Share ist die Summe der verbleibenden LP geteilt durch die Summe der maximalen LP dieser Seite.

Bewertung aus Sicht des Computers: enemyShare - playerShare, dazu +1 bei Sieg und -1 bei Niederlage.

## Gedächtnis
state.formationHistory speichert je Seite die Aufstellungen der letzten drei Partien zum Zeitpunkt des Initiative-Wurfs, jeweils als unitId, row, col.

Bewertet der Computer eine eigene Aufstellung, spielt er sie gegen alle bekannten Aufstellungen des Spielers. Er nutzt dabei die aktuelle Armee und die aktuellen Stufen des Spielers. In Partie 1 nimmt er die römische Standardaufstellung an. Gesamtwert = 0,7 mal Durchschnitt plus 0,3 mal schlechtester Einzelwert.

## Suche
planAiDeployment(state, settings) sucht in zwei Schritten:
1. Bewerte die Aufstellung der vorigen Partie, die Startaufstellung der Fraktion und settings.randomTries zufällige Aufstellungen in Reihe 0 bis 2.
2. Verbessere die beste davon settings.improveTries mal. Wähle dafür zufällig: zur Hälfte eine Einheit auf ein zufälliges Feld der eigenen Reihen setzen, steht dort eine eigene Einheit, tauschen beide die Plätze; zu einem Viertel zwei Einheiten die Plätze tauschen lassen; zu einem Viertel einen Truppentausch prüfen. Behalte die Änderung nur, wenn der Gesamtwert steigt.
Ist settings.swap ausgeschaltet, verteilen sich die Versuche auf zwei Drittel Umsetzen und ein Drittel Plätze tauschen.

Bei settings.diceTrials = 1 läuft jeder Probekampf ohne Würfel. Bei 2 läuft jeder Probekampf zweimal mit gedachten Würfeln: Zwei W6 aus dem Generator der KI, der Sieger schiebt so viele zufällige eigene Einheiten ein Feld vorwärts, wie der Unterschied beträgt, soweit das Feld frei ist.

## Truppentausch des Gegners
- Ab Partie 2 darf der Computer vor jeder Partie höchstens eine Einheit durch eine andere Einheit seiner Fraktion ersetzen, auch durch eine andere Klasse. Die Höchstzahlen aus limits gelten.
- EP, Stufe, Kills und ID bleiben beim Platz. Die ID ändert sich nicht, auch wenn die Klasse wechselt.
- Der Kampfbericht meldet den Tausch mit Namen, zum Beispiel: "Vercingetorix ersetzt Gallische Bogenschützen durch Nervische Krieger." Im Roster ist die neue Einheit für diese Partie markiert.

## Zufall und Tempo
- Die KI nutzt einen eigenen Zufallsgenerator in state.aiRngState. So bleiben Würfelwürfe unabhängig davon, wie lange die KI sucht. Gleicher Startwert und gleiche Spielzüge ergeben dieselbe Aufstellung.
- Für die Oberfläche gibt es planAiDeploymentAsync. Sie rechnet in kurzen Häppchen, damit die Seite bedienbar bleibt, und liefert dasselbe Ergebnis wie die synchrone Fassung. Währenddessen steht dort "Vercingetorix berät sich mit seinen Offizieren ..." mit dem Namen des Feldherrn.
- Miss die Zeit pro Aufstellung und nenne sie im Bericht. Ziel: unter 3 Sekunden bei den höchsten Einstellungen (60 zufällige, 180 Verbesserungen, 2 Würfelproben). Ist es langsamer, beschleunige das Kopieren und die Wegsuche, ohne Regeln zu ändern.

## Einstellungen
Nutze vorerst fest: randomTries 15, improveTries 45, diceTrials 1, swap true.

## Tests
1. simulateBattle verändert den übergebenen Zustand nicht und liefert dasselbe Ergebnis wie ein echter Kampf ohne Bonuszüge.
2. Gleicher Startwert ergibt dieselbe Aufstellung, synchron und asynchron.
3. Die gefundene Aufstellung ist nach der eigenen Bewertung nie schlechter als die Startaufstellung der Fraktion.
4. Der Computer tauscht höchstens eine Einheit pro Partie, nie in Partie 1, und überschreitet keine Höchstzahl.
5. In formationHistory stehen höchstens drei Einträge je Seite.
6. Hat der Spieler seine neue Aufstellung noch nicht gezeigt, ändert sich die Entscheidung der KI nicht, wenn man sie im Zustand verändert.
