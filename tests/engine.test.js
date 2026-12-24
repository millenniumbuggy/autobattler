import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARGE_DISTANCE, MAX_COMBAT_ROUNDS } from '../src/data.js';
import {
  assignDeployment,
  createCampaign,
  moveAdjustedUnit,
  moveDeploymentUnit,
  resolveCombatRound,
  rollInitiative,
  startBattle
} from '../src/engine.js';
import { makeClassRosterUnit, setManualInitiative } from './helpers.js';
import { confirmOrders } from '../src/cards.js';

function resolveFirstCombatRound(state) {
  setManualInitiative(state);
  startBattle(state);
  confirmOrders(state);
  return resolveCombatRound(state);
}

test('Aufstellung erlaubt freie Verlegung nur in den drei eigenen Reihen', () => {
  const state = createCampaign({ seed: 5 });
  const unit = state.units.find((candidate) => candidate.id === 'player-light-1');
  const result = moveDeploymentUnit(state, 'player', unit.id, { row: 13, col: 1 });
  assert.equal(result.event.type, 'deploy');
  assert.equal(unit.row, 13);
  assert.equal(unit.col, 1);
  assert.throws(() => moveDeploymentUnit(state, 'player', unit.id, { row: 12, col: 3 }), /drei eigenen/);
  assert.throws(() => moveDeploymentUnit(state, 'player', unit.id, { row: 14, col: 4 }), /besetzt/);
});

test('Formationszuweisung benötigt alle acht Einheiten und eindeutige Zielfelder', () => {
  const state = createCampaign({ seed: 6 });
  const units = state.units.filter((unit) => unit.side === 'player');
  const assignments = units.map((unit) => ({ unitId: unit.id, row: unit.row, col: unit.col }));
  assert.equal(assignDeployment(state, 'player', assignments).length, 8);
  assert.throws(() => assignDeployment(state, 'player', assignments.slice(1)), /alle 8/);
  const duplicates = assignments.map((assignment, index) => index === 1 ? { ...assignment, row: assignments[0].row, col: assignments[0].col } : assignment);
  assert.throws(() => assignDeployment(state, 'player', duplicates), /doppelte Zielfelder/);
});

test('Einheiten starten mit Blick vor und eine Bonusverschiebung dreht sie in Schrittrichtung', () => {
  const state = createCampaign({ seed: 7 });
  assert.equal(state.units.every((unit) => unit.facing === 'vor'), true);
  const unit = state.units.find((candidate) => candidate.id === 'player-cavalry-1');
  setManualInitiative(state, 'player', 1);
  moveAdjustedUnit(state, 'player', unit.id, { row: 13, col: 1 });
  assert.equal(unit.facing, 'links');
});

test('Einheiten marschieren geradeaus und weite Kavallerie wird auf ein Feld begrenzt', () => {
  const state = createCampaign({ seed: 12 });
  const light = makeClassRosterUnit(state, 'player', 'light', 9, 3);
  const cavalry = makeClassRosterUnit(state, 'player', 'cavalry', 9, 0);
  const enemy = makeClassRosterUnit(state, 'enemy', 'heavy', 0, 9);
  const enemySupport = makeClassRosterUnit(state, 'enemy', 'light', 0, 8);
  state.units = [light, cavalry, enemy, enemySupport];
  resolveFirstCombatRound(state);
  assert.equal(light.row, 8);
  assert.equal(cavalry.row, 8);
  assert.equal(enemy.row, 1);
  assert.equal(state.round, 2);
  assert.equal(state.phase, 'resolving');
});

test('Leichte Infanterie rückt hinter der schweren Linie geradeaus nach', () => {
  assert.equal(CHARGE_DISTANCE, 4);
  const state = createCampaign({ seed: 13 });
  const light = makeClassRosterUnit(state, 'player', 'light', 9, 3);
  const front = makeClassRosterUnit(state, 'player', 'heavy', 8, 3);
  const enemy = makeClassRosterUnit(state, 'enemy', 'heavy', 0, 9);
  state.units = [light, front, enemy];
  resolveFirstCombatRound(state);
  assert.deepEqual([light.row, light.col], [8, 3]);
  assert.deepEqual([front.row, front.col], [7, 3]);
});

test('Zielkonflikte bei der Bewegung wechseln den Vorrang pro Runde', () => {
  for (const round of [1, 2]) {
    const state = createCampaign({ seed: 14 });
    state.round = round;
    const player = makeClassRosterUnit(state, 'player', 'heavy', 4, 3);
    const enemy = makeClassRosterUnit(state, 'enemy', 'heavy', 2, 3);
    state.units = [player, enemy];
    resolveFirstCombatRound(state);
    assert.equal(player.row, round === 1 ? 3 : 4);
    assert.equal(enemy.row, round === 1 ? 2 : 3);
  }
});

test('Kavallerie marschiert zum nächstgelegenen Gegner statt bevorzugt zu Fernkämpfern', () => {
  const state = createCampaign({ seed: 101 });
  const cavalry = makeClassRosterUnit(state, 'player', 'cavalry', 9, 5);
  const heavy = makeClassRosterUnit(state, 'enemy', 'heavy', 6, 5);
  const archer = makeClassRosterUnit(state, 'enemy', 'archer', 9, 9);
  state.units = [cavalry, heavy, archer];
  const events = resolveFirstCombatRound(state);
  assert.equal(cavalry.row, 8);
  assert.equal(cavalry.col, 5);
  const movement = events.filter((event) => event.type === 'move' && event.unitId === cavalry.id);
  assert.equal(movement.length, 1);
  assert.deepEqual(movement[0].from, { row: 9, col: 5 });
  assert.deepEqual(movement[0].to, { row: 8, col: 5 });
});

test('Ein Fernkämpfer hält bei einem Gegner in Reichweite und greift an', () => {
  const state = createCampaign({ seed: 102 });
  const archer = makeClassRosterUnit(state, 'player', 'archer', 6, 3);
  const heavy = makeClassRosterUnit(state, 'enemy', 'heavy', 3, 3);
  state.units = [archer, heavy];
  resolveFirstCombatRound(state);
  assert.equal(archer.row, 6);
  assert.equal(archer.col, 3);
  assert.equal(heavy.row, 4);
  assert.equal(heavy.col, 3);
  assert.equal(heavy.hp, 8);
});

test('Schwere Infanterie hat keinen Klassenbonus; Reiter erhalten +2 gegen Fußtruppen', () => {
  const state = createCampaign({ seed: 104 });
  const player = makeClassRosterUnit(state, 'player', 'heavy', 4, 3);
  const enemy = makeClassRosterUnit(state, 'enemy', 'cavalry', 3, 3);
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(player.hp, 5);
  assert.equal(enemy.hp, 5);
});

test('Leichte Infanterie erhält +1 gegen schwere Infanterie', () => {
  const state = createCampaign({ seed: 105 });
  const player = makeClassRosterUnit(state, 'player', 'light', 4, 3);
  const enemy = makeClassRosterUnit(state, 'enemy', 'heavy', 3, 3);
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(player.hp, 3);
  assert.equal(enemy.hp, 7);
});

test('Gegenüber stehende Kavallerie durchquert sich nicht', () => {
  const state = createCampaign({ seed: 106 });
  const player = makeClassRosterUnit(state, 'player', 'cavalry', 6, 3);
  const enemy = makeClassRosterUnit(state, 'enemy', 'cavalry', 3, 3);
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(player.row, 5);
  assert.equal(enemy.row, 4);
  assert.equal(player.col, 3);
  assert.equal(enemy.col, 3);
  assert.equal(player.hp, 5);
  assert.equal(enemy.hp, 5);
});

test('Nahkampfschaden wird simultan verursacht', () => {
  const state = createCampaign({ seed: 15 });
  const player = makeClassRosterUnit(state, 'player', 'light', 4, 3);
  const enemy = makeClassRosterUnit(state, 'enemy', 'light', 3, 3);
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(player.hp, 4);
  assert.equal(enemy.hp, 4);
  assert.equal(state.units.length, 2);
});

test('Gleichzeitig tödlicher Schaden endet unentschieden und erhält die Roster-Einträge', () => {
  const state = createCampaign({ seed: 16 });
  const player = makeClassRosterUnit(state, 'player', 'light', 4, 3, 0, { hp: 2 });
  const enemy = makeClassRosterUnit(state, 'enemy', 'light', 3, 3, 0, { hp: 2 });
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(state.units.length, 2);
  assert.equal(state.units.every((unit) => unit.hp <= 0), true);
  assert.equal(state.winner, 'draw');
  assert.equal(state.winReason, 'annihilation');
  assert.equal(state.phase, 'gameover');
  assert.equal(state.score.draw, 1);
});

test('Fernkämpfer greifen über Distanz an, ohne selbst erreicht zu werden', () => {
  const state = createCampaign({ seed: 17 });
  const archer = makeClassRosterUnit(state, 'player', 'archer', 5, 3);
  const playerHeavy = makeClassRosterUnit(state, 'player', 'heavy', 4, 3);
  const enemyHeavy = makeClassRosterUnit(state, 'enemy', 'heavy', 3, 3);
  const enemyLight = makeClassRosterUnit(state, 'enemy', 'light', 2, 3);
  state.units = [archer, playerHeavy, enemyHeavy, enemyLight];
  resolveFirstCombatRound(state);
  assert.equal(archer.hp, 5);
  assert.equal(enemyHeavy.hp, 5);
  assert.equal(playerHeavy.hp, 7);
  assert.equal(enemyLight.hp, 6);
});

test('Eine Einheit auf Reihe 0 beendet die Partie nicht vorzeitig', () => {
  const state = createCampaign({ seed: 18 });
  const player = makeClassRosterUnit(state, 'player', 'heavy', 0, 0);
  const enemy = makeClassRosterUnit(state, 'enemy', 'heavy', 15, 9);
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(state.phase, 'resolving');
  assert.equal(state.winner, null);
  assert.equal(state.winReason, null);
  assert.equal(state.score.player, 0);
});

test('Eine leere Kampfrunde erhöht den Rundenstand ohne Serienwertung', () => {
  const state = createCampaign({ seed: 19 });
  state.units = [];
  resolveFirstCombatRound(state);
  assert.equal(state.round, 2);
  assert.equal(state.phase, 'resolving');
  assert.equal(state.winner, null);
  assert.equal(state.battleHistory.length, 0);
});

test('Nach zwanzig Kampfrunden entscheiden die verbleibenden Lebenspunkte', () => {
  const state = createCampaign({ seed: 21 });
  state.round = MAX_COMBAT_ROUNDS;
  const player = makeClassRosterUnit(state, 'player', 'heavy', 9, 0, 0, { hp: 4 });
  const enemy = makeClassRosterUnit(state, 'enemy', 'light', 0, 9, 0, { hp: 2 });
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(state.winner, 'player');
  assert.equal(state.winReason, 'strength');
  assert.equal(state.phase, 'gameover');
});

test('Gleiche Armeestärke nach zwanzig Kampfrunden endet unentschieden', () => {
  const state = createCampaign({ seed: 22 });
  state.round = MAX_COMBAT_ROUNDS;
  const player = makeClassRosterUnit(state, 'player', 'heavy', 9, 0, 0, { hp: 4 });
  const enemy = makeClassRosterUnit(state, 'enemy', 'light', 0, 9, 0, { hp: 4 });
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(state.winner, 'draw');
  assert.equal(state.winReason, 'strength');
});
