import test from 'node:test';
import assert from 'node:assert/strict';
import { SIDES } from '../src/data.js';
import { computeDamage, createCampaign, explainDamage, resolveCombatRound, startBattle } from '../src/engine.js';
import { explainFormationDamage, formationDescription, getBattleLine } from '../src/formations.js';
import { UNITS, getUnitDef } from '../src/units.js';
import { confirmOrders } from '../src/cards.js';
import { setPlainTerrain } from './helpers.js';

function scenarioUnit(side, entry, index) {
  const [unitKey, row, col, id = `${side}-${index}`] = entry;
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
    battleKills: 0
  };
}

function createScenario(playerEntries, enemyEntries, enemyFaction = 'gauls') {
  const state = createCampaign({ seed: 2100, enemyFaction });
  setPlainTerrain(state);
  state.round = 1;
  const enemyFarKey = enemyFaction === 'pontus' ? 'pontus_javelin' : 'gaul_javelin';
  state.units = [
    ...playerEntries.map((entry, index) => scenarioUnit(SIDES.PLAYER, entry, index)),
    ...enemyEntries.map((entry, index) => scenarioUnit(SIDES.ENEMY, entry, index)),
    scenarioUnit(SIDES.PLAYER, ['rome_javelin', 11, 0, 'player-far'], 0),
    scenarioUnit(SIDES.ENEMY, [enemyFarKey, 0, 9, 'enemy-far'], 0)
  ];
  for (const unit of state.units) {
    if (!state.roster[unit.side].some((candidate) => candidate.id === unit.id)) {
      state.roster[unit.side].push({ ...unit, xp: 0, level: 1, kills: 0, startXp: 0 });
    }
  }
  state.phase = 'adjustment';
  state.initiative = {
    playerRoll: 3,
    enemyRoll: 3,
    winner: 'draw',
    difference: 0,
    remaining: 0,
    movedUnitIds: []
  };
  startBattle(state);
  confirmOrders(state);
  return state;
}

function resolveScenario(playerEntries, enemyEntries, enemyFaction = 'gauls') {
  const state = createScenario(playerEntries, enemyEntries, enemyFaction);
  resolveCombatRound(state);
  return state;
}

function unit(state, id) {
  return state.units.find((candidate) => candidate.id === id);
}

test('Formation 1: eine einzelne schwere Einheit hat keinen Reihenbonus', () => {
  const state = resolveScenario(
    [['rome_fourth_line', 5, 3], ['rome_fourth_line', 5, 8]],
    [['gaul_warrior', 4, 3]]
  );
  assert.equal(unit(state, 'player-0').hp, 8);
  assert.equal(unit(state, 'enemy-0').hp, 7);
});

test('Formation 2: eine Zweierreihe gibt frontal +1 Schaden und reduziert frontal um 1', () => {
  const state = resolveScenario(
    [['rome_fourth_line', 5, 3], ['rome_fourth_line', 5, 4]],
    [['gaul_warrior', 4, 3]]
  );
  assert.deepEqual([unit(state, 'player-1').row, unit(state, 'player-1').col], [4, 4]);
  assert.equal(unit(state, 'player-0').hp, 9);
  assert.equal(unit(state, 'player-1').hp, 11);
  assert.equal(unit(state, 'enemy-0').hp, 1);
});

test('Formation 3: eine Dreierreihe gibt +2 und reduziert frontalen Schaden um 2', () => {
  const state = resolveScenario(
    [
      ['rome_fourth_line', 5, 2, 'player-1'],
      ['rome_fourth_line', 5, 3, 'player-0'],
      ['rome_fourth_line', 5, 4, 'player-2']
    ],
    [['pontus_phalanx', 4, 3]],
    'pontus'
  );
  assert.equal(unit(state, 'player-0').hp, 10);
  assert.equal(unit(state, 'player-1').hp, 11);
  assert.equal(unit(state, 'player-2').hp, 11);
  assert.equal(unit(state, 'enemy-0').hp <= 0, true);
});

test('Formation 4: gleich lange gegnerische Reihen heben ihre Frontalboni auf', () => {
  const state = resolveScenario(
    [['rome_fourth_line', 5, 3], ['rome_fourth_line', 5, 4]],
    [['gaul_warrior', 4, 3], ['gaul_warrior', 4, 4]]
  );
  assert.deepEqual([unit(state, 'player-0').hp, unit(state, 'player-1').hp], [8, 8]);
  assert.deepEqual([unit(state, 'enemy-0').hp, unit(state, 'enemy-1').hp], [7, 7]);
});

test('Formation 5: ein Seitenangriff erhält keinen Frontalbonus', () => {
  const state = resolveScenario(
    [['rome_fourth_line', 5, 3], ['rome_fourth_line', 5, 4]],
    [['gaul_warrior', 5, 2]]
  );
  assert.equal(unit(state, 'player-0').hp, 6);
  assert.equal(unit(state, 'player-1').hp, 11);
  assert.equal(unit(state, 'enemy-0').hp, 5);
});

test('Formation 6: Fernangriffe auf eine Reihe ohne Großschild treffen 1 stärker', () => {
  const inLine = resolveScenario(
    [['rome_fourth_line', 5, 3], ['rome_fourth_line', 5, 4]],
    [['gaul_archer', 2, 3]]
  );
  assert.equal(unit(inLine, 'player-0').hp, 8);
  const alone = resolveScenario(
    [['rome_fourth_line', 5, 3], ['rome_fourth_line', 5, 8]],
    [['gaul_archer', 2, 3]]
  );
  assert.equal(unit(alone, 'player-0').hp, 9);
});

test('Formation 7: ein Großschild hebt den Fernkampf-Nachteil der Reihe auf', () => {
  const state = resolveScenario(
    [['rome_legionary', 5, 3], ['rome_legionary', 5, 4]],
    [['gaul_archer', 2, 3]]
  );
  assert.equal(unit(state, 'player-0').hp, 8);
});

test('Formation 8: der Reiterkeil gibt nach einer Bewegung genau +1 Schaden', () => {
  const rider = scenarioUnit(SIDES.PLAYER, ['rome_german_rider', 5, 3, 'rider'], 0);
  rider.movedThisRound = true;
  const companion = scenarioUnit(SIDES.PLAYER, ['rome_german_rider', 5, 4, 'companion'], 1);
  const distantCompanion = scenarioUnit(SIDES.PLAYER, ['rome_german_rider', 11, 9, 'distant'], 1);
  const target = scenarioUnit(SIDES.ENEMY, ['gaul_warrior', 4, 3, 'target'], 0);
  const wedge = explainDamage(rider, target, { snapshot: [rider, companion, target] });
  const alone = explainDamage(rider, target, { snapshot: [rider, distantCompanion, target] });
  assert.deepEqual(wedge.filter((entry) => entry.key === 'cavalry-wedge').map((entry) => entry.value), [1]);
  assert.equal(alone.some((entry) => entry.key === 'cavalry-wedge'), false);
  assert.equal(computeDamage(rider, target, [rider, companion, target]), 6);
  assert.equal(computeDamage(rider, target, [rider, distantCompanion, target]), 5);

  const spearman = scenarioUnit(SIDES.ENEMY, ['german_spearman', 4, 3, 'spearman'], 0);
  const braced = explainDamage(rider, spearman, { snapshot: [rider, companion, spearman] });
  assert.equal(braced.some((entry) => ['cavalry-foot', 'cavalry-wedge'].includes(entry.key)), false);
  assert.equal(computeDamage(rider, spearman, [rider, companion, spearman]), 3);
});

test('Formation 9: gedeckte Schützen erleiden aus der Distanz 1 weniger Schaden', () => {
  const covered = resolveScenario(
    [['rome_cretan_archer', 7, 3], ['rome_antesignani', 6, 3]],
    [['gaul_warrior', 5, 3], ['gaul_archer', 7, 0]]
  );
  assert.equal(unit(covered, 'player-0').hp, 3);
  const uncovered = resolveScenario(
    [['rome_cretan_archer', 7, 3], ['rome_antesignani', 6, 2]],
    [['gaul_warrior', 5, 2], ['gaul_archer', 7, 0]]
  );
  assert.equal(unit(uncovered, 'player-0').hp, 2);
});

test('Formation 10: die Schlachtreihe hält ohne erlaubten Vorschritt die Stellung', () => {
  const state = resolveScenario(
    [['rome_fourth_line', 6, 4], ['rome_fourth_line', 6, 5], ['rome_fourth_line', 6, 6]],
    [['gaul_warrior', 6, 3]]
  );
  assert.deepEqual(
    ['player-0', 'player-1', 'player-2'].map((id) => [unit(state, id).row, unit(state, id).col]),
    [[6, 4], [6, 5], [6, 6]]
  );
});

test('Formation 11: nur die mittlere Einheit darf unter den Bedingungen vorrücken', () => {
  const state = resolveScenario(
    [['rome_fourth_line', 6, 4], ['rome_fourth_line', 6, 5], ['rome_fourth_line', 6, 6]],
    [['gaul_warrior', 5, 4]]
  );
  assert.deepEqual(
    ['player-0', 'player-1', 'player-2'].map((id) => [unit(state, id).row, unit(state, id).col]),
    [[6, 4], [5, 5], [6, 6]]
  );
  assert.equal(unit(state, 'player-0').hp, 10);
  assert.equal(unit(state, 'enemy-0').hp, 0);
});

test('Formation 12: getBattleLine folgt versetzten Nachbarspalten und endet bei einer Lücke', () => {
  const units = [
    scenarioUnit(SIDES.PLAYER, ['rome_fourth_line', 6, 4], 0),
    scenarioUnit(SIDES.PLAYER, ['rome_fourth_line', 5, 5], 1),
    scenarioUnit(SIDES.PLAYER, ['rome_fourth_line', 5, 6], 2),
    scenarioUnit(SIDES.PLAYER, ['rome_fourth_line', 3, 7], 3)
  ];
  assert.deepEqual(units.map((candidate) => getBattleLine(candidate, units).length), [3, 3, 3, 1]);
});

test('Nur die sechs vorgeschriebenen Einheiten besitzen einen Großschild', () => {
  const expected = new Set([
    'rome_legionary',
    'gaul_warrior',
    'gaul_nervian',
    'briton_noble',
    'pompey_legionary',
    'numidia_legionary'
  ]);
  for (const [key, definition] of Object.entries(UNITS)) {
    assert.equal(definition.largeShield, expected.has(key), key);
  }
});

test('explainFormationDamage akzeptiert einen direkten Einheiten-Snapshot', () => {
  const attacker = scenarioUnit(SIDES.PLAYER, ['rome_fourth_line', 5, 3], 0);
  const companion = scenarioUnit(SIDES.PLAYER, ['rome_fourth_line', 5, 4], 1);
  const target = scenarioUnit(SIDES.ENEMY, ['gaul_warrior', 4, 3], 0);
  const units = [attacker, companion, target];
  const value = (left, right) => explainFormationDamage(left, right, units).reduce((total, entry) => total + entry.value, 0);
  assert.equal(value(attacker, target), 1);
  assert.equal(value(target, attacker), -1);
});

test('Formationen bleiben seitenausgerichtet und die Flanke folgt dem Zielblick', () => {
  const attacker = scenarioUnit(SIDES.PLAYER, ['rome_fourth_line', 5, 3], 0);
  attacker.facing = 'rechts';
  const companion = scenarioUnit(SIDES.PLAYER, ['rome_fourth_line', 5, 2], 1);
  const target = scenarioUnit(SIDES.ENEMY, ['gaul_warrior', 5, 4], 0);
  const units = [attacker, companion, target];
  assert.equal(explainFormationDamage(attacker, target, units).some((entry) => entry.key === 'own-line'), false);
  assert.equal(explainDamage(attacker, target, { snapshot: units }).find((entry) => entry.key === 'flank')?.value, 2);

  const archer = scenarioUnit(SIDES.PLAYER, ['rome_cretan_archer', 5, 3], 0);
  archer.facing = 'rechts';
  const cover = scenarioUnit(SIDES.PLAYER, ['rome_legionary', 5, 4], 1);
  const shooter = scenarioUnit(SIDES.ENEMY, ['gaul_archer', 5, 8], 0);
  assert.equal(explainFormationDamage(shooter, archer, [archer, cover, shooter]).some((entry) => entry.key === 'covered-archers'), false);
});

test('Die Formationsbeschreibung nennt Werte, Fernkampf-Nachteil und Großschild', () => {
  const line = [
    scenarioUnit(SIDES.PLAYER, ['rome_fourth_line', 5, 2], 0),
    scenarioUnit(SIDES.PLAYER, ['rome_fourth_line', 5, 3], 1),
    scenarioUnit(SIDES.PLAYER, ['rome_fourth_line', 5, 4], 2)
  ];
  assert.equal(
    formationDescription(line[1], line),
    'Schlachtreihe aus 3: +2 Schaden nach vorn, 2 weniger von vorn · Fernangriffe treffen 1 stärker'
  );
  const shielded = [
    scenarioUnit(SIDES.PLAYER, ['rome_legionary', 5, 3], 0),
    scenarioUnit(SIDES.PLAYER, ['rome_legionary', 5, 4], 1)
  ];
  assert.equal(
    formationDescription(shielded[0], shielded),
    'Schlachtreihe aus 2: +1 Schaden nach vorn, 1 weniger von vorn'
  );
  assert.equal(formationDescription(shielded[0], [shielded[0]]), 'Keine');
});
