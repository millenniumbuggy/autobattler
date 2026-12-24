import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UNITS } from '../src/units.js';
import { makeUnit } from './helpers.js';

function createContext() {
  const target = {
    drawImages: [],
    transforms: [],
    translations: [],
    scales: [],
    fills: 0,
    fillStyles: [],
    texts: [],
    font: ''
  };
  return new Proxy(target, {
    get(object, property) {
      if (property in object) {
        return object[property];
      }
      if (property === 'measureText') {
        return (text) => {
          const match = /([\d.]+)px/.exec(object.font ?? '');
          const fontSize = match ? Number(match[1]) : 10;
          return { width: String(text).length * fontSize * 0.6 };
        };
      }
      if (property === 'drawImage') {
        return (...args) => {
          object.drawImages.push(args);
        };
      }
      if (property === 'setTransform') {
        return (...args) => {
          object.transforms.push(args);
        };
      }
      if (property === 'translate') {
        return (...args) => {
          object.translations.push(args);
        };
      }
      if (property === 'scale') {
        return (...args) => {
          object.scales.push(args);
        };
      }
      if (property === 'fillRect') {
        return () => {
          object.fills += 1;
          object.fillStyles.push(object.fillStyle);
        };
      }
      if (property === 'fillText' || property === 'strokeText') {
        return (text) => {
          object.texts.push(String(text));
        };
      }
      return () => {};
    },
    set(object, property, value) {
      object[property] = value;
      return true;
    }
  });
}

function restoreImage(descriptor) {
  if (descriptor) {
    Object.defineProperty(globalThis, 'Image', descriptor);
  } else {
    delete globalThis.Image;
  }
}

test('SPRITE_FRAMES entspricht assets/units.json und enthält jede Einheit genau einmal', async () => {
  const { SPRITE_FRAMES, SPRITE_WIDTH, SPRITE_HEIGHT } = await import('../src/sprites.js');
  const metadata = JSON.parse(readFileSync(new URL('../assets/units.json', import.meta.url), 'utf8'));
  assert.equal(SPRITE_WIDTH, 56);
  assert.equal(SPRITE_HEIGHT, 48);
  assert.deepEqual(JSON.parse(JSON.stringify(SPRITE_FRAMES)), metadata.frames);
  assert.equal(Object.keys(SPRITE_FRAMES).length, 39);
  for (const key of Object.keys(UNITS)) {
    assert.ok(SPRITE_FRAMES[key], key);
  }
  const frames = Object.values(SPRITE_FRAMES).map((frame) => frame.join(':'));
  assert.equal(new Set(frames).size, frames.length);
});

test('assets/units.png hat im Dateikopf 448 × 240 Pixel', () => {
  const png = readFileSync(new URL('../assets/units.png', import.meta.url));
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.equal(png.readUInt32BE(16), 448);
  assert.equal(png.readUInt32BE(20), 240);
});

test('Ohne Image lädt das Sprite-Blatt mit false und der Renderer nutzt den Text-Fallback', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'Image');
  delete globalThis.Image;
  try {
    const isolated = await import('../src/sprites.js?no-image');
    const first = isolated.loadSpriteSheet();
    const second = isolated.loadSpriteSheet();
    assert.strictEqual(first, second);
    assert.equal(await first, false);
    assert.equal(isolated.isSpriteSheetReady(), false);

    const { BoardRenderer } = await import('../src/renderer.js');
    const context = createContext();
    const canvas = { width: 1024, height: 640, getContext: () => context };
    const renderer = new BoardRenderer(canvas);
    const unit = makeUnit('unit-rome', 'player', 'light', 9, 3, { unitKey: 'rome_javelin' });
    const state = { phase: 'resolving', initiative: null, units: [unit] };
    renderer.render(state);
    assert.equal(renderer.width, 1024);
    assert.equal(renderer.height, 640);
    assert.equal(canvas.width, 2048);
    assert.equal(canvas.height, 1280);
    assert.deepEqual(context.transforms[0], [2, 0, 0, 2, 0, 0]);
    assert.equal(context.fillStyles.includes('#3d5a39'), true);
    assert.equal(context.fillStyles.includes('#263d35') || context.fillStyles.includes('#2d473b'), false);
    assert.equal(context.drawImages.length, 0);
    assert.equal(context.texts.includes('Speerwerfer'), true);
  } finally {
    restoreImage(descriptor);
  }
});

test('Ein geladenes Bild wird einmal geladen und mit richtigen Ausschnitten und Spiegelung gezeichnet', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'Image');
  let instances = 0;
  globalThis.Image = class {
    constructor() {
      instances += 1;
    }

    set src(value) {
      this.url = value;
      this.onload();
    }
  };
  try {
    const sprites = await import('../src/sprites.js');
    const first = sprites.loadSpriteSheet();
    const second = sprites.loadSpriteSheet();
    assert.strictEqual(first, second);
    assert.equal(await first, true);
    assert.equal(await second, true);
    assert.equal(instances, 1);
    assert.equal(sprites.isSpriteSheetReady(), true);

    const { BoardRenderer } = await import('../src/renderer.js');
    const context = createContext();
    const renderer = new BoardRenderer({ width: 1024, height: 640, getContext: () => context });
    const roman = makeUnit('unit-rome', 'player', 'light', 0, 0, { unitKey: 'rome_javelin' });
    const enemy = makeUnit('unit-enemy', 'enemy', 'heavy', 0, 2, { unitKey: 'gaul_warrior' });
    const state = { phase: 'resolving', initiative: null, enemyFaction: 'gauls', units: [roman, enemy] };
    renderer.render(state);
    assert.equal(context.drawImages.length, 2);
    const romanCall = context.drawImages.find((args) => args[1] === 0 && args[2] === 0);
    const enemyCall = context.drawImages.find((args) => args[1] === 56 && args[2] === 48);
    assert.deepEqual(romanCall.slice(1), [0, 0, 56, 48, 964, 1, 56, 48]);
    assert.deepEqual(enemyCall.slice(1), [56, 48, 56, 48, 0, 0, 56, 48]);
    assert.equal(context.translations.some((args) => args[0] === 1020 && args[1] === 129), true);
    assert.equal(context.scales.filter((args) => args[0] === -1 && args[1] === 1).length, 1);
    assert.equal(context.imageSmoothingEnabled, false);
  } finally {
    restoreImage(descriptor);
  }
});

test('Wippen und horizontaler Ausfallschritt folgen dem Animationsfortschritt und pausieren bei reduzierter Bewegung', async () => {
  const imageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'Image');
  const mediaDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia');
  try {
    const sprites = await import('../src/sprites.js');
    if (!sprites.isSpriteSheetReady()) {
      globalThis.Image = class {
        set src(value) {
          this.url = value;
          this.onload();
        }
      };
      assert.equal(await sprites.loadSpriteSheet(), true);
    }
    restoreImage(imageDescriptor);
    const { BoardRenderer } = await import('../src/renderer.js');
    const context = createContext();
    const renderer = new BoardRenderer({ width: 1024, height: 640, getContext: () => context });
    const roman = makeUnit('unit-rome', 'player', 'light', 0, 0, { unitKey: 'rome_javelin' });
    const enemy = makeUnit('unit-enemy', 'enemy', 'heavy', 0, 2, { unitKey: 'gaul_warrior' });
    const state = { phase: 'resolving', initiative: null, enemyFaction: 'gauls', units: [roman, enemy] };
    const drawPosition = (unit, attackProgress, motionProgress) => {
      context.drawImages.length = 0;
      context.translations.length = 0;
      renderer.drawUnit(unit, false, state, attackProgress, motionProgress);
      return unit.side === 'enemy'
        ? { x: context.translations.at(-1)[0], y: context.translations.at(-1)[1] }
        : { x: context.drawImages[0][5], y: context.drawImages[0][6] };
    };
    assert.deepEqual(drawPosition(roman, 0, null), { x: 964, y: 1 });
    assert.deepEqual(drawPosition(roman, 0, 0.25), { x: 964, y: -1 });
    assert.deepEqual(drawPosition(roman, 0.5, null), { x: 969, y: 1 });
    assert.deepEqual(drawPosition(enemy, 0.5, null), { x: 1015, y: 129 });
    globalThis.matchMedia = () => ({ matches: true });
    assert.deepEqual(drawPosition(roman, 0.5, 0.25), { x: 964, y: 1 });
  } finally {
    restoreImage(imageDescriptor);
    if (mediaDescriptor) {
      Object.defineProperty(globalThis, 'matchMedia', mediaDescriptor);
    } else {
      delete globalThis.matchMedia;
    }
  }
});

test('Die Zellenumrechnung stimmt in beide Richtungen für alle 160 Felder', async () => {
  const { boardCellRect, getCellFromEvent } = await import('../src/renderer.js');
  const canvas = {
    width: 2048,
    height: 1280,
    getBoundingClientRect() {
      return { left: 10, top: 20, width: 1024, height: 640 };
    }
  };
  assert.deepEqual(boardCellRect(15, 0), { x: 0, y: 0, width: 64, height: 64 });
  assert.deepEqual(boardCellRect(0, 9), { x: 960, y: 576, width: 64, height: 64 });
  for (let row = 0; row < 16; row += 1) {
    for (let col = 0; col < 10; col += 1) {
      const rect = boardCellRect(row, col);
      const cell = getCellFromEvent(canvas, {
        clientX: 10 + rect.x + rect.width / 2,
        clientY: 20 + rect.y + rect.height / 2
      });
      assert.deepEqual(cell, { row, col }, `Feld ${row}:${col}`);
    }
  }
});
