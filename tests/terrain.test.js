import test from 'node:test';
import assert from 'node:assert/strict';
import { planAiDeployment } from '../src/ai.js';
import { confirmOrders } from '../src/cards.js';
import { SIDES } from '../src/data.js';
import {
  assignDeployment,
  assignRosterDeployment,
  computeDamage,
  createCampaign,
  deployUnit,
  explainDamage,
  getSideUnits,
  moveAdjustedUnit,
  moveDeploymentUnit,
  prepareNextBattle,
  resolveCombatRound,
  startBattle
} from '../src/engine.js';
import {
  createOrderCandidate,
  nearestTerrainOrderCandidate
} from '../src/orders-of-battle.js';
import { createDragState, getDragResult, moveDragState } from '../src/drag.js';
import { FACTION_ORDER } from '../src/factions.js';
import { createProgress, loadSavedGame, saveSavedGame } from '../src/storage.js';
import { generateTerrain, terrainAt } from '../src/terrain.js';
import { getUnitDef } from '../src/units.js';
import { setManualInitiative, setPlainTerrain } from './helpers.js';

const SUPPORT = Object.freeze({
  player: Object.freeze([['rome_javelin', 15, 0], ['rome_javelin', 15, 1], ['rome_javelin', 14, 0]]),
  enemy: Object.freeze([['gaul_javelin', 0, 9], ['gaul_javelin', 0, 8], ['gaul_javelin', 1, 9]])
});

function createRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function setCell(state, row, col, cell) {
  const cells = [...state.terrain.cells];
  cells[row] = `${cells[row].slice(0, col)}${cell}${cells[row].slice(col + 1)}`;
  state.terrain = { ...state.terrain, cells };
}

function setCells(state, cells) {
  setPlainTerrain(state);
  for (const [key, cell] of Object.entries(cells)) {
    const [row, col] = key.split(':').map(Number);
    setCell(state, row, col, cell);
  }
}

function scenarioUnit(state, side, entry, index) {
  const [unitKey, row, col] = entry;
  const rosterUnit = state.roster[side][index];
  const definition = getUnitDef({ unitKey });
  return {
    ...rosterUnit,
    type: definition.type,
    unitKey,
    row,
    col,
    facing: 'vor',
    level: 1,
    xp: 0,
    kills: 0,
    hp: definition.hp,
    maxHp: definition.hp,
    ability: definition.ability ? { ...definition.ability } : null,
    hasAttacked: false,
    movedThisRound: false,
    escortActive: false,
    rampageActive: false,
    destroyedByScythe: false,
    battleKills: 0,
    order: null,
    cardEffects: []
  };
}

function createScenario(playerEntries, enemyEntries, { round = 1, cells = {}, hold = false } = {}) {
  const state = createCampaign({ seed: 3500 + round, enemyFaction: 'gauls' });
  setCells(state, cells);
  state.round = round;
  const player = playerEntries.map((entry, index) => scenarioUnit(state, SIDES.PLAYER, entry, index));
  const enemy = enemyEntries.map((entry, index) => scenarioUnit(state, SIDES.ENEMY, entry, index));
  const playerSupport = SUPPORT.player.map((entry, index) => scenarioUnit(state, SIDES.PLAYER, entry, playerEntries.length + index));
  const enemySupport = SUPPORT.enemy.map((entry, index) => scenarioUnit(state, SIDES.ENEMY, entry, enemyEntries.length + index));
  state.units = [...player, ...playerSupport, ...enemy, ...enemySupport];
  state.phase = 'adjustment';
  state.initiative = { playerRoll: 3, enemyRoll: 3, winner: 'draw', difference: 0, remaining: 0, movedUnitIds: [] };
  startBattle(state);
  if (hold) {
    player[0].order = { type: 'halten', direction: null, steps: 0 };
    player[0].cardEffects = [{ type: 'halten', direction: null, steps: 0 }];
  }
  confirmOrders(state);
  return { state, player, enemy };
}

function resolve(state) {
  if (state.phase === 'orders') {
    confirmOrders(state);
  }
  return resolveCombatRound(state);
}

function damageUnit(side, unitKey, row, col, id, overrides = {}) {
  const definition = getUnitDef({ unitKey });
  return {
    id,
    side,
    type: definition.type,
    unitKey,
    variant: 0,
    row,
    col,
    facing: 'vor',
    level: 1,
    xp: 0,
    kills: 0,
    hp: definition.hp,
    maxHp: definition.hp,
    ability: definition.ability ? { ...definition.ability } : null,
    hasAttacked: false,
    movedThisRound: false,
    escortActive: false,
    rampageActive: false,
    destroyedByScythe: false,
    battleKills: 0,
    order: null,
    cardEffects: [],
    ...overrides
  };
}

function damage(state, attacker, target, units) {
  const explanation = explainDamage(attacker, target, { snapshot: units, terrain: state.terrain });
  return {
    explanation,
    total: computeDamage(attacker, target, units, null, { terrain: state.terrain }),
    sum: Math.max(1, explanation.reduce((total, entry) => total + entry.value, 0))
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

test('Auftrag 35, Fall 1: 1000 Karten haben gültige Maße, freie Startreihen und alle sechs Arten', () => {
  const random = createRandom(35001);
  const kinds = new Set();
  for (let index = 0; index < 1000; index += 1) {
    const terrain = generateTerrain(random);
    kinds.add(terrain.kind);
    assert.equal(terrain.cells.length, 16);
    for (const row of terrain.cells) {
      assert.equal(row.length, 10);
      assert.equal([...row].every((cell) => ['.', 'W', 'H', '~', 'f'].includes(cell)), true);
    }
    if (terrain.kind !== 'bank') {
      for (const row of [0, 1, 2, 13, 14, 15]) {
        assert.equal(terrain.cells[row], '..........', `${terrain.kind} Reihe ${row}`);
      }
    }
    if (terrain.kind === 'river') {
      for (let col = 0; col < 10; col += 1) {
        assert.equal(terrain.cells.some((row) => ['~', 'f'].includes(row[col])), true, `Spalte ${col}`);
      }
      const fords = Array.from({ length: 10 }, (_, col) => col).filter((col) => terrain.cells.some((row) => row[col] === 'f'));
      assert.equal(fords.length, 4);
    }
  }
  assert.deepEqual([...kinds].sort(), ['bank', 'hills', 'mixed', 'plain', 'river', 'woods']);
});

test('Auftrag 35, Fall 2: Gleicher Startwert erzeugt dieselbe Karte und denselben Folgezustand', () => {
  const first = generateTerrain(createRandom(123456));
  const second = generateTerrain(createRandom(123456));
  assert.deepEqual(first, second);
  const campaign = createCampaign({ seed: 123456 });
  const replay = createCampaign({ seed: 123456 });
  assert.deepEqual(campaign.terrain, replay.terrain);
  assert.equal(campaign.mapRngState, replay.mapRngState);
  assert.equal(campaign.terrain.seed, 123456);
  assert.equal(terrainAt(campaign, -1, 0), '.');
  assert.equal(terrainAt(campaign, 0, 99), '.');
});

test('Auftrag 35, Fall 3: Fluss stoppt in der Eintritts- und nächsten Runde, Furt nicht', () => {
  const river = createScenario([['rome_fourth_line', 10, 3]], [['gaul_warrior', 2, 8]], { cells: { '9:3': '~' } });
  const riverPositions = [];
  for (let round = 0; round < 4; round += 1) {
    resolve(river.state);
    riverPositions.push([river.player[0].row, river.player[0].col]);
  }
  assert.deepEqual(riverPositions, [[9, 3], [9, 3], [8, 3], [7, 3]]);

  const ford = createScenario([['rome_fourth_line', 10, 3]], [['gaul_warrior', 2, 8]], { cells: { '9:3': 'f' } });
  const fordPositions = [];
  for (let round = 0; round < 3; round += 1) {
    resolve(ford.state);
    fordPositions.push([ford.player[0].row, ford.player[0].col]);
  }
  assert.deepEqual(fordPositions, [[9, 3], [8, 3], [7, 3]]);
});

test('Auftrag 35, Fall 4: Kavallerie wird im Wald gebremst und Wald hebt Reiterboni auf', () => {
  const { state, player, enemy } = createScenario(
    [['rome_gallic_rider', 9, 3]],
    [['gaul_warrior', 4, 3]],
    { cells: { '8:3': 'W', '7:3': 'W' } }
  );
  resolve(state);
  resolve(state);
  assert.deepEqual([player[0].row, player[0].col, player[0].hp], [7, 3, 4]);
  assert.deepEqual([enemy[0].row, enemy[0].col, enemy[0].hp], [6, 3, 7]);
});

test('Kavallerie stoppt beim Waldeintritt und ignoriert Eilmarsch im Wald', () => {
  const { state, player, enemy } = createScenario(
    [['rome_gallic_rider', 8, 3]],
    [['gaul_warrior', 4, 3]],
    { cells: { '7:3': 'W' } }
  );
  player[0].cardEffects.push({ type: 'eilmarsch', direction: null, steps: 0 });
  enemy[0].order = { type: 'halten', direction: null, steps: 0 };
  enemy[0].cardEffects = [{ type: 'halten', direction: null, steps: 0 }];
  resolve(state);
  assert.deepEqual([player[0].row, player[0].col], [7, 3]);
  resolve(state);
  assert.deepEqual([player[0].row, player[0].col], [6, 3]);
});

test('Schwere im Wald zählen auch beim Reihen-Halten nicht zur Schlachtreihe', () => {
  const entries = [['rome_fourth_line', 6, 4], ['rome_fourth_line', 6, 5], ['rome_fourth_line', 6, 6]];
  const forest = createScenario(entries, [['gaul_warrior', 5, 4]], { cells: { '6:6': 'W' } });
  resolve(forest.state);
  assert.deepEqual([forest.player[2].row, forest.player[2].col], [5, 6]);
  const plain = createScenario(entries, [['gaul_warrior', 5, 4]]);
  resolve(plain.state);
  assert.deepEqual([plain.player[2].row, plain.player[2].col], [6, 6]);
});

test('Auftrag 35, Fall 5: Hügel gibt Fernkämpfern ein Feld mehr Reichweite', () => {
  const { state, player, enemy } = createScenario(
    [['rome_balearic_slinger', 9, 3]],
    [['gaul_nervian', 4, 3]],
    { round: 2, cells: { '9:3': 'H' }, hold: true }
  );
  resolve(state);
  assert.deepEqual([enemy[0].row, enemy[0].col, enemy[0].hp], [5, 3, 7]);
  assert.deepEqual([player[0].row, player[0].col], [9, 3]);
});

test('Auftrag 35, Fall 6: Hügel, Fluss und waldbedingte Reihenlücke ändern die Explanation', () => {
  const state = createCampaign({ seed: 3506 });
  const attacker = damageUnit(SIDES.PLAYER, 'rome_legionary', 5, 3, 'attacker', { hasAttacked: true });
  const target = damageUnit(SIDES.ENEMY, 'gaul_nervian', 4, 3, 'target');
  const neighbor = damageUnit(SIDES.PLAYER, 'rome_legionary', 5, 4, 'neighbor');

  setCells(state, { '5:3': 'H' });
  const hill = damage(state, attacker, target, [attacker, target]);
  assert.equal(hill.total, 4);
  assert.equal(hill.sum, 4);
  assert.deepEqual(hill.explanation.find((entry) => entry.label === 'Hügel'), { key: 'hill', label: 'Hügel', value: 1 });

  setCells(state, { '4:3': '~' });
  const targetRiver = damage(state, attacker, target, [attacker, target]);
  assert.equal(targetRiver.total, 4);
  assert.equal(targetRiver.explanation.find((entry) => entry.label === 'Ziel im Wasser')?.value, 1);

  setCells(state, { '5:3': '~' });
  const attackerRiver = damage(state, attacker, target, [attacker, target]);
  assert.equal(attackerRiver.total, 2);
  assert.equal(attackerRiver.explanation.find((entry) => entry.label === 'Im Wasser')?.value, -1);

  setCells(state, { '5:4': 'W' });
  const forestLine = damage(state, attacker, target, [attacker, target, neighbor]);
  assert.equal(forestLine.total, 3);
  assert.equal(forestLine.explanation.some((entry) => entry.key === 'own-line'), false);
});

test('Auftrag 35, Fall 7: Waldschutz, Reiterverbot und leichter Waldkampf ergeben 1, 3 und 5', () => {
  const state = createCampaign({ seed: 3507 });
  const archer = damageUnit(SIDES.PLAYER, 'rome_cretan_archer', 7, 3, 'archer');
  const rider = damageUnit(SIDES.PLAYER, 'rome_gallic_rider', 5, 3, 'rider', { movedThisRound: true });
  const companion = damageUnit(SIDES.PLAYER, 'rome_gallic_rider', 5, 4, 'companion');
  const light = damageUnit(SIDES.PLAYER, 'rome_antesignani', 5, 3, 'light');
  const target = damageUnit(SIDES.ENEMY, 'gaul_nervian', 4, 3, 'target');

  setCells(state, { '4:3': 'W' });
  const ranged = damage(state, archer, target, [archer, target]);
  assert.equal(ranged.total, 1);
  assert.equal(ranged.explanation.find((entry) => entry.label === 'Schutz des Waldes')?.value, -1);

  const cavalry = damage(state, rider, target, [rider, companion, target]);
  assert.equal(cavalry.total, 3);
  assert.equal(cavalry.explanation.some((entry) => ['cavalry-foot', 'charge', 'cavalry-wedge'].includes(entry.key)), false);

  setCells(state, { '5:3': 'W' });
  const forestFight = damage(state, light, target, [light, target]);
  assert.equal(forestFight.total, 5);
  assert.equal(forestFight.explanation.find((entry) => entry.label === 'Kampf im Wald')?.value, 1);
});

test('Auftrag 35, Fall 8: 200 Computeraufstellungen auf Flussuferkarten lassen keinen Fluss Platz', () => {
  for (let index = 0; index < 200; index += 1) {
    const state = createCampaign({ seed: 4000 + index, enemyFaction: FACTION_ORDER[index % FACTION_ORDER.length] });
    state.terrain = { ...generateTerrain(createRandom(5000 + index), 'bank'), seed: index };
    planAiDeployment(state, { randomTries: 2, improveTries: 2, diceTrials: 1 });
    const units = getSideUnits(state, SIDES.ENEMY);
    assert.equal(units.length, 8);
    assert.equal(new Set(units.map((unit) => `${unit.row}:${unit.col}`)).size, 8);
    assert.equal(units.every((unit) => terrainAt(state, unit.row, unit.col) !== '~'), true, `Karte ${index}`);
  }
});

test('Fluss verbietet manuelle, Reserve-, Ordnungs-, Drag- und Bonusaufstellung', () => {
  const state = createCampaign({ seed: 3508 });
  setCells(state, { '13:0': '~' });
  const unit = getSideUnits(state, SIDES.PLAYER)[0];
  const reserve = state.roster[SIDES.PLAYER].find((candidate) => !getSideUnits(state, SIDES.PLAYER).some((active) => active.id === candidate.id));
  assert.throws(() => moveDeploymentUnit(state, SIDES.PLAYER, unit.id, { row: 13, col: 0 }), /Fluss/);
  assert.throws(() => deployUnit(state, SIDES.PLAYER, reserve.id, { row: 13, col: 0 }), /Fluss/);
  const assignments = getSideUnits(state, SIDES.PLAYER).map((candidate) => ({ unitId: candidate.id, row: candidate.row, col: candidate.col }));
  const changed = assignments.map((assignment, index) => index === 0 ? { ...assignment, row: 13, col: 0 } : assignment);
  assert.throws(() => assignDeployment(state, SIDES.PLAYER, changed), /Fluss/);
  assert.throws(() => assignRosterDeployment(state, SIDES.PLAYER, changed), /Fluss/);
  let drag = createDragState({ kind: 'field', unitId: unit.id }, { pointerId: 1, x: 0, y: 0 });
  drag = moveDragState(drag, { x: 7, y: 0 });
  assert.equal(getDragResult(state, drag, { kind: 'cell', row: 13, col: 0 }).allowed, false);

  setManualInitiative(state, SIDES.PLAYER, 1);
  setCell(state, unit.row - 1, unit.col, '~');
  assert.throws(() => moveAdjustedUnit(state, SIDES.PLAYER, unit.id, { row: unit.row - 1, col: unit.col }), /Fluss/);
});

test('Ordnungsknopf und übernommene Formation verschieben vollständig aus dem Fluss', () => {
  const state = createCampaign({ seed: 1 });
  setPlainTerrain(state);
  setCell(state, 13, 2, '~');
  const candidate = createOrderCandidate('line', getSideUnits(state, SIDES.PLAYER), { side: SIDES.PLAYER });
  const shifted = nearestTerrainOrderCandidate(candidate, state.terrain);
  assert.ok(shifted);
  assert.notEqual(shifted.offset, candidate.offset);
  assert.equal(shifted.assignments.every((assignment) => terrainAt(state, assignment.row, assignment.col) !== '~'), true);
  assignRosterDeployment(state, SIDES.PLAYER, shifted.assignments);

  const next = createCampaign({ seed: 1 });
  setPlainTerrain(next);
  const units = getSideUnits(next, SIDES.PLAYER);
  const before = units.map((unit) => ({ unitId: unit.id, row: unit.row, col: unit.col - 2 }));
  assignDeployment(next, SIDES.PLAYER, before);
  let mapSeed = 0;
  while (true) {
    const terrain = generateTerrain(createRandom(mapSeed));
    if (terrain.kind === 'bank' && terrain.cells[13][0] === '~') {
      break;
    }
    mapSeed += 1;
    assert.equal(mapSeed < 10000, true);
  }
  next.mapRngState = mapSeed;
  next.phase = 'gameover';
  prepareNextBattle(next);
  const deltas = getSideUnits(next, SIDES.PLAYER).map((unit) => {
    const previous = before.find((assignment) => assignment.unitId === unit.id);
    assert.equal(unit.row, previous.row);
    assert.equal(terrainAt(next, unit.row, unit.col) !== '~', true);
    return unit.col - previous.col;
  });
  assert.equal(new Set(deltas).size, 1);
  assert.equal(deltas[0] > 0, true);
  assert.equal(next.terrain.seed, mapSeed);
});

test('Auftrag 35, Fall 9: Speichern und Laden erhält Karte und mapRngState', () => {
  const storage = createStorage();
  const state = createCampaign({ seed: 3509 });
  state.terrain = { ...generateTerrain(createRandom(777), 'river'), seed: 777 };
  state.mapRngState = 987654;
  assert.equal(saveSavedGame({ progress: createProgress(FACTION_ORDER), campaign: state }, storage).ok, true);
  const loaded = loadSavedGame(storage);
  assert.equal(loaded.warning, null);
  assert.deepEqual(loaded.data.campaign.terrain, state.terrain);
  assert.equal(loaded.data.campaign.mapRngState, 987654);
  assert.deepEqual(loaded.data.campaign, state);
});
