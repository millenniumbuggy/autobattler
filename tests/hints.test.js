import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HINTS, nextHint, reportTroops } from '../src/hints.js';
import { emptyStore, loadStore, saveStore } from '../src/storage.js';

function settings() { return { hints: true, seen: [] }; }
function planning(battle = 1) {
  return { battle, sides: [{ troops: [], offers: [], gold: 0 }, { troops: [], offers: [], gold: 0 }] };
}
function fighting(troops = []) {
  return { time: 5, orders: [{}, { key: 'storm', until: 10 }], usedOrders: [[], ['storm']], troops };
}
function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem(key) { return data.has(key) ? data.get(key) : null; },
    setItem(key, value) { data.set(key, String(value)); }
  };
}

test('48.1: Erste Aufstellung zeigt place, nach dem Anwerben flank und danach null', () => {
  const state = planning(); const options = settings();
  assert.equal(nextHint({ phase: 'plan', state, scene: null, settings: options, recruited: false }), 'place');
  options.seen.push('place');
  assert.equal(nextHint({ phase: 'plan', state, scene: null, settings: options, recruited: true }), 'flank');
  options.seen.push('flank');
  assert.equal(nextHint({ phase: 'plan', state, scene: null, settings: options, recruited: true }), null);
});

test('48.2: Mit hints false kommt in keiner Phase ein Hinweis', () => {
  const options = { hints: false, seen: [] };
  assert.equal(nextHint({ phase: 'plan', state: planning(), scene: null, settings: options, recruited: false }), null);
  assert.equal(nextHint({ phase: 'fight', state: planning(), scene: fighting(), settings: options }), null);
});

test('48.3: Ein gesehener Schlüssel kommt nicht noch einmal', () => {
  const options = settings(); options.seen.push('place');
  assert.equal(nextHint({ phase: 'plan', state: planning(), scene: null, settings: options, recruited: false }), null);
  options.seen.push('shields');
  assert.equal(nextHint({ phase: 'fight', state: planning(), scene: fighting(), settings: options }), null);
});

test('48.4: shields nur während des gegnerischen Sturms und mit freiem eigenem Befehl', () => {
  const state = planning(); const scene = fighting(); const options = settings();
  assert.equal(nextHint({ phase: 'fight', state, scene, settings: options }), 'shields');
  scene.usedOrders[0].push('shields');
  assert.equal(nextHint({ phase: 'fight', state, scene, settings: options }), null);
  scene.usedOrders[0] = []; scene.time = 10;
  assert.equal(nextHint({ phase: 'fight', state, scene, settings: options }), null);
  scene.time = 5; scene.orders[1].key = 'rally';
  assert.equal(nextHint({ phase: 'fight', state, scene, settings: options }), null);
});

test('48.5: Der Bericht sortiert nach Schaden und zeigt höchstens sechs Trupps je Seite', () => {
  const troops = Array.from({ length: 16 }, (_, id) => ({ id, side: id % 2, dealt: Math.floor(id / 2) * 10, kills: id, alive: 6, size: 10 }));
  const outcome = { troops }; const before = JSON.stringify(outcome);
  const [rome, enemy] = reportTroops(outcome);
  assert.equal(rome.length, 6); assert.equal(enemy.length, 6);
  assert.deepEqual(rome.map((troop) => troop.dealt), [70, 60, 50, 40, 30, 20]);
  assert.deepEqual(enemy.map((troop) => troop.dealt), [70, 60, 50, 40, 30, 20]);
  assert.equal(JSON.stringify(outcome), before);
});

test('48.6: storm verlangt erste Schlacht, verbrauchten Gegnersturm und strikt über 40 Prozent Kampf', () => {
  const state = planning(); const options = settings();
  const troops = Array.from({ length: 5 }, (_, id) => ({ id, side: 0, state: id < 2 ? 'fight' : 'march' }));
  const scene = fighting(troops); scene.orders[1].until = 0;
  assert.equal(nextHint({ phase: 'fight', state, scene, settings: options }), null);
  troops[2].state = 'fight';
  const before = JSON.stringify({ state, scene, options });
  assert.equal(nextHint({ phase: 'fight', state, scene, settings: options }), 'storm');
  assert.equal(JSON.stringify({ state, scene, options }), before);
  state.battle = 2;
  assert.equal(nextHint({ phase: 'fight', state, scene, settings: options }), null);
});

test('48.7: rally ab drei fliehenden Trupps, grow nach der Verstärkung und level beim Aufstieg', () => {
  const options = settings(); const state = planning();
  const troops = Array.from({ length: 3 }, (_, id) => ({ id, side: 0, state: 'flight' }));
  const scene = fighting(troops); scene.orders[1].until = 0; scene.usedOrders[1] = [];
  assert.equal(nextHint({ phase: 'fight', state, scene, settings: options }), 'rally');
  troops.pop();
  assert.equal(nextHint({ phase: 'fight', state, scene, settings: options }), null);
  state.battle = 2; state.sides[0].offers = ['gold']; state.sides[0].gold = 100;
  state.sides[0].troops = [{ key: 'rome_legionary', level: 1, xp: 3.6 }];
  assert.equal(nextHint({ phase: 'plan', state, scene: null, settings: options }), null);
  state.sides[0].offers = [];
  assert.equal(nextHint({ phase: 'plan', state, scene: null, settings: options }), 'grow');
  options.seen.push('grow'); state.battle = 3; state.sides[0].gold = 100;
  state.sides[0].troops = [{ key: 'rome_legionary', level: 1, xp: 0 }];
  assert.equal(nextHint({ phase: 'plan', state, scene: null, settings: options }), null);
  state.sides[0].troops[0].xp = 3.6;
  assert.equal(nextHint({ phase: 'plan', state, scene: null, settings: options }), 'level');
});

test('48.8: HINTS enthält exakt die sieben Texte und das Modul bleibt DOM-frei', () => {
  assert.deepEqual({ ...HINTS }, {
    place: 'Tippe eine Einheit an und dann ein Feld in deiner Zone. Mit der Maus kannst du sie auch ziehen.',
    flank: 'Reiter dürfen links und rechts weiter vorn stehen. Bist du fertig, geht es mit "Zum Angriff!" los.',
    shields: 'Er stürmt! Schilde hoch halbiert jetzt seinen Schaden.',
    storm: 'Jetzt lohnt sich dein Sturm.',
    rally: 'Sammeln holt fliehende Trupps zurück.',
    grow: 'Sein altes Heer bleibt stehen, wo es war. Wirb an, was dagegen stark ist.',
    level: 'Der grüne Pfeil zeigt: Dieser Trupp hat genug Erfahrung für die nächste Stufe.'
  });
  const source = readFileSync(new URL('../src/hints.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /document|window|localStorage|Math\.random|\bDate\b/);
});

test('48.10: Index und App enthalten Hinweisstufe, Berichtschalter und Verlusttipps', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const stage = html.slice(html.indexOf('<section class="stage"'), html.indexOf('</section>'));
  assert.ok(stage.includes('<div class="hint" id="hint" role="status" hidden>'));
  assert.ok(stage.includes('<button type="button">Verstanden</button><button type="button">Keine Hinweise</button>'));
  const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.ok(app.includes('reportTroops(result)'));
  assert.ok(app.includes('<button type="button" class="plain">Bericht</button>'));
  assert.ok(app.includes('report.hidden = !report.hidden'));
  assert.ok(app.includes('if (result.winner !== 0 && hardest)'));
  assert.ok(app.includes('Am härtesten traf dich:'));
  assert.ok(app.includes('Schwach gegen ${NOTES[hardest.key][1]}'));
  assert.ok(app.includes('database.settings.seen.push(key)'));
  assert.ok(app.includes('hintUntil = clock + 6'));
  assert.ok(app.includes("if (phase !== 'fight') saveStore(database)"));
  assert.ok(app.includes("if (phase === 'fight') saveStore(database)"));
});

test('48.9: settings.seen fehlt beim Laden als leere Liste und wird validiert gespeichert', () => {
  assert.deepEqual(emptyStore().settings.seen, []);
  const raw = { version: 2, campaign: null, progress: {}, veterans: [], settings: { hints: true } };
  assert.deepEqual(loadStore(memoryStorage({ 'caesars-feldzug-2': JSON.stringify(raw) })).settings.seen, []);
  const storage = memoryStorage(); const store = emptyStore();
  store.settings.seen = ['place', 'place', 7, 'unbekannt', 'flank'];
  assert.equal(saveStore(store, storage), true);
  assert.deepEqual(loadStore(storage).settings.seen, ['place', 'flank']);
});
