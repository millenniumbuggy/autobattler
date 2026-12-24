import test from 'node:test';
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { BoardRenderer, boardCellRect } from '../src/renderer.js';
import { paintTerrain, toScreenCells } from '../src/terrain-art.js';
import { paintTerrain as paintTemplate, toScreenCells as toScreenCellsTemplate } from '../prompts/vorlage-gelaende.js';

function plainCells() {
  return Array.from({ length: 16 }, () => '..........');
}

function variedCells() {
  return Array.from({ length: 16 }, (_, row) => Array.from({ length: 10 }, (_, col) => {
    if (row >= 6 && row <= 8 && col >= 3 && col <= 5) return '~';
    if (row === 4 && col === 4) return 'W';
    if (row === 10 && col === 7) return 'H';
    if (row === 7 && col === 1) return 'f';
    return '.';
  }).join(''));
}

function createContext() {
  const target = {
    fills: [],
    strokes: [],
    images: [],
    pixelWrites: [],
    strokeStyles: [],
    lineWidths: [],
    operations: [],
    texts: []
  };
  return new Proxy(target, {
    get(object, property) {
      if (property in object) return object[property];
      if (property === 'fillRect') {
        return (...args) => {
          object.fills.push({ color: object.fillStyle, args });
          object.operations.push({ type: 'fill', color: object.fillStyle });
        };
      }
      if (property === 'strokeRect') {
        return (...args) => {
          object.strokes.push({ color: object.strokeStyle, args, lineWidth: object.lineWidth });
          object.operations.push({ type: 'zone-stroke', color: object.strokeStyle });
        };
      }
      if (property === 'drawImage') {
        return (...args) => {
          object.images.push(args);
          object.operations.push({ type: 'image' });
        };
      }
      if (property === 'putImageData') {
        return (...args) => object.pixelWrites.push(args);
      }
      if (property === 'stroke') {
        return () => {
          object.strokeStyles.push(object.strokeStyle);
          object.lineWidths.push(object.lineWidth);
          object.operations.push({ type: 'grid', color: object.strokeStyle });
        };
      }
      if (property === 'fillText' || property === 'strokeText') {
        return (text) => {
          object.texts.push(String(text));
          object.operations.push({ type: 'text' });
        };
      }
      if (property === 'measureText') {
        return (text) => ({ width: String(text).length * 6 });
      }
      return () => {};
    },
    set(object, property, value) {
      object[property] = value;
      return true;
    }
  });
}

function restoreGlobal(name, descriptor) {
  if (descriptor) {
    Object.defineProperty(globalThis, name, descriptor);
  } else {
    delete globalThis[name];
  }
}

test('Auftrag 36, Fall 1: Gleiche Karte und Startwert sind pixelidentisch, ein anderer Startwert nicht', () => {
  const cells = variedCells();
  const screen = toScreenCells(cells);
  assert.deepEqual(screen, toScreenCellsTemplate(cells));
  const first = paintTerrain(screen, 123456);
  const second = paintTerrain(screen, 123456);
  const template = paintTemplate(toScreenCellsTemplate(cells), 123456);
  const different = paintTerrain(screen, 123457);
  assert.equal(Buffer.compare(Buffer.from(first.data), Buffer.from(second.data)), 0);
  assert.equal(Buffer.compare(Buffer.from(first.data), Buffer.from(template.data)), 0);
  assert.notEqual(Buffer.compare(Buffer.from(first.data), Buffer.from(different.data)), 0);
});

test('Auftrag 36, Fall 2: Das Bild ist 1024 × 640 groß und überall deckend', () => {
  const image = paintTerrain(toScreenCells(plainCells()), 99);
  assert.equal(image.width, 1024);
  assert.equal(image.height, 640);
  assert.equal(image.data.length, 1024 * 640 * 4);
  for (let index = 3; index < image.data.length; index += 4) {
    assert.equal(image.data[index], 255);
  }
});

test('Auftrag 36, Fall 3: Umsschlossener Fluss ist blau und freies Feld im Mittel grün', () => {
  const cells = plainCells();
  for (let row = 6; row <= 8; row += 1) {
    cells[row] = `${cells[row].slice(0, 3)}~~~${cells[row].slice(6)}`;
  }
  const image = paintTerrain(toScreenCells(cells), 1234);
  const pixel = (x, y) => {
    const index = (y * image.width + x) * 4;
    return [...image.data.slice(index, index + 3)];
  };
  const water = pixel((15 - 7) * 64 + 32, 4 * 64 + 32);
  assert.equal(water[2] > water[0], true, `Flusspixel ${water}`);
  const totals = [0, 0, 0];
  for (let y = 0; y < 64; y += 1) {
    for (let x = 15 * 64; x < 16 * 64; x += 1) {
      const color = pixel(x, y);
      for (let channel = 0; channel < 3; channel += 1) totals[channel] += color[channel];
    }
  }
  assert.equal(totals[1] > totals[0] && totals[1] > totals[2], true, `Grasmittel ${totals}`);
});

test('Auftrag 36, Fall 4: Die Offscreen-Fläche wird je Partie genau einmal gemalt', async () => {
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const previousImageData = Object.getOwnPropertyDescriptor(globalThis, 'ImageData');
  const surfaces = [];
  globalThis.document = {
    createElement(tagName) {
      assert.equal(tagName, 'canvas');
      const context = createContext();
      const canvas = { width: 0, height: 0, getContext: () => context };
      surfaces.push({ canvas, context });
      return canvas;
    }
  };
  globalThis.ImageData = class {
    constructor(data, width, height) {
      this.data = data;
      this.width = width;
      this.height = height;
    }
  };
  try {
    const context = createContext();
    const renderer = new BoardRenderer({ width: 0, height: 0, getContext: () => context });
    const terrain = { kind: 'plain', cells: plainCells(), seed: 77 };
    const state = { phase: 'deployment', initiative: null, units: [], terrain };
    const preparation = renderer.prepareTerrain(terrain);
    assert.strictEqual(renderer.prepareTerrain(terrain), preparation);
    renderer.render(state);
    assert.equal(surfaces[0].context.pixelWrites.length, 0);
    assert.equal(context.images.some((args) => args[0] === surfaces[0].canvas), false);
    assert.equal(await preparation, true);
    assert.equal(surfaces.length, 1);
    assert.equal(surfaces[0].canvas.width, 1024);
    assert.equal(surfaces[0].canvas.height, 640);
    assert.equal(surfaces[0].context.pixelWrites.length, 1);
    renderer.render(state);
    renderer.render(state);
    assert.equal(surfaces[0].context.pixelWrites.length, 1);
    assert.equal(context.images.filter((args) => args[0] === surfaces[0].canvas).length, 2);
    assert.equal(context.imageSmoothingEnabled, false);

    const nextTerrain = { ...terrain, cells: [...terrain.cells] };
    const nextPreparation = renderer.prepareTerrain(nextTerrain);
    assert.notStrictEqual(nextPreparation, preparation);
    assert.equal(await nextPreparation, true);
    assert.equal(surfaces.length, 2);
    assert.equal(surfaces[0].context.pixelWrites.length, 1);
    assert.equal(surfaces[1].context.pixelWrites.length, 1);
  } finally {
    restoreGlobal('document', previousDocument);
    restoreGlobal('ImageData', previousImageData);
  }
});

test('Auftrag 36, Fall 5: Ohne Zeichenfläche bleiben die Farbflächen spielbar', async () => {
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const previousImageData = Object.getOwnPropertyDescriptor(globalThis, 'ImageData');
  delete globalThis.document;
  delete globalThis.ImageData;
  try {
    const context = createContext();
    const renderer = new BoardRenderer({ width: 0, height: 0, getContext: () => context });
    const cells = plainCells();
    cells[5] = '...W......';
    const terrain = { kind: 'woods', cells, seed: 5 };
    const state = { phase: 'deployment', initiative: null, units: [], terrain };
    assert.equal(await renderer.prepareTerrain(terrain), false);
    renderer.render(state);
    const rect = boardCellRect(5, 3);
    assert.equal(context.fills.some((fill) => (
      fill.color === 'rgba(38, 66, 43, 0.58)' && JSON.stringify(fill.args) === JSON.stringify([rect.x, rect.y, 64, 64])
    )), true);
    assert.equal(context.images.length, 0);
  } finally {
    restoreGlobal('document', previousDocument);
    restoreGlobal('ImageData', previousImageData);
  }
});

test('Raster ist fein und die Zonen folgen ihm nur außerhalb des Kampfs', () => {
  const terrain = { kind: 'plain', cells: plainCells(), seed: 1 };
  const deploymentContext = createContext();
  const deploymentRenderer = new BoardRenderer({ width: 0, height: 0, getContext: () => deploymentContext });
  deploymentRenderer.render({ phase: 'deployment', initiative: null, units: [], terrain });
  assert.equal(deploymentContext.fills.some((fill) => ['#263d35', '#2d473b'].includes(fill.color)), false);
  const gridIndex = deploymentContext.strokeStyles.indexOf('rgba(10, 20, 12, 0.22)');
  assert.equal(gridIndex >= 0, true);
  assert.equal(deploymentContext.lineWidths[gridIndex], 1);
  assert.equal(deploymentContext.fills.some((fill) => fill.color === 'rgba(112, 158, 91, 0.10)'), true);
  assert.equal(deploymentContext.fills.some((fill) => fill.color === 'rgba(201, 79, 69, 0.10)'), true);
  const firstGridOperation = deploymentContext.operations.findIndex((operation) => operation.type === 'grid');
  const firstZoneOperation = deploymentContext.operations.findIndex((operation) => operation.color === 'rgba(112, 158, 91, 0.10)');
  assert.equal(firstGridOperation < firstZoneOperation, true);
  assert.equal(deploymentContext.strokes.some((stroke) => stroke.color === '#70985b'), true);
  assert.equal(deploymentContext.strokes.some((stroke) => stroke.color === '#c94f45'), true);

  const combatContext = createContext();
  const combatRenderer = new BoardRenderer({ width: 0, height: 0, getContext: () => combatContext });
  combatRenderer.render({ phase: 'resolving', initiative: null, units: [], terrain });
  assert.equal(combatContext.strokeStyles.includes('rgba(10, 20, 12, 0.22)'), true);
  assert.equal(combatContext.fills.some((fill) => ['rgba(112, 158, 91, 0.10)', 'rgba(201, 79, 69, 0.10)'].includes(fill.color)), false);
  assert.equal(combatContext.strokes.some((stroke) => ['#70985b', '#c94f45'].includes(stroke.color)), false);
});
