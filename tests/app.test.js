import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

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
      if (this.values.has(name)) {
        this.values.delete(name);
        return false;
      }
      this.values.add(name);
      return true;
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
  const target = { operations: 0, texts: [], lines: 0 };
  return new Proxy(target, {
    get(object, property) {
      if (property in object) {
        return object[property];
      }
      if (property === 'fillText' || property === 'strokeText') {
        return (text) => {
          object.texts.push(String(text));
          object.operations += 1;
        };
      }
      if (property === 'lineTo') {
        return () => {
          object.lines += 1;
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
    this.textContent = '';
    this.innerHTML = '';
    this.hidden = false;
    this.disabled = false;
    this.width = 640;
    this.height = 640;
    this.context = createContext();
  }

  append(...children) {
    this.children.push(...children);
  }

  replaceChildren(...children) {
    this.children = [...children];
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
      key: '',
      preventDefault() {},
      ...initialization
    };
    for (const listener of this.listeners.get(type) ?? []) {
      await listener(event);
    }
  }

  setAttribute(name, value) {
    this.attributes[name] = value;
  }

  getBoundingClientRect() {
    return { left: 0, top: 0, width: 640, height: 640 };
  }

  getContext() {
    return this.context;
  }
}

test('Die echte App zeigt die KI-Armee, würfelt 6:2, erlaubt vier Bonus-Einheiten und animiert den Kampf', async () => {
  const previousDocument = globalThis.document;
  const previousSetTimeout = globalThis.setTimeout;
  const previousCrypto = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const elements = new Map();
  for (const match of html.matchAll(/\bid="([^"]+)"/g)) {
    elements.set(match[1], new FakeElement());
  }
  globalThis.document = {
    getElementById(id) {
      return elements.get(id) ?? null;
    },
    createElement(tagName) {
      return new FakeElement(tagName);
    },
    addEventListener() {}
  };
  globalThis.setTimeout = (callback, delay, ...args) => {
    queueMicrotask(() => callback(...args));
    return 0;
  };
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: {
      getRandomValues(values) {
        values[0] = 12;
        return values;
      }
    }
  });
  try {
    await import('../src/app.js');
    const hand = elements.get('hand');
    const canvas = elements.get('gameCanvas');
    assert.equal(hand.children.length, 6);
    assert.equal(elements.get('roundValue').textContent, '1');
    assert.equal(elements.get('phaseValue').textContent, 'Aufstellung');
    assert.equal(elements.get('actionsValue').textContent, '8 / 8');
    assert.equal(Number(elements.get('enemyUnitValue').textContent) > 0, true);
    assert.equal(elements.get('endTurnButton').disabled, true);
    assert.equal(canvas.context.operations > 0, true);
    const unitNames = ['Leichte Infanterie', 'Schwere Infanterie', 'Bogenschützen', 'Kavallerie'];
    const unitCard = hand.children.find((button) => unitNames.includes(button.children[1]?.textContent));
    assert.ok(unitCard);
    await unitCard.dispatch('click');
    await canvas.dispatch('click', { clientX: 200, clientY: 520 });
    assert.equal(elements.get('playerUnitValue').textContent, '1');
    assert.equal(elements.get('actionsValue').textContent, '7 / 8');
    assert.equal(elements.get('endTurnButton').disabled, false);
    await elements.get('endTurnButton').dispatch('click');
    assert.equal(elements.get('phaseValue').textContent, 'Initiative');
    assert.equal(elements.get('playerDieValue').textContent, '6');
    assert.equal(elements.get('enemyDieValue').textContent, '2');
    assert.equal(elements.get('actionsValue').textContent, '4 Züge');
    assert.equal(elements.get('initiativeOverlay').hidden, false);
    assert.equal(elements.get('endTurnButton').disabled, false);
    await canvas.dispatch('click', { clientX: 200, clientY: 520 });
    await canvas.dispatch('click', { clientX: 200, clientY: 440 });
    assert.equal(elements.get('actionsValue').textContent, '3 Züge');
    assert.equal(elements.get('statusMessage').textContent.includes('Noch 3'), true);
    await canvas.dispatch('click', { clientX: 200, clientY: 440 });
    assert.equal(elements.get('statusMessage').textContent.includes('bereits verschoben'), true);
    await elements.get('endTurnButton').dispatch('click');
    assert.equal(elements.get('phaseValue').textContent, 'Schlacht beendet');
    assert.equal(Number(elements.get('roundValue').textContent) <= 5, true);
    assert.equal(elements.get('outcomeOverlay').hidden, false);
    assert.equal(elements.get('outcomeTitle').textContent.length > 0, true);
    assert.equal(elements.get('initiativeOverlay').hidden, true);
    assert.equal(elements.get('handKicker').textContent, 'Automatischer Kampf');
    assert.equal(elements.get('hand').children.length, 1);
    assert.equal(elements.get('endTurnButton').disabled, true);
    assert.equal(canvas.classList.values.has('is-fighting'), false);
    assert.equal(canvas.context.lines > 0, true);
    assert.equal(canvas.context.texts.some((text) => /^-\d+$/.test(text)), true);
  } finally {
    globalThis.setTimeout = previousSetTimeout;
    if (previousCrypto) {
      Object.defineProperty(globalThis, 'crypto', previousCrypto);
    } else {
      delete globalThis.crypto;
    }
    if (previousDocument === undefined) {
      delete globalThis.document;
    } else {
      globalThis.document = previousDocument;
    }
  }
});
