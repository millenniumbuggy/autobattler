import test from 'node:test';
import assert from 'node:assert/strict';
import {
  improveOrderCandidate,
  planAiAdjustment,
  planAiDeployment,
  planAiDeploymentAsync,
  randomOrderCandidate
} from '../src/ai.js';
import { BOARD_COLS, DIFFICULTY_ORDER, SIDES, isDeploymentRow } from '../src/data.js';
import { FACTION_ORDER } from '../src/factions.js';
import { createCampaign, getSideUnits } from '../src/engine.js';
import {
  ORDER_KEYS,
  ORDER_WEIGHTS,
  ORDERS_OF_BATTLE,
  areOrderAssignmentsConnected,
  createOrderCandidate,
  getAllowedDepths,
  makeOrderCandidate
} from '../src/orders-of-battle.js';
import { cloneState } from '../src/simulation.js';
import { setManualInitiative } from './helpers.js';

function assertValidAssignments(state, assignments, side = SIDES.ENEMY) {
  assert.equal(assignments.length, 8);
  assert.equal(new Set(assignments.map((entry) => entry.unitId)).size, 8);
  assert.equal(new Set(assignments.map((entry) => `${entry.row}:${entry.col}`)).size, 8);
  const rosterIds = new Set(state.roster[side].map((unit) => unit.id));
  for (const assignment of assignments) {
    assert.equal(rosterIds.has(assignment.unitId), true, assignment.unitId);
    assert.equal(isDeploymentRow(side, assignment.row), true, `${assignment.row}:${assignment.col}`);
    assert.equal(Number.isInteger(assignment.col) && assignment.col >= 0 && assignment.col < BOARD_COLS, true);
  }
  assert.equal(areOrderAssignmentsConnected(assignments), true);
}

function assertNoAloneUnits(state, side) {
  const units = getSideUnits(state, side);
  for (const unit of units) {
    assert.equal(units.some((other) => (
      other.id !== unit.id &&
      Math.abs(other.row - unit.row) <= 1 &&
      Math.abs(other.col - unit.col) <= 1
    )), true, `${unit.id} steht allein`);
  }
}

function seedWithFirstRoll(minimum, maximum) {
  for (let seed = 0; seed < 100000; seed += 1) {
    const next = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const roll = next / 4294967296;
    if (roll >= minimum && roll < maximum) {
      return seed;
    }
  }
  throw new Error('Kein passender Startwert gefunden.');
}

test('Jede Ordnung hat acht Plätze und bleibt in jeder erlaubten Lage in der Zone und zusammenhängend', () => {
  let layouts = 0;
  for (const key of ORDER_KEYS) {
    const definition = ORDERS_OF_BATTLE[key];
    assert.equal(definition.slots.length, 8, key);
    for (const side of [SIDES.PLAYER, SIDES.ENEMY]) {
      for (const depth of getAllowedDepths(definition)) {
        for (let offset = 0; offset <= BOARD_COLS - definition.width; offset += 1) {
          for (const mirrored of [false, true]) {
            const candidate = makeOrderCandidate(
              key,
              Array.from({ length: 8 }, (_, index) => `${side}-${index}`),
              { side, depth, offset, mirrored }
            );
            assertValidAssignments({ roster: { [side]: candidate.unitIds.map((id) => ({ id })) } }, candidate.assignments, side);
            layouts += 1;
          }
        }
      }
    }
  }
  assert.equal(layouts, 288);
});

test('fillOrder besetzt die Schlachtlinie ohne Zufall mit Reitern außen, Schweren und Leichten innen und Fernkämpfern hinten', () => {
  const units = [
    { id: 'light-1', type: 'light' },
    { id: 'light-2', type: 'light' },
    { id: 'heavy-1', type: 'heavy' },
    { id: 'heavy-2', type: 'heavy' },
    { id: 'archer-1', type: 'archer' },
    { id: 'archer-2', type: 'archer' },
    { id: 'cavalry-1', type: 'cavalry' },
    { id: 'cavalry-2', type: 'cavalry' }
  ];
  const candidate = createOrderCandidate('line', units, { side: SIDES.PLAYER });
  const positions = Object.fromEntries(candidate.assignments.map((entry) => [entry.unitId, [entry.row, entry.col]]));
  assert.deepEqual(positions, {
    'cavalry-1': [13, 2],
    'heavy-1': [13, 3],
    'heavy-2': [13, 4],
    'light-1': [13, 5],
    'light-2': [13, 6],
    'cavalry-2': [13, 7],
    'archer-1': [14, 4],
    'archer-2': [14, 5]
  });
});

test('200 Computeraufstellungen je Fraktion und Grad sowie jeder fertige Plan nutzen acht verschiedene zusammenhängende Kadereinheiten', () => {
  for (const faction of FACTION_ORDER) {
    for (const difficulty of DIFFICULTY_ORDER) {
      const state = createCampaign({ seed: 1700 + faction.length + difficulty.length, enemyFaction: faction, difficulty });
      for (let iteration = 0; iteration < 200; iteration += 1) {
        const candidate = randomOrderCandidate(state);
        assertValidAssignments(state, candidate.assignments);
      }
      const rosterBefore = state.roster.enemy.map((unit) => ({ ...unit }));
      const plan = planAiDeployment(state);
      assertValidAssignments(state, plan.assignments);
      assertValidAssignments(state, getSideUnits(state, SIDES.ENEMY).map((unit) => ({
        unitId: unit.id,
        row: unit.row,
        col: unit.col
      })));
      assert.deepEqual(state.roster.enemy, rosterBefore);
    }
  }
});

test('Nach Computer-Bonusverschiebungen steht keine eigene Einheit allein; Leicht verschiebt nichts', () => {
  let moved = 0;
  for (let seed = 1; seed <= 12; seed += 1) {
    const state = createCampaign({ seed, difficulty: 'normal' });
    setManualInitiative(state, SIDES.ENEMY, 5);
    const events = planAiAdjustment(state, SIDES.ENEMY);
    moved += events.length;
    assertNoAloneUnits(state, SIDES.ENEMY);
    assert.equal(new Set(events.map((event) => event.unitId)).size, events.length);
  }
  assert.equal(moved > 0, true);
  const easy = createCampaign({ seed: 1820, difficulty: 'easy' });
  setManualInitiative(easy, SIDES.ENEMY, 4);
  const before = easy.units.map((unit) => ({ ...unit }));
  assert.deepEqual(planAiAdjustment(easy, SIDES.ENEMY), []);
  assert.deepEqual(easy.units, before);
});

test('Der nicht ausführbare Tiefenschritt spiegelt; eine andere erlaubte Tiefe wird dagegen gewechselt', () => {
  const state = createCampaign({ seed: 1750 });
  const seed = seedWithFirstRoll(0.4, 0.5);
  const wedge = createOrderCandidate('wedge', state.roster.enemy, { side: SIDES.ENEMY, depth: 2 });
  state.aiRngState = seed;
  const mirrored = improveOrderCandidate(state, wedge);
  assert.equal(mirrored.mirrored, !wedge.mirrored);
  assert.equal(mirrored.depth, wedge.depth);
  assert.equal(mirrored.offset, wedge.offset);
  assert.deepEqual(mirrored.unitIds, wedge.unitIds);
  const line = createOrderCandidate('line', state.roster.enemy, { side: SIDES.ENEMY, depth: 2 });
  state.aiRngState = seed;
  const deeper = improveOrderCandidate(state, line);
  assert.equal(deeper.depth, 1);
  assert.equal(deeper.mirrored, line.mirrored);
  assert.equal(deeper.offset, line.offset);
  assert.deepEqual(deeper.unitIds, line.unitIds);
});

test('Gleicher Startwert erzeugt gleiche Ordnungen; synchron und asynchron stimmen überein', async () => {
  const settings = { randomTries: 6, improveTries: 4, diceTrials: 1, bonusSamples: 8 };
  const synchronous = createCampaign({ seed: 1812 });
  const asynchronous = createCampaign({ seed: 1812 });
  const expected = planAiDeployment(synchronous, settings);
  const actual = await planAiDeploymentAsync(asynchronous, settings);
  assert.deepEqual(actual, expected);
  assert.equal(asynchronous.aiRngState, synchronous.aiRngState);
  const replayState = createCampaign({ seed: 1812 });
  assert.deepEqual(planAiDeployment(replayState, settings), expected);
});

test('Die Bonusplanung bleibt deterministisch und erhält die Nachbarschaft nach jedem Zug', () => {
  const first = createCampaign({ seed: 1842, difficulty: 'normal' });
  const second = cloneState(first);
  setManualInitiative(first, SIDES.ENEMY, 5);
  setManualInitiative(second, SIDES.ENEMY, 5);
  const events = planAiAdjustment(first, SIDES.ENEMY);
  assert.deepEqual(planAiAdjustment(second, SIDES.ENEMY), events);
  assert.equal(second.aiRngState, first.aiRngState);
  assertNoAloneUnits(first, SIDES.ENEMY);
});

test('Die Fraktionsgewichte entsprechen den acht vorgeschriebenen Ordnungen', () => {
  assert.deepEqual(ORDER_WEIGHTS, {
    gauls: { wedge: 2, line: 2 },
    germans: { wedge: 3 },
    britons: { pincer: 3, screen: 2 },
    pompeians: { wing: 3, double: 2 },
    pontus: { line: 3, block: 2 },
    numidians: { pincer: 3, screen: 2 },
    parthians: { pincer: 3, wing: 2 }
  });
});
