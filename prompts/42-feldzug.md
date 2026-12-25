# Auftrag 42: Feldzug mit wachsendem Heer

Neu: src/campaign.js, tests/campaign2.test.js. Voraussetzung: Auftrag 41.

## Warum
Bisher standen zehn Partien nebeneinander, ohne dass etwas blieb. Jetzt bauen die Schlachten aufeinander auf: Trupps bleiben stehen, sammeln Erfahrung und steigen auf, neue kommen dazu, und jede Niederlage kostet Moral.

## Umsetzung
Kopiere prompts/vorlage-runde-4/src/campaign.js nach src/campaign.js. Nimm die Datei in das Skript "check" auf. Der Zustand eines Feldzugs ist reines JSON. Die Regeln stehen in docs/GAME_DESIGN.md, Abschnitte 2 bis 6.

## Tests
1. createCampaign({ enemy: 'gauls', pack: 'legion', seed: 1 }): beide Seiten 100 Moral, Schlacht 1, Rom hat 9 Trupps und 7 Denare, der Gegner 6.
2. Anwerben kostet den Preis der Einheit und eine von 3 Anwerbungen. Ohne Geld, ohne Anwerbung oder auf einem besetzten Platz liefert recruit null und ändert nichts.
3. dismiss gibt für einen in dieser Schlacht angeworbenen Trupp den vollen Preis zurück. Starttrupps und ältere Trupps lassen sich nicht zurückgeben.
4. Plätze: Rom stellt in den Reihen 11 bis 15 auf, Reiter zusätzlich in den Reihen 8 bis 10 mit linker Spalte 0 bis 2 oder 12 bis 14. Wasser ist verboten, Wald für Reiter auch. Zwei Trupps überlappen nie.
5. Umstellen: In Schlacht 1 sind alle Trupps frei beweglich. Ab Schlacht 2 verbraucht der erste Zug eines alten Trupps eine von 2 Umstellungen, weitere Züge desselben Trupps in dieser Schlacht nicht.
6. nextBattle gibt 5 + Nummer der Schlacht an Sold, behält den Rest, setzt Anwerbungen auf 3 und Umstellungen auf 2 und legt drei verschiedene Verstärkungen vor. Auf Schwer bekommt der Gegner 1 Denar mehr.
7. Aufstieg: Ein Legionär auf Stufe 1 braucht 3,6 EP und 2 Denare. Danach hat er Stufe 2 und 0 EP. Mehr als Stufe 4 gibt es nicht.
8. Ausbildung: Die erste kostet 4, die zweite 6, die dritte 8 Denare. unitStats zeigt danach für jeden Trupp dieser Einheit die neuen Werte. Dieselbe Ausbildung lässt sich nicht zweimal kaufen.
9. Verstärkungen: gold gibt 4 Denare, recruits 2 Anwerbungen, moves 4 Umstellungen, training macht die nächste Ausbildung kostenlos, promotion hebt einen Trupp um eine Stufe, heavy_hp gibt allen Schweren 12 Prozent mehr Leben. Nach der Wahl ist offers leer.
10. applyResult: Der Verlierer verliert round(5 + 0,8 × Wert der Überlebenden) Moral, der Sieger nichts. Bei 0 Moral ist der Feldzug vorbei. Nach Schlacht 10 gewinnt die höhere Moral, bei Gleichstand der Sieger der letzten Schlacht.
11. Gefallene Trupps stehen nach nextBattle wieder in voller Stärke auf ihrem Platz.
12. Veteranen: veterans: [{ key: 'rome_german_rider', name: 'Testname' }] kommt in das Paket legion. Weil es dort keine Kavallerie gibt, nimmt der Veteran den Platz des ersten Legionärs ein, beginnt auf Stufe 2 und trägt den Namen. Die Zahl der Trupps bleibt 9.
13. Ein Zustand übersteht JSON.stringify und JSON.parse: prepareBattle liefert danach mit runBattle denselben Sieger und dieselbe Zeit.
14. Kontrollwert: createCampaign({ enemy: 'britons', pack: 'riders', seed: 2 }), dann prepareBattle(state, 7), runBattle mit commandArmy für beide Seiten: Sieger Rom (0), Zeit 23,0 Sekunden, mit einer Toleranz von 1,5 Sekunden.

## Fertig, wenn
- src/campaign.js mit der Vorlage übereinstimmt und alle Tests bestehen.
