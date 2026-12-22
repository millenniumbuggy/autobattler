import test from 'node:test';
import assert from 'node:assert/strict';
import { planAiTurn } from '../src/ai.js';
import { createInitialState, getSideUnits, resolveRound } from '../src/engine.js';
import { makeUnit, takeCard, totalCards } from './helpers.js';

test('Die KI spielt höchstens drei regelkonforme Aktionen, ohne die Spielerhand zu verändern', () => {
  const state = createInitialState({ seed: 42 });
  const playerHand = [...state.hands.player];
  planAiTurn(state);
  const enemyUnits = getSideUnits(state, 'enemy');
  assert.equal(state.actionsLeft.enemy, 0);
  assert.equal(enemyUnits.length, 3);
  assert.deepEqual(state.hands.player, playerHand);
  assert.equal(totalCards(state, 'enemy'), 10);
  assert.equal(new Set(enemyUnits.map((unit) => `${unit.row}:${unit.col}`)).size, enemyUnits.length);
  for (const unit of enemyUnits) {
    assert.equal([0, 1].includes(unit.row), true);
  }
});

test('Die KI nutzt Training bei bestehenden Truppen', () => {
  const state = createInitialState({ seed: 21 });
  state.round = 3;
  state.units = [
    makeUnit('unit-1', 'enemy', 'heavy', 1, 2),
    makeUnit('unit-2', 'enemy', 'light', 0, 5)
  ];
  takeCard(state, 'enemy', 'upgrade');
  planAiTurn(state);
  assert.equal(state.units.some((unit) => unit.level === 2), true);
});

test('Die KI löst blockierte Truppen mit einem Flankenbefehl auf', () => {
  const state = createInitialState({ seed: 22 });
  state.units = [
    makeUnit('unit-1', 'enemy', 'heavy', 1, 3),
    makeUnit('unit-2', 'enemy', 'light', 0, 3)
  ];
  takeCard(state, 'enemy', 'flank');
  planAiTurn(state);
  assert.equal(state.hands.enemy.some((card) => card.type === 'flank'), false);
  assert.equal(state.units.some((unit) => unit.row === 0 && unit.col !== 3), true);
});

test('Die Rundenauswertung lässt die KI vor Bewegung und Kampf planen', () => {
  const state = createInitialState({ seed: 73 });
  planAiTurn(state, 'player');
  resolveRound(state, (currentState) => planAiTurn(currentState, 'enemy'));
  assert.equal(getSideUnits(state, 'player').length, 3);
  assert.equal(getSideUnits(state, 'enemy').length, 3);
  assert.equal(state.round, 2);
  assert.equal(state.phase, 'planning');
});

test('Vollständige KI-Partien halten Karten-, Feld- und Aktionsregeln über viele Runden ein', () => {
  const state = createInitialState({ seed: 77 });
  let rounds = 0;
  while (state.phase === 'planning' && rounds < 30) {
    planAiTurn(state, 'player');
    resolveRound(state, (currentState) => planAiTurn(currentState, 'enemy'));
    rounds += 1;
    for (const side of ['player', 'enemy']) {
      assert.equal(totalCards(state, side), 10);
      assert.equal(getSideUnits(state, side).length <= 6, true);
      assert.equal(state.actionsLeft[side] >= 0, true);
      assert.equal(state.actionsLeft[side] <= 3, true);
    }
    const positions = state.units.map((unit) => `${unit.row}:${unit.col}`);
    assert.equal(new Set(positions).size, positions.length);
    for (const unit of state.units) {
      assert.equal(unit.row >= 0 && unit.row < 8, true);
      assert.equal(unit.col >= 0 && unit.col < 8, true);
      assert.equal(unit.hp > 0, true);
    }
  }
  assert.equal(rounds < 30, true);
  assert.equal(state.phase, 'gameover');
  assert.equal(['player', 'enemy', 'draw'].includes(state.winner), true);
});
