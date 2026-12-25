# Auftrag 38: Oberfläche ordnen

Voraussetzung: Auftrag 37 (Commit 8b55bb3). Betroffen sind index.html, styles.css, src/app.js, src/renderer.js, src/cards.js, src/engine.js, src/factions.js, src/terrain.js, docs/BALANCE_REPORT.md, Tests und Dokumentation. An Kampfregeln und Werten ändert sich nichts, mit der einen Ausnahme in Abschnitt 5.

## Warum
Das Spiel wurde im Browser geprüft. Die Regeln stimmen, aber die Bedienung unter dem Feld ist zu eng: Der Knopf "Weiter kämpfen" ist halb abgeschnitten, von fünf Karten sind nur vier ganz zu sehen, die Schlachtordnungen sind anfangs verdeckt, Texte liegen übereinander, und die Kaderlisten überlappen.
Neuer Aufbau: links Befehle und Truppendetails, rechts daneben groß das Feld, alles Übrige darunter.

## 1. Vorlagen übernehmen
- prompts/vorlage-index.html ersetzt index.html vollständig.
- prompts/vorlage-styles.css ersetzt styles.css vollständig.
Beide sind im Browser bei 1920 × 950, 1600 × 950, 1366 × 650, 900 × 1100 und 390 × 844 px geprüft. Alle IDs sind erhalten. Ändere nichts daran. Fehlt eine Regel, die dein Code braucht, ergänze sie am Ende und nenne sie im Bericht.

## 2. src/app.js
- showGameScreen scrollt nach oben: globalThis.scrollTo?.(0, 0).
- deploymentOrder zeigt in jeder Phase "Kartenname · Lage", zum Beispiel "Flusstal · Befehlspause 2 vor Runde 6". Lage je Phase:
  | deployment, aiPlanning | "Vercingetorix stellt zuerst auf" oder "Du stellst zuerst auf" |
  | adjustment | "Bonusverschiebung nach dem Wurf" |
  | orders | "Befehlspause 2 vor Runde 6" |
  | resolving | "Kampfrunde 7 von 20" |
  | gameover | "Partie beendet" |
- Statusmeldungen, die nur den Hinweis wiederholen, entfallen (setStatus('')): nach der Planung der gegnerischen Aufstellung samt Rechenzeit, zu Beginn jeder Befehlspause und bei der Richtungswahl für Schwenken. Eine leere Meldung blendet das CSS aus.
- Hinweise (instructionText):
  | orders, ohne Auswahl | "Zieh bis zu 3 Karten auf deine Einheiten, höchstens eine je Einheit. Ohne Karte marschieren sie geradeaus." |
  | orders, Karte gewählt | Der letzte Satz lautet "Ein Klick auf eine gespielte Karte nimmt sie zurück." |
  | resolving | "Der Kampf läuft bis zur nächsten Befehlspause." |
  | deployment, Gegner sichtbar, ohne Auswahl | "Zieh Einheiten aus der Reserve aufs Feld oder wähle eine Schlachtordnung." |
- Reservekarten: Bild, Name, "Stufe 1" und in einer eigenen Zeile "8 LP · 3 Schaden".
- Truppendetails: Die Schadensrechnung, in der Aufstellung die Formationsübersicht, steht direkt unter Bild und Name, vor den Werten. Vor dem Namen des Ziels steht "gegen".
- Einzahl: "darfst eine Einheit verschieben", "Noch eine Verschiebung".

## 3. src/renderer.js
Die Boni sind auf dem Feld bisher nicht lesbar. Ersetze die Zeichen in drawFormationMarkers durch kleine Schilder mit Zahl: gelb mit Schwert für Angriff, blau mit Schild für Schutz.
```js
drawBonusPlate(ctx, x, y, scale, icon, value) {
  const width = 22 * scale;
  const height = 12 * scale;
  ctx.fillStyle = '#101915';
  ctx.fillRect(x - scale, y - scale, width + 2 * scale, height + 2 * scale);
  ctx.fillStyle = icon === 'sword' ? '#f3d37a' : '#9fd7ff';
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = '#101915';
  if (icon === 'sword') {
    ctx.fillRect(x + 4 * scale, y + 2 * scale, 2 * scale, 5 * scale);
    ctx.fillRect(x + 2 * scale, y + 7 * scale, 6 * scale, scale);
    ctx.fillRect(x + 4 * scale, y + 8 * scale, 2 * scale, 2 * scale);
  } else {
    ctx.fillRect(x + 2 * scale, y + 2 * scale, 6 * scale, 5 * scale);
    ctx.fillRect(x + 3 * scale, y + 7 * scale, 4 * scale, scale);
    ctx.fillRect(x + 4 * scale, y + 8 * scale, 2 * scale, 2 * scale);
  }
  ctx.font = `bold ${10 * scale}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${icon === 'sword' ? '+' : '−'}${value}`, x + 15 * scale, y + height / 2 + 0.5 * scale);
}
```
- Reihenfolge von oben nach unten: Schlachtreihe Schwert und Schild, Reiterkeil Schwert 1, Gedeckte Schützen Schild 1. Lage: Rom x + size - 27 * scale, Gegner x + 5 * scale, erstes Schild bei y + 15 * scale, jedes weitere 14 * scale tiefer.
- Das Schildzeichen für haltende Einheiten bleibt.
- Lebensbalken: über fast die ganze Breite (x + 2 bis x + size - 2), 5 px hoch, Füllung 3 px. Das Namensband rückt 2 px nach oben und ist 11 px hoch.
- Geplante Wege und ihre Pfeile: Linienstärke 5 statt 3.
- Richtungswahl beim Schwenken: Die beiden wählbaren Nachbarfelder bekommen eine goldene Fläche, rgba(243, 211, 122, 0.55), 6 px Abstand zum Rand. Darüber liegt der Pfeil in #fff3cf mit Stärke 6.

## 4. Texte
Karten:
| schwenken | 3 Felder nach links oder rechts, dann geradeaus |
| halten | Bleibt stehen, 1 Schaden weniger von vorn |
| eilmarsch | 1 Feld je Runde mehr |
| zurueckfallen | 2 Felder zurück, dann warten |
| sturmangriff | Nächster Nahkampf: 2 Schaden mehr |
| ansporn | Einheit und direkte Nachbarn: 1 Schaden mehr |
| schilde_hoch | 2 Schaden weniger aus der Ferne, 1 im Nahkampf |
| versorgen | Heilt 3 LP, wenn kein Gegner daneben steht |

Meldungen in src/engine.js benutzen shortName und kommen ohne "wird" aus, weil die langen Namen Mehrzahl sind:
| Verschieben | "Römer: Legionär auf I2." |
| Aus der Reserve | "Römer: Legionär aus der Reserve auf I2." |
| Tausch | "Römer: Legionär auf I2, Kreter in die Reserve." |
| Bonusverschiebung | "Römer: Legionär auf I2. Noch übrig: 2." |
| Verlust | "Römer: Legionär vernichtet." |
| Sichelwagen | "Pontier: Sichelwagen zerschellt im Sichelangriff." |

Zwei Hinweise in src/factions.js passen nicht mehr zu den Kampfwerten:
| gauls | Die Adelsreiter überrennen Fußtruppen. Die Vierte Linie hält sie mit ihrem Speerwall auf. |
| germans | Die Speerträger halten deine Reiter auf. Greif sie mit Infanterie oder von der Seite an. |

Schwierigkeit der Fraktionen nach der Messung: Germanen 1, Gallier 2, Britannier 3, Pompeianer 4, Numider 4, Pontier 5, Parther 5.
In src/terrain.js entfällt der Zusatz "(Type archer)".

## 5. Elefanten
Auftrag 33 sperrt nur durchgehende Elefanten. Zurzeit nehmen Elefanten nie Karten an. Prüfe deshalb rampageActive statt der Fähigkeit.

## 6. Balance
Ändere keine Werte. Eine Nachmessung mit 14 Serien je Fraktion (Normal, 0:0, thumb, dein Skript, unveränderter Startwert) ergab keine Markierung mehr. Die zwölf Markierungen im Bericht kamen also von der kleinen Stichprobe. Ergänze das in docs/BALANCE_REPORT.md als eigenen Abschnitt:
| Fraktion | Siege | Richtwert |
| Gallier | 4,57 | 5,1 |
| Germanen | 5,14 | 5,4 |
| Britannier | 4,36 | 4,7 |
| Pompeianer | 3,64 | 4,0 |
| Pontier | 3,07 | 4,1 |
| Numider | 4,29 | 4,2 |
| Parther | 3,93 | 3,7 |

## Tests
Etwa 15 alte Tests prüfen Texte, Pixelzahlen oder CSS-Regeln, die sich hier ändern. Passe nur diese Erwartungen an. Ergänze:
1. index.html enthält jede ID genau einmal. commandTable und unit-panel liegen in command-column, das Feld nicht.
2. styles.css enthält keine feste Höhe für command-table.
3. Bonusschilder: Eine Dreierreihe zeichnet je Einheit "+2" und "−2", ein gedeckter Schütze nur "−1".
4. Ein gesunder Elefant nimmt "Eilmarsch" an, ein durchgehender nicht.
5. Zu Beginn jeder Befehlspause ist die Statusmeldung leer, und deploymentOrder nennt Karte, Pause und Runde.
6. Ziehen einer Karte und Klick auf ein goldenes Nachbarfeld wählen die Schwenkrichtung, wie bisher.

## Fertig, wenn
- npm test und npm run check bestehen,
- README.md und docs/GAME_DESIGN.md den neuen Aufbau, die Schilder und die Texte beschreiben,
- prompts/FORTSCHRITT.md den Auftrag und die angepassten Tests nennt,
- alles als "38: Oberfläche ordnen" im Arbeitsbranch liegt.
