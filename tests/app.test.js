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
    this.width = 768;
    this.height = 768;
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
    return { left: 0, top: 0, width: 768, height: 768 };
  }

  getContext() {
    return this.context;
  }
}

test('Die Serien-App zeigt feste Roster, würfelt 4:1 und startet die nächste Partie', async () => {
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
        values[0] = 682;
        return values;
      }
    }
  });
  try {
    await import('../src/app.js');
    const canvas = elements.get('gameCanvas');
    assert.equal(elements.has('hand'), false);
    assert.equal(elements.get('playerRoster').children.length, 8);
    assert.equal(elements.get('enemyRoster').children.length, 8);
    assert.equal(elements.get('playerUnitValue').textContent, '8');
    assert.equal(elements.get('enemyUnitValue').textContent, '8');
    assert.equal(elements.get('phaseValue').textContent, 'Aufstellung');
    assert.equal(elements.get('actionsLabel').textContent, 'Einheiten');
    assert.equal(elements.get('actionsValue').textContent, '8 / 8');
    assert.equal(elements.get('battleNumberValue').textContent, '1 / 10');
    assert.equal(elements.get('factionKicker').textContent.includes('Vercingetorix'), true);
    assert.equal(elements.get('factionKicker').textContent.includes('Gallien'), true);
    assert.equal(elements.get('enemyLandValue').textContent, 'Gallien');
    assert.equal(elements.get('enemyDieLabel').textContent, 'Gallier');
    assert.equal(elements.get('enemyRosterHeading').textContent, 'Gallier: 8 Einheiten');
    assert.equal(canvas.context.operations > 0, true);
    await canvas.dispatch('click', { clientX: 224, clientY: 608 });
    let loadout = elements.get('loadoutControls');
    assert.equal(loadout.children[0].textContent, 'Stelle deine Armee für die ganze Serie zusammen');
    assert.equal(loadout.children[1].children.length, 2);
    assert.equal(loadout.children[1].children[0].attributes['aria-pressed'], 'true');
    assert.equal(loadout.children[1].children[1].attributes['aria-pressed'], 'false');
    await loadout.children[1].children[1].dispatch('click');
    assert.equal(elements.get('statusMessage').textContent.includes('Speere gegen Vorkämpfer'), true);
    assert.equal(elements.get('unitDetails').innerHTML.includes('Antesignani'), true);
    loadout = elements.get('loadoutControls');
    await loadout.children[1].children[0].dispatch('click');
    await canvas.dispatch('click', { clientX: 224, clientY: 672 });
    assert.equal(elements.get('statusMessage').textContent.includes('verlegt'), true);
    await elements.get('standardFormationButton').dispatch('click');
    assert.equal(elements.get('statusMessage').textContent.includes('Standardplätzen'), true);
    await canvas.dispatch('click', { clientX: 224, clientY: 608 });
    await canvas.dispatch('click', { clientX: 224, clientY: 672 });
    assert.equal(elements.get('statusMessage').textContent.includes('verlegt'), true);
    await elements.get('endTurnButton').dispatch('click');
    assert.equal(elements.get('phaseValue').textContent, 'Initiative');
    assert.equal(elements.get('playerDieValue').textContent, '4');
    assert.equal(elements.get('enemyDieValue').textContent, '1');
    assert.equal(elements.get('actionsValue').textContent, '3');
    assert.equal(elements.get('initiativeOverlay').hidden, false);
    await canvas.dispatch('click', { clientX: 224, clientY: 672 });
    await canvas.dispatch('click', { clientX: 224, clientY: 608 });
    assert.equal(elements.get('actionsValue').textContent, '2');
    assert.equal(elements.get('statusMessage').textContent.includes('Noch 2'), true);
    await canvas.dispatch('click', { clientX: 224, clientY: 608 });
    assert.equal(elements.get('statusMessage').textContent.includes('bereits verschoben'), true);
    await elements.get('endTurnButton').dispatch('click');
    assert.equal(elements.get('phaseValue').textContent, 'Partie beendet');
    assert.equal(Number(elements.get('roundValue').textContent) <= 12, true);
    assert.equal(elements.get('battleNumberValue').textContent, '1 / 10');
    assert.equal(elements.get('outcomeOverlay').hidden, false);
    assert.equal(elements.get('outcomeRestartButton').textContent, 'Nächste Partie');
    assert.equal(elements.get('initiativeOverlay').hidden, true);
    assert.equal(canvas.context.lines > 0, true);
    assert.equal(canvas.context.texts.some((text) => /^-\d+$/.test(text)), true);
    await elements.get('outcomeRestartButton').dispatch('click');
    assert.equal(elements.get('phaseValue').textContent, 'Aufstellung');
    assert.equal(elements.get('battleNumberValue').textContent, '2 / 10');
    assert.equal(elements.get('playerUnitValue').textContent, '8');
    assert.equal(elements.get('enemyUnitValue').textContent, '8');
    assert.equal(elements.get('playerRoster').children.length, 8);
    assert.equal(elements.get('enemyRoster').children.length, 8);
    assert.equal(elements.get('outcomeOverlay').hidden, true);
    await canvas.dispatch('click', { clientX: 352, clientY: 672 });
    loadout = elements.get('loadoutControls');
    assert.equal(loadout.children[0].textContent, 'Tausch verfügbar');
    await loadout.children[1].children[1].dispatch('click');
    loadout = elements.get('loadoutControls');
    assert.equal(loadout.children[0].textContent, 'Tausch verbraucht: Legion gegen 4. Linie');
    assert.equal(loadout.children[2].textContent, 'Tausch zurücknehmen');
    await loadout.children[2].dispatch('click');
    assert.equal(elements.get('loadoutControls').children[0].textContent, 'Tausch verfügbar');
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
