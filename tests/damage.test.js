import test from 'node:test';
import assert from 'node:assert/strict';
import { SIDES } from '../src/data.js';
import { FACING_DIRECTIONS } from '../src/formations.js';
import { computeDamage, createCampaign, explainDamage, resolveCombatRound, rollInitiative, startBattle } from '../src/engine.js';
import { UNITS, getUnitDef } from '../src/units.js';
import { makeRosterUnit, setManualInitiative, setPlainTerrain } from './helpers.js';
import { confirmOrders } from '../src/cards.js';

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
    ...overrides
  };
}

const DAMAGE_CASES = [
  { attacker: ['rome_gallic_rider', 5, 3, { movedThisRound: true }], target: ['gaul_warrior', 4, 3], expected: 6 },
  { attacker: ['rome_gallic_rider', 5, 3], target: ['gaul_warrior', 4, 3], expected: 5 },
  { attacker: ['rome_gallic_rider', 5, 3, { movedThisRound: true }], target: ['german_spearman', 4, 3], expected: 3 },
  { attacker: ['german_spearman', 4, 3], target: ['rome_gallic_rider', 5, 3], expected: 5 },
  { attacker: ['gaul_warrior', 4, 3], target: ['rome_gallic_rider', 5, 3], expected: 3 },
  { attacker: ['rome_gallic_rider', 5, 3], target: ['gaul_noble_rider', 4, 3], expected: 3 },
  { attacker: ['rome_legionary', 5, 3, { hasAttacked: true }], target: ['gaul_warrior', 4, 3], expected: 3 },
  { attacker: ['rome_legionary', 4, 2, { hasAttacked: true }], target: ['gaul_warrior', 4, 3], expected: 5 },
  { attacker: ['rome_legionary', 3, 3, { hasAttacked: true }], target: ['gaul_warrior', 4, 3], expected: 6 },
  { attacker: ['rome_legionary', 4, 2, { hasAttacked: true }], target: ['gaul_warrior', 4, 3, { facing: 'rechts' }], expected: 3 },
  { attacker: ['rome_cretan_archer', 7, 3], target: ['gaul_javelin', 4, 3], expected: 1 },
  { attacker: ['rome_javelin', 6, 3], target: ['gaul_warrior', 4, 3], expected: 2 },
  { attacker: ['rome_javelin', 6, 3], target: ['gaul_nervian', 4, 3], expected: 3 },
  { attacker: ['rome_german_rider', 5, 3, { movedThisRound: true }], target: ['gaul_archer', 4, 3], expected: 6, companion: ['rome_german_rider', 5, 4] }
];

test('Die 14 direkten Schadensbeispiele und das Schlachtreihenbeispiel entsprechen der Tabelle', () => {
  for (const [index, entry] of DAMAGE_CASES.entries()) {
    const [attackerKey, attackerRow, attackerCol, attackerOverrides = {}] = entry.attacker;
    const [targetKey, targetRow, targetCol, targetOverrides = {}] = entry.target;
    const attacker = damageUnit(getUnitDef({ unitKey: attackerKey }).faction === 'rome' ? SIDES.PLAYER : SIDES.ENEMY, attackerKey, attackerRow, attackerCol, 'attacker', attackerOverrides);
    const target = damageUnit(getUnitDef({ unitKey: targetKey }).faction === 'rome' ? SIDES.PLAYER : SIDES.ENEMY, targetKey, targetRow, targetCol, 'target', targetOverrides);
    const units = [attacker, target];
    if (entry.companion) {
      const [key, row, col] = entry.companion;
      units.push(damageUnit(SIDES.PLAYER, key, row, col, 'companion'));
    }
    const explanation = explainDamage(attacker, target, { snapshot: units });
    assert.equal(explanation[0].label, 'Grundschaden', `Fall ${index + 1}`);
    assert.equal(explanation.slice(1).every((item) => item.value !== 0), true, `Fall ${index + 1}`);
    assert.equal(computeDamage(attacker, target, units), entry.expected, `Fall ${index + 1}`);
    assert.equal(Math.max(1, explanation.reduce((total, item) => total + item.value, 0)), entry.expected, `Fall ${index + 1}`);
  }

  const attacker = damageUnit(SIDES.PLAYER, 'rome_legionary', 5, 3, 'attacker', { hasAttacked: true });
  const left = damageUnit(SIDES.PLAYER, 'rome_legionary', 5, 2, 'left');
  const right = damageUnit(SIDES.PLAYER, 'rome_legionary', 5, 4, 'right');
  const target = damageUnit(SIDES.ENEMY, 'gaul_warrior', 4, 3, 'target');
  const targetCompanion = damageUnit(SIDES.ENEMY, 'gaul_warrior', 4, 4, 'target-companion');
  const units = [attacker, left, right, target, targetCompanion];
  assert.equal(computeDamage(attacker, target, units), 4);
  const explanation = explainDamage(attacker, target, { snapshot: units });
  assert.deepEqual(explanation.filter((entry) => entry.key === 'own-line').map((entry) => entry.value), [2]);
  assert.deepEqual(explanation.filter((entry) => entry.key === 'target-line').map((entry) => entry.value), [-1]);
});

test('Lockere Ordnung wird bei einer leichten Einheit mit cover genau einmal abgezogen', () => {
  const attacker = damageUnit(SIDES.PLAYER, 'rome_antesignani', 5, 3, 'attacker');
  const target = damageUnit(SIDES.ENEMY, 'gaul_javelin', 3, 3, 'target');
  const explanation = explainDamage(attacker, target, { snapshot: [attacker, target] });
  assert.deepEqual(explanation.map((entry) => [entry.key, entry.value]), [['base', 3], ['loose-order', -1]]);
  assert.equal(computeDamage(attacker, target, [attacker, target]), 2);
});

test('1.000 deterministische zufällige Angriffe liefern genau die Summe aus explainDamage', () => {
  let seed = 0x29a31f;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const keys = Object.keys(UNITS);
  for (let iteration = 0; iteration < 1000; iteration += 1) {
    const cells = new Set();
    const units = [];
    for (let index = 0; index < 8; index += 1) {
      let row;
      let col;
      do {
        row = Math.floor(random() * 16);
        col = Math.floor(random() * 10);
      } while (cells.has(`${row}:${col}`));
      cells.add(`${row}:${col}`);
      const key = keys[Math.floor(random() * keys.length)];
      const definition = getUnitDef({ unitKey: key });
      units.push(damageUnit(index < 4 ? SIDES.PLAYER : SIDES.ENEMY, key, row, col, `unit-${index}`, {
        level: 1,
        hp: 1 + Math.floor(random() * definition.hp),
        movedThisRound: random() < 0.5,
        hasAttacked: random() < 0.5,
        escortActive: random() < 0.5,
        facing: FACING_DIRECTIONS[Math.floor(random() * FACING_DIRECTIONS.length)]
      }));
    }
    const attacker = units[0];
    const target = units[4];
    const explanation = explainDamage(attacker, target, { snapshot: units });
    assert.equal(computeDamage(attacker, target, units), Math.max(1, explanation.reduce((total, entry) => total + entry.value, 0)), `Iteration ${iteration}`);
  }
});

test('Der Rundumschlag verwendet nur Grundschaden und Stufe aus derselben Explanation', () => {
  const attacker = damageUnit(SIDES.PLAYER, 'numidia_elephant', 5, 3, 'attacker', {
    level: 3,
    maxHp: 15,
    hp: 7,
    movedThisRound: true,
    rampageActive: true
  });
  const target = damageUnit(SIDES.ENEMY, 'gaul_warrior', 5, 4, 'target');
  const explanation = explainDamage(attacker, target, { snapshot: [attacker, target], baseOnly: true });
  assert.deepEqual(explanation.map((entry) => entry.label), ['Grundschaden', 'Stufe']);
  assert.equal(computeDamage(attacker, target, [attacker, target], undefined, { baseOnly: true }), 4);
});

const STANDARD_SUPPORT = {
  player: [['rome_javelin', 15, 0], ['rome_javelin', 15, 1], ['rome_javelin', 14, 0]],
  enemy: [['gaul_javelin', 0, 9], ['gaul_javelin', 0, 8], ['gaul_javelin', 1, 9]]
};

function rosterScenarioUnit(state, side, entry, index) {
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
    battleKills: 0
  };
}

function roundScenario(playerEntries, enemyEntries) {
  const state = createCampaign({ seed: 2900, enemyFaction: 'gauls' });
  setPlainTerrain(state);
  const player = playerEntries.map((entry, index) => rosterScenarioUnit(state, SIDES.PLAYER, entry, index));
  const enemy = enemyEntries.map((entry, index) => rosterScenarioUnit(state, SIDES.ENEMY, entry, index));
  const playerSupport = STANDARD_SUPPORT.player.map((entry, index) => rosterScenarioUnit(state, SIDES.PLAYER, entry, playerEntries.length + index));
  const enemySupport = STANDARD_SUPPORT.enemy.map((entry, index) => rosterScenarioUnit(state, SIDES.ENEMY, entry, enemyEntries.length + index));
  state.units = [...player, ...playerSupport, ...enemy, ...enemySupport];
  state.phase = 'adjustment';
  state.initiative = { playerRoll: 3, enemyRoll: 3, winner: 'draw', difference: 0, remaining: 0, movedUnitIds: [] };
  startBattle(state);
  confirmOrders(state);
  return { state, player, enemy };
}

test('Rundenbeispiel 1: Zweierreihe und Flanke ergeben 9, 11 und 1 LP', () => {
  const { state, player, enemy } = roundScenario(
    [['rome_fourth_line', 5, 3], ['rome_fourth_line', 5, 4]],
    [['gaul_warrior', 4, 3]]
  );
  resolveCombatRound(state);
  assert.deepEqual([player[0].hp, player[1].hp, enemy[0].hp], [9, 11, 1]);
  assert.deepEqual([player[1].row, player[1].col], [4, 4]);
});

test('Rundenbeispiel 2: Gegenüberliegende Reihen lassen überall 8 LP', () => {
  const { state, player, enemy } = roundScenario(
    [['rome_fourth_line', 5, 3], ['rome_fourth_line', 5, 4]],
    [['gaul_nervian', 4, 3], ['gaul_nervian', 4, 4]]
  );
  resolveCombatRound(state);
  assert.deepEqual([...player, ...enemy].map((unit) => unit.hp), [8, 8, 8, 8]);
});

test('Rundenbeispiel 3: Speerwall stoppt den Reiter und kontert mit 5 Schaden', () => {
  const { state, player, enemy } = roundScenario(
    [['rome_gallic_rider', 5, 3]],
    [['german_spearman', 4, 3]]
  );
  resolveCombatRound(state);
  assert.deepEqual([player[0].hp, enemy[0].hp], [2, 9]);
});

test('Rundenbeispiel 4: Reiter und Krieger ziehen aufeinander zu und bleiben bei 4 LP stehen', () => {
  const { state, player, enemy } = roundScenario(
    [['rome_gallic_rider', 7, 3]],
    [['gaul_warrior', 4, 3]]
  );
  resolveCombatRound(state);
  assert.deepEqual([player[0].row, player[0].col, player[0].hp], [6, 3, 4]);
  assert.deepEqual([enemy[0].row, enemy[0].col, enemy[0].hp], [5, 3, 4]);
});

test('Der Verlustbericht nennt Verursacher und die vollständige Schadensrechnung', () => {
  const state = createCampaign({ seed: 2901, enemyFaction: 'gauls' });
  const rider = makeRosterUnit(state, SIDES.PLAYER, 'cavalry', 5, 3, 0, { unitKey: 'rome_gallic_rider' });
  const warrior = makeRosterUnit(state, SIDES.ENEMY, 'heavy', 4, 3, 0, { unitKey: 'gaul_warrior', hp: 1 });
  state.units = [rider, warrior];
  setManualInitiative(state);
  startBattle(state);
  confirmOrders(state);
  resolveCombatRound(state);
  const message = state.log.find((entry) => entry.message.includes('wird vernichtet. Verursacht durch'))?.message ?? '';
  assert.match(message, /Gallische Hilfsreiter/);
  assert.match(message, /Grundschaden/);
  assert.match(message, /Reiter gegen Fußtruppen/);
  assert.match(message, /Summe 5/);
});
