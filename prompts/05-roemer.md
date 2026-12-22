# Auftrag: Römische Einheiten und feste Armee

Voraussetzung: Kampfregeln v2, Datenmodell und alle elf Fähigkeiten sind umgesetzt.

## Spielgefühl
Rom ist die vielseitige Armee. Der Spieler stellt vor der ersten Partie seine 8 Einheiten zusammen und behält sie über alle 10 Partien. Er lernt den Gegner kennen und darf vor jeder weiteren Partie eine einzige Einheit austauschen. Die Frage lautet: Welcher eine Tausch bringt mir jetzt am meisten?

## Einheiten (src/units.js, Fraktion rome)
Werte in der Reihenfolge LP, Schaden, Reichweite, Bewegung.

| key | Name | Kurzname | Klasse | Werte | ability |
| rome_javelin | Hilfstruppen-Speerwerfer | Speere | light | 6, 2, 2, 1 | skirmish |
| rome_antesignani | Antesignani | Vorkämpfer | light | 7, 2, 1, 1 | escort |
| rome_legionary | Legionäre | Legion | heavy | 10, 3, 1, 1 | salvo, bonus 1 |
| rome_fourth_line | Kohorte der vierten Linie | 4. Linie | heavy | 11, 3, 1, 1 | brace |
| rome_cretan_archer | Kretische Bogenschützen | Kreter | archer | 5, 2, 4, 1 | keine |
| rome_balearic_slinger | Balearische Schleuderer | Schleuderer | archer | 5, 2, 3, 1 | lead |
| rome_gallic_rider | Gallische Hilfsreiter | Gall. Reiter | cavalry | 8, 3, 1, 2 | charge, bonus 1 |
| rome_german_rider | Germanische Söldnerreiter | Germ. Reiter | cavalry | 8, 3, 1, 2 | dismount |

Beschreibungen für die Oberfläche:
- Speerwerfer: Werfen aus der Distanz und weichen aus. Gut gegen schwere Infanterie.
- Antesignani: Junge, leicht gerüstete Kämpfer. Stark direkt neben eigener Kavallerie.
- Legionäre: Werfen das Pilum und greifen dann mit dem Schwert an.
- Vierte Linie: Caesars Reserve von Pharsalos. Stoppt Reiter und Anstürme.
- Kreter: Größte Reichweite im Spiel, aber zerbrechlich.
- Schleuderer: Bleigeschosse durchschlagen schwere Rüstung.
- Gallische Reiter: Harter erster Stoß aus der Bewegung.
- Germanische Reiter: Steigen nach dem ersten Angriff ab und halten lange stand.

## Regeln für die Armee
- Die Armee hat 8 Plätze, zwei pro Klasse. Jeder Platz trägt eine der beiden Einheiten seiner Klasse. Doppelte sind erlaubt.
- Alle acht Einheiten stehen von Anfang an zur Wahl.
- Vor Partie 1 darf der Spieler alle Plätze frei besetzen. Vorgabe: je zweimal rome_javelin, rome_legionary, rome_cretan_archer und rome_gallic_rider.
- Vor jeder Partie ab Partie 2 darf er höchstens einen Platz tauschen. Nimmt er den Tausch zurück, ist er wieder frei. Mit dem Initiative-Wurf ist die Armee für diese Partie fest.
- EP, Stufe und Kills gehören zum Platz und bleiben beim Tausch erhalten.

## Engine
- Neue Funktion setUnitLoadout(state, unitId, unitKey). Sie gilt nur in der Aufstellungsphase und nur für eigene Einheiten. Verstöße gegen die Regeln oben werfen einen Fehler mit deutscher Meldung.
- Sie ändert unitKey im Roster und auf dem Feld, kopiert ability neu und füllt die LP auf das neue Maximum. ID, Position, EP, Stufe und Kills bleiben gleich.
- Der Zustand merkt sich die Armee vom Beginn der Partie, damit Tausch und Rücknahme eindeutig sind.
- Ab Partie 2 beginnt Rom mit der eigenen Aufstellung der vorigen Partie statt mit der Standardaufstellung. Gemeint ist die Aufstellung zum Zeitpunkt des Initiative-Wurfs.

## Oberfläche
- Ist in der Aufstellung eine eigene Einheit ausgewählt, zeigen die Truppendetails zwei Schaltflächen, eine pro Einheit dieser Klasse. Die aktive ist hervorgehoben. Darunter stehen Werte und Fähigkeit in Kurzform.
- Vor Partie 1 steht dort "Stelle deine Armee für die ganze Serie zusammen". Ab Partie 2 steht dort "Tausch verfügbar" oder "Tausch verbraucht: Legion gegen 4. Linie" mit einer Schaltfläche zum Zurücknehmen.
- Eine Schaltfläche "Standardaufstellung" setzt die eigenen Einheiten auf die Standardplätze zurück.
- Alles ist mit der Tastatur bedienbar.

## Optik (Sprites in src/renderer.js, 16 mal 16 Zeichen, bestehende Buchstaben P, M, W, B, A)
- Speerwerfer: kleiner Rundschild, Wurfspeer über der Schulter, kein Helmbusch.
- Antesignani: schlanke Figur im Laufschritt, kurzes Schwert, kleiner Schild.
- Legionäre: hoher rechteckiger Schild, Helm, Pilum senkrecht.
- Vierte Linie: wie Legionäre, aber Pilum schräg nach vorn gegen Reiter gerichtet.
- Kreter: Bogen, Köcher, kleiner Schild am Arm.
- Schleuderer: erhobener Arm mit Schleuder, Beutel an der Hüfte, kein Helm.
- Gallische Reiter: Reiter mit Lanze und Umhang.
- Germanische Reiter: Reiter ohne Helm, kurzer Speer, zottelige Pferdemähne.

## Tests
1. Alle acht Einheiten haben genau die Werte aus der Tabelle.
2. Vor Partie 1 lassen sich alle 8 Plätze ändern, vor Partie 2 nur einer. Der zweite Tausch wirft einen Fehler.
3. Nach Rücknahme des Tauschs ist ein anderer Tausch möglich.
4. Der Wechsel auf eine andere Klasse, eine fremde Fraktion oder nach dem Initiative-Wurf wirft einen Fehler.
5. Nach einem Tausch bleiben EP und Stufe gleich, und die LP entsprechen dem neuen Maximum.
6. Partie 2 beginnt mit Armee und Aufstellung aus Partie 1.
7. Jedes Sprite hat 16 Zeilen mit je 16 Zeichen und nur erlaubte Buchstaben. Der Test gilt auch für alle später ergänzten Sprites.
