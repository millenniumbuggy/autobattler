# Auftrag 32: Ziehen und Ablegen

Voraussetzung: Auftrag 31. Betroffen sind src/app.js, src/renderer.js, ein neues Modul src/drag.js, styles.css, Tests und Dokumentation. Spielregeln ändern sich nicht.

## Verhalten
- Aufstellung: Einheit aus der Reserve auf das Feld ziehen, auf dem Feld verschieben, auf eine eigene Einheit ziehen (Plätze tauschen), aus dem Feld in die Reserve ziehen. Zieht man eine Reservekarte auf eine Einheit auf dem Feld, tauschen beide.
- Bonusverschiebung nach dem Wurf: eigene Einheit auf ein erlaubtes Nachbarfeld ziehen.
- Ab Auftrag 33 benutzen Befehlskarten dasselbe Modul.

## Umsetzung
- Benutze Pointer Events (pointerdown, pointermove, pointerup, pointercancel), nicht die HTML5-Drag-API. Damit funktionieren Maus, Stift und Finger gleich.
- Ein Ziehen beginnt erst nach 6 px Bewegung. Darunter ist es ein Klick. Der bisherige Weg mit zwei Klicks bleibt vollständig erhalten, auch für die Tastatur.
- Während des Ziehens folgt das Bild der Einheit dem Zeiger, leicht vergrößert und halb durchsichtig. Am alten Platz bleibt ein blasser Umriss. Das Zielfeld leuchtet golden, wenn das Ablegen erlaubt ist, sonst rot. Erlaubte Felder sind schwach markiert.
- Während des Ziehens zeigt das Feld schon die Formationen, die sich beim Loslassen ergeben: goldenes Band, Schwert und Schild.
- Loslassen auf einem verbotenen Feld, Escape oder pointercancel bringt die Einheit zurück, ohne Fehlermeldung.
- setPointerCapture auf dem Element, auf dem das Ziehen beginnt. touch-action: none auf dem Spielfeld und auf ziehbaren Karten, damit die Seite nicht mitscrollt.
- Während der Computer plant oder ein Kampf läuft, beginnt kein Ziehen.
- src/drag.js enthält die reine Logik ohne DOM: Zustand, Schwelle, erlaubte Ziele, Ergebnis. src/app.js verbindet sie mit den Ereignissen.

## Tests
1. 5 px Bewegung sind ein Klick, 7 px ein Ziehen.
2. Reserve auf freies Feld, Reserve auf Einheit, Feld auf Feld, Feld auf Einheit, Feld auf Reserve.
3. Ein verbotenes Ziel und Escape lassen den Zustand unverändert.
4. Bonusverschiebung per Ziehen zählt genau einmal.
5. Während aiPlanning beginnt kein Ziehen.
6. Der Weg mit zwei Klicks funktioniert weiter.

## Fertig, wenn
- die Tests bestehen,
- README.md und der Hilfetext das Ziehen nennen.
