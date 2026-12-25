Arbeite die Aufträge der vierten Runde nacheinander ab: prompts/40-kampfkern.md bis prompts/50-abschluss.md, in der Reihenfolge der Dateinummern. Die Aufträge 01 bis 38 sind erledigt. Fasse sie nicht noch einmal an. Die Projektregeln stehen in AGENTS.md, die Spielregeln in docs/GAME_DESIGN.md. Beide Dateien sind neu und gelten ab sofort.

Worum es geht: Das Spiel bekommt ein neues Grundgerüst. Statt einzelner Partien mit acht Figuren gibt es einen Feldzug aus bis zu zehn Schlachten, in dem beide Heere wachsen. Gekämpft wird in Echtzeit mit Trupps aus einzelnen Soldaten auf einem Feld aus 16 × 16 Feldern. Rom steht unten und marschiert nach oben.

Hol zuerst den neuesten Stand: git fetch, dann git merge --ff-only auf den gleichnamigen Branch von origin. Prüfe danach, ob du auf dem richtigen Stand arbeitest:
- prompts/vorlage-runde-4/src enthält battle.js, catalog.js, campaign.js, planner.js, view.js, sound.js und app.js.
- prompts/vorlage-runde-4 enthält außerdem index.html, styles.css und balance.mjs.
- assets/soldiers.png, assets/soldiers.json, sieben Bilder in assets/fields und drei Schriften in assets/fonts existieren.
- npm test meldet 303 bestandene Tests.
Stimmt etwas nicht, ändere nichts, halte an und sag mir, was fehlt.

Umgang mit den Vorlagen:
- Die Dateien in prompts/vorlage-runde-4 sind ein geprüfter Prototyp. Er wurde im Browser gespielt und mit mehreren hundert Schlachten vermessen. Übernimm jede Datei mit cp, sobald ihr Auftrag dran ist, und prüfe mit cmp, dass sie gleich ist.
- Ändere in übernommenen Dateien nur, was ein Auftrag nennt. Findest du einen echten Fehler, behebe ihn mit einem Test und nenne ihn in prompts/FORTSCHRITT.md.
- Deine eigene Arbeit sind die Tests, der Umstieg, Speichern, Fortschritt, Veteranen, Schlachtbericht, Einstiegshilfe, Balance-Lauf und Dokumentation.

Diese Runde ersetzt die alten Kampfregeln vollständig. Bis Auftrag 44 stehen die neuen Dateien neben den alten, und das alte Spiel bleibt startbar. Auftrag 45 schaltet um und löscht die alten Module samt ihren Tests. Das ist ausdrücklich erlaubt.

Für jeden Auftrag:
1. Lies die Auftragsdatei und die betroffenen Quelldateien vollständig.
2. Setze genau diesen Auftrag um, nichts darüber hinaus.
3. Führe npm test und npm run check aus. Behebe Fehler, bis beides besteht.
4. Trage in prompts/FORTSCHRITT.md ein: Auftrag, geänderte Dateien, Testergebnis, offene Punkte. Höchstens 15 Zeilen je Auftrag.
5. Committe mit Nummer und Titel des Auftrags und pushe den Arbeitsbranch.
6. Beginne dann den nächsten Auftrag.

Widersprechen sich Text, Vorlage und Test eines Auftrags, gilt zuerst der Test, dann die Vorlage. Nenne den Widerspruch im Bericht und arbeite weiter.

Halte nur an und frage mich, wenn
- ein Test nach drei ernsthaften Versuchen weiter fehlschlägt,
- du eine Spielregel oder einen Zahlenwert ändern müsstest, den kein Auftrag nennt.

Führe den Pull Request nicht selbst zusammen. Beginne mit prompts/40-kampfkern.md.
