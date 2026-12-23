# Auftrag 18: Marsch und Nachrücken

Ändere die Bewegung in src/engine.js und eine Stelle in src/ai.js. Werte, Fähigkeiten und Angriffe bleiben gleich.

## Warum
Heute zählt die eigene Einheit davor als Hindernis, obwohl sie im selben Moment weiterzieht. Bogenschützen hinter der Infanterie weichen deshalb in der ersten Runde ein Feld nach links oder rechts aus. Künftig rücken sie hinter ihrer Linie geradeaus nach.

## Regel 1: Konstante
Lege in src/data.js MARCH_MARGIN = 2 an.

## Regel 2: Neuer Ablauf eines Teilschritts in moveUnits
1. Merke dir die belegten Felder aller lebenden Einheiten. Lege davon für jede Seite eine eigene Kopie an, im Folgenden "blockiert".
2. Die Einheiten planen von vorn nach hinten: Rom mit der kleinsten Reihe zuerst, der Gegner mit der größten Reihe zuerst. In derselben Reihe gilt die Reihenfolge aus state.units.
3. Jede Einheit, deren Bewegung für diesen Teilschritt reicht, entscheidet in dieser Reihenfolge:
   a. Plänkler neben einem Gegner weichen aus wie bisher. Dafür zählen die tatsächlich belegten Felder.
   b. Ist ein Gegner in Reichweite, bleibt sie stehen.
   c. Marsch: Ist ihre wirksame Klasse nicht cavalry und der nächste Gegner weiter entfernt als ihre Reichweite plus MARCH_MARGIN, will sie das Feld direkt vor sich betreten. Ist es für ihre Seite blockiert, wartet sie. Sie weicht nicht aus. Liegt das Feld außerhalb des Bretts, gilt Punkt d.
   d. Sonst sucht sie wie bisher mit chooseMovementTarget und findMovementStep einen Weg. Hindernisse sind die blockierten Felder ihrer Seite.
4. Sobald eine Einheit einen Schritt plant, wird ihr bisheriges Feld in der Kopie ihrer eigenen Seite frei. Die Einheit dahinter darf es dann einplanen. Das geplante Zielfeld wird nicht als blockiert eingetragen.
5. Wollen mehrere Einheiten dasselbe Feld, gilt der bestehende Vorrang.
6. Neu: Will eine Einheit auf ein Feld, auf dem noch eine Einheit steht, die in diesem Teilschritt doch nicht zieht, bleibt sie ebenfalls stehen. Wiederhole diese Prüfung, bis sich nichts mehr ändert. So steht nie mehr als eine Einheit auf einem Feld.
7. Führe die erlaubten Schritte gleichzeitig aus. Darf niemand ziehen, endet die Bewegungsphase.

Kavallerie marschiert nicht geradeaus. Sie sucht von Beginn an ihr Ziel, rückt aber ebenfalls auf frei werdende Felder nach.

## Regel 3: Bonusverschiebungen des Computers
In planHeuristicAdjustment prüfen Einheiten mit type archer nur noch das Feld direkt vor sich. Die anderen Klassen prüfen weiter alle vier Richtungen. planExactAdjustment bleibt unverändert.

## Tests (Reihe, Spalte; alle Einheiten Stufe 1)
1. Ersetze "Eine leichte Einheit weicht seitlich aus, wenn eine freundliche Einheit den Weg blockiert". Neu: Rom leicht (9,3) hinter Rom schwer (8,3), Gegner schwer (0,11). Nach Runde 1 stehen sie auf (8,3) und (7,3).
2. Neue Serie gegen die Gallier, beide Seiten in Startaufstellung, ohne Bonusverschiebung: Nach Runde 1 stehen die Kreter auf (10,5) und (10,6), nach Runde 2 auf (9,5) und (9,6). Alle 16 Einheiten stehen nach beiden Runden noch in ihrer Startspalte.
3. rome_cretan_archer (9,3), gaul_warrior (2,8): Nach zwei Runden steht der Bogenschütze auf (7,3).
4. rome_antesignani (7,3), rome_fourth_line (6,3), gaul_warrior (4,3). Runde 1: (6,3), (5,3), (4,3). Mit state.round = 2 hat der Gegner Vorrang: (7,3), (6,3), (5,3).
5. Der bestehende Test, in dem Kavallerie von (9,5) auf (9,7) zieht, besteht weiter.
6. Zehn vollständige simulierte Serien mit verschiedenen Seeds: Nach jeder Kampfrunde steht höchstens eine lebende Einheit auf jedem Feld.
7. Grad Leicht: Gewinnt der Computer die Initiative mit 4 Zügen, verschiebt planAiAdjustment Fernkämpfer nur nach vorn.

## Fertig, wenn
- alle Regeln umgesetzt sind und die Tests bestehen,
- README.md, docs/GAME_DESIGN.md und der Hilfetext in index.html den Marsch beschreiben.
