Arbeite die Aufträge der dritten Runde nacheinander ab: prompts/27-feld-quer.md bis prompts/37-balance-3.md, in der Reihenfolge der Dateinummern. Die Aufträge 01 bis 25 sind erledigt. Fasse sie nicht noch einmal an. Die Projektregeln stehen in AGENTS.md.

Prüfe zuerst, ob du auf dem richtigen Stand arbeitest:
- src/formations.js, src/veterans.js und src/sprites.js existieren.
- assets/units.png, assets/cards.png, assets/cards.json und prompts/vorlage-gelaende.js existieren.
- npm test meldet 179 bestandene Tests.
Fehlt eine Datei, hol zuerst den neuesten Stand des Branches mit git fetch und git merge --ff-only. Stimmt danach etwas immer noch nicht, ändere nichts, halte an und sag mir, was fehlt.

Diese Runde baut die Schlacht um: ein längeres Feld, Marsch geradeaus, ein Kader aus 12 Einheiten, Befehlskarten und Gelände. Viele alte Tests prüfen Regeln, die es danach nicht mehr gibt. Du darfst sie an die neuen Regeln anpassen oder durch gleichwertige Tests ersetzen. Lösche keinen Test ersatzlos, dessen Regel weiter gilt. Nenne in prompts/FORTSCHRITT.md, welche Tests du ersetzt hast und warum.

Für jeden Auftrag:
1. Lies die Auftragsdatei und die betroffenen Quelldateien vollständig.
2. Setze genau diesen Auftrag um, nichts darüber hinaus.
3. Führe npm test und npm run check aus. Behebe Fehler, bis beides besteht.
4. Trage in prompts/FORTSCHRITT.md ein: Auftrag, geänderte Dateien, Testergebnis, offene Punkte.
5. Committe mit Nummer und Titel des Auftrags und pushe den Arbeitsbranch.
6. Beginne dann den nächsten Auftrag.

Das Spiel muss nach jedem Auftrag startbar und spielbar sein. Öffne am Ende einen Pull Request, wenn deine Umgebung das kann. Führe ihn nicht selbst zusammen.

Halte an und frage mich, wenn
- ein Test nach drei ernsthaften Versuchen weiter fehlschlägt,
- zwei Aufträge sich widersprechen,
- du eine Spielregel oder einen Zahlenwert ändern müsstest, den kein Auftrag nennt.

Wo ein Auftrag der dritten Runde einem älteren Auftrag oder der Dokumentation widerspricht, gilt der neue Auftrag.

Beginne mit prompts/27-feld-quer.md.
