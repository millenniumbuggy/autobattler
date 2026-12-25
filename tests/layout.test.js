import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const templateHtml = readFileSync(new URL('../prompts/vorlage-index.html', import.meta.url), 'utf8');
const templateCss = readFileSync(new URL('../prompts/vorlage-styles.css', import.meta.url), 'utf8');

test('Die Vorlagen bleiben unverändert, alle IDs sind eindeutig und der neue Aufbau ist korrekt', () => {
  assert.equal(html, templateHtml);
  assert.equal(css, templateCss);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  const columnStart = html.indexOf('<aside class="command-column">');
  const columnEnd = html.indexOf('</aside>', columnStart);
  const commandTable = html.indexOf('id="commandTable"');
  const unitPanel = html.indexOf('<section class="panel unit-panel"');
  const battlePanel = html.indexOf('<section class="panel battle-panel"');
  assert.ok(columnStart >= 0 && columnEnd > columnStart);
  assert.ok(commandTable > columnStart && commandTable < columnEnd);
  assert.ok(unitPanel > columnStart && unitPanel < columnEnd);
  assert.ok(battlePanel > columnEnd);
});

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

test('CommandTable hat keine feste Höhe und das Feld nutzt die neue variable Spaltenbreite', () => {
  const commandRules = [...css.matchAll(/\.command-table(?:[.:][a-z-]+(?:\([^)]*\))?)*\s*\{([^}]*)\}/g)];
  assert.ok(commandRules.length > 0);
  for (const rule of commandRules) {
    assert.doesNotMatch(rule[1], /(?:min-|max-)?height\s*:/);
  }
  assert.ok(css.includes('--field: min(100vw - 460px, (100vh - 150px) * 1.6)'));
  assert.ok(css.includes('grid-template-columns: minmax(412px, 560px) max(640px, var(--field))'));
  assert.ok(css.includes('@media (max-width: 1099px)'));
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

test('Kartenhand, Pausenhilfe und Pixelgrafiken erfüllen die neuen Größen- und Textvorgaben', () => {
  assert.equal(html.includes('id="cardPanel"'), true);
  assert.equal(html.includes('id="cardHand"'), true);
  assert.equal(html.includes('Deine Truppen marschieren geradeaus. Mit Karten lenkst du sie. Zieh eine Karte auf eine Einheit.'), true);
  assert.equal(html.includes('<strong>Befehlspausen:</strong>'), true);
  assert.equal(html.includes('<strong>5 Karten</strong>'), true);
  assert.equal(html.includes('<strong>3 Karten</strong>'), true);
  assert.equal(html.includes('<strong>Weiter kämpfen</strong>'), true);
  assert.match(css, /\.card-hand\s*\{[^}]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/s);
  assert.match(css, /\.command-card\s*\{[^}]*grid-template-rows: 78px auto minmax\(3.6em, 1fr\);[^}]*touch-action: none;/s);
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

test('Kaderzeilen und Reservestatistiken nutzen den neuen Umbruch und behalten Klassenfarben', () => {
  assert.match(css, /\.lower-panels\s*\{[^}]*grid-column: 1 \/ -1;[^}]*grid-template-columns: minmax\(0, 2fr\) minmax\(300px, 1fr\);/s);
  assert.match(css, /\.roster-card\s*\{[^}]*grid-template-columns: 48px minmax\(0, 1fr\) repeat\(4, auto\);[^}]*white-space: nowrap;/s);
  assert.match(css, /\.roster-card strong\s*\{[^}]*overflow: hidden;[^}]*text-overflow: ellipsis;/s);
  assert.match(css, /\.reserve-card span\s*\{[^}]*white-space: nowrap;/s);
  for (const type of ['light', 'heavy', 'archer', 'cavalry']) {
    assert.ok(css.includes(`.reserve-${type}`));
    assert.ok(css.includes(`.roster-${type}`));
  }
});
