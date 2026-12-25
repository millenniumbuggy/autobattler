# Auftrag 46: Speichern

Betroffen: src/storage.js (neu geschrieben), src/app.js, tests/storage.test.js. Voraussetzung: Auftrag 45.

## Warum
Bisher merkt sich src/app.js nur den laufenden Feldzug. Fortschritt, Veteranen und Einstellungen brauchen einen gemeinsamen Speicherstand, der auch kaputte oder alte Daten übersteht.

## Regeln
Schlüssel im localStorage: 'caesars-feldzug-2'. Aufbau:
```js
{
  version: 2,
  campaign: null,          // laufender Feldzug aus createCampaign oder null
  progress: {},            // je Gegner { won: 0, lost: 0, best: null }, best = { difficulty, battles }
  veterans: [],            // höchstens 2 Einträge { key, name }
  settings: { speed: 1, muted: false, hints: true }
}
```
src/storage.js exportiert:
- emptyStore() liefert diesen Aufbau.
- loadStore(storage = globalThis.localStorage) liest und prüft. Es wirft nie einen Fehler. Kaputtes JSON oder eine unbekannte Version ergibt emptyStore().
- saveStore(store, storage) schreibt und liefert true oder false.
- validCampaign(state) prüft: enemy ist in ENEMIES, difficulty in LEVELS, battle zwischen 1 und 10, zwei Seiten mit Moral von 0 bis 100, Sold ab 0, jeder Trupp hat einen Schlüssel aus UNITS, eine Stufe von 1 bis 4 und einen Platz auf dem Feld. Ein ungültiger Feldzug wird zu null, der Rest des Speicherstands bleibt.

Alter Speicherstand: Gibt es 'caesars-feldzug-2' noch nicht, aber 'caesars-feldzuege-v1', übernimm daraus nur den Fortschritt. Jeder Eintrag in progress.factions mit defeated === true zählt als won: 1. Der alte Eintrag bleibt liegen.

src/app.js:
- Ersetze das Objekt store und die Konstante SAVE durch src/storage.js. Gespeichert wird bei jeder Änderung in der Aufstellung, nach jeder Schlacht und bei jeder Einstellung.
- Tempo und Ton werden aus settings gelesen und dort gespeichert.
- Während einer Schlacht wird nicht gespeichert. Wer die Seite dann neu lädt, steht wieder in der Aufstellung derselben Schlacht.

## Tests
1. Speichern und Laden ergibt denselben Stand.
2. Kaputtes JSON, null, eine Zahl und Version 99 ergeben emptyStore().
3. Ein Feldzug mit unbekanntem Gegner, mit Stufe 5 oder mit einem Trupp außerhalb des Feldes wird zu null. Fortschritt und Veteranen bleiben.
4. Mehr als 2 Veteranen oder solche mit unbekanntem Schlüssel werden entfernt.
5. Ein Speicher, der beim Lesen oder Schreiben einen Fehler wirft, bringt das Spiel nicht zum Absturz.
6. Alter Speicherstand mit gauls.defeated === true: progress.gauls.won ist 1.

## Fertig, wenn
- alle Tests bestehen und src/app.js localStorage nicht mehr selbst anspricht.
