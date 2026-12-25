# Auftrag 49: Balance messen

Neu: scripts/balance.mjs, docs/BALANCE_REPORT.md (neu geschrieben). Voraussetzung: Auftrag 48.

## Umsetzung
Kopiere prompts/vorlage-runde-4/balance.mjs nach scripts/balance.mjs und nimm die Datei in das Skript "check" auf. Miss dann:
```
npm run balance -- 14 normal konter
npm run balance -- 14 normal keine
npm run balance -- 8 easy konter
npm run balance -- 8 hard konter
```
Das dauert je nach Rechner 10 bis 40 Minuten. Du darfst die Gegner auf mehrere Aufrufe verteilen, zum Beispiel npm run balance -- 14 normal konter gauls,germans.

## Richtwerte aus dem Prototyp
Rom plant wie ein mittlerer Spieler. "konter" heißt: Schilde gegen seinen Sturm, danach selbst stürmen.
| Gegner | Normal, konter | Normal, keine | Leicht, konter | Schwer, konter |
| Gallier | 63 % (7 von 14) | 21 % (1 von 14) | 92 % (8 von 8) | 42 % (1 von 8) |
| Germanen | 50 % (6 von 14) | 8 % (0 von 14) | 81 % (7 von 8) | 35 % (2 von 8) |
| Britannier | 59 % (9 von 14) | 26 % (2 von 14) | 83 % (7 von 8) | 39 % (3 von 8) |
| Pompeianer | 58 % (9 von 14) | 18 % (1 von 14) | 95 % (8 von 8) | 15 % (0 von 8) |
| Pontier | 62 % (6 von 14) | 21 % (0 von 14) | 100 % (8 von 8) | 52 % (2 von 8) |
| Numider | 50 % (5 von 14) | 10 % (0 von 14) | 78 % (6 von 8) | 31 % (0 von 8) |
| Parther | 56 % (5 von 14) | 20 % (1 von 14) | 67 % (5 von 8) | 29 % (1 von 8) |
Prozentwerte sind gewonnene Schlachten, in Klammern stehen gewonnene Feldzüge. Eine Schlacht dauert im Mittel 24 bis 36 Sekunden. Nur eine von rund 700 Schlachten auf Normal mit konter lief ins Zeitlimit.

## Bericht
docs/BALANCE_REPORT.md enthält deine Tabelle, die Richtwerte und die Abweichung. Dazu der Schaden je Denar für alle Einheiten.
- Markiere einen Gegner, wenn seine Siegquote auf Normal mit konter um mehr als 15 Prozentpunkte vom Richtwert abweicht. Kleinere Abweichungen sind bei 14 Feldzügen Zufall.
- Ändere keine Werte. Schlage bei einer Markierung höchstens eine Änderung vor und begründe sie.

## Fertig, wenn
- der Bericht echte Messwerte enthält und offen sagt, welche Läufe du abgekürzt hast.
