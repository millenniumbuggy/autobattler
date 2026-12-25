# Auftrag 44: Darstellung und Klang

Neu: src/view.js, src/sound.js, tests/view.test.js. Voraussetzung: Auftrag 43.

## Warum
Jeder Soldat ist jetzt einzeln zu sehen. Deine Leute siehst du von hinten, die Gegner von vorn. Gefallene und verschossene Pfeile bleiben für die nächsten Schlachten schwach sichtbar, damit das Feld eine Geschichte bekommt.

## Umsetzung
Kopiere src/view.js und src/sound.js aus prompts/vorlage-runde-4/src. Nimm beide in das Skript "check" auf. Die Bilder in assets/soldiers.png, assets/fields und die Schriften in assets/fonts sind fertig. Verändere sie nicht.
- assets/soldiers.json nennt je Einheit Spalte und Zeile des ersten Bildes. Es folgen sechs Bilder: vorn Schritt 1, vorn Schritt 2, vorn Angriff, hinten Schritt 1, hinten Schritt 2, hinten Angriff. standards nennt die Feldzeichen mit je zwei Bildern.
- createView(canvas, art) zeichnet. draw(B, mix, options) ändert B nie. absorb(B, events) macht aus Ereignissen Staub, Schriftzüge und Spuren.
- src/sound.js erzeugt Klänge mit WebAudio, ohne Dateien. Klang startet erst nach einem Klick.

## Tests
1. assets/soldiers.json enthält jede Einheit aus UNITS und ein Feldzeichen für rome und alle Gegner. Alle Bilder liegen innerhalb von assets/soldiers.png. Lies Breite und Höhe aus dem PNG-Kopf.
2. Für jeden Gegner gibt es assets/fields/<gegner>.png mit 1024 × 1024 Punkten.
3. Lege document.createElement('canvas') und matchMedia als Attrappen an. draw wirft für keine Fraktion einen Fehler, weder in der Aufstellung noch im Kampf nach 200 Takten. B ist vorher und nachher gleich.
4. Nach einem Ereignis 'death' ist auf der Spuren-Leinwand gezeichnet worden. clearTraces leert sie.
5. play vor wakeSound tut nichts und wirft keinen Fehler.

## Fertig, wenn
- beide Dateien mit den Vorlagen übereinstimmen und alle Tests bestehen.
