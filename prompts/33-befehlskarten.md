# Auftrag 33: Befehlspausen und Karten

Voraussetzung: Auftrag 32. Neues Modul src/cards.js, dazu Änderungen in src/data.js, src/engine.js, src/simulation.js, src/storage.js, src/renderer.js, src/app.js, index.html, styles.css, package.json, Tests und Dokumentation. Der Computer spielt seine Karten erst ab Auftrag 34.

## Warum
Du sollst die Schlacht lenken. Vor dem Kampf und nach je fünf Runden hält sie an. Dann gibst du einzelnen Einheiten Befehle. Jeder Befehl ist eine Karte aus deiner Hand.

## Ablauf
1. Nach Wurf und Bonusverschiebungen beginnt die erste Befehlspause, danach je eine nach Runde 5, 10 und 15. PHASE_ROUNDS = 5. Neue Phase state.phase = 'orders'.
2. Zu Beginn jeder Pause enden die Wirkungen der letzten Pause. Ausnahme: Halten bleibt.
3. Jede Seite füllt ihre Hand auf HAND_SIZE = 5 Karten auf. Nicht gespielte Karten bleiben auf der Hand.
4. Du spielst höchstens CARD_PLAYS = 3 Karten, höchstens eine je Einheit. Du kannst auch keine spielen.
5. Gespielte Karten sind bis zur Bestätigung zurücknehmbar.
6. "Weiter kämpfen" bestätigt. Erst dann wirken die Karten beider Seiten, zuerst Roms, dann die des Gegners. Danach laufen fünf Runden.
7. Zu Beginn jeder Partie mischt jede Seite denselben vollen Stapel neu. Der Zufall kommt aus einem eigenen gespeicherten Zustand cardRngState.

Karten sind der einzige Weg, eine Einheit zu lenken. Ohne Karte marschiert sie geradeaus. Einzige Ausnahme: Eine haltende Einheit darfst du in jeder Pause kostenlos weitermarschieren lassen.

## Die acht Karten
| Schlüssel | Name | Anzahl | Wirkung |
| schwenken | Schwenken | 8 | Du wählst links oder rechts. Die Einheit geht bis zu 3 Felder in diese Richtung, danach geradeaus. Am Feldrand nicht spielbar. |
| halten | Halten | 3 | Sie bleibt stehen, bis du sie weiterschickst. Angriffe aus Abstand 1 von vorn machen 1 Schaden weniger. |
| eilmarsch | Eilmarsch | 3 | +1 Bewegung bis zur nächsten Pause, auch beim Anmarsch. |
| zurueckfallen | Zurückfallen | 2 | Sie geht bis zu 2 Felder rückwärts, ohne sich umzudrehen, auch aus dem Nahkampf. Danach wartet sie bis zur nächsten Pause. |
| sturmangriff | Sturmangriff | 3 | +2 Schaden beim nächsten eigenen Angriff aus Abstand 1. Verfällt in der nächsten Pause. |
| ansporn | Ansporn | 3 | Die Einheit und alle eigenen Einheiten auf den vier Nachbarfeldern machen bis zur nächsten Pause +1 Schaden. Es zählt die Stellung beim Bestätigen. |
| schilde_hoch | Schilde hoch | 2 | Bis zur nächsten Pause 2 Schaden weniger aus Abstand 2 oder mehr und 1 Schaden weniger im Nahkampf. |
| versorgen | Versorgen | 2 | Heilt 3 LP, höchstens bis zum Maximum. Nur für verwundete Einheiten, neben denen kein Gegner steht. |

Schwenken, Eilmarsch und Zurückfallen beenden Halten. Durchgehende Elefanten nehmen keine Befehle an. Links und rechts gelten aus Sicht der Einheit, wie in Auftrag 28.

## Regeln für die Bewegung
Jede Einheit hat order: null oder { type, direction, steps }.
Die Reihenfolge aus Auftrag 28 bekommt diese Ergänzungen:
- Ganz am Anfang: Zurückfallen. Sind noch Schritte übrig und ist das Feld dahinter frei, geht sie zurück, sonst steht sie. Kein anderer Punkt gilt. Nach dem letzten Schritt wartet sie.
- Punkt 1, Plänkeln: gilt nicht für haltende Einheiten.
- Nach Punkt 2: Wer hält oder wartet, bleibt stehen.
- Punkt 4, Zugriff: Bei einem laufenden Schwenk prüft die Einheit zuerst die Schwenkrichtung. Einheiten mit Reichweite über 1 prüfen dann nur diese.
- Vor Punkt 5: Bei einem laufenden Schwenk geht sie in die Schwenkrichtung. Jeder Schritt dorthin zählt. Ist das Feld von einer Einheit blockiert, wartet sie. Ist dort der Feldrand, endet der Schwenk, und sie geht in diesem Teilschritt vor.
- Eilmarsch: +1 nach der Berechnung des Marschtempos.
- Zurückfallende Einheiten blicken weiter nach vorn.

explainDamage bekommt die Einträge Sturmangriff, Ansporn, Schilde hoch und Steht fest.

## Daten
- Karten sind einzelne Objekte { id, key }. state.cards[side] = { deck, hand }. state.orders = { number, plays: { player: [], enemy: [] } }.
- Ein Spielzug ist { cardId, unitId, direction }. direction nur bei Schwenken.
- src/cards.js, ohne DOM: beginOrders(state), canPlay(state, side, play), playCard, undoCard, releaseHold(state, unitId), confirmOrders(state).
- Der Speicherstand enthält Stapel, Hand und offene Spielzüge. Nach dem Neuladen geht es in derselben Pause weiter. Die Hand des Gegners erscheint nirgends in der Oberfläche.
- simulateBattle kämpft ohne weitere Befehlspausen zu Ende. Laufende Wirkungen enden dabei zum richtigen Zeitpunkt, also vor den Runden 6, 11 und 16.

## Oberfläche
- commandTable zeigt in der Pause deine Hand: Karten 126 × 170 px mit Bild, Name und Wirkung in einem kurzen Satz. Die Bilder liegen in assets/cards.png, je 52 × 52 px, Reihenfolge in assets/cards.json. Zeige sie mit 78 × 78 px und image-rendering: pixelated.
- Karte auf eine Einheit ziehen oder Karte anklicken und dann die Einheit. Benutze src/drag.js.
- Erlaubte Einheiten leuchten, sobald eine Karte gegriffen ist.
- Schwenken: Nach dem Ablegen erscheinen an der Einheit zwei Pfeile, einer nach oben, einer nach unten. Der Klick darauf wählt die Richtung. Ist nur eine möglich, gilt sie sofort.
- Gespielte Befehle zeigt das Feld: Bewegungen als goldener Pfeil über den geplanten Weg, alles andere als kleines Kartenbild über der Einheit.
- Klick auf eine schon gespielte Karte nimmt sie zurück.
- Haltende Einheiten zeigen ein kleines Schildsymbol. In der Pause steht in Truppendetails der Knopf "Weitermarschieren".
- Rechts in commandTable: "Gespielt 1 von 3" und der Knopf "Weiter kämpfen".
- Die Rundenleiste markiert die Pausen.
- Vor der ersten Pause der ersten Serie erscheint einmal ein kurzer Hinweis, der sich wegklicken lässt: "Deine Truppen marschieren geradeaus. Mit Karten lenkst du sie. Zieh eine Karte auf eine Einheit."

## Tests
Mit den Zusatzeinheiten aus Auftrag 28, Befehl vor Runde 1. LP und Fähigkeiten aus getUnitDef.
1. Schwenken nach rechts, rome_fourth_line (12,3): (12,4), (12,5), (12,6), (11,6), (10,6). In Runde 6 (9,6).
2. Schwenken nach links, rome_fourth_line (12,1): (12,0), (11,0), (10,0).
3. Schwenken nach links, gaul_warrior (3,3): (3,4), (3,5).
4. Halten, rome_fourth_line (12,3): nach 6 Runden noch auf (12,3).
5. Eilmarsch, rome_fourth_line (14,3): (12,3), (10,3), (8,3).
6. Zurückfallen, rome_fourth_line (10,3): (11,3), (12,3), dann bis Runde 5 dort, in Runde 6 (11,3).
7. Zurückfallen aus dem Nahkampf, rome_fourth_line (5,3), gaul_nervian (4,3): Nach Runde 1 (6,3) und (4,3), beide ohne Schaden.
8. Schaden gegen gaul_nervian (4,3), Angreifer rome_legionary (5,3), der schon angegriffen hat: ohne Karte 3, mit Sturmangriff 5, gegen Schilde hoch 2, gegen Halten 2. Von (4,2) gegen Halten 5.
9. rome_cretan_archer (7,3) gegen gaul_nervian (4,3): ohne Karte 2, mit Ansporn 3, gegen Schilde hoch 1.
10. Der Stapel hat 26 Karten. Hand immer 5, höchstens 3 Züge, höchstens einer je Einheit, Rücknahme stellt alles wieder her.
11. Speichern und Laden mitten in einer Pause.
12. App-Test: eine Karte spielen, zurücknehmen, wieder spielen, weiterkämpfen. Nach Runde 5 öffnet sich die nächste Pause.

## Fertig, wenn
- die Tests bestehen,
- src/cards.js im Skript "check" steht,
- README.md, docs/GAME_DESIGN.md und der Hilfetext Pausen und Karten erklären.
