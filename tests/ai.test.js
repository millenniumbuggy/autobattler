import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_BATTLES, MAX_COMBAT_ROUNDS } from '../src/data.js';
import { planAiAdjustment, planAiDeployment } from '../src/ai.js';
import { createCampaign, getSideUnits, prepareNextBattle, resolveCombatRound, rollInitiative, startBattle } from '../src/engine.js';
import { confirmOrders } from '../src/cards.js';

test('Die KI stellt acht Einheiten auf eindeutige Felder in ihren eigenen Reihen', () => {
  const state = createCampaign({ seed: 42 });
  const result = planAiDeployment(state, { randomTries: 2, improveTries: 2, diceTrials: 1 });
  const units = getSideUnits(state, 'enemy');
  assert.equal(units.length, 8);
  assert.equal(units.every((unit) => unit.row >= 0 && unit.row <= 2), true);
  const positions = units.map((unit) => `${unit.row}:${unit.col}`);
  assert.equal(new Set(positions).size, 8);
  assert.equal(result.score >= result.startScore, true);
});

test('Die KI bewertet aktuelle Stufen, ohne EP oder Stufen der Einheiten zu verändern', () => {
  const state = createCampaign({ seed: 43 });
  const rookie = state.units.find((unit) => unit.id === 'enemy-heavy-1');
  const veteran = state.units.find((unit) => unit.id === 'enemy-heavy-2');
  rookie.level = 1;
  rookie.xp = 0;
  veteran.level = 3;
  veteran.xp = 50;
  const result = planAiDeployment(state, { randomTries: 2, improveTries: 2, diceTrials: 1 });
  assert.equal(result.score >= result.startScore, true);
  assert.deepEqual([veteran.level, veteran.xp], [3, 50]);
  assert.deepEqual([rookie.level, rookie.xp], [1, 0]);
});

test('Die KI nutzt höchstens so viele verschiedene Bonus-Einheiten wie der Würfelunterschied beträgt', () => {
  let state;
  for (let seed = 1; seed <= 30; seed += 1) {
    state = createCampaign({ seed });
    planAiDeployment(state);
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

test('Gleiche Seeds erzeugen denselben vollständigen Kampfverlauf', () => {
  const simulate = (seed) => {
    const state = createCampaign({ seed });
    planAiDeployment(state);
    const initiative = rollInitiative(state);
    if (initiative.winner !== 'draw') {
      planAiAdjustment(state, initiative.winner);
    }
    startBattle(state);
    confirmOrders(state);
    while (state.phase !== 'gameover') {
      if (state.phase === 'orders') {
        confirmOrders(state);
      }
      resolveCombatRound(state);
    }
    return state;
  };
  assert.deepEqual(simulate(123), simulate(123));
});

test('Eine vollständige simulierte Serie endet nie mit dem Grund baseline und erhält Roster, EP und Wertung konsistent', () => {
  const state = createCampaign({ seed: 77 });
  for (let battle = 1; battle <= MAX_BATTLES; battle += 1) {
    planAiDeployment(state);
    const initiative = rollInitiative(state);
    if (initiative.winner !== 'draw') {
      planAiAdjustment(state, initiative.winner);
    }
    startBattle(state);
    confirmOrders(state);
    let rounds = 0;
    while (state.phase !== 'gameover' && rounds < MAX_COMBAT_ROUNDS) {
      if (state.phase === 'orders') {
        confirmOrders(state);
      }
      resolveCombatRound(state);
      rounds += 1;
      for (const side of ['player', 'enemy']) {
        assert.equal(state.roster[side].length, 12);
        assert.equal(getSideUnits(state, side).length <= 8, true);
        assert.equal('hands' in state, false);
      }
      const positions = state.units.filter((unit) => unit.hp > 0).map((unit) => `${unit.row}:${unit.col}`);
      assert.equal(new Set(positions).size, positions.length);
    }
    assert.equal(state.phase, 'gameover');
    assert.equal(state.battleHistory.length, battle);
    if (battle < MAX_BATTLES) {
      prepareNextBattle(state);
      assert.equal(state.phase, 'deployment');
      assert.equal(state.units.length, 16);
      assert.equal(state.units.every((unit) => unit.hp === unit.maxHp), true);
    }
  }
  assert.equal(state.battleNumber, MAX_BATTLES);
  assert.equal(state.campaignOver, true);
  assert.equal(['player', 'enemy', 'draw'].includes(state.campaignWinner), true);
  assert.equal(state.score.player + state.score.enemy + state.score.draw, MAX_BATTLES);
  assert.equal(state.battleHistory.every((battle) => battle.reason !== 'baseline'), true);
  for (const side of ['player', 'enemy']) {
    assert.equal(state.roster[side].length, 12);
    for (const unit of state.roster[side]) {
      assert.equal(unit.level >= 1 && unit.level <= 5, true);
      assert.equal(unit.xp >= 0, true);
    }
  }
});
