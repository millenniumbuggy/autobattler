# Auftrag 34: Der Computer gibt Befehle

Voraussetzung: Auftrag 33. Betroffen sind src/ai.js, src/simulation.js, src/data.js, src/app.js, src/veterans.js, Tests und Dokumentation.

## Verfahren
planAiOrders(state) läuft zu Beginn jeder Befehlspause und kennt nur den Zustand vor deinen Karten. Deine Hand und deine Spielzüge darf es nicht lesen.
1. Grundwert: simulateBattle ab dem jetzigen Zustand, bewertet wie bisher aus Sicht des Computers.
2. Sammle alle erlaubten Spielzüge: jede Kartenart auf der Hand einmal, jede eigene Einheit ohne Befehl in dieser Pause, bei Schwenken beide Richtungen.
3. Prüfe je Karte, die er spielen will, cardSamples zufällige davon, oder alle, wenn es weniger sind. Der Zufall kommt aus aiRngState.
4. Wende jeden auf eine Kopie an und kämpfe sie zu Ende. Nimm den besten, wenn er den Grundwert übertrifft. Er wird zum neuen Grundwert.
5. Wiederhole, bis cardPlays erreicht ist oder nichts mehr hilft.
Haltende Einheiten lässt er weitermarschieren, wenn das den Wert verbessert. Prüfe das vor Schritt 1 einmal für jede haltende Einheit.

| Grad | cardSamples | cardPlays |
| Leicht | 2 | 2 |
| Normal | 3 | 3 |
| Schwer | 4 | 3 |

Die kleinen Zahlen sind Absicht. Ein Probekampf verrät genau, wie die Schlacht ohne weitere Karten ausgeht. Schon mit 10 Proben gewann im Prototyp ein Spieler, der nach Faustregeln spielt, nur noch jede fünfte Serie. Erhöhe sie nicht.
Der Computer hat denselben Stapel, dieselbe Hand und höchstens so viele Karten wie du. Schreibe das in die Erklärung der Schwierigkeitsgrade.

## Veteranen
Die Regeln aus Auftrag 24 bleiben. Auf Schwer hat der Gegner weiter einen Veteranen mehr.

## Schnelle Probekämpfe
Ein Probekampf dauert jetzt bis zu 20 Runden, und der Computer rechnet mehr davon. Beschleunige src/simulation.js:
- Kopiere nur, was der Kampf braucht: Einheiten, Runde, Gelände als Verweis. Kein Bericht, keine Historie, kein structuredClone des ganzen Zustands.
- Vermeide in Bewegung und Angriff neue Listen je Einheit, wo ein vorbereitetes Feld oder eine Belegungstabelle genügt.
- Das Ergebnis muss gleich bleiben: Probekampf und echter Kampf enden bei gleichem Zustand identisch.
Ziele in deiner Umgebung: ein Probekampf im Mittel höchstens 3 ms, Aufstellung auf Normal höchstens 1,5 s, auf Schwer höchstens 5 s, eine Befehlspause höchstens 1 s. Nenne die gemessenen Zeiten im Bericht. Wird ein Ziel verfehlt, nenne den Grund. Ändere dafür keine Spielwerte.

## Anzeige
- Die Planung läuft in Schritten im Hintergrund, während du deine Karten auswählst. Das Spiel friert nicht ein. Drückst du "Weiter kämpfen", bevor sie fertig ist, erscheint kurz "Der gegnerische Feldherr überlegt."
- Nach dem Bestätigen zeigt das Feld etwa eine Sekunde lang die Befehle des Gegners als grüne Pfeile und Kartenbilder. Dann läuft der Kampf.
- Der Kampfbericht nennt die Befehle beider Seiten.
- Bei prefers-reduced-motion entfällt die Wartezeit.

## Tests
1. Gleicher Zustand und gleicher Startwert ergeben gleiche Befehle, synchron und asynchron.
2. Die Planung ändert sich nicht, wenn du vorher Karten gespielt hast.
3. Kein geplanter Spielzug verschlechtert den Probekampf. Alle sind nach canPlay erlaubt.
4. Leicht spielt höchstens 2 Karten, Normal und Schwer höchstens 3.
5. 100 zufällige Zustände: Probekampf und echter Kampf ohne weitere Karten haben denselben Sieger und dieselben LP.
6. Zehn vollständige Serien mit Karten auf beiden Seiten laufen ohne Fehler.

## Fertig, wenn
- die Tests bestehen,
- README.md und docs/GAME_DESIGN.md das Verfahren und die Grade beschreiben.
