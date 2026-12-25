# Auftrag 40: Kampf in Echtzeit

Neu: src/battle.js, tests/battle.test.js. Das alte Spiel bleibt unverändert.

## Warum
Der Kampf in Runden mit Pausen fühlt sich zäh an, und Einheiten laufen durch Flüsse. Der neue Kern rechnet in Takten von 0,05 Sekunden mit einzelnen Soldaten. Jeder Trupp sucht seinen Weg um Wasser und Wald herum.

## Umsetzung
Kopiere prompts/vorlage-runde-4/src/battle.js nach src/battle.js. Nimm die Datei in das Skript "check" auf.

## Aufbau, damit du die Tests schreiben kannst
- Längen in Feldern, x nach rechts, y nach unten. Rom ist Seite 0, steht unten und läuft zu kleinerem y. Der Gegner ist Seite 1.
- Eine Karte ist ein Feld aus 16 Zeilen mit je 16 Zeichen: . frei, W Wald, H Hügel, ~ Wasser, = Brücke, f Furt, # Wall.
- buildNavigation(rows) liefert { foot, horse, kind }: Tempotabellen mit 32 × 32 Wegpunkten. 0 heißt gesperrt. kind ist die Stelle des Zeichens in ".WH~=f#".
- createBattle({ armies: [rom, gegner], terrain, standards, seed, dt }) erzeugt den Zustand B. Ein Trupp ist { id, level, col, row, stats }. terrain ist eine Karte oder das Ergebnis von buildNavigation.
- stepBattle(B) rechnet einen Takt. runBattle(B, commander) rechnet bis zum Ende und ruft commander(B) alle zehn Takte auf.
- B.x, B.y, B.hp, B.alive, B.side und B.troop sind Felder je Soldat. B.troops sind die Trupps, B.events die Ereignisse, B.shots die Geschosse.
- giveOrder(B, side, key) gibt einen der drei Befehle storm, shields und rally. Jeder geht einmal je Schlacht.
- marchPath(nav, mounted, from, targets) liefert den Weg für die Vorschau.

## Testeinheiten
Nutze in tests/battle.test.js diese Werte, damit die Tests nicht von der Balance abhängen:
```js
const BASE = { soldiers: 10, columns: 5, gapX: 0.38, gapY: 0.42, radius: 0.17, weight: 1, width: 2, speed: 1.15, range: 0.28, interval: 1, cost: 3 };
const FOOT = { ...BASE, key: 'foot', type: 'heavy', hp: 14, damage: 3 };
const SPEAR = { ...BASE, key: 'spear', type: 'heavy', hp: 14, damage: 2.6, range: 0.55, spear: 2.4 };
const ARCHER = { ...BASE, key: 'archer', type: 'archer', soldiers: 8, columns: 4, hp: 6, damage: 3.6, range: 5, interval: 1.9, shots: 'arrow' };
const HORSE = { ...BASE, key: 'horse', type: 'cavalry', soldiers: 5, columns: 3, gapX: 0.6, gapY: 0.52, radius: 0.27, weight: 2.5, mounted: true, speed: 2.5, hp: 28, damage: 5.8, charge: 3, cost: 4 };
const FLAT = Array(16).fill('.'.repeat(16));
```
Ein Heer aus n Trupps steht nebeneinander ab Spalte 8 - n, Abstand 2, Rom in Reihe 11, der Gegner in Reihe 4.

## Tests
1. createRandom(1) liefert zuerst 0.6270739405881613, 0.002735721180215478 und 0.5274470399599522, mit einer Toleranz von 1e-9.
2. Gleicher Startwert, gleiches Ergebnis: Zwei Kämpfe 4 FOOT gegen 4 FOOT mit seed 5 stimmen in Sieger, Zeit und allen Lebenspunkten überein. Mit seed 6 weicht mindestens ein Wert ab.
3. Richtung: Nach drei Sekunden ist die mittlere y-Lage von Rom um mindestens 2 kleiner, die des Gegners um mindestens 2 größer als am Anfang.
4. Der Fluss sperrt: Reihe 7 und 8 sind ganz aus ~. 3 FOOT gegen 3 FOOT enden mit reason 'time' nach 75 Sekunden, und niemand verliert Lebenspunkte. Kein lebender Soldat steht je auf einem Wasserpunkt. Prüfe das nach jedem zehnten Takt.
5. Die Brücke führt hinüber: Reihe 7 und 8 lauten "~~~~~~~==~~~~~~~". 3 FOOT gegen 3 FOOT enden mit reason 'rout'. Auch hier steht nie jemand im Wasser.
6. Wald sperrt Reiter: Reihe 7 und 8 lauten "WWWWWWWWWWWW....". 3 HORSE gegen 3 FOOT: Kein Reiter steht je auf einem Waldpunkt, und es kommt zum Kampf.
7. marchPath von { x: 3, y: 12 } nach [{ x: 3, y: 3 }] auf der Karte aus Test 5: Jeder Wegpunkt mit y zwischen 7 und 9 hat x zwischen 7 und 9.
8. Gleiche Heere sind ausgeglichen: 4 FOOT gegen 4 FOOT mit den Startwerten 1 bis 30. Rom gewinnt mindestens 8 und höchstens 22 Kämpfe.
9. Reiter schlagen Fußtruppen: 3 HORSE gegen 4 FOOT, Startwerte 1 bis 10. Rom gewinnt mindestens 7.
10. Speere schlagen Reiter: 3 HORSE gegen 4 SPEAR, Startwerte 1 bis 10. Rom gewinnt höchstens 1.
11. Reichweite: 4 ARCHER gegen 1 FOOT. Der Gegner verliert Lebenspunkte, bevor der Abstand unter 2 Felder sinkt.
12. Befehle: giveOrder liefert beim ersten Mal true, beim zweiten Mal mit demselben Befehl false. Unbekannte Befehle liefern false. Schilde halbieren den Schaden: Gleiche Lage, gleicher Startwert, 1 Sekunde Nahkampf, der erlittene Schaden liegt zwischen 40 und 60 Prozent.
13. Flucht: 3 FOOT gegen 4 FOOT. Fällt ein Trupp auf ein Viertel seiner Leute, hat er den Zustand 'flight'. rally setzt ihn auf 'march', und er flieht danach nicht noch einmal.
14. Feldzeichen: 4 HORSE gegen 4 FOOT. Dazu je Seite zwei standards in den Spalten 4 und 11 mit { type: 'standard', soldiers: 1, columns: 1, gapX: 0, gapY: 0, radius: 0.3, weight: 999, width: 1, hp: 10, damage: 0, range: 0, interval: 9, speed: 0, cost: 0 }, die römischen in Reihe 14.65, die gegnerischen in Reihe 8, damit die Reiter sie sicher treffen. Fällt eines, steht B.shaken der Seite 9 Sekunden in der Zukunft, und es gibt ein Ereignis 'standard'.
15. Ende: B.survivors enthält für den Verlierer 0. stepBattle nach dem Ende ändert nichts mehr.

## Fertig, wenn
- src/battle.js mit der Vorlage übereinstimmt und alle 15 Tests bestehen,
- src/battle.js weder document noch window noch Math.random noch Date verwendet (eigener Test),
- alle alten Tests weiter bestehen.
