# Auftrag 47: Fortschritt und Veteranen

Betroffen: src/progress.js (neu), src/app.js, tests/progress.test.js. Die Regeln für Veteranen stecken schon in src/campaign.js. Voraussetzung: Auftrag 46.

## Warum
Sieben Feldzüge sollen zusammengehören. Man sieht, wen man besiegt hat, und nimmt die besten Leute mit.

## Regeln
- Nach einem gewonnenen Feldzug darfst du einen Trupp zum Veteranen machen. Er gehört danach in jedem Feldzug zum Startheer und beginnt auf Stufe 2.
- Zur Wahl stehen die drei Trupps mit den meisten besiegten Gegnern, jede Einheit höchstens einmal. Bei Gleichstand zählt der ältere Trupp.
- Du hast 1 Platz ab dem ersten besiegten Gegner und 2 Plätze ab dem dritten verschiedenen besiegten Gegner. Sind alle Plätze belegt, ersetzt der neue Veteran einen alten deiner Wahl, oder du behältst alles.
- Der Gegner bringt auf Leicht keine Veteranen mit, auf Normal so viele wie du, auf Schwer einen mehr.
- Name: der erste freie Name der Gattung aus dieser Liste.
  | heavy | Pullos Männer, Vorenus' Männer, Die Sechste Kohorte, Scaevas Kohorte |
  | light | Balventius' Schar, Die Frühaufsteher, Petronius' Schar |
  | archer | Kydons Schützen, Aristions Schützen, Die Falkenaugen |
  | cavalry | Volusenus' Reiter, Varus' Reiter, Die Staubwolke |
- Jeder beendete Feldzug erhöht won oder lost beim Gegner. best hält den höchsten gewonnenen Grad fest, bei gleichem Grad die kleinste Zahl von Schlachten.

src/progress.js enthält diese Regeln ohne DOM: veteranSlots(progress), veteranCandidates(state), veteranName(type, veterans), foeVeterans(difficulty, count), recordCampaign(progress, state).

## Anzeige
- Auswahl der Gegner: Bei besiegten Gegnern steht statt des Ortes "besiegt auf Normal in 7". Der Text nennt best.
- Über dem Knopf "Feldzug beginnen", nur wenn es Veteranen gibt:
```html
<div class="detail"><b>Deine Veteranen</b><p>Pullos Männer (Legionär), Volusenus' Reiter (Gall. Reiter)</p></div>
```
- Nach einem Sieg steht auf der Ergebniskarte vor dem Knopf "Neuer Feldzug":
```html
<p>Wer begleitet dich in den nächsten Feldzug?</p>
<div class="boons veterans">
  <button type="button"><canvas width="92" height="92"></canvas><strong>Legionär</strong><span>Stufe 3, 96 besiegte Gegner</span></button>
</div>
```
  Das Bild zeichnet drawPortrait. Nach der Wahl steht dort ein Satz: "Pullos Männer begleiten dich ab jetzt." Sind alle Plätze belegt, folgt zuerst die Frage "Wen ersetzen sie?" mit einem Knopf der Klasse plain je Veteran und einem Knopf "Alles behalten".
- Die Wahl darf übersprungen werden. "Neuer Feldzug" bleibt immer erreichbar.
- Sind alle sieben Gegner besiegt, heißt die Überschrift nach dem letzten Sieg "Caesar hat alle besiegt!".

## Tests
1. veteranSlots: 0 besiegte Gegner ergeben 0 Plätze, 1 und 2 ergeben 1, 3 und mehr ergeben 2. Zwei Siege gegen denselben Gegner zählen einmal.
2. veteranCandidates liefert höchstens 3 verschiedene Einheiten, absteigend nach kills.
3. veteranName vergibt keinen Namen doppelt. Sind alle vergeben, kommt der erste mit dem Zusatz " II".
4. foeVeterans: easy immer 0, normal gleich viele, hard einer mehr.
5. recordCampaign: Ein Sieg auf Schwer in 9 schlägt einen auf Normal in 5. Eine Niederlage ändert best nicht.
6. Ein neuer Feldzug mit zwei Veteranen: Rom hat genau zwei Trupps auf Stufe 2, der Gegner auf Normal ebenfalls zwei.

## Fertig, wenn
- alle Tests bestehen und die Wahl eines Veteranen nach dem Neuladen der Seite erhalten bleibt.
