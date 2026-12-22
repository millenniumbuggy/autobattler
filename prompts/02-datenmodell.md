# Auftrag: Datenmodell für Einheiten und Fraktionen

Voraussetzung: Kampfregeln v2 sind umgesetzt.

Bisher gibt es nur vier Klassen und fest eingebaute Gallier. Künftig besteht jede Armee aus konkreten Einheiten einer Fraktion. Der Spieler führt immer Rom und spielt eine Serie aus 10 Partien gegen eine gewählte Fraktion. Dieser Auftrag baut nur die Struktur. Die Werte der Einheiten bleiben zunächst die heutigen Klassenwerte.

## Was gleich bleibt
- Eine Serie hat 10 Partien gegen dieselbe Fraktion.
- Beide Armeen behalten während der Serie EP, Stufen und Kills. Vernichtete Einheiten kehren zur nächsten Partie zurück.
- Wer mehr Partien gewinnt, gewinnt die Serie. Bei gleich vielen Siegen entscheidet wie bisher die EP-Summe.
- Jede neue Serie beginnt für beide Seiten auf Stufe 1 ohne EP.

## Neue Dateien

src/units.js exportiert UNITS und getUnitDef(unit). Eine Einheit hat diese Felder:
- key, faction, type (Klasse), name, shortName (höchstens 12 Zeichen), hp, damage, range, movement
- ability: null oder ein Objekt wie { id: 'charge', bonus: 1 }. In diesem Auftrag überall null.
- abilityName: optional, ersetzt in der Oberfläche den Namen der Fähigkeit
- description: ein Satz für die Oberfläche
getUnitDef(unit) liefert UNITS[unit.unitKey]. Fehlt unitKey, liefert es die Klassenwerte aus UNIT_TYPES. So funktionieren die bestehenden Testhelfer weiter. Vermeide Importkreise zwischen data.js und units.js.

src/factions.js exportiert FACTIONS, FACTION_ORDER (die gegnerischen Fraktionen in Anzeigereihenfolge) und getFaction(key). Eine Fraktion hat:
- key, name ("Gallier"), adjective ("gallische", passend zu "die gallische Formation"), land ("Gallien")
- palette: { P, M, W, B } wie heute in PALETTES
- commander, years, theatre: Feldherr, Zeitangabe und Schauplatz
- intro: ein bis zwei Sätze zur Lage. hint: ein taktischer Tipp.
- army: genau 8 Objekte { unit, row, col } als Startaufstellung
- limits: Höchstzahl je Einheit in der Armee, zum Beispiel { gaul_javelin: 3 }. Dieser Wert wird erst später für den Truppentausch des Gegners genutzt.
Rom bekommt nur key, name, adjective, land und palette.

## Vorläufige Daten
- Rom: rome_javelin (light), rome_legionary (heavy), rome_cretan_archer (archer), rome_gallic_rider (cavalry), alle mit den Werten ihrer Klasse.
- Gallier: gaul_javelin, gaul_warrior, gaul_archer, gaul_noble_rider, alle mit den Werten ihrer Klasse, je zweimal in der heutigen Standardformation.
- FACTION_ORDER enthält vorerst nur gauls. Spätere Aufträge ergänzen die übrigen Fraktionen.

## Engine
- createCampaign bekommt den Parameter enemyFaction mit dem Standardwert 'gauls' und speichert ihn in state.enemyFaction.
- Jede Einheit im Roster und auf dem Feld trägt unitKey und type. createActiveUnits kopiert zusätzlich ability aus der Definition auf die aktive Einheit.
- Das gegnerische Roster entsteht aus army der Fraktion. IDs bleiben im Muster side-type-nummer, nummeriert je Klasse nach der Reihenfolge in army.
- getMaxHp und getUnitStats nutzen getUnitDef statt UNIT_TYPES.
- Kein Code darf erwarten, dass eine gegnerische Armee aus genau zwei Einheiten jeder Klasse besteht. Es gibt Fraktionen ohne leichte oder schwere Infanterie.

## KI-Aufstellung
planAiDeployment nutzt die Plätze aus army. Innerhalb derselben unitKey bekommen Einheiten mit höherer Stufe, dann mehr EP, dann kleinerer ID die zuerst genannten Plätze.

## Oberfläche
- Ersetze alle fest eingebauten Nennungen von Galliern, gallisch und Gallien in src/ und index.html durch Name, Adjektiv oder Land der aktuellen Fraktion. Suche danach mit grep. Titel und Überschrift heißen neutral "Caesars Feldzüge".
- Die Angabe "40 v. Chr." ist falsch, Caesar starb 44 v. Chr. Zeige stattdessen Feldherr, Schauplatz und Zeit der aktuellen Fraktion.
- Ersetze in sichtbaren Texten "Kampagne" durch "Serie" und "Schlacht" durch "Partie", wo die einzelne von 10 Partien gemeint ist.
- Roster-Karten zeigen shortName der Einheit.
- renderer.js nimmt die Farben aus FACTIONS. Sprites werden zuerst unter unitKey gesucht, dann unter der Klasse.

## Tests
1. Für jede Fraktion in FACTION_ORDER: army hat 8 Einheiten auf verschiedenen Feldern in Reihe 0 bis 2, alle Einheiten existieren in UNITS und gehören zur Fraktion, keine überschreitet limits.
2. createCampaign mit enemyFaction 'gauls' baut das gegnerische Roster aus army.
3. Eine unbekannte Fraktion wirft einen Fehler mit deutscher Meldung.
4. EP und Stufen beider Seiten bleiben über zwei Partien erhalten und sind in einer neuen Serie wieder auf Anfang.
5. In src/engine.js, src/app.js, src/ai.js und index.html kommt "Gallier" nicht mehr vor.

## Fertig, wenn
sich eine Serie gegen die Gallier genauso spielt wie vor diesem Auftrag und eine neue Fraktion nur noch Daten in units.js und factions.js sowie Sprites braucht.
