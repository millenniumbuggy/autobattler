import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_COLS, BOARD_ROWS, MAX_BATTLES } from '../src/data.js';
import { FACTION_ORDER, getFaction } from '../src/factions.js';
import { createCampaign, prepareNextBattle, resolveCombatRound, rollInitiative, startBattle } from '../src/engine.js';
import { SPRITES } from '../src/renderer.js';
import { UNITS } from '../src/units.js';
import { makeClassRosterUnit } from './helpers.js';

const PARTHIAN_UNITS = {
  parthia_horse_archer: ['Berittene Bogenschützen', 'Bogenreiter', 'archer', 4, 1, 3, 2, { id: 'skirmish' }, 'Parthischer Schuss', 4],
  parthia_cataphract: ['Kataphrakten', 'Kataphrakt', 'cavalry', 10, 3, 1, 2, { id: 'charge', bonus: 1 }, null, 5]
};

function resolveFirstRound(state) {
  rollInitiative(state);
  startBattle(state);
  return resolveCombatRound(state);
}

function assertValidPositions(state) {
  const living = state.units.filter((unit) => unit.hp > 0);
  const positions = living.map((unit) => `${unit.row}:${unit.col}`);
  assert.equal(new Set(positions).size, positions.length);
  for (const unit of living) {
    assert.equal(Number.isInteger(unit.row) && unit.row >= 0 && unit.row < BOARD_ROWS, true);
    assert.equal(Number.isInteger(unit.col) && unit.col >= 0 && unit.col < BOARD_COLS, true);
  }
}

function runSeries(seed) {
  const state = createCampaign({ seed, enemyFaction: 'parthians' });
  let combatRounds = 0;
  for (let battle = 1; battle <= MAX_BATTLES; battle += 1) {
    assert.equal(state.battleNumber, battle);
    assertValidPositions(state);
    rollInitiative(state);
    startBattle(state);
    while (state.phase === 'resolving') {
      resolveCombatRound(state);
      combatRounds += 1;
      assertValidPositions(state);
    }
    assert.equal(state.phase, 'gameover');
    if (battle < MAX_BATTLES) {
      prepareNextBattle(state);
    }
  }
  assert.equal(state.battleHistory.length, MAX_BATTLES);
  assert.equal(state.campaignOver, true);
  return { state, combatRounds };
}

test('Parthische Einheiten, Höchstzahlen, Metadaten und Startaufstellung entsprechen dem Auftrag', () => {
  assert.deepEqual(FACTION_ORDER, ['gauls', 'germans', 'britons', 'pompeians', 'pontus', 'numidians', 'parthians']);
  for (const [key, expected] of Object.entries(PARTHIAN_UNITS)) {
    const definition = UNITS[key];
    assert.ok(definition, key);
    assert.equal(definition.faction, 'parthians');
    assert.deepEqual([
      definition.name,
      definition.shortName,
      definition.type,
      definition.hp,
      definition.damage,
      definition.range,
      definition.movement,
      definition.ability,
      definition.abilityName
    ], expected.slice(0, 9));
    assert.equal(SPRITES[key].length, 16);
    assert.equal(SPRITES[key].every((row) => /^[.PMWBA]{16}$/.test(row)), true);
  }
  const faction = getFaction('parthians');
  assert.equal(faction.name, 'Parther');
  assert.equal(faction.adjective, 'parthische');
  assert.equal(faction.land, 'Parthien');
  assert.equal(faction.commander, 'Orodes II.');
  assert.equal(faction.years, '44 v. Chr.');
  assert.equal(faction.theatre, 'Was wäre wenn');
  assert.equal(faction.difficulty, 5);
  assert.deepEqual(faction.palette, { P: '#2f8f86', M: '#d9c27a', W: '#c99a6c', B: '#6b4a35' });
  assert.equal(faction.intro, 'Was wäre, wenn die Iden des März anders verlaufen wären? Caesar zieht nach Osten, um Crassus zu rächen.');
  assert.equal(faction.hint, 'Reiter holen die Bogenschützen ein. Speerwall hält die Kataphrakten auf.');
  assert.deepEqual(faction.limits, Object.fromEntries(Object.entries(PARTHIAN_UNITS).map(([key, values]) => [key, values[9]])));
  assert.deepEqual(faction.army.map((slot) => [slot.unit, slot.row, slot.col]), [
    ['parthia_horse_archer', 2, 1],
    ['parthia_horse_archer', 2, 4],
    ['parthia_horse_archer', 2, 7],
    ['parthia_horse_archer', 2, 9],
    ['parthia_cataphract', 1, 6],
    ['parthia_cataphract', 1, 3],
    ['parthia_cataphract', 1, 5],
    ['parthia_cataphract', 1, 8]
  ]);
  assert.equal(faction.army.some((slot) => ['light', 'heavy'].includes(UNITS[slot.unit].type)), false);
});

test('Ein berittener Bogenschütze weicht aus und schießt mit dem Parthischen Schuss in derselben Runde', () => {
  const state = createCampaign({ seed: 1301, enemyFaction: 'parthians' });
  const archer = state.units.find((unit) => unit.unitKey === 'parthia_horse_archer');
  const opponent = makeClassRosterUnit(state, 'player', 'heavy', 5, 4, 0, { movement: 0 });
  archer.row = 5;
  archer.col = 3;
  state.units = [archer, opponent];
  const events = resolveFirstRound(state);
  assert.deepEqual([archer.row, archer.col], [4, 3]);
  assert.deepEqual([opponent.row, opponent.col], [5, 4]);
  assert.equal(Math.abs(archer.row - opponent.row) + Math.abs(archer.col - opponent.col), 2);
  assert.equal(archer.movedThisRound, true);
  assert.equal(events.some((event) => event.type === 'attack' && event.attackerId === archer.id && event.targetId === opponent.id && event.amount === 1), true);
  assert.equal(opponent.hp, 9);
});

test('Eine vollständige Parther-Serie über zehn Partien bleibt deterministisch und fehlerfrei', () => {
  const first = runSeries(1302);
  const replay = runSeries(1302);
  assert.deepEqual(replay.state, first.state);
  assert.equal(replay.combatRounds, first.combatRounds);
  assert.equal(first.combatRounds > 0, true);
});
