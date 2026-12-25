import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stepBattle } from '../src/battle.js';
import { ENEMIES, ROSTERS, UNITS } from '../src/catalog.js';
import { createCampaign, prepareBattle } from '../src/campaign.js';
import { play } from '../src/sound.js';
import { createView } from '../src/view.js';

const sheet = JSON.parse(readFileSync(new URL('../assets/soldiers.json', import.meta.url), 'utf8'));

function pngSize(url) {
  const data = readFileSync(url);
  assert.equal(data.toString('hex', 0, 8), '89504e470d0a1a0a');
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
}

function context() {
  const target = { operations: [], cleared: false };
  return new Proxy(target, {
    get(object, property) {
      if (property in object) return object[property];
      if (property === 'clearRect') return (...args) => {
        object.operations.push({ method: property, args });
        object.cleared = true;
      };
      if (property === 'drawImage') return (...args) => {
        object.operations.push({ method: property, args });
        object.cleared = false;
      };
      return (...args) => object.operations.push({ method: property, args });
    },
    set(object, property, value) {
      object[property] = value;
      return true;
    }
  });
}

function installDom(t) {
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const previousMatchMedia = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia');
  const canvases = [];
  const makeCanvas = () => {
    const canvas = { width: 300, height: 150, context: context() };
    canvas.getContext = () => canvas.context;
    canvases.push(canvas);
    return canvas;
  };
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: (tag) => {
    assert.equal(tag, 'canvas');
    return makeCanvas();
  } } });
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: true }) });
  t.after(() => {
    if (previousDocument) Object.defineProperty(globalThis, 'document', previousDocument);
    else delete globalThis.document;
    if (previousMatchMedia) Object.defineProperty(globalThis, 'matchMedia', previousMatchMedia);
    else delete globalThis.matchMedia;
  });
  return { canvases, makeCanvas };
}

function art() {
  const size = pngSize(new URL('../assets/soldiers.png', import.meta.url));
  const image = { ...size };
  return { ...sheet, image, white: image, shade: image, field: async () => ({ width: 1024, height: 1024 }) };
}

function snapshot(B) {
  return JSON.stringify(B, (key, value) => {
    if (typeof value === 'function') return undefined;
    if (ArrayBuffer.isView(value)) return Array.from(value);
    return value;
  });
}

test('44.1: Sprite-Katalog ist vollständig und alle Frames liegen im PNG', () => {
  const { width, height } = pngSize(new URL('../assets/soldiers.png', import.meta.url));
  assert.equal(sheet.order.length, 6);
  for (const key of Object.keys(UNITS)) {
    const [gx, gy] = sheet.units[key] ?? [];
    assert.ok(Number.isInteger(gx) && Number.isInteger(gy), `${key} fehlt`);
    assert.ok(gx >= 0 && gy >= 0 && (gx + 6) * sheet.frame <= width && (gy + 1) * sheet.frame <= height, `${key} liegt außerhalb`);
  }
  for (const key of ['rome', ...Object.keys(ROSTERS).filter((faction) => faction !== 'rome')]) {
    const [gx, gy] = sheet.standards[key] ?? [];
    assert.ok(Number.isInteger(gx) && Number.isInteger(gy), `${key} Feldzeichen fehlt`);
    assert.ok(gx >= 0 && gy >= 0 && (gx + 2) * sheet.frame <= width && (gy + 1) * sheet.frame <= height, `${key} Feldzeichen liegt außerhalb`);
  }
});

test('44.2: Jede Fraktion hat ein Feldbild mit 1024 × 1024 Punkten', () => {
  for (const faction of Object.keys(ROSTERS).filter((key) => key !== 'rome')) {
    assert.deepEqual(pngSize(new URL(`../assets/fields/${faction}.png`, import.meta.url)), { width: 1024, height: 1024 });
  }
});

test('44.3: draw funktioniert in Aufstellung und Kampf für alle Fraktionen ohne Zustandsänderung', async (t) => {
  const { makeCanvas } = installDom(t);
  for (const enemy of Object.keys(ROSTERS).filter((key) => key !== 'rome')) {
    const state = createCampaign({ enemy, pack: 'legion', seed: 2 });
    const B = prepareBattle(state, 7);
    const view = createView(makeCanvas(), art());
    await view.setField(enemy, state.mirror, ENEMIES[enemy].color, ENEMIES[enemy].commander);
    let before = snapshot(B);
    assert.doesNotThrow(() => view.draw(B, 1, { planning: true, state, now: 0 }), enemy);
    assert.equal(snapshot(B), before, `${enemy}: Aufstellung verändert B`);
    for (let tick = 0; tick < 200; tick += 1) stepBattle(B);
    before = snapshot(B);
    assert.doesNotThrow(() => view.draw(B, 0.5, { now: 10, step: 0.05 }), enemy);
    assert.equal(snapshot(B), before, `${enemy}: Kampf verändert B`);
  }
});

test('44.4: Todesereignisse zeichnen Spuren und clearTraces leert die Spurenebene', async (t) => {
  const { canvases, makeCanvas } = installDom(t);
  const state = createCampaign({ enemy: 'gauls', pack: 'legion', seed: 2 });
  const B = prepareBattle(state, 7);
  const view = createView(makeCanvas(), art());
  await view.setField('gauls', state.mirror, ENEMIES.gauls.color, ENEMIES.gauls.commander);
  const traces = canvases.at(-1);
  view.absorb(B, [{ type: 'death', index: 0, x: B.x[0], y: B.y[0], troop: 0, time: 0 }]);
  assert.equal(traces.context.operations.some((operation) => operation.method === 'drawImage'), true);
  assert.equal(traces.context.cleared, false);
  view.clearTraces();
  assert.equal(traces.context.cleared, true);
  assert.deepEqual(traces.context.operations.at(-1), { method: 'clearRect', args: [0, 0, 1024, 1024] });
});

test('44.5: play vor wakeSound ist ein sicherer No-op', () => {
  assert.doesNotThrow(() => play('clash'));
});
