# Balance-Bericht – Runde 4

## Messumfang

Die Datei `scripts/balance.mjs` wurde mit `cp` aus `prompts/vorlage-runde-4/balance.mjs` übernommen und mit `cmp` als byteidentisch bestätigt. Alle vier geforderten Reihen wurden vollständig und mit Status 0 ausgeführt. **Es wurden keine Läufe und keine Gegner abgekürzt.**

| Befehl | Feldzüge je Gegner | Dauer | Status |
|---|---:|---:|---:|
| `npm run balance -- 14 normal konter` | 14 | 357 s | 0 |
| `npm run balance -- 14 normal keine` | 14 | 248 s | 0 |
| `npm run balance -- 8 easy konter` | 8 | 78 s | 0 |
| `npm run balance -- 8 hard konter` | 8 | 537 s | 0 |

Gesamtdauer der vier Messreihen: **1220 s**. Ein zusätzlicher Smoke-Lauf (`npm run balance -- 1 normal konter gauls`, 3 s) dient nur der Laufzeitabschätzung und ist in keiner Tabelle enthalten.

## Gemessene Siegquoten

Jede Zelle nennt **gewonnene Schlachten in Prozent (gewonnene Feldzüge / Feldzüge)**. Das entspricht der Ausgabe des unveränderten Messskripts.

| Gegner | Normal, konter | Normal, keine | Leicht, konter | Schwer, konter |
|---|---:|---:|---:|---:|
| Gallier | 63 % (7/14) | 21 % (1/14) | 92 % (8/8) | 45 % (2/8) |
| Germanen | 51 % (7/14) | 8 % (0/14) | 81 % (7/8) | 34 % (2/8) |
| Britannier | 58 % (8/14) | 26 % (2/14) | 83 % (7/8) | 45 % (3/8) |
| Pompeianer | 60 % (9/14) | 18 % (1/14) | 95 % (8/8) | 17 % (0/8) |
| Pontier | 60 % (7/14) | 21 % (0/14) | 100 % (8/8) | 42 % (1/8) |
| Numider | 52 % (5/14) | 10 % (0/14) | 78 % (6/8) | 23 % (0/8) |
| Parther | 52 % (4/14) | 20 % (1/14) | 67 % (5/8) | 30 % (0/8) |

## Richtwerte aus dem Prototyp

| Gegner | Normal, konter | Normal, keine | Leicht, konter | Schwer, konter |
|---|---:|---:|---:|---:|
| Gallier | 63 % (7/14) | 21 % (1/14) | 92 % (8/8) | 42 % (1/8) |
| Germanen | 50 % (6/14) | 8 % (0/14) | 81 % (7/8) | 35 % (2/8) |
| Britannier | 59 % (9/14) | 26 % (2/14) | 83 % (7/8) | 39 % (3/8) |
| Pompeianer | 58 % (9/14) | 18 % (1/14) | 95 % (8/8) | 15 % (0/8) |
| Pontier | 62 % (6/14) | 21 % (0/14) | 100 % (8/8) | 52 % (2/8) |
| Numider | 50 % (5/14) | 10 % (0/14) | 78 % (6/8) | 31 % (0/8) |
| Parther | 56 % (5/14) | 20 % (1/14) | 67 % (5/8) | 29 % (1/8) |

## Abweichung und Markierung auf Normal mit `konter`

Markiert wird nur eine absolute Abweichung der **Schlacht-Siegquote** um strikt mehr als 15 Prozentpunkte. Feldzugsiege und die anderen Schwierigkeitsgrade sind keine Markierungsgröße.

| Gegner | Gemessen | Richtwert | Abweichung | Markierung |
|---|---:|---:|---:|---:|
| Gallier | 63 % | 63 % | 0 Prozentpunkte | – |
| Germanen | 51 % | 50 % | +1 Prozentpunkt | – |
| Britannier | 58 % | 59 % | −1 Prozentpunkt | – |
| Pompeianer | 60 % | 58 % | +2 Prozentpunkte | – |
| Pontier | 60 % | 62 % | −2 Prozentpunkte | – |
| Numider | 52 % | 50 % | +2 Prozentpunkte | – |
| Parther | 52 % | 56 % | −4 Prozentpunkte | – |

**Keine Markierung:** Alle sieben Abweichungen liegen zwischen 0 und 4 Prozentpunkten und damit innerhalb der Zufallsgrenze. Es wird keine Regel- oder Zahlenwertänderung vorgeschlagen; es wurden keine Werte geändert.

## Dauer und Zeitlimit

Jede Zelle nennt **mittlere Schlachtdauer in Sekunden / Zeitlimit-Enden** für diesen Gegner und diese Reihe.

| Gegner | Normal, konter | Normal, keine | Leicht, konter | Schwer, konter |
|---|---:|---:|---:|---:|
| Gallier | 34.3 / 0 | 28.9 / 0 | 25.9 / 0 | 31.0 / 0 |
| Germanen | 31.5 / 0 | 27.4 / 0 | 23.8 / 0 | 30.8 / 0 |
| Britannier | 35.2 / 1 | 27.9 / 0 | 32.6 / 0 | 30.8 / 0 |
| Pompeianer | 30.4 / 0 | 28.3 / 0 | 26.4 / 0 | 34.8 / 0 |
| Pontier | 31.2 / 1 | 25.3 / 0 | 23.8 / 0 | 28.2 / 0 |
| Numider | 29.5 / 0 | 26.3 / 0 | 26.7 / 0 | 24.6 / 0 |
| Parther | 37.1 / 0 | 26.8 / 0 | 35.2 / 0 | 32.9 / 0 |

- **Normal, konter:** Gegnermittel von 29.5 bis 37.1 s, insgesamt 2 Zeitlimit-Enden.
- **Normal, keine:** Gegnermittel von 25.3 bis 28.9 s, insgesamt 0 Zeitlimit-Enden.
- **Leicht, konter:** Gegnermittel von 23.8 bis 35.2 s, insgesamt 0 Zeitlimit-Enden.
- **Schwer, konter:** Gegnermittel von 24.6 bis 34.8 s, insgesamt 0 Zeitlimit-Enden.

Der Prototyp nennt 24 bis 36 Sekunden im Mittel. Einzelne Gegnermittel liegen leicht davor oder darüber: 23,8 s bei Germanen und Pontiern auf Leicht sowie 37,1 s bei Parthern auf Normal mit `konter`. Die Normal-`konter`-Reihe enthält zwei Zeitlimit-Enden (Britannier und Pontier je eines). Dauer und Zeitlimit sind keine Markierungsgrößen dieses Auftrags; daraus werden keine Werte abgeleitet.

## Schaden je Denar für alle Einheiten

Die Zellen enthalten **Schaden je Denar (Einsätze)** aus den vier Original-Logs. Alle 38 Einheiten aus `src/catalog.js` sind in jeder Reihe enthalten.

| Einheit | Normal, konter | Normal, keine | Leicht, konter | Schwer, konter |
|---|---:|---:|---:|---:|
| `briton_chariot` | 94 (222) | 78 (166) | 85 (138) | 98 (99) |
| `briton_noble` | 73 (542) | 83 (388) | 55 (183) | 67 (241) |
| `briton_slinger` | 50 (276) | 55 (185) | 48 (154) | 47 (149) |
| `briton_warrior` | 140 (778) | 133 (458) | 84 (291) | 129 (464) |
| `gaul_archer` | 67 (251) | 69 (200) | 53 (105) | 54 (105) |
| `gaul_javelin` | 107 (338) | 126 (294) | 82 (148) | 99 (151) |
| `gaul_nervian` | 70 (240) | 67 (156) | 43 (63) | 70 (97) |
| `gaul_noble_rider` | 72 (50) | 100 (76) | 48 (20) | 84 (48) |
| `gaul_warrior` | 101 (697) | 95 (519) | 71 (181) | 104 (335) |
| `german_rider` | 70 (302) | 68 (181) | 58 (112) | 61 (144) |
| `german_runner` | 107 (764) | 134 (475) | 79 (206) | 112 (416) |
| `german_spearman` | 104 (603) | 96 (418) | 79 (204) | 111 (342) |
| `german_thrower` | 71 (275) | 78 (151) | 57 (105) | 69 (76) |
| `numidia_archer` | 54 (146) | 51 (121) | 41 (71) | 43 (53) |
| `numidia_elephant` | 171 (101) | 166 (61) | 126 (28) | 112 (17) |
| `numidia_legionary` | 78 (437) | 69 (316) | 53 (149) | 79 (191) |
| `numidia_rider` | 84 (356) | 81 (290) | 82 (164) | 73 (184) |
| `numidia_runner` | 93 (509) | 126 (329) | 70 (156) | 138 (281) |
| `parthia_camel` | 67 (426) | 65 (233) | 55 (139) | 71 (178) |
| `parthia_cataphract` | 108 (184) | 83 (116) | 91 (102) | 89 (106) |
| `parthia_horse_archer` | 102 (418) | 82 (270) | 86 (179) | 99 (201) |
| `parthia_spearman` | 128 (724) | 129 (462) | 94 (268) | 130 (384) |
| `pompey_archer` | 75 (166) | 60 (129) | 56 (90) | 69 (63) |
| `pompey_legionary` | 82 (606) | 102 (487) | 64 (192) | 107 (480) |
| `pompey_rider` | 60 (168) | 80 (172) | 41 (87) | 62 (104) |
| `pompey_thracian` | 105 (532) | 113 (462) | 87 (219) | 113 (247) |
| `pontus_archer` | 82 (263) | 69 (202) | 57 (105) | 70 (152) |
| `pontus_javelin` | 115 (573) | 120 (430) | 81 (153) | 100 (249) |
| `pontus_phalanx` | 80 (489) | 64 (350) | 42 (159) | 75 (247) |
| `pontus_scythed_chariot` | 102 (337) | 121 (254) | 67 (66) | 110 (133) |
| `rome_antesignani` | 132 (1488) | 82 (1211) | 134 (586) | 114 (788) |
| `rome_balearic_slinger` | 97 (954) | 72 (676) | 88 (372) | 91 (422) |
| `rome_cretan_archer` | 84 (1437) | 63 (1029) | 73 (560) | 79 (672) |
| `rome_fourth_line` | 115 (1222) | 88 (952) | 113 (449) | 104 (617) |
| `rome_gallic_rider` | 72 (964) | 62 (699) | 76 (312) | 65 (482) |
| `rome_german_rider` | 76 (944) | 65 (651) | 76 (272) | 74 (387) |
| `rome_javelin` | 112 (1870) | 81 (1275) | 100 (682) | 99 (884) |
| `rome_legionary` | 98 (2972) | 68 (2205) | 95 (1200) | 92 (1506) |

## Bewertung

- Die Normal-`keine`- und Leicht-`konter`-Reihen reproduzieren alle publizierten Schlacht-Prozentwerte; auch die Feldzugsiege stimmen in diesen beiden Reihen überein.
- Auf Normal mit `konter` gibt es keine Markierung. Die gemessenen Schlachtwerte weichen um höchstens 4 Prozentpunkte ab; einzelne Feldzugsergebnisse unterscheiden sich bei kleiner Stichprobe erwartungsgemäß.
- Schwer mit `konter` wird vollständig berichtet, aber gemäß Auftrag nicht als Markierungsgröße verwendet. Auch hier wird keine Wertänderung vorgeschlagen.
- Die Damage-Werte sind Messgrößen des Prototyps, keine eigenständig normalisierten Unit-Werte. Aus ihnen folgt ohne weitere Hypothese keine Änderung.
