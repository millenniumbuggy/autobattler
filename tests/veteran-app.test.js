import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAX_BATTLES } from '../src/data.js';
import { createCampaign, getRosterXp } from '../src/engine.js';
import { FACTION_ORDER } from '../src/factions.js';
import { STORAGE_KEY, createProgress, loadSavedGame, saveSavedGame } from '../src/storage.js';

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
      if (property === 'measureText') {
        return (text) => {
          const match = /([\d.]+)px/.exec(object.font ?? '');
          const fontSize = match ? Number(match[1]) : 10;
          return { width: String(text).length * fontSize * 0.6 };
        };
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
    this.width = 1024;
    this.height = 640;
    this.context = createContext();
  }

  append(...children) {
    this.children.push(...children);
  }

  replaceChildren(...children) {
    this.children = [...children];
  }

  querySelector(selector) {
    if (selector !== '#unitDetailSprite') {
      return null;
    }
    if (!this.detailSprite) {
      this.detailSprite = new FakeElement('canvas');
      this.detailSprite.width = 112;
      this.detailSprite.height = 96;
    }
    return this.detailSprite;
  }

  addEventListener(type, listener) {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, []);
    }
    this.listeners.get(type).push(listener);
  }

  async dispatch(type, initialization = {}) {
    const event = { clientX: 0, clientY: 0, key: '', preventDefault() {}, ...initialization };
    for (const listener of this.listeners.get(type) ?? []) {
      await listener(event);
    }
  }

  setAttribute(name, value) {
    this.attributes[name] = value;
  }

  getBoundingClientRect() {
    return { left: 0, top: 0, width: 1024, height: 640 };
  }

  getContext() {
    return this.context;
  }
}

function elementsFromHtml(html) {
  const elements = new Map();
  for (const match of html.matchAll(/\bid="([^"]+)"/g)) {
    elements.set(match[1], new FakeElement());
  }
  return elements;
}

function installDocument(elements) {
  globalThis.document = {
    getElementById(id) {
      return elements.get(id) ?? null;
    },
    createElement(tagName) {
      return new FakeElement(tagName);
    },
    addEventListener() {}
  };
}

function createStorage() {
  const values = new Map();
  return {
    values,
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    }
  };
}

test('Seriensieg, reloadsichere Veteranenwahl und neue Serie erhalten Name, EP, Stern und Sperren', async () => {
  const previousDocument = globalThis.document;
  const previousSetTimeout = globalThis.setTimeout;
  const previousCrypto = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  const previousLocalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const previousConfirm = Object.getOwnPropertyDescriptor(globalThis, 'confirm');
  const storage = createStorage();
  const confirmMessages = [];
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const savedState = createCampaign({ seed: 682, enemyFaction: 'gauls', difficulty: 'normal' });
  savedState.battleNumber = MAX_BATTLES;
  savedState.score = { player: MAX_BATTLES - 1, enemy: 0, draw: 0 };
  savedState.roster.player[0].xp = 90;
  savedState.roster.player[0].level = 4;
  savedState.roster.player[0].kills = 4;
  Object.assign(savedState.units.find((unit) => unit.id === savedState.roster.player[0].id), { xp: 90, level: 4, kills: 4 });
  saveSavedGame({ progress: createProgress(FACTION_ORDER), campaign: savedState }, storage);
  let elements = elementsFromHtml(html);
  installDocument(elements);
  globalThis.setTimeout = (callback, delay, ...args) => {
    queueMicrotask(() => callback(...args));
    return 0;
  };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: {
      getRandomValues(values) {
        values[0] = 999;
        return values;
      }
    }
  });
  Object.defineProperty(globalThis, 'confirm', {
    configurable: true,
    value: (message) => {
      confirmMessages.push(message);
      return true;
    }
  });
  try {
    await import('../src/app.js?veteran-flow');
    await elements.get('continueButton').dispatch('click');
    await elements.get('endTurnButton').dispatch('click');
    assert.equal(elements.get('phaseValue').textContent, 'Initiative');
    await elements.get('endTurnButton').dispatch('click');
    assert.equal(elements.get('phaseValue').textContent, 'Befehlspause');
    while (elements.get('phaseValue').textContent === 'Befehlspause') {
      await elements.get('endTurnButton').dispatch('click');
    }
    assert.equal(elements.get('phaseValue').textContent, 'Serie beendet');
    assert.equal(elements.get('outcomeRestartButton').textContent, 'Veteranen wählen');
    assert.equal(elements.get('outcomeText').textContent.includes('Wähle, wer dich in die nächste Serie begleitet.'), true);
    await elements.get('outcomeRestartButton').dispatch('click');
    assert.equal(elements.get('veteranChoicePanel').hidden, false);
    assert.equal(elements.get('veteranCandidates').children.length, 12);
    assert.equal(elements.get('veteranChoiceCount').textContent, '1 von 1 gewählt');
    assert.ok(Number.parseInt(elements.get('veteranCandidates').children[0].children[4].textContent, 10) >= 90);
    assert.match(elements.get('veteranCandidates').children[0].children[6].textContent, /50 EP/);
    const lockedChallenge = elements.get('factionCards').children[0].children[8];
    assert.equal(lockedChallenge.disabled, true);
    assert.match(lockedChallenge.title, /Veteranenwahl/);
    await lockedChallenge.dispatch('click');
    assert.equal(elements.get('startScreen').hidden, false);
    assert.equal(elements.get('gameScreen').hidden, true);
    assert.match(elements.get('startMessage').textContent, /Veteranenwahl/);
    assert.equal(loadSavedGame(storage).data.progress.pendingVeteranChoice.candidates.length, 12);

    elements = elementsFromHtml(html);
    installDocument(elements);
    await import('../src/app.js?veteran-reload');
    assert.equal(elements.get('veteranChoicePanel').hidden, false);
    assert.equal(elements.get('veteranCandidates').children.length, 12);
    assert.equal(elements.get('veteranChoiceCount').textContent, '1 von 1 gewählt');
    await elements.get('veteranCandidates').children[0].dispatch('click');
    assert.equal(elements.get('veteranChoiceCount').textContent, '0 von 1 gewählt');
    await elements.get('veteranCandidates').children[0].dispatch('click');
    assert.equal(elements.get('veteranChoiceCount').textContent, '1 von 1 gewählt');
    await elements.get('veteranChoiceApply').dispatch('click');
    assert.equal(elements.get('veteranChoicePanel').hidden, true);
    assert.equal(elements.get('veteranRosterPanel').hidden, false);
    assert.equal(elements.get('veteranRoster').children.length, 1);
    assert.match(elements.get('veteranRoster').children[0].children[1].textContent, /Lucius Fabius/);
    assert.match(elements.get('veteranRoster').children[0].children[3].textContent, /★ Stufe 3/);
    assert.match(elements.get('veteranRoster').children[0].children[6].textContent, /1 Serien/);
    let saved = loadSavedGame(storage).data;
    assert.equal(saved.campaign, null);
    assert.equal(saved.progress.pendingVeteranChoice, null);
    assert.equal(saved.progress.veterans.length, 1);
    assert.equal(saved.progress.veterans[0].xp, 50);
    assert.equal(saved.progress.veterans[0].series, 1);

    const germanCard = elements.get('factionCards').children[1];
    const difficulty = germanCard.children[7].children[0];
    difficulty.value = 'hard';
    await difficulty.dispatch('change');
    assert.match(germanCard.children[9].textContent, /Schwer\): 1/);
    await germanCard.children[8].dispatch('click');
    assert.equal(elements.get('startScreen').hidden, true);
    assert.equal(elements.get('gameScreen').hidden, false);
    const playerCard = elements.get('playerRoster').children[0];
    assert.match(playerCard.children[1].textContent, /Lucius Fabius/);
    assert.equal(playerCard.children[2].textContent, '★ Stufe 3');
    assert.match(playerCard.children[3].textContent, /50 \/ 90 EP/);
    assert.equal(elements.get('gameCanvas').context.texts.includes('★ 3'), true);
    await playerCard.dispatch('click');
    assert.equal(elements.get('unitDetails').innerHTML.includes('<dt>Name</dt><dd>Lucius Fabius</dd>'), true);
    const cadreGroups = elements.get('cadreControls').children[1].children;
    const options = cadreGroups.flatMap((group) => group.children[1].children);
    assert.equal(options.length, 8);
    assert.equal(options.every((button) => button.disabled && /Veteranen/.test(button.title)), true);
    const enemyVeteranCard = elements.get('enemyRoster').children.find((card) => card.children[2].textContent.includes('★ Stufe 3'));
    assert.ok(enemyVeteranCard);
    await enemyVeteranCard.dispatch('click');
    assert.equal(elements.get('unitDetails').innerHTML.includes('<dt>Name</dt><dd>Veteran</dd>'), true);
    saved = loadSavedGame(storage).data;
    assert.equal(saved.progress.veterans.length, 1);
    assert.equal(saved.campaign.roster.player.find((unit) => unit.veteran).startXp, 50);
    assert.equal(saved.campaign.roster.enemy.filter((unit) => unit.veteran).length, 1);
    assert.equal(getRosterXp(saved.campaign, 'player'), 0);
    assert.equal(getRosterXp(saved.campaign, 'enemy'), 0);

    const veteransBeforeGiveUp = saved.progress.veterans;
    await elements.get('giveUpButton').dispatch('click');
    assert.equal(elements.get('startScreen').hidden, false);
    assert.deepEqual(loadSavedGame(storage).data.progress.veterans, veteransBeforeGiveUp);
    assert.equal(elements.get('veteranRosterPanel').hidden, false);
    await elements.get('clearProgressButton').dispatch('click');
    assert.match(confirmMessages.at(-1), /Veteranen/);
    assert.equal(elements.get('veteranRosterPanel').hidden, true);
    assert.equal(elements.get('overallProgress').textContent, `0 von ${FACTION_ORDER.length} Fraktionen besiegt`);
    assert.equal(storage.values.has(STORAGE_KEY), false);
  } finally {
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
    if (previousConfirm) {
      Object.defineProperty(globalThis, 'confirm', previousConfirm);
    } else {
      delete globalThis.confirm;
    }
    if (previousDocument === undefined) {
      delete globalThis.document;
    } else {
      globalThis.document = previousDocument;
    }
  }
});
