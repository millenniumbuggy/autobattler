import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_COMBAT_ROUNDS } from '../src/data.js';
import { planAiAdjustment, planAiTurn } from '../src/ai.js';
import { createInitialState, getSideUnits, resolveCombatRound, rollInitiative, startBattle } from '../src/engine.js';
import { makeUnit, takeCard, totalCards } from './helpers.js';

test('Die KI verwendet ihre acht Aufstellungsaktionen regelkonform, ohne die Spielerhand zu verändern', () => {
  const state = createInitialState({ seed: 42 });
  const playerHand = [...state.hands.player];
  planAiTurn(state);
  const enemyUnits = getSideUnits(state, 'enemy');
  assert.equal(state.actionsLeft.enemy, 0);
  assert.equal(enemyUnits.length > 0 && enemyUnits.length <= 8, true);
  assert.deepEqual(state.hands.player, playerHand);
  assert.equal(totalCards(state, 'enemy'), 10);
  assert.equal(new Set(enemyUnits.map((unit) => `${unit.row}:${unit.col}`)).size, enemyUnits.length);
  for (const unit of enemyUnits) {
    assert.equal([0, 1].includes(unit.row), true);
  }
});

test('Die KI nutzt Training während der Aufstellung', () => {
  const state = createInitialState({ seed: 21 });
  state.units = [
    makeUnit('unit-1', 'enemy', 'heavy', 1, 2),
    makeUnit('unit-2', 'enemy', 'light', 0, 5)
  ];
  takeCard(state, 'enemy', 'upgrade');
  planAiTurn(state);
  assert.equal(state.units.some((unit) => unit.level === 2), true);
});

test('Die KI löst blockierte Truppen während der Aufstellung mit einem Flankenbefehl auf', () => {
  const state = createInitialState({ seed: 22 });
  state.units = [
    makeUnit('unit-1', 'enemy', 'heavy', 1, 3),
    makeUnit('unit-2', 'enemy', 'light', 0, 3)
  ];
  for (const collection of [state.hands.enemy, state.decks.enemy, state.discard.enemy]) {
    for (let index = collection.length - 1; index >= 0; index -= 1) {
      if (collection[index].type === 'upgrade') {
        collection.splice(index, 1);
      }
    }
  }
  takeCard(state, 'enemy', 'flank');
  planAiTurn(state);
  assert.equal(state.hands.enemy.some((card) => card.type === 'flank'), false);
  assert.equal(state.units.some((unit) => unit.row === 0 && unit.col !== 3), true);
});

test('Die KI nutzt höchstens so viele verschiedene Bonus-Einheiten wie der Würfelunterschied beträgt', () => {
  let state;
  for (let seed = 1; seed <= 30; seed += 1) {
    state = createInitialState({ seed });
    planAiTurn(state, 'player');
    planAiTurn(state, 'enemy');
    const initiative = rollInitiative(state);
    if (initiative.winner === 'enemy') {
      break;
    }
  }
  assert.equal(state.initiative.winner, 'enemy');
  const difference = state.initiative.difference;
  const events = planAiAdjustment(state, 'enemy');
  assert.equal(events.length <= difference, true);
  assert.equal(new Set(events.map((event) => event.unitId)).size, events.length);
  assert.equal(state.initiative.remaining, difference - events.length);
  for (const event of events) {
    assert.equal(event.side, 'enemy');
    assert.equal(Math.abs(event.from.row - event.to.row) + Math.abs(event.from.col - event.to.col), 1);
  }
});

test('Aufstellung, Initiative und Bonusbewegung laufen vor der ersten Kampfrunde', () => {
  const state = createInitialState({ seed: 73 });
  planAiTurn(state, 'player');
  planAiTurn(state, 'enemy');
  const initiative = rollInitiative(state);
  if (initiative.winner !== 'draw') {
    planAiAdjustment(state, initiative.winner);
  }
  startBattle(state);
  assert.equal(state.phase, 'resolving');
  assert.equal(getSideUnits(state, 'player').length > 0, true);
  assert.equal(getSideUnits(state, 'enemy').length > 0, true);
  assert.equal(state.hands.player.length, 0);
  assert.equal(state.hands.enemy.length, 0);
  resolveCombatRound(state);
  assert.equal(state.round, 2);
  assert.equal(state.phase, 'resolving');
});

test('Vollständige KI-Partien enden nach spätestens fünf automatischen Kampfrunden regelkonform', () => {
  const state = createInitialState({ seed: 77 });
  planAiTurn(state, 'player');
  planAiTurn(state, 'enemy');
  const initiative = rollInitiative(state);
  if (initiative.winner !== 'draw') {
    planAiAdjustment(state, initiative.winner);
  }
  startBattle(state);
  let rounds = 0;
  while (state.phase === 'resolving' && rounds < MAX_COMBAT_ROUNDS) {
    resolveCombatRound(state);
    rounds += 1;
    for (const side of ['player', 'enemy']) {
      assert.equal(totalCards(state, side), 10);
      assert.equal(getSideUnits(state, side).length <= 8, true);
      assert.equal(state.actionsLeft[side], 0);
      assert.equal(state.hands[side].length, 0);
    }
    const positions = state.units.map((unit) => `${unit.row}:${unit.col}`);
    assert.equal(new Set(positions).size, positions.length);
    for (const unit of state.units) {
      assert.equal(unit.row >= 0 && unit.row < 8, true);
      assert.equal(unit.col >= 0 && unit.col < 8, true);
      assert.equal(unit.hp > 0, true);
    }
  }
  assert.equal(rounds <= MAX_COMBAT_ROUNDS, true);
  assert.equal(state.phase, 'gameover');
  assert.equal(['player', 'enemy', 'draw'].includes(state.winner), true);
});
