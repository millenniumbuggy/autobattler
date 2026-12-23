# Fortschrittsprotokoll

## Vorbereitung

- Branch: `vibe/caesar-fraktionen-50176f` gemäß Session-Branchkonvention auf Basis des Remote-Stands mit den Prompt-Dateien.
- Baseline vor Auftrag 01: `npm test` mit 31/31 bestandenen Tests und `npm run check` erfolgreich.

## 01 – Kampfregeln v2

- Geänderte Dateien: `src/data.js`, `src/engine.js`, `src/renderer.js`, `tests/engine.test.js`, `tests/campaign.test.js`, `tests/ai.test.js`, `tests/app.test.js`, `README.md`, `docs/GAME_DESIGN.md`, `index.html`.
- Umsetzung: zwölf Kampfrunden, Bewegungs-Teilschritte mit Breitensuche, Klassenvorteile, neue Stufen-Schadensboni, Fernkämpfer-Benennung und vollständige Entfernung des Grundliniensiegs.
- Testergebnis: `npm test` mit 37/37 bestandenen Tests; `npm run check` und `git diff --check` erfolgreich. Loopback-HTTP liefert für HTML, `src/data.js`, `src/engine.js` und `src/renderer.js` jeweils Status 200.
- Offene Punkte: Kein grafischer Browser in der Sandbox verfügbar; das Startverhalten wurde über HTTP sowie DOM-/Canvas-Tests geprüft.

## 02 – Datenmodell für Einheiten und Fraktionen

- Geänderte Dateien: `src/units.js`, `src/factions.js`, `src/data.js`, `src/engine.js`, `src/ai.js`, `src/renderer.js`, `src/app.js`, `tests/factions.test.js`, `tests/helpers.js`, `tests/campaign.test.js`, `tests/engine.test.js`, `tests/app.test.js`, `package.json`, `README.md`, `docs/GAME_DESIGN.md`, `index.html`.
- Umsetzung: zyklusfreie konkrete Einheitendefinitionen mit Klassen-Fallback, Fraktionsmetadaten und Armeeplätzen, `enemyFaction`, fraktionsbasierte Roster und KI-Platzvergabe, Fähigkeitskopien, dynamische Fraktionstexte und Paletten sowie durchgehende Serie-/Partie-Terminologie.
- Testergebnis: `npm test` mit 43/43 bestandenen Tests; `npm run check` einschließlich beider neuer Module und `git diff --check` erfolgreich. Alle 34 App-IDs sind in den 39 HTML-IDs vorhanden. Loopback-HTTP liefert für HTML, `src/units.js`, `src/factions.js`, `src/engine.js` und `src/app.js` jeweils Status 200.
- Offene Punkte: Weitere Fraktionen und ihre Auswahl-Oberfläche bleiben den späteren Aufträgen vorbehalten. Ein grafischer Browser war nicht verfügbar; geprüft wurde über HTTP sowie DOM-/Canvas-Tests.

## 03 – Fähigkeiten Teil 1 (Schaden)

- Geänderte Dateien: `src/abilities.js`, `src/engine.js`, `src/app.js`, `src/renderer.js`, `tests/abilities.test.js`, `tests/helpers.js`, `tests/renderer.test.js`, `package.json`, `README.md`, `docs/GAME_DESIGN.md`.
- Umsetzung: sechs wiederverwendbare Schadensfähigkeiten, `hasAttacked` und `movedThisRound`, gemeinsame effektive Reichweite, verbindliche Bonusreihenfolge mit Mindestschaden, Fähigkeitsdetails und abstandsabhängige Schusspfeile. `UNITS` bleibt wie gefordert ohne Fähigkeitszuweisungen.
- Testergebnis: `npm test` mit 52/52 bestandenen Tests; `npm run check` einschließlich `src/abilities.js` und `git diff --check` erfolgreich. Loopback-HTTP liefert für HTML, `src/abilities.js`, `src/engine.js` und `src/app.js` jeweils Status 200.
- Offene Punkte: Die Zuweisung der Fähigkeiten zu konkreten Einheiten bleibt den Fraktionsaufträgen vorbehalten. Ein grafischer Browser war nicht verfügbar; geprüft wurde über HTTP sowie DOM-/Canvas-Tests.

## 04 – Fähigkeiten Teil 2 (Bewegung und Zustand)

- Geänderte Dateien: `src/abilities.js`, `src/engine.js`, `src/renderer.js`, `src/units.js`, `tests/abilities2.test.js`, `tests/helpers.js`, `tests/renderer.test.js`, `README.md`, `docs/GAME_DESIGN.md`.
- Umsetzung: Plänkeln, Begleitläufer, Absitzen mit effektiver Klasse und Bewegung, Sichelräder mit Mehrfachzielen und Selbstzerstörung sowie Durchgehen mit freundlichem Schaden und EP-Ausnahme. Ergänzt wurden Zustandswerte, einzelne `attack`-Events, Kampfberichte und die Labels `ZU FUSS` und `PANIK`; `UNITS` bleibt ohne Zuweisungen.
- Testergebnis: `npm test` mit 60/60 bestandenen Tests; `npm run check` und `git diff --check` erfolgreich. Zusatz-Stress: 20 Serien mit 200 Partien und 1.859 Kampfrunden ohne Fehler oder doppelte Felder. Loopback-HTTP liefert für HTML, `src/abilities.js`, `src/engine.js`, `src/renderer.js` und `src/app.js` jeweils Status 200.
- Offene Punkte: Die Zuweisung der elf Fähigkeiten zu konkreten Einheiten bleibt den Fraktionsaufträgen vorbehalten. Ein grafischer Browser war nicht verfügbar; geprüft wurde über HTTP sowie DOM-/Canvas-Tests.

## 05 – Römische Einheiten und feste Armee

- Geänderte Dateien: `src/units.js`, `src/engine.js`, `src/renderer.js`, `src/app.js`, `index.html`, `styles.css`, `tests/rome.test.js`, `tests/app.test.js`, `tests/campaign.test.js`, `tests/factions.test.js`, `README.md`, `docs/GAME_DESIGN.md`.
- Umsetzung: acht römische Einheiten mit den vorgeschriebenen Werten, Beschreibungen und Fähigkeiten; zwei Plätze pro Klasse mit freier Besetzung vor Partie 1 sowie höchstens einem rücknehmbaren Tausch ab Partie 2; `setUnitLoadout`, platzbezogene EP/Stufen/Kills, volle LP nach dem Tausch und Sperre nach dem Initiative-Wurf; `battleStartLoadout`, `loadoutChange` und `lastPlayerFormation`; Übernahme der Formation vom Initiative-Wurf in die nächste Partie; tastaturbedienbare Loadout-Schaltflächen, Tausch-Rücknahme und Standardaufstellung; acht konkrete 16×16-Sprites mit gemeinsamem Formattest.
- Entscheidung: `Standardaufstellung` setzt gemäß Auftrag nur die Positionen auf die Standardplätze zurück, nicht die gewählte Einheitenbesetzung oder den Tauschstatus.
- Testergebnis: `npm test` mit 67/67 bestandenen Tests; `npm run check` und `git diff --check` erfolgreich. Alle 36 App-IDs sind in den 41 HTML-IDs vorhanden, alle 12 Sprites haben 16 Zeilen mit je 16 erlaubten Zeichen. Zusatz-Stress mit Standard- und Alternativbesetzung: 20 Serien, 200 Partien und 1.502 Kampfrunden ohne Fehler oder doppelte Felder. Loopback-HTTP liefert für HTML, `src/units.js`, `src/engine.js`, `src/renderer.js`, `src/app.js` und `tests/rome.test.js` jeweils Status 200.
- Offene Punkte: Weitere Fraktionen und ihre Auswahl bleiben den späteren Aufträgen vorbehalten. Ein grafischer Browser war nicht verfügbar; geprüft wurde über HTTP sowie DOM-/Canvas-Tests.

## 06 – Fraktionsauswahl, Serienübersicht und Speicherstand

- Geänderte Dateien: `src/storage.js`, `src/app.js`, `src/renderer.js`, `src/factions.js`, `index.html`, `styles.css`, `package.json`, `tests/storage.test.js`, `tests/app.test.js`, `README.md`, `docs/GAME_DESIGN.md`.
- Umsetzung: Startkarten für `FACTION_ORDER` mit Metadaten, Intro/Hint, Schwierigkeit, Sprite-Vorschauen, Status und Herausforderung; persistenter Sieg-/Revanche-Fortschritt und Gesamtabschluss; Zehn-Partien-Leiste mit Symbolen und Farben; jederzeit sichtbarer Gegnerhint sowie Gegnereinheitendetails mit Klasse, Werten, Fähigkeit, Beschreibung und CLASS_ADVANTAGE-Matchup; Serienaufgabe mit Rückfrage; Endstand, beste Einheit, Feldherr-Schlusssatz, Revanche/Auswahl und Triumph mit allen Endständen; gekapselte Speicherzugriffe unter `caesars-feldzuege-v1`, RNG-erhaltendes Fortsetzen, Löschen mit Rückfrage sowie einmalige Fehlermeldung bei nicht verfügbarem oder beschädigtem Speicher. Kampf-Engine und Zahlenwerte blieben unverändert.
- Entscheidungen: Eine aufgegebene Serie wird mit ihrem aktuellen Spielstand als verloren verbucht. Auch ein neuer Herausforderung-Klick bei einer laufenden gespeicherten Serie fragt nach und verbucht deren Aufgabe als verloren, statt sie still zu überschreiben. Abgeschlossene Serien bleiben als Ergebnis gespeichert, werden aber nicht mehr als fortsetzbare laufende Serie angeboten.
- Testergebnis: `npm test` mit 74/74 bestandenen Tests; `npm run check` einschließlich `src/storage.js` und `git diff --check` erfolgreich. Alle 46 App-IDs sind in den 52 HTML-IDs vorhanden; HTML-Tags sind paarig und direkte `localStorage`-Zugriffe existieren nur in `src/storage.js`. Zusatzprüfung: 10 Serien mit 100 Partien und Save/Load nach jeder Aufstellung und jedem Parteiende liefern exakt denselben Endzustand und Würfelverlauf wie ununterbrochene Simulationen. Loopback-HTTP liefert für HTML, `src/storage.js`, `src/app.js`, `src/renderer.js` und `src/factions.js` jeweils Status 200.
- Offene Punkte: Weitere Fraktionen bleiben den nächsten Aufträgen vorbehalten. Ein grafischer Browser war nicht verfügbar; Startbildschirm, Fortsetzen, Aufgabe und Triumph wurden über DOM-/Canvas-Tests sowie HTTP geprüft.

## 07 – Fraktion Gallier mit Vercingetorix

- Geänderte Dateien: `src/units.js`, `src/factions.js`, `src/renderer.js`, `tests/gauls.test.js`, `tests/factions.test.js`, `tests/app.test.js`, `tests/helpers.js`, `tests/engine.test.js`, `tests/abilities.test.js`, `tests/abilities2.test.js`, `tests/campaign.test.js`, `README.md`, `docs/GAME_DESIGN.md`.
- Umsetzung: fünf gallische Einheiten mit exakten Namen, Kurznamen, Klassen, LP, Schaden, Reichweite, Bewegung, Fähigkeiten und Höchstzahl 3; Alesia/52 v. Chr., neuer Intro- und Hint-Text sowie unverändertes P `#4f7d4a`; Startarmee in der Auftragsreihenfolge mit zwei Bogenschützen, Adelsreitern, Stammeskriegern und Speerwerfern auf den vorgegebenen Feldern, ohne Nervier; fünf konkrete 16×16-Sprites.
- Testentscheidung: Generische Klassen- und Fähigkeitstests verwenden jetzt ausdrücklich `makeClassRosterUnit` mit `unitKey: null`, damit sie nicht von fraktionsspezifischen LP abhängig sind. Override-Werte fließen in die Max-LP-Berechnung ein. Konkrete gallische Werte und Fähigkeitskopien werden separat in den Gallier-/Fraktionstests geprüft.
- Testergebnis: `npm test` mit 76/76 bestandenen Tests; `npm run check` und `git diff --check` erfolgreich. Alle 17 Sprites haben 16 Zeilen mit je 16 erlaubten Zeichen. Die geforderte Serie mit drei Nerviern sowie ein Zusatz-Stress mit 10 Serien, 100 Partien und 708 Kampfrunden liefen ohne Fehler oder doppelte Felder. Loopback-HTTP liefert für HTML, `src/units.js`, `src/factions.js`, `src/renderer.js`, `src/app.js` und `tests/gauls.test.js` jeweils Status 200.
- Offene Punkte: Der gegnerische Truppentausch für Nervier bleibt den KI-Aufträgen vorbehalten. Ein grafischer Browser war nicht verfügbar; geprüft wurde über Simulationen, DOM-/Canvas-Tests und HTTP.

## 08 – Fraktion Germanen mit Ariovist

- Geänderte Dateien: `src/units.js`, `src/factions.js`, `src/renderer.js`, `tests/germans.test.js`, `tests/app.test.js`, `README.md`, `docs/GAME_DESIGN.md`.
- Umsetzung: vier germanische Einheiten mit den exakten Werten, Fähigkeiten und Höchstzahlen; Ariovist/Elsass/58 v. Chr., Palette, Intro und Hint; Startarmee mit Framenwerfern, Reitern, Speerträgern und Begleitläufern auf den vorgegebenen Feldern; vier konkrete 16×16-Sprites. Die Fraktionsauswahl und ihre Tests berücksichtigen `FACTION_ORDER` dynamisch.
- Testergebnis: `npm test` mit 79/79 bestandenen Tests; `npm run check` und `git diff --check` erfolgreich. Beide Läufer erhalten in Runde 1 den Begleitläufer-Bonus, auch neben einem bereits abgesessenen Reiter. Alle 21 Sprites haben 16 Zeilen mit je 16 erlaubten Zeichen. Zusatz-Stress: 10 Germanen-Serien, 100 Partien und 902 Kampfrunden ohne Fehler oder doppelte Felder. Loopback-HTTP liefert für HTML, `src/units.js`, `src/factions.js`, `src/renderer.js`, `src/app.js` und `tests/germans.test.js` jeweils Status 200.
- Offene Punkte: Der gegnerische Truppentausch bleibt den KI-Aufträgen vorbehalten. Ein grafischer Browser war nicht verfügbar; geprüft wurde über Simulationen, DOM-/Canvas-Tests und HTTP.

## 09 – Fraktion Britannier mit Cassivellaunus

- Geänderte Dateien: `src/units.js`, `src/factions.js`, `src/renderer.js`, `tests/britons.test.js`, `tests/germans.test.js`, `tests/app.test.js`, `README.md`, `docs/GAME_DESIGN.md`.
- Umsetzung: vier britannische Einheiten mit exakten Werten, Fähigkeiten und Höchstzahlen; Cassivellaunus/Themse/54 v. Chr., Palette, Intro und Hint; Startarmee mit einem Schleuderer, vier Streitwagen, einem Adelsgefolge und zwei Waidkriegern. `abilityName` ermöglicht die Anzeige `Lockere Ordnung` bei unveränderter Regel `cover`. Vier Einheiten-Sprites sowie `briton_chariot_dismounted` ergänzt; nach dem ersten Angriff hat das zweite Sprite Vorrang. Die bisherigen Fraktionstests prüfen ihre Positionen nun als Präfix, damit spätere Anhänge ihre Regel nicht verändern.
- Testergebnis: `npm test` mit 83/83 bestandenen Tests; `npm run check` und `git diff --check` erfolgreich. Streitwagen greifen vor und nach dem Absitzen aus Abstand 2 an; bei gleichem Grundschaden hat vor dem Absitzen schwere und danach leichte Infanterie genau +1 Klassenbonus. Der Renderer verwendet nachweislich das zweite Sprite. Alle 26 Sprites haben 16 Zeilen mit je 16 erlaubten Zeichen. Zusatz-Stress: 10 Britannier-Serien, 100 Partien und 1.000 Kampfrunden ohne Fehler oder doppelte Felder. Loopback-HTTP liefert für HTML, `src/units.js`, `src/factions.js`, `src/renderer.js`, `src/app.js` und `tests/britons.test.js` jeweils Status 200.
- Offene Punkte: Der gegnerische Truppentausch bleibt den KI-Aufträgen vorbehalten. Ein grafischer Browser war nicht verfügbar; geprüft wurde über Simulationen, DOM-/Canvas-Tests und HTTP.

## 10 – Fraktion Pompeianer mit Pompeius

- Geänderte Dateien: `src/units.js`, `src/factions.js`, `src/renderer.js`, `tests/pompeians.test.js`, `tests/app.test.js`, `README.md`, `docs/GAME_DESIGN.md`.
- Umsetzung: vier pompeianische Einheiten mit exakten Werten, Fähigkeiten und Höchstzahlen; Gnaeus Pompeius Magnus/Pharsalos/48 v. Chr., helle Palette, Intro und Hint; Startarmee mit einem Bogenschützen, drei Reitern, drei Legionären und einem Thraker auf den vorgegebenen Feldern; vier konkrete 16×16-Sprites. Engine-Regeln blieben unverändert.
- Testergebnis: `npm test` mit 85/85 bestandenen Tests; `npm run check` und `git diff --check` erfolgreich. Nach nachweislicher Bewegung verursacht der Reiter gegen `rome_legionary` 5 statt 3 Schaden, gegen `rome_fourth_line` hebt Speerwall den Bonus von 2 vollständig auf. Alle 30 Sprites haben 16 Zeilen mit je 16 erlaubten Zeichen. Zusatz-Stress: 10 Pompeianer-Serien, 100 Partien und 795 Kampfrunden ohne Fehler oder doppelte Felder. Loopback-HTTP liefert für HTML, `src/units.js`, `src/factions.js`, `src/renderer.js`, `src/app.js` und `tests/pompeians.test.js` jeweils Status 200.
- Offene Punkte: Der gegnerische Truppentausch bleibt den KI-Aufträgen vorbehalten. Ein grafischer Browser war nicht verfügbar; geprüft wurde über Simulationen, DOM-/Canvas-Tests und HTTP.

## 11 – Fraktion Pontier mit Pharnakes II.

- Geänderte Dateien: `src/units.js`, `src/factions.js`, `src/renderer.js`, `src/app.js`, `tests/pontus.test.js`, `tests/app.test.js`, `README.md`, `docs/GAME_DESIGN.md`.
- Umsetzung: vier pontische Einheiten mit exakten Werten, Fähigkeiten und Höchstzahlen; Pharnakes II./Zela/47 v. Chr., Palette, Intro und Hint; Startarmee mit zwei Bogenschützen, zwei Sichelwagen, drei Phalanx und einem Speerwerfer; vier konkrete 16×16-Sprites. Die App übergibt Zerstörungen mit `destroyedByScythe` als Trümmer; nach der Angriffsanimation zeigt der Renderer für 250 ms drei Rechtecke in den Fraktionsfarben M und B auf jedem Wagenfeld. Die Kampf-Engine blieb unverändert.
- Testergebnis: `npm test` mit 90/90 bestandenen Tests; `npm run check` und `git diff --check` erfolgreich. Neben Daten und Selbstzerstörung sind die Lückenregel, der Rom-Sieg durch Vernichtung sowie zwei Trefferpfeile und die Trümmer-Positionen und -Farben getestet. Alle 34 Sprites haben 16 Zeilen mit je 16 erlaubten Zeichen. Zusatz-Stress: 10 Pontier-Serien, 100 Partien, 1.027 Kampfrunden und 200 Sichelwagen-Zerstörungen ohne Fehler oder doppelte Felder. Loopback-HTTP liefert für HTML, `src/units.js`, `src/factions.js`, `src/renderer.js`, `src/app.js` und `tests/pontus.test.js` jeweils Status 200.
- Offene Punkte: Der gegnerische Truppentausch bleibt den KI-Aufträgen vorbehalten. Ein grafischer Browser war nicht verfügbar; geprüft wurde über Simulationen, DOM-/Canvas-Tests und HTTP.

## 12 – Fraktion Numider mit Juba I.

- Geänderte Dateien: `src/units.js`, `src/factions.js`, `src/renderer.js`, `tests/numidians.test.js`, `tests/app.test.js`, `README.md`, `docs/GAME_DESIGN.md`.
- Umsetzung: fünf numidische Einheiten mit exakten Werten, Fähigkeiten und Höchstzahlen; Juba I./Thapsus/46 v. Chr., Palette, Intro und Hint; Startarmee mit einem Bogenschützen, zwei Elefanten, zwei Reitern, zwei Legionären und einem Läufer; fünf konkrete 16×16-Sprites. Durchgehende Einheiten zeigen PANIK und wackeln beim eigenen Angriff deterministisch mit `sin(progress * 6π)` um höchstens 4 % der Feldbreite; auch der erste Angriff wird aus den LP vor der Angriffsphase erkannt. Die Kampf-Engine blieb unverändert.
- Testergebnis: `npm test` mit 96/96 bestandenen Tests; `npm run check` und `git diff --check` erfolgreich. Geprüft sind Reiter-Ausweichen mit Abstand-2-Angriff, die exakte Halb-LP-Grenze, keine EP für eigene Durchgehen-Verluste, Escort und Klassenvorteile der Elefanten sowie PANIK-Label und Wackel-Offset. Alle 39 Sprites haben 16 Zeilen mit je 16 erlaubten Zeichen. Zusatz-Stress: 10 Numider-Serien, 100 Partien, 1.174 Kampfrunden und 269 Durchgehen-Angriffe ohne Fehler oder doppelte Felder. Loopback-HTTP liefert für HTML, `src/units.js`, `src/factions.js`, `src/renderer.js`, `src/app.js` und `tests/numidians.test.js` jeweils Status 200.
- Offene Punkte: Der gegnerische Truppentausch bleibt den KI-Aufträgen vorbehalten. Ein grafischer Browser war nicht verfügbar; geprüft wurde über Simulationen, DOM-/Canvas-Tests und HTTP.

## 13 – Fraktion Parther mit Orodes II.

- Geänderte Dateien: `src/units.js`, `src/factions.js`, `src/renderer.js`, `tests/parthians.test.js`, `tests/app.test.js`, `README.md`, `docs/GAME_DESIGN.md`, `prompts/FORTSCHRITT.md`.
- Umsetzung: zwei parthische Einheiten mit exakten Werten, Fähigkeiten und Höchstzahlen; Orodes II./44 v. Chr./„Was wäre wenn“, Schwierigkeit 5, Palette, Intro und Hint; Startarmee mit vier berittenen Bogenschützen und vier Kataphrakten auf den vorgegebenen Feldern, ohne leichte oder schwere Infanterie; `parthians` als letzter Eintrag in `FACTION_ORDER`; zwei konkrete 16×16-Sprites. `abilityName: 'Parthischer Schuss'` benennt die unveränderte Regel `skirmish` in der Oberfläche um. Die Kampf-Engine blieb unverändert.
- Testergebnis: `npm test` mit 99/99 bestandenen Tests; `npm run check` und `git diff --check` erfolgreich. Geprüft sind alle Daten und Startplätze, das Ausweichen mit anschließendem Abstand-2-Schuss in derselben Runde, die Parther-Karte mit zwei Einheitensprites sowie eine deterministische volle Serie. Alle 41 Sprites haben 16 Zeilen mit je 16 erlaubten Zeichen. Zusatz-Stress: 10 Parther-Serien, 100 Partien und 430 Kampfrunden ohne Fehler, doppelte Felder oder Positionen außerhalb des Bretts; eine Wiederholung mit demselben Seed lieferte exakt denselben Endzustand. Loopback-HTTP liefert für HTML, `src/units.js`, `src/factions.js`, `src/renderer.js`, `src/app.js` und `tests/parthians.test.js` jeweils Status 200.
- Offene Punkte: Der gegnerische Truppentausch bleibt den KI-Aufträgen vorbehalten. Ein grafischer Browser war nicht verfügbar; geprüft wurde über Simulationen, DOM-/Canvas-Tests und HTTP.
