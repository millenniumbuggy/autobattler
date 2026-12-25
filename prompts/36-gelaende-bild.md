# Auftrag 36: Gelände, Bild

Voraussetzung: Auftrag 35. Neues Modul src/terrain-art.js, dazu Änderungen in src/renderer.js, src/app.js, package.json, Tests und Dokumentation. Regeln ändern sich nicht.

## Umsetzung
- Teil 2 von prompts/vorlage-gelaende.js enthält toScreenCells und paintTerrain. Übernimm beide nach src/terrain-art.js. Farben, Schwellen und Rauschwerte sind am fertigen Bild abgestimmt. Ändere sie nicht. Du darfst den Code lesbarer formatieren, solange das Ergebnis Pixel für Pixel gleich bleibt.
- paintTerrain(toScreenCells(terrain.cells), terrain.seed) liefert Pixel für 1024 × 640. Male sie einmal je Partie auf eine eigene unsichtbare Zeichenfläche und zeichne diese in jedem Bild als Hintergrund, mit ausgeschaltetem imageSmoothingEnabled.
- Das Malen dauert etwa eine halbe Sekunde. Erledige es, während die neue Partie vorbereitet wird, und zeige bis dahin die Farbflächen aus Auftrag 35. Speichere keine Pixel im Spielstand.
- Gibt es keine Zeichenfläche (Tests in Node), bleiben die Farbflächen.

## Darüber
- Entferne das alte Schachbrettmuster. Das Raster ist nur noch eine feine dunkle Linie, rgba(10, 20, 12, 0.22), 1 px.
- Die Aufstellungszone bleibt sichtbar: Tönung mit 10 % Deckkraft und gestrichelter Rand. Im Kampf entfällt sie.
- Reihenfolge von unten nach oben: Gelände, Raster, Zone, Markierungen, Einheiten, Befehlspfeile, Schadenszahlen.
- Einheiten stehen immer vor den Bäumen. Name und Lebensbalken bleiben überall lesbar.

## Tests
1. Gleiche Karte und gleicher Startwert ergeben identische Pixel. Ein anderer Startwert ergibt andere.
2. Größe 1024 × 640, alle Pixel deckend.
3. Die Mitte eines Flussfelds ist blau (Blauwert höher als Rotwert), wenn alle acht Nachbarfelder auch Fluss sind. Ein freies Feld ohne Gelände in der Nähe ist im Mittel grün (Grünwert am höchsten).
4. Das Bild wird je Partie genau einmal gemalt, nicht in jedem Einzelbild.
5. Ohne Zeichenfläche läuft das Spiel mit Farbflächen weiter.

## Fertig, wenn
- die Tests bestehen und src/terrain-art.js im Skript "check" steht,
- npm start das Gelände zeigt. Kannst du das nicht im Browser ansehen, sag es im Bericht.
