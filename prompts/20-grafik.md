# Auftrag 20: Neue Einheitengrafik

Die Bilder sind fertig. Du zeichnest nichts neu und änderst assets/units.png nicht. Du baust sie ein. Betroffen sind src/renderer.js, src/app.js, styles.css, package.json, die Tests und ein neues Modul src/sprites.js.

## Dateien
- assets/units.png: 448 × 240 Pixel, durchsichtiger Grund, 8 Spalten und 5 Reihen, jedes Bild 56 × 48 Pixel. Alle Figuren blicken nach rechts, ihre Füße stehen auf der untersten Zeile.
- assets/units.json: frames ordnet jedem Schlüssel [Spalte, Reihe] zu. Neben den 36 Einheiten gibt es drei Bilder für abgesessene Einheiten: briton_chariot_dismounted, german_rider_dismounted, rome_german_rider_dismounted.

## Modul src/sprites.js
- Exportiert SPRITE_WIDTH = 56, SPRITE_HEIGHT = 48 und SPRITE_FRAMES mit genau den Einträgen aus assets/units.json, als feste Tabelle im Code.
- loadSpriteSheet() lädt ./assets/units.png genau einmal und gibt ein Promise zurück. Gibt es kein Image (Tests in Node) oder schlägt das Laden fehl, wird es mit false erfüllt und wirft nicht.
- isSpriteSheetReady() und drawSprite(context, key, x, y, scale, mirrored). drawSprite setzt imageSmoothingEnabled = false und gibt false zurück, wenn das Bild fehlt.
- Nimm die Datei in das Skript "check" auf.

Die alten Textbilder SPRITES bleiben als Rückfall, falls das Bild nicht lädt. Ihre Tests bleiben unverändert.

## Schärfere Zeichenfläche
Das Feld wird intern doppelt so fein gezeichnet. Die gesamte Zeichenlogik rechnet weiter mit 768 px Breite und 64 px je Zelle.
- Im Konstruktor von BoardRenderer: this.width = canvas.width und this.height = canvas.height merken, dann canvas.width und canvas.height verdoppeln und context.setTransform(2, 0, 0, 2, 0, 0) setzen. cellSize = this.width / BOARD_SIZE.
- Ersetze danach in der Klasse jede Verwendung von this.canvas.width und this.canvas.height durch this.width und this.height.
- Entferne in styles.css für das Spielfeld image-rendering: pixelated und crisp-edges. Sonst wird die Schrift unleserlich.

## Einheit auf dem Feld (Maße für 64 px Zellgröße, sonst anteilig)
Von unten nach oben:
1. Getönter Grund der Zelle: Rom rgba(201, 79, 69, 0.20), Gegner rgba(140, 180, 90, 0.18). So erkennt man die Seite sofort.
2. Flacher dunkler Schatten unter den Füßen, Ellipse 42 × 8 px bei y + 47.
3. Figur in einfacher Größe (56 × 48) bei x + 4, y + 1. Rom blickt nach rechts, der Gegner wird waagerecht gespiegelt.
4. Name und Lebensbalken aus Auftrag 19 in den Zeilen ab y + 50. Klassenquadrat links oben, Stufe rechts oben.
Welches Bild: Hat die Einheit abgesessen und gibt es für ihren Schlüssel ein Bild mit _dismounted, nimm dieses. Sonst das Bild ihres unitKey.

## Bewegung im Bild
- Beim Ziehen wippt die Figur: abwechselnd 0 und 2 px nach oben, dreimal je Feld.
- Beim Angriff macht sie einen Ausfallschritt von höchstens 5 px zum Gegner hin und zurück. Rom nach oben, der Gegner nach unten.
- Beides hängt nur vom Fortschritt der Animation ab, nicht von Zufall oder Uhrzeit. Das Wackeln durchgehender Elefanten bleibt.
- Bei prefers-reduced-motion: reduce entfallen Wippen und Ausfallschritt.

## Außerhalb des Felds
- Startbildschirm: drawSpritePreview nutzt die neuen Bilder. Zeichenfläche 112 × 96, angezeigt mit 60 × 52 px. Die Karten zeigen so viele Bilder je Zeile, dass sich die Namen nicht überlappen, mindestens 74 px je Einheit.
- Armeen & Erfahrung: Das Kästchen LI, SI, FE, KA wird durch das Bild der Einheit ersetzt, Zeichenfläche 112 × 96, angezeigt mit 56 × 48 px, unten ein 3 px breiter Strich in der Klassenfarbe. Der Name steht in einer eigenen Zeile über die volle Breite der Karte.
- Truppendetails: das Bild der gewählten Einheit in 112 × 96 px neben dem Namen.
- Rufe loadSpriteSheet() beim Start auf und zeichne danach Startbildschirm und Feld neu.
- Ersetze in der Fußzeile "Keine externen Assets" durch "Keine externen Abhängigkeiten".

## Tests
1. SPRITE_FRAMES stimmt mit assets/units.json überein. Jeder Schlüssel aus UNITS ist enthalten, keine zwei Schlüssel teilen sich ein Bild.
2. assets/units.png existiert und hat laut Dateikopf 448 × 240 Pixel.
3. In Node ohne Image wird loadSpriteSheet() mit false erfüllt, und das Feld wird mit den alten Textbildern ohne Fehler gezeichnet.
4. Mit einem nachgebauten geladenen Bild ruft der Renderer drawImage für eine römische und eine gegnerische Einheit mit dem richtigen Ausschnitt auf. Die gegnerische ist gespiegelt.
5. Ein Klick in die Mitte von Zelle (9,3) trifft weiterhin genau diese Zelle.

## Fertig, wenn
- die Tests bestehen,
- npm start das Feld mit den neuen Bildern zeigt. Kannst du das nicht im Browser ansehen, sag es im Bericht.
