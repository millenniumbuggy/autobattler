import test from 'node:test';
import assert from 'node:assert/strict';
import { createCampaign, resolveCombatRound, rollInitiative, startBattle } from '../src/engine.js';
import { makeClassRosterUnit, setManualInitiative } from './helpers.js';
import { confirmOrders } from '../src/cards.js';

function resolveFirstCombatRound(state) {
  setManualInitiative(state);
  startBattle(state);
  confirmOrders(state);
  return resolveCombatRound(state);
}

function attackAmount(events, attackerId) {
  return events.find((event) => event.type === 'attack' && event.attackerId === attackerId)?.amount;
}

test('Wurfsalve erhöht Reichweite und Schaden des ersten Angriffs', () => {
  const state = createCampaign({ seed: 201 });
  const player = makeClassRosterUnit(state, 'player', 'heavy', 5, 3, 0, { ability: { id: 'salvo', bonus: 1 } });
  const enemy = makeClassRosterUnit(state, 'enemy', 'heavy', 3, 3);
  state.units = [player, enemy];
  const events = resolveFirstCombatRound(state);
  assert.equal(player.row, 5);
  assert.equal(enemy.row, 3);
  assert.equal(enemy.hp, 6);
  assert.equal(attackAmount(events, player.id), 4);
  assert.equal(player.hasAttacked, true);
});

test('Wurfsalve gilt nicht mehr für den zweiten Angriff', () => {
  const state = createCampaign({ seed: 202 });
  const player = makeClassRosterUnit(state, 'player', 'heavy', 5, 3, 0, { ability: { id: 'salvo', bonus: 1 } });
  const enemy = makeClassRosterUnit(state, 'enemy', 'heavy', 3, 3);
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  const events = resolveCombatRound(state);
  assert.equal(attackAmount(events, player.id), 3);
  assert.equal(enemy.hp, 3);
});

test('Ansturm-Bonus wird nach einer Bewegung angewendet und in der nächsten Runde zurückgesetzt', () => {
  const state = createCampaign({ seed: 203 });
  const player = makeClassRosterUnit(state, 'player', 'cavalry', 6, 3, 0, { ability: { id: 'charge', bonus: 1 } });
  const enemy = makeClassRosterUnit(state, 'enemy', 'cavalry', 3, 3);
  state.units = [player, enemy];
  const firstEvents = resolveFirstCombatRound(state);
  assert.equal(enemy.hp, 4);
  assert.equal(attackAmount(firstEvents, player.id), 4);
  assert.equal(player.movedThisRound, true);
  const secondEvents = resolveCombatRound(state);
  assert.equal(player.movedThisRound, false);
  assert.equal(attackAmount(secondEvents, player.id), 3);
});

test('Speerwall hebt Ansturm auf und verstärkt den Gegenangriff gegen Kavallerie', () => {
  const state = createCampaign({ seed: 204 });
  const player = makeClassRosterUnit(state, 'player', 'cavalry', 6, 3, 0, { ability: { id: 'charge', bonus: 1 } });
  const enemy = makeClassRosterUnit(state, 'enemy', 'heavy', 3, 3, 0, { ability: { id: 'brace' } });
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(player.hp, 3);
  assert.equal(enemy.hp, 7);
});

test('Lockere Ordnung reduziert Fernschaden aus Abstand 2 um 1', () => {
  const state = createCampaign({ seed: 205 });
  const player = makeClassRosterUnit(state, 'player', 'archer', 6, 3);
  const enemy = makeClassRosterUnit(state, 'enemy', 'heavy', 3, 3, 0, { ability: { id: 'cover' } });
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(enemy.hp, 9);
});

test('Bleigeschosse verursacht 1 zusätzlichen Schaden gegen schwere Infanterie', () => {
  const state = createCampaign({ seed: 206 });
  const player = makeClassRosterUnit(state, 'player', 'archer', 6, 3, 0, { ability: { id: 'lead' } });
  const enemy = makeClassRosterUnit(state, 'enemy', 'heavy', 3, 3);
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(enemy.hp, 7);
});

test('Kampfrausch wird anhand der LP vor der Angriffsphase berechnet', () => {
  const state = createCampaign({ seed: 207 });
  const player = makeClassRosterUnit(state, 'player', 'heavy', 4, 3);
  const enemy = makeClassRosterUnit(state, 'enemy', 'heavy', 3, 3, 0, { hp: 5, ability: { id: 'frenzy', bonus: 2 } });
  state.units = [player, enemy];
  const events = resolveFirstCombatRound(state);
  assert.equal(player.hp, 5);
  assert.equal(attackAmount(events, enemy.id), 5);
});

test('Ohne Fähigkeit bleiben Schaden und neue Zustandswerte regelkonform', () => {
  const initial = createCampaign({ seed: 208 });
  assert.equal(initial.units.every((unit) => unit.hasAttacked === false && unit.movedThisRound === false), true);
  const player = makeClassRosterUnit(initial, 'player', 'heavy', 4, 3, 0, { ability: null });
  const enemy = makeClassRosterUnit(initial, 'enemy', 'heavy', 3, 3, 0, { ability: null });
  initial.units = [player, enemy];
  const events = resolveFirstCombatRound(initial);
  assert.equal(player.hp, 7);
  assert.equal(enemy.hp, 7);
  assert.equal(attackAmount(events, player.id), 3);
  assert.equal(attackAmount(events, enemy.id), 3);
  assert.equal(player.movedThisRound, false);
  assert.equal(player.hasAttacked, true);
});
