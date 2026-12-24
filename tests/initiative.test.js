import test from 'node:test';
import assert from 'node:assert/strict';
import { createCampaign, moveAdjustedUnit, rollInitiative, startBattle } from '../src/engine.js';
import { makeUnit } from './helpers.js';
import { confirmOrders } from '../src/cards.js';

function setManualInitiative(state, winner = 'player', difference = 4) {
  state.phase = 'adjustment';
  state.initiative = {
    playerRoll: winner === 'player' ? 6 : winner === 'enemy' ? 2 : 3,
    enemyRoll: winner === 'enemy' ? 6 : winner === 'player' ? 2 : 3,
    winner,
    difference,
    remaining: difference,
    movedUnitIds: []
  };
}

test('Der Kampfstart ist vor dem Initiative-Wurf gesperrt', () => {
  const state = createCampaign({ seed: 1 });
  assert.throws(() => startBattle(state), /Initiative-Wurf/);
});

test('Beide W6-Würfe erzeugen gültige Ergebnisse, Unterschiede und alle drei Ausgänge', () => {
  const outcomes = new Set();
  for (let seed = 1; seed <= 60; seed += 1) {
    const state = createCampaign({ seed });
    const initiative = rollInitiative(state);
    assert.equal(state.phase, 'adjustment');
    assert.equal(initiative.playerRoll >= 1 && initiative.playerRoll <= 6, true);
    assert.equal(initiative.enemyRoll >= 1 && initiative.enemyRoll <= 6, true);
    assert.equal(initiative.difference, Math.abs(initiative.playerRoll - initiative.enemyRoll));
    assert.equal(initiative.difference <= 5, true);
    assert.equal(initiative.remaining, initiative.difference);
    assert.deepEqual(initiative.movedUnitIds, []);
    const expected = initiative.playerRoll === initiative.enemyRoll
      ? 'draw'
      : initiative.playerRoll > initiative.enemyRoll ? 'player' : 'enemy';
    assert.equal(initiative.winner, expected);
    outcomes.add(initiative.winner);
  }
  assert.deepEqual([...outcomes].sort(), ['draw', 'enemy', 'player']);
});

test('Gleiche Seeds erzeugen denselben Initiative-Wurf', () => {
  const first = createCampaign({ seed: 42 });
  const second = createCampaign({ seed: 42 });
  assert.deepEqual(rollInitiative(first), rollInitiative(second));
});

test('Ein Unterschied von vier erlaubt vier verschiedene Einheiten mit je einer Bewegung', () => {
  const state = createCampaign({ seed: 2 });
  state.units = [
    makeUnit('unit-1', 'player', 'light', 6, 0),
    makeUnit('unit-2', 'player', 'heavy', 6, 1),
    makeUnit('unit-3', 'player', 'archer', 6, 2),
    makeUnit('unit-4', 'player', 'cavalry', 6, 3),
    makeUnit('unit-5', 'enemy', 'heavy', 0, 7)
  ];
  setManualInitiative(state, 'player', 4);
  for (let index = 0; index < 4; index += 1) {
    const result = moveAdjustedUnit(state, 'player', `unit-${index + 1}`, { row: 5, col: index });
    assert.equal(result.event.type, 'adjust');
    assert.equal(result.unit.row, 5);
  }
  assert.equal(state.initiative.remaining, 0);
  assert.equal(state.initiative.movedUnitIds.length, 4);
  assert.equal(new Set(state.initiative.movedUnitIds).size, 4);
  assert.throws(() => moveAdjustedUnit(state, 'player', 'unit-1', { row: 6, col: 0 }), /keine Verschiebungen/);
});

test('Dieselbe Einheit darf nicht zweimal vom Würfelbonus profitieren', () => {
  const state = createCampaign({ seed: 3 });
  state.units = [makeUnit('unit-1', 'player', 'light', 6, 0)];
  setManualInitiative(state, 'player', 4);
  moveAdjustedUnit(state, 'player', 'unit-1', { row: 5, col: 0 });
  assert.throws(() => moveAdjustedUnit(state, 'player', 'unit-1', { row: 6, col: 0 }), /bereits verschoben/);
  assert.equal(state.initiative.remaining, 3);
});

test('Bonusbewegungen respektieren Richtung, besetzte Felder, Fraktion und Würfelgewinner', () => {
  const state = createCampaign({ seed: 4 });
  state.units = [
    makeUnit('unit-1', 'player', 'light', 6, 3),
    makeUnit('unit-2', 'player', 'heavy', 6, 4),
    makeUnit('unit-3', 'enemy', 'light', 0, 7)
  ];
  setManualInitiative(state, 'player', 4);
  assert.throws(() => moveAdjustedUnit(state, 'player', 'unit-1', { row: 5, col: 4 }), /orthogonales/);
  assert.throws(() => moveAdjustedUnit(state, 'player', 'unit-1', { row: 6, col: 4 }), /besetzt/);
  assert.throws(() => moveAdjustedUnit(state, 'player', 'unit-3', { row: 1, col: 7 }), /eigene Einheit/);
  state.initiative.winner = 'enemy';
  assert.throws(() => moveAdjustedUnit(state, 'player', 'unit-1', { row: 5, col: 3 }), /Gewinner/);
});

test('Ein Würfelgleichstand gibt keinen Bonus und ermöglicht den direkten Kampfstart', () => {
  const state = createCampaign({ seed: 5 });
  state.units = [makeUnit('unit-1', 'player', 'light', 6, 0)];
  setManualInitiative(state, 'draw', 0);
  assert.equal(state.initiative.remaining, 0);
  assert.throws(() => moveAdjustedUnit(state, 'player', 'unit-1', { row: 5, col: 0 }), /Gewinner/);
  startBattle(state);
  confirmOrders(state);
  assert.equal(state.phase, 'resolving');
});
