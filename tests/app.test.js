import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAX_BATTLES } from '../src/data.js';
import { FACTION_ORDER, getFaction } from '../src/factions.js';
import { createCampaign } from '../src/engine.js';
import { createProgress, loadSavedGame, recordSeriesResult, saveSavedGame } from '../src/storage.js';
import { TERRAIN_KINDS, terrainAt, terrainRuleAt } from '../src/terrain.js';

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
    return { left: 0, top: 0, width: 1024, height: 640 };
  }

  getContext() {
    return this.context;
  }
}

function cadreGroups(cadre) {
  return cadre.children[1].children;
}

function cadreOptions(cadre, groupIndex) {
  return cadreGroups(cadre)[groupIndex].children[1].children;
}

function cellClick(row, col) {
  return {
    clientX: (15 - row + 0.5) * 64,
    clientY: (col + 0.5) * 64
  };
}

test('Die Serien-App zeigt feste Roster, würfelt 4:1 und startet die nächste Partie', async () => {
  const previousDocument = globalThis.document;
  const previousSetTimeout = globalThis.setTimeout;
  const previousCrypto = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  const previousLocalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const previousConfirm = Object.getOwnPropertyDescriptor(globalThis, 'confirm');
  const previousScrollTo = Object.getOwnPropertyDescriptor(globalThis, 'scrollTo');
  const scrollCalls = [];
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
  let confirmResponse = false;
  let confirmCalls = 0;
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal(html.includes('id="initiativeOverlay"'), false);
  assert.equal(html.includes('<strong>Schlachtreihe:</strong>'), true);
  assert.equal(html.includes('<strong>Reiterkeil:</strong>'), true);
  assert.equal(html.includes('<strong>Gedeckte Schützen:</strong>'), true);
  assert.equal(html.includes('Kader aus 12 Einheiten'), true);
  assert.equal(html.includes('Das Schlachtfeld'), false);
  assert.equal(html.includes('Alea iacta est'), false);
  assert.equal(html.includes('id="reservePanel"'), true);
  assert.equal(html.includes('id="orderList"'), true);
  assert.equal(html.includes('id="standardFormationButton"'), false);
  assert.equal(html.includes('Rom hat zwei Plätze pro Klasse'), false);
  const initiativeBarIndex = html.indexOf('id="initiativeBar"');
  const boardWrapIndex = html.indexOf('<div class="board-wrap">');
  const commandTableIndex = html.indexOf('id="commandTable"');
  assert.ok(initiativeBarIndex >= 0 && initiativeBarIndex < boardWrapIndex);
  assert.ok(commandTableIndex < boardWrapIndex);
  assert.ok(html.indexOf('id="unitTitle"') < html.indexOf('id="rosterTitle"'));
  assert.ok(html.indexOf('id="rosterTitle"') < html.indexOf('id="logTitle"'));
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
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  Object.defineProperty(globalThis, 'confirm', {
    configurable: true,
    value: () => {
      confirmCalls += 1;
      return confirmResponse;
    }
  });
  Object.defineProperty(globalThis, 'scrollTo', {
    configurable: true,
    value: (...args) => scrollCalls.push(args)
  });
  try {
    await import('../src/app.js');
    assert.equal(elements.get('startScreen').hidden, false);
    assert.equal(elements.get('gameScreen').hidden, true);
    assert.equal(elements.get('continueButton').hidden, true);
    assert.equal(elements.get('overallProgress').textContent, `0 von ${FACTION_ORDER.length} Fraktionen besiegt`);
    assert.equal(elements.get('factionCards').children.length, FACTION_ORDER.length);
    let card = elements.get('factionCards').children[0];
    assert.equal(card.children[0].textContent, 'Gallier');
    assert.equal(card.children[1].textContent.includes('Vercingetorix'), true);
    assert.equal(card.children[2].textContent, 'Schwierigkeit: ●● (2/5)');
    assert.equal(card.children[5].textContent, 'Noch nicht gespielt');
    assert.equal(card.children[6].children.length, 5);
    const preview = card.children[6].children[0].children[0];
    assert.equal(preview.width, 112);
    assert.equal(preview.height, 96);
    assert.equal(preview.context.operations > 0, true);
    const germanCard = elements.get('factionCards').children[1];
    assert.equal(germanCard.children[0].textContent, 'Germanen');
    assert.equal(germanCard.children[1].textContent.includes('Ariovist'), true);
    assert.equal(germanCard.children[2].textContent, 'Schwierigkeit: ● (1/5)');
    assert.equal(germanCard.children[6].children.length, 4);
    const britonCard = elements.get('factionCards').children[2];
    assert.equal(britonCard.children[0].textContent, 'Britannier');
    assert.equal(britonCard.children[1].textContent.includes('Cassivellaunus'), true);
    assert.equal(britonCard.children[2].textContent, 'Schwierigkeit: ●●● (3/5)');
    assert.equal(britonCard.children[6].children.length, 4);
    const pompeianCard = elements.get('factionCards').children[3];
    assert.equal(pompeianCard.children[0].textContent, 'Pompeianer');
    assert.equal(pompeianCard.children[1].textContent.includes('Gnaeus Pompeius Magnus'), true);
    assert.equal(pompeianCard.children[2].textContent, 'Schwierigkeit: ●●●● (4/5)');
    assert.equal(pompeianCard.children[6].children.length, 4);
    const pontusCard = elements.get('factionCards').children[4];
    assert.equal(pontusCard.children[0].textContent, 'Pontier');
    assert.equal(pontusCard.children[1].textContent.includes('Pharnakes II.'), true);
    assert.equal(pontusCard.children[2].textContent, 'Schwierigkeit: ●●●●● (5/5)');
    assert.equal(pontusCard.children[6].children.length, 4);
    const numidianCard = elements.get('factionCards').children[5];
    assert.equal(numidianCard.children[0].textContent, 'Numider');
    assert.equal(numidianCard.children[1].textContent.includes('Juba I.'), true);
    assert.equal(numidianCard.children[2].textContent, 'Schwierigkeit: ●●●● (4/5)');
    assert.equal(numidianCard.children[6].children.length, 5);
    const parthianCard = elements.get('factionCards').children[6];
    assert.equal(parthianCard.children[0].textContent, 'Parther');
    assert.equal(parthianCard.children[1].textContent.includes('Orodes II.'), true);
    assert.equal(parthianCard.children[2].textContent, 'Schwierigkeit: ●●●●● (5/5)');
    assert.equal(parthianCard.children[6].children.length, 2);
    assert.equal(card.children[7].children[0].value, 'normal');
    const challenge = card.children[8].dispatch('click');
    assert.equal(elements.get('statusMessage').textContent, 'Vercingetorix berät sich mit seinen Offizieren ...');
    await challenge;
    assert.equal(elements.get('statusMessage').textContent, '');
    assert.equal(elements.get('startScreen').hidden, true);
    assert.equal(elements.get('gameScreen').hidden, false);
    assert.deepEqual(scrollCalls.at(-1), [0, 0]);
    assert.equal(loadSavedGame(storage).data.campaign.phase, 'deployment');
    assert.equal(loadSavedGame(storage).data.campaign.rngState, 682);
    const canvas = elements.get('gameCanvas');
    assert.equal(canvas.width, 2048);
    assert.equal(canvas.height, 1280);
    const mapCampaign = loadSavedGame(storage).data.campaign;
    assert.equal(elements.get('factionKicker').textContent.includes(`Karte: ${TERRAIN_KINDS[mapCampaign.terrain.kind]}`), true);
    let terrainHover = null;
    for (let row = 0; row < 16 && !terrainHover; row += 1) {
      for (let col = 0; col < 10 && !terrainHover; col += 1) {
        if (terrainAt(mapCampaign, row, col) !== '.') {
          terrainHover = { row, col };
        }
      }
    }
    assert.ok(terrainHover);
    await canvas.dispatch('mousemove', cellClick(terrainHover.row, terrainHover.col));
    const hoveredRule = terrainRuleAt(mapCampaign, terrainHover.row, terrainHover.col);
    assert.equal(elements.get('boardInstruction').textContent, `${hoveredRule.name}: ${hoveredRule.hint}`);
    await canvas.dispatch('mouseleave');
    assert.equal(elements.get('boardInstruction').textContent, 'Zieh Einheiten aus der Reserve aufs Feld oder wähle eine Schlachtordnung.');
    assert.equal(elements.get('playerRoster').children[0].children[0].width, 112);
    assert.equal(elements.get('playerRoster').children[0].children[0].height, 96);
    assert.equal(elements.has('hand'), false);
    assert.equal(elements.has('initiativeOverlay'), false);
    assert.equal(elements.get('initiativeBar').hidden, false);
    assert.equal(elements.get('playerDieValue').textContent, '–');
    assert.equal(elements.get('enemyDieValue').textContent, '–');
    assert.equal(elements.get('initiativeText').textContent, 'Noch nicht gewürfelt.');
    assert.equal(elements.get('playerRoster').children.length, 12);
    assert.equal(elements.get('enemyRoster').children.length, 12);
    assert.equal(elements.get('playerUnitValue').textContent, '8');
    assert.equal(elements.get('enemyUnitValue').textContent, '8');
    assert.equal(elements.get('phaseValue').textContent, 'Aufstellung');
    assert.equal(elements.get('deploymentOrder').textContent, `${TERRAIN_KINDS[mapCampaign.terrain.kind]} · Vercingetorix stellt zuerst auf`);
    assert.equal(elements.get('actionsLabel').textContent, 'Einheiten');
    assert.equal(elements.get('actionsValue').textContent, '8 / 8');
    assert.equal(elements.get('battleNumberValue').textContent, '1 / 10');
    assert.equal(elements.get('factionKicker').textContent.includes('Vercingetorix'), true);
    assert.equal(elements.get('factionKicker').textContent.includes('Alesia'), true);
    assert.equal(elements.get('factionKicker').textContent.includes('52 v. Chr.'), true);
    assert.equal(elements.get('enemyLandValue').textContent, 'Gallien');
    assert.equal(elements.get('enemyDieLabel').textContent, 'Gallier');
    assert.equal(elements.get('enemyRosterHeading').textContent, 'Gallier: 12 Einheiten');
    assert.equal(elements.get('reservePanel').hidden, false);
    assert.equal(elements.get('reserveHeading').textContent, 'Reserve: 4 Einheiten bleiben draußen');
    assert.equal(elements.get('reserveList').children.length, 4);
    assert.equal(elements.get('reserveList').children[0].children.length, 4);
    assert.match(elements.get('reserveList').children[0].children[3].textContent, /^\d+ LP · \d+ Schaden$/);
    assert.equal(elements.get('orderPanel').hidden, false);
    assert.equal(elements.get('orderList').children.length, 8);
    assert.equal(elements.get('orderList').children.every((button) => button.children[0].className === 'order-sketch'), true);
    assert.equal(elements.get('playerRoster').children.filter((card) => card.className.includes('on-field')).length, 8);
    assert.equal(elements.get('enemyRoster').children.filter((card) => card.className.includes('on-field')).length, 8);
    assert.equal(elements.get('battleTrack').children.length, 10);
    assert.equal(elements.get('battleTrack').children[0].textContent.includes('▶'), true);
    assert.equal(elements.get('roundTrack').children.length, 20);
    assert.equal(elements.get('roundTrack').children[0].className, 'round-current round-pause');
    assert.equal(elements.get('unitDetails').innerHTML.includes('Formationen deiner Armee'), true);
    assert.equal((elements.get('unitDetails').innerHTML.match(/<strong>Schlachtreihe aus 2<\/strong>/g) ?? []).length, 1);
    assert.equal((elements.get('unitDetails').innerHTML.match(/<li>/g) ?? []).length, 3);
    assert.equal(elements.get('factionHint').textContent.includes('Die Adelsreiter überrennen Fußtruppen'), true);
    await elements.get('enemyRoster').children[0].dispatch('click');
    assert.equal(elements.get('unitDetails').innerHTML.includes('Klasse'), true);
    assert.equal(elements.get('unitDetails').innerHTML.includes('Plänkeln'), true);
    assert.equal(elements.get('unitDetails').innerHTML.includes('Leichte: +1 gegen Schwere und Lockere Ordnung aus Abstand 2.'), true);
    assert.equal(elements.get('unitDetails').innerHTML.includes('Schlägt:'), false);
    assert.equal(elements.get('unitDetails').detailSprite.width, 112);
    assert.equal(elements.get('unitDetails').detailSprite.height, 96);
    assert.equal(elements.get('unitDetails').detailSprite.context.operations > 0, true);
    assert.equal(elements.get('unitDetails').innerHTML.includes('<dt>Formation</dt>'), true);
    assert.equal(elements.get('unitDetails').innerHTML.includes('Keine'), true);
    await elements.get('playerRoster').children[3].dispatch('click');
    const detailedHtml = elements.get('unitDetails').innerHTML;
    assert.ok(detailedHtml.indexOf('unit-title') < detailedHtml.indexOf('formation-summary'));
    assert.ok(detailedHtml.indexOf('formation-summary') < detailedHtml.indexOf('unit-stats'));
    assert.equal(elements.get('unitDetails').innerHTML.includes('<dt>Gelände</dt>'), true);
    assert.equal(elements.get('unitDetails').innerHTML.includes('Ebene'), true);
    assert.equal(elements.get('unitDetails').innerHTML.includes('Schlachtreihe aus 2: +1 Schaden nach vorn, 1 weniger von vorn'), true);
    assert.equal(elements.get('unitDetails').innerHTML.includes('<dt>Großschild</dt>'), true);
    assert.equal(elements.get('unitDetails').innerHTML.includes('Fernangriffe treffen 1 stärker'), false);
    assert.equal(canvas.context.operations > 0, true);
    await canvas.dispatch('click', cellClick(13, 5));
    assert.equal(elements.get('unitDetails').innerHTML.includes('<dt>Feld</dt><dd>F3</dd>'), true);
    let cadre = elements.get('cadreControls');
    assert.equal(cadre.children[0].textContent, 'Kader umbauen');
    assert.deepEqual(cadreGroups(cadre).map((group) => group.children[0].textContent), [
      'Leicht 3 von 5',
      'Schwer 3 von 5',
      'Fern 3 von 5',
      'Kavallerie 3 von 5'
    ]);
    const allOptions = cadreGroups(cadre).flatMap((group) => group.children[1].children);
    assert.equal(allOptions.length, 8);
    assert.equal(allOptions.every((button) => button.children[0].width === 112 && button.children[0].height === 96), true);
    assert.equal(cadreOptions(cadre, 0).length, 2);
    assert.equal(cadreOptions(cadre, 0)[0].attributes['aria-pressed'], 'true');
    assert.equal(cadreOptions(cadre, 0)[1].attributes['aria-pressed'], 'false');
    await cadreOptions(cadre, 0)[1].dispatch('click');
    assert.equal(elements.get('statusMessage').textContent.includes('Speerwerfer durch Vorkämpfer'), true);
    assert.equal(elements.get('unitDetails').innerHTML.includes('Antesignani'), true);
    cadre = elements.get('cadreControls');
    await cadreOptions(cadre, 0)[0].dispatch('click');
    await elements.get('orderList').children[2].dispatch('click');
    assert.equal(elements.get('statusMessage').textContent, 'Keil aufgestellt.');
    const wedgeFirst = loadSavedGame(storage).data.campaign.units.filter((unit) => unit.side === 'player');
    assert.equal(wedgeFirst.length, 8);
    const firstPositions = new Map(wedgeFirst.map((unit) => [unit.id, { row: unit.row, col: unit.col }]));
    assert.deepEqual(firstPositions.get('player-heavy-1'), { row: 13, col: 4 });
    assert.deepEqual(firstPositions.get('player-heavy-2'), { row: 13, col: 5 });
    assert.deepEqual(firstPositions.get('player-archer-1'), { row: 15, col: 4 });
    assert.deepEqual(firstPositions.get('player-archer-2'), { row: 15, col: 5 });
    await elements.get('orderList').children[2].dispatch('click');
    assert.equal(elements.get('statusMessage').textContent, 'Keil gespiegelt aufgestellt.');
    const wedgeMirrored = loadSavedGame(storage).data.campaign.units.filter((unit) => unit.side === 'player');
    for (const unit of wedgeMirrored) {
      const first = firstPositions.get(unit.id);
      assert.equal(unit.row, first.row, unit.id);
      assert.equal(unit.col, 9 - first.col, unit.id);
    }
    await elements.get('orderList').children[0].dispatch('click');
    assert.equal(elements.get('statusMessage').textContent, 'Schlachtlinie aufgestellt.');
    await canvas.dispatch('click', cellClick(13, 5));
    await canvas.dispatch('click', cellClick(13, 1));
    assert.match(elements.get('statusMessage').textContent, /^Römer: .+ auf B3\.$/);
    await elements.get('endTurnButton').dispatch('click');
    assert.equal(elements.get('phaseValue').textContent, 'Initiative');
    assert.equal(elements.get('deploymentOrder').textContent, `${TERRAIN_KINDS[mapCampaign.terrain.kind]} · Bonusverschiebung nach dem Wurf`);
    assert.equal(elements.get('playerDieValue').textContent, '4');
    assert.equal(elements.get('enemyDieValue').textContent, '1');
    assert.equal(elements.get('actionsValue').textContent, '3');
    assert.equal(elements.get('initiativeBar').hidden, false);
    assert.equal(elements.get('initiativeBar').classList.values.has('rolled'), true);
    assert.equal(elements.get('initiativeText').textContent.includes('noch 3 von 3 Einheiten verschieben'), true);
    await canvas.dispatch('click', cellClick(13, 1));
    const adjustmentTarget = loadSavedGame(storage).data.campaign.units.find((unit) => unit.side === 'enemy' && unit.hp > 0);
    await canvas.dispatch('mousemove', cellClick(adjustmentTarget.row, adjustmentTarget.col));
    assert.equal(elements.get('unitDetails').innerHTML.includes('So rechnet sich der Angriff'), true);
    assert.equal(elements.get('unitDetails').innerHTML.includes('gegen '), true);
    assert.equal(elements.get('unitDetails').innerHTML.includes('Grundschaden'), true);
    assert.equal(elements.get('unitDetails').innerHTML.includes('Summe'), true);
    assert.equal(elements.get('unitDetails').innerHTML.includes('außer Reichweite'), true);
    await canvas.dispatch('click', cellClick(adjustmentTarget.row, adjustmentTarget.col));
    assert.equal(elements.get('unitDetails').innerHTML.includes('So rechnet sich der Angriff'), true);
    assert.equal(elements.get('actionsValue').textContent, '3');
    await canvas.dispatch('mouseleave');
    assert.equal(elements.get('unitDetails').innerHTML.includes('Bewege den Mauszeiger über einen Gegner oder tippe ihn an.'), true);
    await canvas.dispatch('click', cellClick(13, 0));
    assert.equal(elements.get('actionsValue').textContent, '2');
    assert.equal(elements.get('statusMessage').textContent.includes('Noch übrig: 2'), true);
    assert.equal(elements.get('initiativeText').textContent.includes('noch 2 von 3 Einheiten verschieben'), true);
    await canvas.dispatch('click', cellClick(13, 0));
    assert.equal(elements.get('statusMessage').textContent.includes('bereits verschoben'), true);
    await canvas.dispatch('click', cellClick(13, 6));
    await elements.get('endTurnButton').dispatch('click');
    assert.equal(elements.get('phaseValue').textContent, 'Befehlspause');
    const battle = elements.get('endTurnButton').dispatch('click');
    for (let guard = 0; elements.get('phaseValue').textContent !== 'Automatischer Kampf' && guard < 10000; guard += 1) {
      await Promise.resolve();
    }
    assert.equal(elements.get('phaseValue').textContent, 'Automatischer Kampf');
    assert.equal(elements.get('boardInstruction').textContent, 'Der Kampf läuft bis zur nächsten Befehlspause.');
    assert.equal(elements.get('deploymentOrder').textContent.startsWith(`${TERRAIN_KINDS[mapCampaign.terrain.kind]} · Kampfrunde `), true);
    assert.equal(elements.get('deploymentOrder').textContent.endsWith(' von 20'), true);
    assert.equal(elements.get('initiativeText').textContent, 'Wurf 4 : 1');
    assert.equal(elements.get('initiativeText').textContent.includes('verschieben'), false);
    const resolvingHover = canvas.dispatch('mousemove', cellClick(adjustmentTarget.row, adjustmentTarget.col));
    const resolvingHoverHtml = elements.get('unitDetails').innerHTML;
    const resolvingTap = canvas.dispatch('click', cellClick(adjustmentTarget.row, adjustmentTarget.col));
    const resolvingTapHtml = elements.get('unitDetails').innerHTML;
    await battle;
    await Promise.all([resolvingHover, resolvingTap]);
    while (elements.get('phaseValue').textContent === 'Befehlspause') {
      await elements.get('endTurnButton').dispatch('click');
    }
    assert.equal(resolvingHoverHtml.includes('So rechnet sich der Angriff'), true);
    assert.equal(resolvingHoverHtml.includes('Grundschaden'), true);
    assert.equal(resolvingHoverHtml.includes('Summe'), true);
    assert.equal(resolvingTapHtml.includes('So rechnet sich der Angriff'), true);
    assert.equal(resolvingTapHtml.includes('Grundschaden'), true);
    assert.equal(resolvingTapHtml.includes('Summe'), true);
    assert.equal(elements.get('phaseValue').textContent, 'Partie beendet');
    assert.equal(elements.get('deploymentOrder').textContent, `${TERRAIN_KINDS[mapCampaign.terrain.kind]} · Partie beendet`);
    const finalRound = Number(elements.get('roundValue').textContent);
    assert.equal(finalRound <= 20, true);
    assert.equal(elements.get('roundTrack').children.length, 20);
    assert.equal(elements.get('roundTrack').children.filter((item) => item.className.split(' ').includes('round-past')).length >= finalRound - 1, true);
    assert.equal(elements.get('battleNumberValue').textContent, '1 / 10');
    assert.equal(elements.get('outcomeOverlay').hidden, false);
    assert.equal(elements.get('outcomeRestartButton').textContent, 'Nächste Partie');
    assert.equal(loadSavedGame(storage).data.campaign.phase, 'gameover');
    assert.equal(loadSavedGame(storage).data.campaign.battleHistory.length, 1);
    assert.equal(elements.get('initiativeBar').hidden, false);
    assert.equal(elements.get('initiativeText').textContent, 'Wurf 4 : 1');
    assert.equal(elements.get('initiativeText').textContent.includes('verschieben'), false);
    assert.equal(canvas.context.lines > 0, true);
    assert.equal(canvas.context.texts.some((text) => /^-\d+$/.test(text)), true);
    await elements.get('outcomeRestartButton').dispatch('click');
    assert.equal(elements.get('phaseValue').textContent, 'Aufstellung');
    assert.equal(elements.get('battleNumberValue').textContent, '2 / 10');
    assert.equal(elements.get('playerUnitValue').textContent, '8');
    assert.equal(elements.get('enemyUnitValue').textContent, '8');
    assert.equal(elements.get('playerRoster').children.length, 12);
    assert.equal(elements.get('enemyRoster').children.length, 12);
    assert.equal(elements.get('outcomeOverlay').hidden, true);
    assert.equal(loadSavedGame(storage).data.campaign.phase, 'deployment');
    assert.equal(loadSavedGame(storage).data.campaign.battleNumber, 2);
    await canvas.dispatch('click', cellClick(14, 4));
    cadre = elements.get('cadreControls');
    assert.equal(cadre.children.length, 0);
    assert.equal(elements.get('reserveHeading').textContent, 'Reserve: 4 Einheiten bleiben draußen');
    assert.equal(elements.get('reserveList').children.length, 4);
    assert.equal(elements.get('playerRoster').children.filter((card) => card.className.includes('on-field')).length, 8);
    confirmResponse = true;
    await elements.get('giveUpButton').dispatch('click');
    assert.equal(confirmCalls, 1);
    assert.equal(elements.get('startScreen').hidden, false);
    assert.equal(elements.get('gameScreen').hidden, true);
    assert.equal(loadSavedGame(storage).data.campaign, null);
    assert.equal(loadSavedGame(storage).data.progress.factions.gauls.lastResult, 'enemy');
    card = elements.get('factionCards').children[0];
    assert.equal(card.children[5].textContent.includes('Zuletzt verloren'), true);
    confirmResponse = false;
    await elements.get('clearProgressButton').dispatch('click');
    assert.equal(confirmCalls, 2);
    assert.equal(elements.get('factionCards').children[0].children[5].textContent.includes('Zuletzt verloren'), true);
    confirmResponse = true;
    await elements.get('clearProgressButton').dispatch('click');
    assert.equal(confirmCalls, 3);
    assert.equal(elements.get('overallProgress').textContent, `0 von ${FACTION_ORDER.length} Fraktionen besiegt`);
    assert.equal(elements.get('factionCards').children[0].children[5].textContent, 'Noch nicht gespielt');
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
    if (previousScrollTo) {
      Object.defineProperty(globalThis, 'scrollTo', previousScrollTo);
    } else {
      delete globalThis.scrollTo;
    }
    if (previousDocument === undefined) {
      delete globalThis.document;
    } else {
      globalThis.document = previousDocument;
    }
  }
});

test('Die App setzt eine gespeicherte Serie fort und zeigt nach dem letzten Sieg den Triumph', async () => {
  const previousDocument = globalThis.document;
  const previousSetTimeout = globalThis.setTimeout;
  const previousCrypto = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  const previousLocalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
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
  const savedState = createCampaign({ seed: 682, enemyFaction: 'gauls', difficulty: 'hard' });
  savedState.deploysFirst = 'player';
  savedState.enemyRevealed = false;
  savedState.battleNumber = MAX_BATTLES;
  savedState.score = { player: MAX_BATTLES - 1, enemy: 0, draw: 0 };
  savedState.battleHistory = Array.from({ length: MAX_BATTLES - 1 }, (_, index) => ({
    battle: index + 1,
    winner: 'player',
    reason: 'strength',
    playerXpGained: 0,
    enemyXpGained: 0
  }));
  savedState.roster.player[0].kills = 99;
  let savedProgress = createProgress(FACTION_ORDER);
  for (const key of FACTION_ORDER.filter((key) => key !== 'gauls')) {
    savedProgress = recordSeriesResult(savedProgress, key, 'player', { player: 6, enemy: 4 });
  }
  saveSavedGame({ progress: savedProgress, campaign: savedState }, storage);
  const rawHidden = JSON.parse(storageValues.get('caesars-feldzuege-v1'));
  assert.equal(rawHidden.campaign.units.filter((unit) => unit.side === 'enemy').every((unit) => unit.unitKey === null && unit.row === null && unit.col === null), true);
  const hiddenSave = loadSavedGame(storage).data.campaign;
  assert.equal(hiddenSave.difficulty, 'hard');
  assert.equal(hiddenSave.units.filter((unit) => unit.side === 'enemy').length, 8);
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
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: {
      getRandomValues() {
        throw new Error('Beim Fortsetzen darf kein neuer Seed erzeugt werden.');
      }
    }
  });
  try {
    await import('../src/app.js?series-test');
    assert.equal(elements.get('continueButton').hidden, false);
    await elements.get('continueButton').dispatch('click');
    assert.equal(elements.get('gameScreen').hidden, false);
    assert.equal(elements.get('enemyRoster').children.length, 12);
    assert.equal(elements.get('enemyRoster').children.every((card) => !card.className.includes('on-field')), true);
    assert.equal(elements.get('deploymentOrder').textContent, `${TERRAIN_KINDS[hiddenSave.terrain.kind]} · Du stellst zuerst auf`);
    assert.equal(elements.get('gameCanvas').context.texts.includes('Vercingetorix wartet deine Aufstellung ab'), true);
    await elements.get('enemyRoster').children[0].dispatch('click');
    assert.equal(elements.get('unitDetails').innerHTML.includes('<dt>Feld</dt>'), false);
    assert.equal(elements.get('battleNumberValue').textContent, '10 / 10');
    assert.equal(elements.get('phaseValue').textContent, 'Aufstellung');
    const response = elements.get('endTurnButton').dispatch('click');
    assert.equal(elements.get('phaseValue').textContent, 'Gegner plant');
    await response;
    assert.equal(elements.get('playerDieValue').textContent, '4');
    assert.equal(elements.get('enemyDieValue').textContent, '1');
    await elements.get('endTurnButton').dispatch('click');
    assert.equal(elements.get('phaseValue').textContent, 'Befehlspause');
    while (elements.get('phaseValue').textContent === 'Befehlspause') {
      await elements.get('endTurnButton').dispatch('click');
    }
    assert.equal(elements.get('phaseValue').textContent, 'Serie beendet');
    assert.equal(elements.get('outcomeTitle').textContent, 'Triumph – alle Fraktionen besiegt!');
    assert.equal(elements.get('outcomeText').textContent.includes('Endstand'), true);
    assert.equal(elements.get('outcomeText').textContent.includes('Schwierigkeit: Schwer'), true);
    assert.equal(elements.get('outcomeText').textContent.includes('Beste Einheit: Speerwerfer mit '), true);
    assert.equal(elements.get('outcomeText').textContent.includes('Vercingetorix'), true);
    assert.equal(elements.get('outcomeText').textContent.includes('Alle Endstände:'), true);
    for (const key of FACTION_ORDER) {
      assert.equal(elements.get('outcomeText').textContent.includes(`${getFaction(key).name}:`), true);
    }
    assert.equal(elements.get('outcomeRestartButton').textContent, 'Veteranen wählen');
    assert.equal(elements.get('outcomeText').textContent.includes('Wähle, wer dich in die nächste Serie begleitet.'), true);
    assert.equal(elements.get('outcomeSecondaryButton').hidden, false);
    assert.equal(loadSavedGame(storage).data.progress.factions.gauls.defeated, true);
    assert.equal(loadSavedGame(storage).data.progress.factions.gauls.bestDefeatedDifficulty, 'hard');
    assert.equal(loadSavedGame(storage).data.progress.factions.gauls.lastScore.difficulty, 'hard');
    await elements.get('outcomeRestartButton').dispatch('click');
    assert.equal(elements.get('startScreen').hidden, false);
    assert.equal(elements.get('veteranChoicePanel').hidden, false);
    assert.equal(elements.get('veteranCandidates').children.length, 12);
    assert.equal(elements.get('veteranChoiceCount').textContent, '2 von 2 gewählt');
    assert.equal(elements.get('factionCards').children[0].children[8].disabled, true);
    assert.match(elements.get('factionCards').children[0].children[8].title, /Veteranenwahl/);
    assert.equal(elements.get('overallProgress').textContent, `${FACTION_ORDER.length} von ${FACTION_ORDER.length} Fraktionen besiegt – Spiel geschafft!`);
    assert.equal(elements.get('factionCards').children[0].children[5].textContent.includes('Besiegt'), true);
    assert.equal(elements.get('factionCards').children[0].children[5].textContent.includes('Höchster Grad: Schwer'), true);
    assert.equal(elements.get('continueButton').hidden, true);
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
    if (previousDocument === undefined) {
      delete globalThis.document;
    } else {
      globalThis.document = previousDocument;
    }
  }
});

test('Die Reserve wird per Klick herunternehmen, aufgestellt und mit einer Feldeinheit getauscht', async () => {
  const previousDocument = globalThis.document;
  const previousSetTimeout = globalThis.setTimeout;
  const previousCrypto = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  const previousLocalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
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
  const documentListeners = new Map();
  globalThis.document = {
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
  globalThis.setTimeout = (callback, delay, ...args) => {
    queueMicrotask(() => callback(...args));
    return 0;
  };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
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
    await import('../src/app.js?reserve-flow');
    await elements.get('factionCards').children[0].children[8].dispatch('click');
    const canvas = elements.get('gameCanvas');
    assert.equal(elements.get('reserveList').children.length, 4);
    await canvas.dispatch('click', cellClick(13, 5));
    await elements.get('reserveList').children[0].dispatch('click');
    assert.equal(elements.get('actionsValue').textContent, '7 / 8');
    assert.equal(elements.get('reserveHeading').textContent, 'Reserve: 5 Einheiten bleiben draußen');
    assert.equal(elements.get('reserveList').children.length, 5);
    assert.equal(elements.get('endTurnButton').disabled, true);
    assert.equal(loadSavedGame(storage).data.campaign.units.filter((unit) => unit.side === 'player').length, 7);

    await elements.get('reserveList').children[0].dispatch('click');
    assert.match(elements.get('statusMessage').textContent, /aus der Reserve ausgewählt/);
    await canvas.dispatch('click', cellClick(13, 5));
    assert.match(elements.get('statusMessage').textContent, /^Römer: .+ aus der Reserve auf F3\.$/);
    assert.equal(elements.get('actionsValue').textContent, '8 / 8');
    assert.equal(elements.get('reserveList').children.length, 4);
    assert.equal(elements.get('endTurnButton').disabled, false);

    await elements.get('reserveList').children[0].dispatch('click');
    assert.equal(elements.get('actionsValue').textContent, '7 / 8');
    await elements.get('reserveList').children[1].dispatch('click');
    await canvas.dispatch('click', cellClick(13, 5));
    const swapped = loadSavedGame(storage).data.campaign;
    assert.equal(swapped.units.find((unit) => unit.side === 'player' && unit.row === 13 && unit.col === 5).id, 'player-light-3');
    assert.equal(swapped.roster.player.some((unit) => unit.id === 'player-light-1'), true);
    assert.equal(swapped.units.some((unit) => unit.id === 'player-light-1'), false);
    assert.equal(swapped.units.filter((unit) => unit.side === 'player').length, 8);

    for (const listener of documentListeners.get('keydown') ?? []) {
      await listener({ key: 'Escape' });
    }
    await elements.get('reserveList').children[0].dispatch('click');
    assert.equal(elements.get('unitDetails').innerHTML.includes('Plänkeln'), true);
    assert.equal(elements.get('unitDetails').innerHTML.includes('<dt>Fähigkeit</dt><dd>Keine Fähigkeit</dd>'), false);
    await canvas.dispatch('click', cellClick(13, 1));
    assert.equal(elements.get('statusMessage').textContent, 'Es stehen schon acht Einheiten auf dem Feld.');
    assert.equal(elements.get('actionsValue').textContent, '8 / 8');
    assert.equal(elements.get('reserveList').children.length, 4);
    await canvas.dispatch('click', cellClick(13, 5));
    assert.match(elements.get('statusMessage').textContent, /^Römer: .+ auf F3, .+ in die Reserve\.$/);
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
    if (previousDocument === undefined) {
      delete globalThis.document;
    } else {
      globalThis.document = previousDocument;
    }
  }
});
