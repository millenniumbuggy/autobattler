import test from 'node:test';
import assert from 'node:assert/strict';
import { planAiAdjustment, planAiDeployment } from '../src/ai.js';
import { MAX_BATTLES, SIDES } from '../src/data.js';
import {
  createCampaign,
  prepareNextBattle,
  resolveCombatRound,
  rollInitiative,
  startBattle
} from '../src/engine.js';
import { makeClassRosterUnit, makeRosterUnit, setManualInitiative } from './helpers.js';

function startWithoutAdjustment(state) {
  rollInitiative(state);
  startBattle(state);
}

test('Nicht-Kavallerie marschiert zwei Runden in ihren Startspalten', () => {
  const state = createCampaign({ seed: 1801, enemyFaction: 'gauls' });
  const startColumns = new Map(state.units.map((unit) => [unit.id, unit.col]));
  const archers = state.units.filter((unit) => unit.side === SIDES.PLAYER && unit.type === 'archer');
  const nonCavalry = state.units.filter((unit) => unit.type !== 'cavalry');
  startWithoutAdjustment(state);
  resolveCombatRound(state);
  assert.deepEqual(archers.map((unit) => [unit.row, unit.col]), [[14, 4], [14, 5]]);
  assert.equal(nonCavalry.every((unit) => unit.col === startColumns.get(unit.id)), true);
  resolveCombatRound(state);
  assert.deepEqual(archers.map((unit) => [unit.row, unit.col]), [[13, 4], [13, 5]]);
  assert.equal(nonCavalry.every((unit) => unit.col === startColumns.get(unit.id)), true);
});

test('Ein kretischer Bogenschütze marschiert zwei Felder geradeaus', () => {
  const state = createCampaign({ seed: 1802, enemyFaction: 'gauls' });
  const archer = makeRosterUnit(state, SIDES.PLAYER, 'archer', 9, 3, 0, {
    unitKey: 'rome_cretan_archer',
    ability: null
  });
  const enemy = makeRosterUnit(state, SIDES.ENEMY, 'heavy', 2, 8, 0, {
    unitKey: 'gaul_warrior',
    ability: { id: 'cover' }
  });
  state.units = [archer, enemy];
  startWithoutAdjustment(state);
  resolveCombatRound(state);
  resolveCombatRound(state);
  assert.deepEqual([archer.row, archer.col], [7, 3]);
});

test('Nachrücken und stehende Einheiten folgen dem rundenabhängigen Vorrang', () => {
  for (const round of [1, 2]) {
    const state = createCampaign({ seed: 1802 + round, enemyFaction: 'gauls' });
    state.round = round;
    const light = makeRosterUnit(state, SIDES.PLAYER, 'light', 7, 3, 0, {
      unitKey: 'rome_antesignani',
      ability: { id: 'escort' }
    });
    const heavy = makeRosterUnit(state, SIDES.PLAYER, 'heavy', 6, 3, 1, {
      unitKey: 'rome_fourth_line',
      ability: { id: 'brace' }
    });
    const enemy = makeRosterUnit(state, SIDES.ENEMY, 'heavy', 4, 3, 0, {
      unitKey: 'gaul_warrior',
      ability: { id: 'cover' }
    });
    state.units = [light, heavy, enemy];
    startWithoutAdjustment(state);
    resolveCombatRound(state);
    const expected = round === 1
      ? [[6, 3], [5, 3], [4, 3]]
      : [[7, 3], [6, 3], [5, 3]];
    assert.deepEqual([light, heavy, enemy].map((unit) => [unit.row, unit.col]), expected);
  }
});

test('Zehn vollständige Serien lassen nie zwei lebende Einheiten auf einem Feld stehen', () => {
  for (let series = 0; series < 10; series += 1) {
    const state = createCampaign({ seed: 1810 + series, enemyFaction: 'gauls' });
    for (let battle = 1; battle <= MAX_BATTLES; battle += 1) {
      planAiDeployment(state);
      const initiative = rollInitiative(state);
      if (initiative.winner !== 'draw') {
        planAiAdjustment(state, initiative.winner);
      }
      startBattle(state);
      while (state.phase === 'resolving') {
        resolveCombatRound(state);
        const positions = state.units.filter((unit) => unit.hp > 0).map((unit) => `${unit.row}:${unit.col}`);
        assert.equal(new Set(positions).size, positions.length);
      }
      assert.equal(state.phase, 'gameover');
      if (battle < MAX_BATTLES) {
        prepareNextBattle(state);
      }
    }
    assert.equal(state.campaignOver, true);
  }
});

test('Grad Leicht lässt heuristische Fernkämpfer nur noch nach vorn verschieben', () => {
  const forwardState = createCampaign({ seed: 1820, difficulty: 'easy' });
  const forwardArcher = makeClassRosterUnit(forwardState, SIDES.ENEMY, 'archer', 5, 0);
  const forwardPlayer = makeClassRosterUnit(forwardState, SIDES.PLAYER, 'heavy', 11, 0);
  forwardState.units = [forwardArcher, forwardPlayer];
  setManualInitiative(forwardState, SIDES.ENEMY, 4);
  const forwardEvents = planAiAdjustment(forwardState, SIDES.ENEMY);
  assert.equal(forwardEvents.length, 1);
  assert.deepEqual(forwardEvents[0].from, { row: 5, col: 0 });
  assert.deepEqual(forwardEvents[0].to, { row: 6, col: 0 });

  const sideState = createCampaign({ seed: 1821, difficulty: 'easy' });
  const sideArcher = makeClassRosterUnit(sideState, SIDES.ENEMY, 'archer', 5, 3);
  const sidePlayer = makeClassRosterUnit(sideState, SIDES.PLAYER, 'heavy', 3, 4);
  sideState.units = [sideArcher, sidePlayer];
  setManualInitiative(sideState, SIDES.ENEMY, 4);
  const sideEvents = planAiAdjustment(sideState, SIDES.ENEMY);
  assert.equal(sideEvents.length, 0);
  assert.deepEqual([sideArcher.row, sideArcher.col], [5, 3]);
});
