import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

test('Die Feldüberschriften entfallen, Hinweiszeile, Reserve und Kaderumbau bleiben', () => {
  assert.equal(html.includes('Das Schlachtfeld'), false);
  assert.equal(html.includes('Alea iacta est'), false);
  assert.equal(html.includes('id="deploymentOrder"'), true);
  assert.equal(html.includes('id="boardInstruction"'), true);
  assert.equal(html.includes('id="reservePanel"'), true);
  assert.equal(html.includes('Reserve: 4 Einheiten bleiben draußen'), true);
  assert.equal(html.includes('id="cadreControls"'), true);
  assert.equal(html.includes('Kader aus 12 Einheiten'), true);
});

test('CommandTable und höhenabhängiges Feld erfüllen die 200-, 950- und 480-px-Vorgaben', () => {
  assert.match(css, /\.command-table\s*\{[^}]*height: 200px;[^}]*min-height: 200px;[^}]*max-height: 200px;/s);
  assert.ok(css.includes('max(768px, calc(160vh - 688px))'));
  const widthAt = (height) => Math.min(1100, Math.max(768, 1.6 * height - 688));
  const fieldHeightAt = (height) => widthAt(height) * 10 / 16;
  assert.equal(fieldHeightAt(950), 520);
  assert.equal(fieldHeightAt(900), 480);
  assert.equal(fieldHeightAt(800), 480);
  assert.ok(fieldHeightAt(950) >= 480);
  assert.ok(css.includes('@media (min-width: 1200px)'));
});

test('Hilfetext und Drag-Styles nennen Schwelle, Touch-Verhalten und Ghost', () => {
  assert.equal(html.includes('Ziehen und Ablegen'), true);
  assert.equal(html.includes('<strong>6 px</strong>'), true);
  assert.equal(html.includes('Der Zwei-Klick-Weg und die Tastaturbedienung bleiben erhalten.'), true);
  assert.match(css, /\.board-wrap,\s*#gameCanvas,\s*\.reserve-card,\s*\.roster-card\.draggable-reserve\s*\{[^}]*touch-action: none;/s);
  assert.match(css, /\.drag-ghost\s*\{[^}]*pointer-events: none;[^}]*opacity: 0.55;[^}]*transform: translate\(-50%, -50%\) scale\(1.08\);/s);
  assert.equal(css.includes('.reserve-panel.drag-target-valid'), true);
  assert.equal(css.includes('.reserve-panel.drag-target-invalid'), true);
});

test('Kartenhand, Pausenhilfe und Pixelgrafiken erfüllen die Größen- und Textvorgaben', () => {
  assert.equal(html.includes('id="cardPanel"'), true);
  assert.equal(html.includes('id="cardHand"'), true);
  assert.equal(html.includes('Deine Truppen marschieren geradeaus. Mit Karten lenkst du sie. Zieh eine Karte auf eine Einheit.'), true);
  assert.equal(html.includes('<strong>Befehlspausen:</strong>'), true);
  assert.equal(html.includes('<strong>5 Karten</strong>'), true);
  assert.equal(html.includes('<strong>3 Karten</strong>'), true);
  assert.equal(html.includes('<strong>Weiter kämpfen</strong>'), true);
  assert.match(css, /\.command-card\s*\{[^}]*flex: 0 0 126px;[^}]*width: 126px;[^}]*height: 170px;[^}]*touch-action: none;/s);
  assert.match(css, /\.command-card-image\s*\{[^}]*width: 78px;[^}]*height: 78px;[^}]*image-rendering: pixelated;/s);
  assert.equal(css.includes('.round-track .round-pause'), true);
});

test('Der Hilfetext erklärt jede Geländeart in einer eigenen Zeile und die neue Karte', () => {
  for (const label of ['Hügel:', 'Wald:', 'Fluss:', 'Furt:']) {
    assert.equal(html.includes(`<strong>${label}</strong>`), true, label);
  }
  assert.equal(html.includes('Jede Partie bekommt eine neue, vor der Aufstellung sichtbare Karte.'), true);
  assert.equal(html.includes('aktueller Karte mit eigenem <strong>mapRngState</strong>'), true);
});

test('Kaderzeilen und Reservestatistiken brechen nicht um und haben Klassenfarben', () => {
  assert.match(css, /\.roster-columns,\s*\.roster\s*\{\s*grid-template-columns: minmax\(0, 1fr\);/);
  assert.match(css, /\.roster-card\s*\{[^}]*grid-template-columns: 40px minmax\(90px, 1fr\) repeat\(4, max-content\);[^}]*white-space: nowrap;/s);
  assert.match(css, /\.roster\s*\{[^}]*overflow-x: auto;/s);
  assert.match(css, /\.roster-card span\s*\{[^}]*white-space: nowrap;/s);
  for (const type of ['light', 'heavy', 'archer', 'cavalry']) {
    assert.ok(css.includes(`.reserve-${type}`));
    assert.ok(css.includes(`.roster-${type}`));
  }
});
