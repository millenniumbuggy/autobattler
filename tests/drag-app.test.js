import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BOARD_COLS, BOARD_ROWS, SIDES } from '../src/data.js';
import { STORAGE_KEY, loadSavedGame } from '../src/storage.js';
import { TERRAIN_KINDS } from '../src/terrain.js';

class FakeClassList {
  constructor() {
    this.values = new Set();
  }

  add(...names) {
    for (const name of names) {
      this.values.add(name);
    }
  }

  remove(...names) {
    for (const name of names) {
      this.values.delete(name);
    }
  }

  toggle(name, force) {
    if (force === undefined) {
      force = !this.values.has(name);
    }
    if (force) {
      this.values.add(name);
    } else {
      this.values.delete(name);
    }
    return force;
  }
}

function createContext() {
  const target = { operations: 0, texts: [], fills: [], strokes: [], strokeStyles: [] };
  return new Proxy(target, {
    get(object, property) {
      if (property in object) {
        return object[property];
      }
      if (property === 'measureText') {
        return (text) => ({ width: String(text).length * 7 });
      }
      if (property === 'fillText' || property === 'strokeText') {
        return (text) => {
          object.texts.push(String(text));
          object.operations += 1;
        };
      }
      if (property === 'fillRect') {
        return (...args) => {
          object.fills.push({ color: object.fillStyle, args });
          object.operations += 1;
        };
      }
      if (property === 'strokeRect') {
        return (...args) => {
          object.strokes.push({ color: object.strokeStyle, args });
          object.operations += 1;
        };
      }
      if (property === 'stroke') {
        return () => {
          object.strokeStyles.push(object.strokeStyle);
          object.operations += 1;
        };
      }
      return () => {
        object.operations += 1;
      };
    },
    set(object, property, value) {
      object[property] = value;
      return true;
    }
  });
}

class FakeElement {
  constructor(tagName = 'div') {
    this.tagName = tagName;
    this.children = [];
    this.listeners = new Map();
    this.classList = new FakeClassList();
    this.dataset = {};
    this.attributes = {};
    this.style = {};
    this.textContent = '';
    this.innerHTML = '';
    this.hidden = false;
    this.disabled = false;
    this.width = 1024;
    this.height = 640;
    this.context = createContext();
    this.rect = { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 };
    this.captureCalls = 0;
    this.captured = null;
    this.parentNode = null;
  }

  append(...children) {
    for (const child of children) {
      child.parentNode = this;
      this.children.push(child);
    }
  }

  replaceChildren(...children) {
    this.children = [];
    this.append(...children);
  }

  remove() {
    if (this.parentNode) {
      this.parentNode.children = this.parentNode.children.filter((child) => child !== this);
      this.parentNode = null;
    }
  }

  querySelector(selector) {
    if (selector !== '#unitDetailSprite') {
      return null;
    }
    this.detailSprite ??= new FakeElement('canvas');
    return this.detailSprite;
  }

  addEventListener(type, listener) {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, []);
    }
    this.listeners.get(type).push(listener);
  }

  async dispatch(type, initialization = {}) {
    const event = {
      clientX: 0,
      clientY: 0,
      pointerId: 1,
      button: 0,
      key: '',
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true;
      },
      ...initialization
    };
    for (const listener of this.listeners.get(type) ?? []) {
      await listener(event);
    }
    return event;
  }

  setAttribute(name, value) {
    this.attributes[name] = value;
  }

  getBoundingClientRect() {
    return this.rect;
  }

  getContext() {
    return this.context;
  }

  setPointerCapture(pointerId) {
    this.captureCalls += 1;
    this.captured = pointerId;
  }

  hasPointerCapture(pointerId) {
    return this.captured === pointerId;
  }

  releasePointerCapture() {
    this.captured = null;
  }
}

let importCounter = 0;

async function setup({ manualTimers = false, deferStart = false, reducedMotion = false, seed = 682 } = {}) {
  const previousDocument = globalThis.document;
  const previousSetTimeout = globalThis.setTimeout;
  const previousCrypto = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  const previousLocalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const previousMatchMedia = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia');
  const storageValues = new Map();
  const storage = {
    getItem(key) {
      return storageValues.has(key) ? storageValues.get(key) : null;
    },
    setItem(key, value) {
      storageValues.set(key, String(value));
    },
    removeItem(key) {
      storageValues.delete(key);
    }
  };
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const elements = new Map();
  for (const match of html.matchAll(/\bid="([^"]+)"/g)) {
    elements.set(match[1], new FakeElement());
  }
  const canvas = elements.get('gameCanvas');
  canvas.rect = { left: 0, top: 0, width: 1024, height: 640, right: 1024, bottom: 640 };
  elements.get('reservePanel').rect = { left: 0, top: 700, width: 1024, height: 200, right: 1024, bottom: 900 };
  const body = new FakeElement('body');
  const documentListeners = new Map();
  globalThis.document = {
    body,
    getElementById(id) {
      return elements.get(id) ?? null;
    },
    createElement(tagName) {
      return new FakeElement(tagName);
    },
    addEventListener(type, listener) {
      if (!documentListeners.has(type)) {
        documentListeners.set(type, []);
      }
      documentListeners.get(type).push(listener);
    }
  };
  const timers = [];
  globalThis.setTimeout = (callback, delay, ...args) => {
    if (manualTimers) {
      timers.push({ callback, delay, args });
    } else {
      queueMicrotask(() => callback(...args));
    }
    return timers.length;
  };
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: {
      getRandomValues(values) {
        values[0] = seed;
        return values;
      }
    }
  });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  if (reducedMotion) {
    Object.defineProperty(globalThis, 'matchMedia', {
      configurable: true,
      value: () => ({ matches: true })
    });
  }
  const restore = () => {
    globalThis.document = previousDocument;
    globalThis.setTimeout = previousSetTimeout;
    if (previousCrypto) {
      Object.defineProperty(globalThis, 'crypto', previousCrypto);
    } else {
      delete globalThis.crypto;
    }
    if (previousLocalStorage) {
      Object.defineProperty(globalThis, 'localStorage', previousLocalStorage);
    } else {
      delete globalThis.localStorage;
    }
    if (previousMatchMedia) {
      Object.defineProperty(globalThis, 'matchMedia', previousMatchMedia);
    } else {
      delete globalThis.matchMedia;
    }
  };
  const flush = async () => {
    for (let count = 0; count < 20000; count += 1) {
      if (timers.length === 0) {
        await new Promise((resolve) => setImmediate(resolve));
        if (timers.length === 0) {
          return;
        }
      }
      const timer = timers.shift();
      timer.callback(...timer.args);
      await new Promise((resolve) => setImmediate(resolve));
    }
    assert.equal(timers.length, 0, 'Timer-Warteschlange muss abarbeitbar sein');
  };
  const flushOne = async () => {
    const timer = timers.shift();
    assert.ok(timer, 'Ein Timer muss anstehen');
    timer.callback(...timer.args);
    await new Promise((resolve) => setImmediate(resolve));
  };
  try {
    importCounter += 1;
    await import(`../src/app.js?drag-app-${importCounter}`);
    const creating = elements.get('factionCards').children[0].children[8].dispatch('click');
    if (!deferStart) {
      if (manualTimers) {
        await flush();
      }
      await creating;
    }
    const campaign = () => loadSavedGame(storage).data.campaign;
    const playerUnits = () => campaign().units.filter((unit) => unit.side === SIDES.PLAYER && unit.hp > 0);
    const reserveUnits = () => {
      const current = campaign();
      return current.roster.player.filter((rosterUnit) => !current.units.some((unit) => unit.id === rosterUnit.id && unit.side === SIDES.PLAYER));
    };
    return {
      elements,
      canvas,
      body,
      documentListeners,
      storageValues,
      creating,
      flush,
      flushOne,
      pendingTimers: () => timers.map((timer) => timer.delay),
      restore,
      campaign,
      playerUnits,
      reserveUnits,
      raw: () => storageValues.get(STORAGE_KEY),
      reserveCard(unitId) {
        const index = reserveUnits().findIndex((unit) => unit.id === unitId);
        assert.ok(index >= 0, `Reservekarte für ${unitId}`);
        return elements.get('reserveList').children[index];
      }
    };
  } catch (error) {
    restore();
    throw error;
  }
}

function cellEvent(row, col) {
  return {
    clientX: (BOARD_ROWS - 1 - row + 0.5) * 64,
    clientY: (col + 0.5) * 64
  };
}

function freeCell(campaign) {
  for (let row = BOARD_ROWS - 3; row < BOARD_ROWS; row += 1) {
    for (let col = 0; col < BOARD_COLS; col += 1) {
      if (!campaign.units.some((unit) => unit.hp > 0 && unit.row === row && unit.col === col)) {
        return { row, col };
      }
    }
  }
  throw new Error('Kein freies Aufstellungsfeld');
}

function freeNeighbor(campaign, unit) {
  for (const [rowOffset, colOffset] of [[-1, 0], [0, -1], [0, 1], [1, 0]]) {
    const row = unit.row + rowOffset;
    const col = unit.col + colOffset;
    if (row >= 0 && row < BOARD_ROWS && col >= 0 && col < BOARD_COLS && !campaign.units.some((candidate) => candidate.hp > 0 && candidate.row === row && candidate.col === col)) {
      return { row, col };
    }
  }
  throw new Error('Kein freies Nachbarfeld');
}

async function completeDrag(env, source, start, end) {
  await source.dispatch('pointerdown', { ...start, pointerId: 9 });
  assert.equal(source.captured, 9);
  await source.dispatch('pointermove', { clientX: start.clientX + 7, clientY: start.clientY, pointerId: 9 });
  assert.equal(env.body.children.some((child) => child.className === 'drag-ghost'), true);
  assert.equal(env.canvas.classList.values.has('is-dragging'), true);
  if (source !== env.canvas) {
    assert.equal(source.classList.values.has('drag-source'), true);
  }
  await source.dispatch('pointermove', { ...end, pointerId: 9 });
  const up = source.dispatch('pointerup', { ...end, pointerId: 9 });
  const click = source.dispatch('click', { ...end, pointerId: 9 });
  await up;
  await click;
  assert.equal(env.body.children.some((child) => child.className === 'drag-ghost'), false);
  assert.equal(env.canvas.classList.values.has('is-dragging'), false);
  assert.equal(source.captured, null);
}

async function escapeDrag(env, source, start, end) {
  await source.dispatch('pointerdown', { ...start, pointerId: 11 });
  await source.dispatch('pointermove', { ...end, pointerId: 11 });
  for (const listener of env.documentListeners.get('keydown') ?? []) {
    await listener({ key: 'Escape', preventDefault() {} });
  }
  const up = source.dispatch('pointerup', { ...end, pointerId: 11 });
  const click = source.dispatch('click', { ...end, pointerId: 11 });
  await up;
  await click;
}

test('Feldeinheit auf freies Feld und Feldeinheit auf eigene Einheit ziehen tauschen korrekt', async () => {
  const env = await setup();
  try {
    const first = env.playerUnits()[0];
    const target = freeCell(env.campaign());
    await completeDrag(env, env.canvas, cellEvent(first.row, first.col), cellEvent(target.row, target.col));
    let moved = env.campaign().units.find((unit) => unit.id === first.id);
    assert.deepEqual([moved.row, moved.col], [target.row, target.col]);
    assert.equal(env.playerUnits().length, 8);

    const current = env.campaign();
    const moving = current.units.find((unit) => unit.id === first.id);
    const other = env.playerUnits().find((unit) => unit.id !== first.id);
    const movingPosition = { row: moving.row, col: moving.col };
    const otherPosition = { row: other.row, col: other.col };
    await completeDrag(env, env.canvas, cellEvent(movingPosition.row, movingPosition.col), cellEvent(otherPosition.row, otherPosition.col));
    moved = env.campaign().units.find((unit) => unit.id === first.id);
    const swapped = env.campaign().units.find((unit) => unit.id === other.id);
    assert.deepEqual([moved.row, moved.col], [otherPosition.row, otherPosition.col]);
    assert.deepEqual([swapped.row, swapped.col], [movingPosition.row, movingPosition.col]);
    assert.equal(env.playerUnits().length, 8);
  } finally {
    env.restore();
  }
});

test('Feld in die Reserve und Reserve auf freies Feld ziehen erhalten die Acht-Einheiten-Regel', async () => {
  const env = await setup();
  try {
    const unit = env.playerUnits()[0];
    const oldPosition = { row: unit.row, col: unit.col };
    await completeDrag(env, env.canvas, cellEvent(unit.row, unit.col), { clientX: 30, clientY: 760 });
    assert.equal(env.playerUnits().length, 7);
    assert.equal(env.campaign().units.some((candidate) => candidate.id === unit.id), false);
    assert.equal(env.elements.get('reserveList').children.length, 5);
    const card = env.reserveCard(unit.id);
    await completeDrag(env, card, { clientX: 30, clientY: 760 }, cellEvent(oldPosition.row, oldPosition.col));
    assert.equal(env.playerUnits().length, 8);
    const deployed = env.campaign().units.find((candidate) => candidate.id === unit.id);
    assert.deepEqual([deployed.row, deployed.col], [oldPosition.row, oldPosition.col]);
    assert.equal(env.elements.get('reserveList').children.length, 4);
  } finally {
    env.restore();
  }
});

test('Reserve auf eine eigene Feldeinheit ziehen tauscht aktiv und Reserve', async () => {
  const env = await setup();
  try {
    const reserve = env.reserveUnits()[0];
    const target = env.playerUnits()[0];
    await completeDrag(env, env.reserveCard(reserve.id), { clientX: 30, clientY: 760 }, cellEvent(target.row, target.col));
    const current = env.campaign();
    const deployed = current.units.find((unit) => unit.id === reserve.id);
    assert.deepEqual([deployed.row, deployed.col], [target.row, target.col]);
    assert.equal(current.units.some((unit) => unit.id === target.id), false);
    assert.equal(env.playerUnits().length, 8);
    assert.equal(env.elements.get('reserveList').children.length, 4);
  } finally {
    env.restore();
  }
});

test('Verbotenes Ziel, Escape und pointercancel lassen Speicherstand und Status unverändert', async () => {
  const env = await setup();
  try {
    const unit = env.playerUnits()[0];
    const start = cellEvent(unit.row, unit.col);
    const enemy = env.campaign().units.find((candidate) => candidate.side === SIDES.ENEMY && candidate.hp > 0);
    const raw = env.raw();
    const status = env.elements.get('statusMessage').textContent;
    await completeDrag(env, env.canvas, start, cellEvent(enemy.row, enemy.col));
    assert.equal(env.raw(), raw);
    assert.equal(env.elements.get('statusMessage').textContent, status);
    await escapeDrag(env, env.canvas, start, cellEvent(13, 0));
    assert.equal(env.raw(), raw);
    assert.equal(env.elements.get('statusMessage').textContent, status);
    await env.canvas.dispatch('pointerdown', { ...start, pointerId: 12 });
    await env.canvas.dispatch('pointermove', { ...cellEvent(13, 0), pointerId: 12 });
    await env.canvas.dispatch('pointercancel', { ...cellEvent(13, 0), pointerId: 12 });
    const up = env.canvas.dispatch('pointerup', { ...cellEvent(13, 0), pointerId: 12 });
    const click = env.canvas.dispatch('click', { ...cellEvent(13, 0), pointerId: 12 });
    await up;
    await click;
    assert.equal(env.raw(), raw);
    assert.equal(env.elements.get('statusMessage').textContent, status);
    assert.equal(env.body.children.length, 0);
  } finally {
    env.restore();
  }
});

test('Bonusverschiebung per Ziehen zählt trotz nativem Klick genau einmal', async () => {
  const env = await setup();
  try {
    await env.elements.get('endTurnButton').dispatch('click');
    assert.equal(env.elements.get('phaseValue').textContent, 'Initiative');
    assert.equal(env.elements.get('actionsValue').textContent, '3');
    const unit = env.playerUnits()[0];
    const target = freeNeighbor(env.campaign(), unit);
    await completeDrag(env, env.canvas, cellEvent(unit.row, unit.col), cellEvent(target.row, target.col));
    assert.equal(env.elements.get('actionsValue').textContent, '2');
    assert.match(env.elements.get('statusMessage').textContent, /Noch übrig: 2/);
    assert.match(env.elements.get('initiativeText').textContent, /noch 2 von 3 Einheiten verschieben/);
  } finally {
    env.restore();
  }
});

test('Der letzte Bonuszug verwendet die Einzahl in Status und Initiative', async () => {
  const env = await setup();
  try {
    await env.elements.get('endTurnButton').dispatch('click');
    const first = env.playerUnits()[0];
    const firstTarget = freeNeighbor(env.campaign(), first);
    await completeDrag(env, env.canvas, cellEvent(first.row, first.col), cellEvent(firstTarget.row, firstTarget.col));
    const second = env.playerUnits().find((unit) => unit.id !== first.id);
    const target = freeNeighbor(env.campaign(), second);
    await completeDrag(env, env.canvas, cellEvent(second.row, second.col), cellEvent(target.row, target.col));
    assert.equal(env.elements.get('actionsValue').textContent, '1');
    assert.equal(env.elements.get('initiativeText').textContent.includes('darfst eine Einheit verschieben'), true);
    assert.equal(env.elements.get('boardInstruction').textContent.includes('Noch eine Verschiebung.'), true);
  } finally {
    env.restore();
  }
});

test('5 px bleiben ein Klick und der bisherige Zwei-Klick-Weg funktioniert weiter', async () => {
  const env = await setup();
  try {
    const unit = env.playerUnits()[0];
    const start = cellEvent(unit.row, unit.col);
    const raw = env.raw();
    await env.canvas.dispatch('pointerdown', { ...start, pointerId: 15 });
    await env.canvas.dispatch('pointermove', { clientX: start.clientX + 5, clientY: start.clientY, pointerId: 15 });
    assert.equal(env.body.children.length, 0);
    const up = env.canvas.dispatch('pointerup', { clientX: start.clientX + 5, clientY: start.clientY, pointerId: 15 });
    const click = env.canvas.dispatch('click', { clientX: start.clientX + 5, clientY: start.clientY, pointerId: 15 });
    await up;
    await click;
    assert.match(env.elements.get('statusMessage').textContent, /ausgewählt/);
    assert.equal(env.raw(), raw);
    const target = freeCell(env.campaign());
    await env.canvas.dispatch('click', cellEvent(target.row, target.col));
    const moved = env.campaign().units.find((candidate) => candidate.id === unit.id);
    assert.deepEqual([moved.row, moved.col], [target.row, target.col]);
  } finally {
    env.restore();
  }
});

test('Während Computerplanung und Kampf nimmt das Canvas keinen Drag auf', async () => {
  const env = await setup({ manualTimers: true, deferStart: true });
  try {
    await env.canvas.dispatch('pointerdown', { ...cellEvent(13, 5), pointerId: 20 });
    assert.equal(env.canvas.captureCalls, 0);
    await env.flush();
    await env.creating;
    const rolling = env.elements.get('endTurnButton').dispatch('click');
    await env.flush();
    await rolling;
    assert.equal(env.elements.get('phaseValue').textContent, 'Initiative');
    await env.elements.get('endTurnButton').dispatch('click');
    assert.equal(env.elements.get('phaseValue').textContent, 'Befehlspause');
    const fighting = env.elements.get('endTurnButton').dispatch('click');
    for (let guard = 0; env.elements.get('phaseValue').textContent !== 'Automatischer Kampf' && guard < 10000; guard += 1) {
      await env.flushOne();
    }
    assert.equal(env.elements.get('phaseValue').textContent, 'Automatischer Kampf');
    await env.canvas.dispatch('pointerdown', { ...cellEvent(13, 5), pointerId: 21 });
    assert.equal(env.canvas.captureCalls, 0);
    await env.flush();
    await fighting;
  } finally {
    env.restore();
  }
});

test('Eine Karte wird auf eine Einheit gezogen und Schwenken über einen Richtungspfeil gewählt', async () => {
  const env = await setup();
  try {
    await env.elements.get('endTurnButton').dispatch('click');
    await env.elements.get('endTurnButton').dispatch('click');
    assert.equal(env.elements.get('phaseValue').textContent, 'Befehlspause');
    const card = env.elements.get('cardHand').children.find((candidate) => candidate.dataset.cardKey === 'schwenken');
    assert.ok(card);
    const target = env.playerUnits().find((unit) => unit.unitKey === 'rome_legionary');
    await completeDrag(env, card, { clientX: 30, clientY: 30 }, cellEvent(target.row, target.col));
    assert.equal(env.campaign().orders.plays.player.length, 0);
    assert.equal(env.elements.get('statusMessage').textContent, '');
    assert.equal(env.canvas.context.fills.some((fill) => (
      fill.color === 'rgba(243, 211, 122, 0.55)' && fill.args[2] === 52 && fill.args[3] === 52
    )), true);
    assert.equal(env.canvas.context.strokeStyles.includes('#fff3cf'), true);
    await env.canvas.dispatch('click', cellEvent(target.row, target.col + 1));
    assert.equal(env.campaign().orders.plays.player.length, 1);
    assert.deepEqual(env.campaign().orders.plays.player[0], {
      cardId: card.dataset.cardId,
      unitId: target.id,
      direction: 'rechts'
    });
  } finally {
    env.restore();
  }
});

test('Auftrag 33, Fall 12: Karte spielen, zurücknehmen, erneut spielen und nach Runde 5 pausieren', async () => {
  const env = await setup();
  try {
    await env.elements.get('endTurnButton').dispatch('click');
    assert.equal(env.elements.get('phaseValue').textContent, 'Initiative');
    await env.elements.get('endTurnButton').dispatch('click');
    assert.equal(env.elements.get('phaseValue').textContent, 'Befehlspause');
    assert.equal(env.elements.get('initiativeText').textContent, 'Wurf 4 : 1');
    assert.equal(env.elements.get('statusMessage').textContent, '');
    assert.equal(env.elements.get('deploymentOrder').textContent, `${TERRAIN_KINDS[env.campaign().terrain.kind]} · Befehlspause 1 vor Runde 1`);
    assert.equal(env.elements.get('boardInstruction').textContent, 'Zieh bis zu 3 Karten auf deine Einheiten, höchstens eine je Einheit. Ohne Karte marschieren sie geradeaus.');
    assert.equal(env.elements.get('cardPanel').hidden, false);
    assert.equal(env.elements.get('cardHand').children.length, 5);
    assert.equal(env.elements.get('cardHand').children.every((card) => card.dataset.cardId.startsWith('card-player-')), true);
    assert.equal(env.elements.get('cardHint').hidden, false);
    assert.equal(readFileSync(new URL('../index.html', import.meta.url), 'utf8').includes('Deine Truppen marschieren geradeaus. Mit Karten lenkst du sie. Zieh eine Karte auf eine Einheit.'), true);
    const card = env.elements.get('cardHand').children.find((candidate) => candidate.dataset.cardKey === 'halten');
    assert.ok(card);
    assert.equal(card.children[0].width, 78);
    assert.equal(card.children[0].height, 78);
    const target = env.playerUnits().find((unit) => unit.unitKey === 'rome_legionary');
    await card.dispatch('click');
    assert.equal(env.elements.get('boardInstruction').textContent.endsWith('Ein Klick auf eine gespielte Karte nimmt sie zurück.'), true);
    await env.canvas.dispatch('click', cellEvent(target.row, target.col));
    assert.equal(env.campaign().orders.plays.player.length, 1);
    assert.equal(env.campaign().orders.plays.player[0].cardId, card.dataset.cardId);
    assert.equal(env.elements.get('cardHand').children.find((candidate) => candidate.dataset.cardId === card.dataset.cardId).className.includes('played'), true);
    await env.elements.get('cardHand').children.find((candidate) => candidate.dataset.cardId === card.dataset.cardId).dispatch('click');
    assert.equal(env.campaign().orders.plays.player.length, 0);
    await env.elements.get('cardHand').children.find((candidate) => candidate.dataset.cardId === card.dataset.cardId).dispatch('click');
    await env.canvas.dispatch('click', cellEvent(target.row, target.col));
    assert.equal(env.campaign().orders.plays.player.length, 1);
    await env.elements.get('cardHintDismiss').dispatch('click');
    assert.equal(env.elements.get('cardHint').hidden, true);
    await env.elements.get('endTurnButton').dispatch('click');
    assert.equal(env.elements.get('phaseValue').textContent, 'Befehlspause');
    assert.equal(env.elements.get('roundValue').textContent, '6');
    assert.equal(env.campaign().orders.number, 2);
    assert.equal(env.elements.get('statusMessage').textContent, '');
    assert.equal(env.elements.get('deploymentOrder').textContent, `${TERRAIN_KINDS[env.campaign().terrain.kind]} · Befehlspause 2 vor Runde 6`);
    assert.equal(env.campaign().cards.player.hand.length, 5);
    assert.equal(env.campaign().cards.player.hand.some((candidate) => candidate.id === card.dataset.cardId), false);
    assert.equal(env.elements.get('cardHint').hidden, true);
    assert.equal(env.elements.get('roundTrack').children[5].className.split(' ').includes('round-pause'), true);
  } finally {
    env.restore();
  }
});

async function reachFirstOrders(env) {
  const rolling = env.elements.get('endTurnButton').dispatch('click');
  await env.flush();
  await rolling;
  assert.equal(env.elements.get('phaseValue').textContent, 'Initiative');
  await env.elements.get('endTurnButton').dispatch('click');
  assert.equal(env.elements.get('phaseValue').textContent, 'Befehlspause');
}

test('Der Gegner plant im Hintergrund und frühes Bestätigen zeigt Wartehinweis und grüne Befehle', async () => {
  const env = await setup({ manualTimers: true, seed: 163 });
  try {
    await reachFirstOrders(env);
    const card = env.elements.get('cardHand').children.find((candidate) => candidate.dataset.cardKey === 'halten');
    const target = env.playerUnits().find((unit) => unit.unitKey === 'rome_legionary');
    await card.dispatch('click');
    await env.canvas.dispatch('click', cellEvent(target.row, target.col));
    assert.equal(env.campaign().orders.plays.player.length, 1);
    const confirming = env.elements.get('endTurnButton').dispatch('click');
    assert.equal(env.elements.get('statusMessage').textContent, 'Der gegnerische Feldherr überlegt.');
    assert.equal(env.elements.get('phaseValue').textContent, 'Befehlspause');
    for (let guard = 0; env.elements.get('phaseValue').textContent !== 'Automatischer Kampf' && guard < 10000; guard += 1) {
      await env.flushOne();
    }
    assert.equal(env.elements.get('phaseValue').textContent, 'Automatischer Kampf');
    assert.equal(env.elements.get('statusMessage').textContent, 'Die gegnerischen Befehle werden aufgedeckt.');
    assert.equal(env.pendingTimers().includes(1000), true);
    assert.equal(env.canvas.context.strokeStyles.includes('#a9c46c'), true);
    const messages = env.elements.get('battleLog').children.map((item) => item.children[1]?.textContent ?? '');
    assert.equal(messages.some((message) => message.includes('Rom: Halten')), true);
    assert.equal(messages.some((message) => message.includes('Gegner: Schwenken')), true);
    await env.flush();
    await confirming;
  } finally {
    env.restore();
  }
});

test('Reduced Motion lässt die gegnerische Reveal-Wartezeit entfallen', async () => {
  const env = await setup({ manualTimers: true, reducedMotion: true });
  try {
    await reachFirstOrders(env);
    await env.flush();
    assert.equal(env.elements.get('phaseValue').textContent, 'Befehlspause');
    const fighting = env.elements.get('endTurnButton').dispatch('click');
    assert.equal(env.elements.get('phaseValue').textContent, 'Automatischer Kampf');
    assert.equal(env.elements.get('statusMessage').textContent.includes('Beide Armeen sind bereit'), true);
    assert.equal(env.pendingTimers().includes(1000), false);
    assert.equal(env.pendingTimers().includes(650), true);
    await env.flush();
    await fighting;
  } finally {
    env.restore();
  }
});
