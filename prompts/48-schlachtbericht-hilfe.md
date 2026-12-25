# Auftrag 48: Schlachtbericht und Einstiegshilfe

Betroffen: src/app.js, src/hints.js (neu), tests/hints.test.js. Voraussetzung: Auftrag 47.

## Warum
Wer verliert, soll sehen, woran es lag. Und wer neu anfängt, soll die drei wichtigsten Kniffe in den ersten beiden Schlachten lernen, ohne eine Anleitung zu lesen.

## 1. Schlachtbericht
Auf der Ergebniskarte steht neben "Weiter" ein Knopf der Klasse plain mit dem Text "Bericht". Er klappt unter den Ergebniszeilen auf und zu:
```html
<div class="report">
  <table>
    <caption>Dein Heer</caption>
    <thead><tr><th>Trupp</th><th>Schaden</th><th>Besiegt</th><th>Übrig</th></tr></thead>
    <tbody><tr><td>Legionär</td><td>412</td><td>14</td><td>6 von 10</td></tr></tbody>
  </table>
  <table><caption>Vercingetorix</caption>...</table>
</div>
```
- Quelle ist outcome.troops. Je Seite die sechs Trupps mit dem meisten Schaden, absteigend.
- Darunter ein Satz, der hilft. Nimm die Einheit des Gegners mit dem meisten Schaden: "Am härtesten traf dich: Adelsreiter. Schwach gegen Speerträger." Der zweite Teil ist der zweite Text aus NOTES. Nach einem Sieg entfällt der Satz.

## 2. Einstiegshilfe
Hinweise erscheinen nur, solange settings.hints wahr ist, jeder höchstens einmal je Speicherstand. Merke gezeigte Hinweise als settings.seen, eine Liste von Schlüsseln. Gibt es settings.seen in einem geladenen Stand nicht, gilt eine leere Liste.
| Schlüssel | Wann | Text |
| place | Aufstellung der ersten Schlacht | Tippe eine Einheit an und dann ein Feld in deiner Zone. Mit der Maus kannst du sie auch ziehen. |
| flank | nach dem ersten angeworbenen Trupp | Reiter dürfen links und rechts weiter vorn stehen. Bist du fertig, geht es mit "Zum Angriff!" los. |
| shields | der Gegner ruft zum ersten Mal Sturm, und du hast Schilde hoch noch | Er stürmt! Schilde hoch halbiert jetzt seinen Schaden. |
| storm | erste Schlacht, mehr als 40 Prozent deiner Trupps kämpfen, der Gegner hat seinen Sturm verbraucht | Jetzt lohnt sich dein Sturm. |
| rally | mindestens 3 deiner Trupps fliehen zum ersten Mal | Sammeln holt fliehende Trupps zurück. |
| grow | Aufstellung der zweiten Schlacht, nach der Verstärkung | Sein altes Heer bleibt stehen, wo es war. Wirb an, was dagegen stark ist. |
| level | ein Trupp kann zum ersten Mal aufsteigen | Der grüne Pfeil zeigt: Dieser Trupp hat genug Erfahrung für die nächste Stufe. |

Anzeige über dem Feld, höchstens ein Hinweis zugleich:
```html
<div class="hint" id="hint" role="status"><span>Text</span><button type="button">Verstanden</button><button type="button">Keine Hinweise</button></div>
```
Das Element liegt in index.html innerhalb von <section class="stage">, mit hidden. In der Schlacht verschwindet ein Hinweis nach 6 Sekunden von selbst. Er hält die Schlacht nicht an.

src/hints.js entscheidet ohne DOM: nextHint({ phase, state, scene, settings, recruited }) liefert einen Schlüssel oder null. HINTS enthält die Texte.

## Tests
1. nextHint liefert in der ersten Aufstellung 'place', nach dem Anwerben 'flank', danach null.
2. Mit hints: false kommt nie ein Hinweis.
3. Ein Schlüssel in seen kommt nicht noch einmal.
4. shields kommt nur, solange der Sturm des Gegners läuft und der eigene Befehl frei ist.
5. Der Bericht sortiert nach Schaden und zeigt höchstens sechs Trupps je Seite. Lege die Auswahl dafür in eine Funktion ohne DOM.

## Fertig, wenn
- alle Tests bestehen und ein Feldzug ohne Hinweise unverändert abläuft.
