Arbeite die Aufträge im Ordner prompts/ nacheinander ab, in der Reihenfolge der Dateinummern 01 bis 16. Die Projektregeln stehen in AGENTS.md.

Vorbereitung: Ist der Ordner ein Git-Repository, lege den Branch caesar-fraktionen an und arbeite nur dort. Sonst arbeite ohne Git und erwähne das im Bericht. Prüfe mit npm test, dass vor dem ersten Auftrag alle Tests bestehen.

Für jeden Auftrag:
1. Lies die Auftragsdatei und die betroffenen Quelldateien vollständig.
2. Setze genau diesen Auftrag um, nichts darüber hinaus.
3. Führe npm test und npm run check aus. Behebe Fehler, bis beides besteht.
4. Trage in prompts/FORTSCHRITT.md ein: Auftrag, geänderte Dateien, Testergebnis, offene Punkte.
5. Committe mit Nummer und Titel des Auftrags. Dieser Startauftrag erlaubt dir Commits auf diesem Branch, aber keinen Push.
6. Beginne dann den nächsten Auftrag.

Halte an und frage mich, wenn
- ein Test nach drei ernsthaften Versuchen weiter fehlschlägt,
- zwei Aufträge sich widersprechen,
- du eine Spielregel oder einen Zahlenwert ändern müsstest, den kein Auftrag nennt.

Beginne mit prompts/01-kampfregeln.md.
