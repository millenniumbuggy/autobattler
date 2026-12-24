import test from 'node:test';
import assert from 'node:assert/strict';
import { patternAssignments, planAiAdjustment, planAiDeployment, planAiDeploymentAsync } from '../src/ai.js';
import { BOARD_COLS, BOARD_ROWS, DIFFICULTIES, SIDES } from '../src/data.js';
import { FACTION_ORDER } from '../src/factions.js';
import { createCampaign, getSideUnits, getUnitAt, moveAdjustedUnit } from '../src/engine.js';
import { cloneState, simulateBattle } from '../src/simulation.js';
import { createRandom } from '../scripts/balance.mjs';
import { makeUnit, setManualInitiative } from './helpers.js';

const ENEMY_DIRECTIONS = Object.freeze([[1, 0], [-1, 0], [0, -1], [0, 1]]);

function battleValue(result) {
  const bonus = result.winner === SIDES.ENEMY ? 1 : result.winner === SIDES.PLAYER ? -1 : 0;
  return result.enemyShare - result.playerShare + bonus;
}

function legalEnemyMoves(state) {
  const moves = [];
  for (const unit of getSideUnits(state, SIDES.ENEMY)) {
    if (state.initiative.movedUnitIds.includes(unit.id)) {
      continue;
    }
    for (const [rowOffset, colOffset] of ENEMY_DIRECTIONS) {
      const row = unit.row + rowOffset;
      const col = unit.col + colOffset;
      if (row < 0 || row >= BOARD_ROWS || col < 0 || col >= BOARD_COLS || getUnitAt(state, row, col)) {
        continue;
      }
      moves.push({ unitId: unit.id, row, col });
    }
  }
  return moves;
}

function planEveryEnemyMove(state) {
  const events = [];
  let currentScore = battleValue(simulateBattle(state));
  while (state.initiative.remaining > 0) {
    const moves = legalEnemyMoves(state);
    assert.ok(moves.length <= DIFFICULTIES.hard.bonusSamples);
    let best = null;
    for (const move of moves) {
      const copy = cloneState(state);
      moveAdjustedUnit(copy, SIDES.ENEMY, move.unitId, { row: move.row, col: move.col });
      const score = battleValue(simulateBattle(copy));
      if (score > currentScore && (!best || score > best.score)) {
        best = { ...move, score };
      }
    }
    if (!best) {
      break;
    }
    const result = moveAdjustedUnit(state, SIDES.ENEMY, best.unitId, { row: best.row, col: best.col });
    events.push(result.event);
    currentScore = best.score;
  }
  return events;
}

function sequenceRandom(values) {
  let index = 0;
  const random = () => {
    assert.ok(index < values.length, 'Unerwarteter zusätzlicher Zufallszug');
    return values[index++];
  };
  random.assertDone = () => assert.equal(index, values.length);
  return random;
}

test('200 Muster je Fraktion und für Rom nutzen acht eindeutige eigene Felder und geschlossene schwere Blöcke', () => {
  const roman = createCampaign({ seed: 1700 });
  const cases = [
    ...FACTION_ORDER.map((faction) => ({
      name: faction,
      side: SIDES.ENEMY,
      units: getSideUnits(createCampaign({ seed: 1700, enemyFaction: faction }), SIDES.ENEMY)
    })),
    { name: 'rome', side: SIDES.PLAYER, units: getSideUnits(roman, SIDES.PLAYER) }
  ];
  for (const [caseIndex, entry] of cases.entries()) {
    const random = createRandom(1710 + caseIndex);
    for (let iteration = 0; iteration < 200; iteration += 1) {
      const assignments = patternAssignments(entry.units, entry.side, random);
      assert.equal(assignments.length, 8, entry.name);
      assert.deepEqual(assignments.map((entry) => entry.unitId), entry.units.map((unit) => unit.id), entry.name);
      const fields = assignments.map((entry) => `${entry.row}:${entry.col}`);
      assert.equal(new Set(fields).size, 8, `${entry.name}/${iteration}`);
      for (const assignment of assignments) {
        assert.ok(Number.isInteger(assignment.row) && Number.isInteger(assignment.col));
        assert.ok(assignment.col >= 0 && assignment.col < BOARD_COLS);
        if (entry.side === SIDES.ENEMY) {
          assert.ok(assignment.row >= 0 && assignment.row <= 2, `${entry.name}/${iteration}`);
        } else {
          assert.ok(assignment.row >= 13 && assignment.row <= 15, `${entry.name}/${iteration}`);
        }
      }
      const heavyIds = new Set(entry.units.filter((unit) => unit.type === 'heavy').map((unit) => unit.id));
      const heavy = assignments.filter((assignment) => heavyIds.has(assignment.unitId));
      if (heavy.length >= 2) {
        assert.equal(new Set(heavy.map((assignment) => assignment.row)).size, 1, `${entry.name}/${iteration}`);
        const columns = heavy.map((assignment) => assignment.col).sort((a, b) => a - b);
        assert.ok(columns.every((col, index) => col === columns[0] + index), `${entry.name}/${iteration}`);
      }
    }
  }
});

test('Kavallerie folgt den linken, rechten und geteilten Randfolgen in beiden Seitenrichtungen', () => {
  const units = [
    ...Array.from({ length: 4 }, (_, index) => makeUnit(`archer-${index}`, SIDES.ENEMY, 'archer', 2, index)),
    ...Array.from({ length: 4 }, (_, index) => makeUnit(`cavalry-${index}`, SIDES.ENEMY, 'cavalry', 1, index + 4))
  ];
  const cavalry = units.filter((unit) => unit.type === 'cavalry');
  const scenarios = [
    { values: [0.9, 0.4, 0.9, 0.0], side: SIDES.ENEMY, expected: [[2, 0], [2, 1], [1, 0], [1, 1]] },
    { values: [0.9, 0.4, 0.9, 0.9], side: SIDES.ENEMY, expected: [[2, 9], [2, 8], [1, 9], [1, 8]] },
    { values: [0.9, 0.4, 0.0, 0.0], side: SIDES.ENEMY, expected: [[2, 0], [2, 1], [2, 9], [2, 8]] },
    { values: [0.9, 0.4, 0.9, 0.0], side: SIDES.PLAYER, expected: [[13, 0], [13, 1], [14, 0], [14, 1]] }
  ];
  for (const scenario of scenarios) {
    const random = sequenceRandom(scenario.values);
    const assignments = patternAssignments(units, scenario.side, random);
    random.assertDone();
    const actual = cavalry.map((unit) => {
      const assignment = assignments.find((entry) => entry.unitId === unit.id);
      return [assignment.row, assignment.col];
    });
    assert.deepEqual(actual, scenario.expected);
    const archers = units.filter((unit) => unit.type === 'archer').map((unit) => assignments.find((entry) => entry.unitId === unit.id));
    assert.deepEqual(archers.map((entry) => entry.col), [3, 4, 5, 6]);
    assert.equal(new Set(archers.map((entry) => entry.row)).size, 1);
  }
});

test('Gleiche Startwerte erzeugen gleiche Muster sowie synchrone und asynchrone Pläne', async () => {
  const units = getSideUnits(createCampaign({ seed: 1810 }), SIDES.ENEMY);
  const first = patternAssignments(units, SIDES.ENEMY, createRandom(1811));
  const second = patternAssignments(units, SIDES.ENEMY, createRandom(1811));
  assert.deepEqual(first, second);

  const settings = { randomTries: 6, improveTries: 4, diceTrials: 1, bonusSamples: 4 };
  const synchronous = createCampaign({ seed: 1812 });
  const asynchronous = createCampaign({ seed: 1812 });
  const expected = planAiDeployment(synchronous, settings);
  const actual = await planAiDeploymentAsync(asynchronous, settings);
  assert.deepEqual(actual, expected);
  assert.equal(asynchronous.aiRngState, synchronous.aiRngState);
});

test('Normal sampelt deterministisch und jeder ausgeführte Bonuszug verbessert den Probekampf', () => {
  const first = createCampaign({ seed: 1842, difficulty: 'normal' });
  const second = createCampaign({ seed: 1842, difficulty: 'normal' });
  setManualInitiative(first, SIDES.ENEMY, 5);
  setManualInitiative(second, SIDES.ENEMY, 5);
  const probe = cloneState(first);
  const initialRandomState = first.aiRngState;
  const before = battleValue(simulateBattle(first));
  assert.ok(legalEnemyMoves(first).length > DIFFICULTIES.normal.bonusSamples);

  const events = planAiAdjustment(first, SIDES.ENEMY);
  const replay = planAiAdjustment(second, SIDES.ENEMY);
  assert.ok(events.length > 0);
  assert.deepEqual(replay, events);
  assert.equal(second.aiRngState, first.aiRngState);
  assert.notEqual(first.aiRngState, initialRandomState);

  let score = before;
  for (const event of events) {
    moveAdjustedUnit(probe, SIDES.ENEMY, event.unitId, event.to);
    const next = battleValue(simulateBattle(probe));
    assert.ok(next > score);
    score = next;
  }
  assert.equal(battleValue(simulateBattle(first)), score);
  assert.ok(score >= before);
});

test('Schwer prüft bei jedem Bonuszug alle legalen Verschiebungen ohne Sampling', () => {
  const state = createCampaign({ seed: 1830, difficulty: 'hard' });
  setManualInitiative(state, SIDES.ENEMY, 4);
  const expectedState = cloneState(state);
  const expected = planEveryEnemyMove(expectedState);
  assert.ok(expected.length > 0);
  assert.ok(legalEnemyMoves(state).length > DIFFICULTIES.normal.bonusSamples);
  const initialRandomState = state.aiRngState;

  const actual = planAiAdjustment(state, SIDES.ENEMY);
  assert.deepEqual(actual, expected);
  assert.equal(state.aiRngState, initialRandomState);
  assert.deepEqual(state.initiative, expectedState.initiative);
});
