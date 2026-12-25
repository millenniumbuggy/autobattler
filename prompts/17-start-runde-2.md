Arbeite die Aufträge der zweiten Runde nacheinander ab: prompts/18-marsch.md bis prompts/25-balance-2.md, in der Reihenfolge der Dateinummern. Die Aufträge 01 bis 16 sind erledigt. Fasse sie nicht noch einmal an. Die Projektregeln stehen in AGENTS.md.

Prüfe zuerst, ob du auf dem richtigen Stand arbeitest:
- src/units.js, src/factions.js, src/simulation.js und scripts/balance.mjs existieren.
- assets/units.png und assets/units.json existieren.
- npm test meldet 120 bestandene Tests.
Trifft einer dieser Punkte nicht zu, ändere nichts, halte an und sag mir, was fehlt.

Für jeden Auftrag:
1. Lies die Auftragsdatei und die betroffenen Quelldateien vollständig.
2. Setze genau diesen Auftrag um, nichts darüber hinaus.
3. Führe npm test und npm run check aus. Behebe Fehler, bis beides besteht.
4. Trage in prompts/FORTSCHRITT.md ein: Auftrag, geänderte Dateien, Testergebnis, offene Punkte.
5. Committe mit Nummer und Titel des Auftrags und pushe den Arbeitsbranch.
6. Beginne dann den nächsten Auftrag.

Öffne am Ende einen Pull Request, wenn deine Umgebung das kann. Führe ihn nicht selbst zusammen.

Halte an und frage mich, wenn
- ein Test nach drei ernsthaften Versuchen weiter fehlschlägt,
- zwei Aufträge sich widersprechen,
- du eine Spielregel oder einen Zahlenwert ändern müsstest, den kein Auftrag nennt.

Wo ein Auftrag der zweiten Runde einem älteren Auftrag oder der Dokumentation widerspricht, gilt der neue Auftrag.

Beginne mit prompts/18-marsch.md.
