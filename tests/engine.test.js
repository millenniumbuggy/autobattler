import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_COMBAT_ROUNDS } from '../src/data.js';
import {
  assignDeployment,
  createCampaign,
  moveDeploymentUnit,
  resolveCombatRound,
  rollInitiative,
  startBattle
} from '../src/engine.js';
import { makeRosterUnit } from './helpers.js';

function resolveFirstCombatRound(state) {
  rollInitiative(state);
  startBattle(state);
  return resolveCombatRound(state);
}

test('Aufstellung erlaubt freie Verlegung nur in den drei eigenen Reihen', () => {
  const state = createCampaign({ seed: 5 });
  const unit = state.units.find((candidate) => candidate.id === 'player-light-1');
  const result = moveDeploymentUnit(state, 'player', unit.id, { row: 10, col: 3 });
  assert.equal(result.event.type, 'deploy');
  assert.equal(unit.row, 10);
  assert.equal(unit.col, 3);
  assert.throws(() => moveDeploymentUnit(state, 'player', unit.id, { row: 8, col: 3 }), /drei eigenen/);
  assert.throws(() => moveDeploymentUnit(state, 'player', unit.id, { row: 9, col: 8 }), /besetzt/);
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

test('Einheiten bewegen sich auf dem 12×12-Feld geradeaus und Kavallerie bis zu zwei Felder', () => {
  const state = createCampaign({ seed: 12 });
  const light = makeRosterUnit(state, 'player', 'light', 9, 3);
  const cavalry = makeRosterUnit(state, 'player', 'cavalry', 9, 0);
  const enemy = makeRosterUnit(state, 'enemy', 'heavy', 0, 11);
  state.units = [light, cavalry, enemy];
  resolveFirstCombatRound(state);
  assert.equal(light.row, 8);
  assert.equal(cavalry.row, 7);
  assert.equal(enemy.row, 1);
  assert.equal(state.round, 2);
  assert.equal(state.phase, 'resolving');
});

test('Freundliche Einheiten blockieren die Bewegung', () => {
  const state = createCampaign({ seed: 13 });
  const rear = makeRosterUnit(state, 'player', 'light', 9, 3);
  const front = makeRosterUnit(state, 'player', 'heavy', 8, 3);
  const enemy = makeRosterUnit(state, 'enemy', 'heavy', 0, 11);
  state.units = [rear, front, enemy];
  resolveFirstCombatRound(state);
  assert.equal(rear.row, 9);
  assert.equal(front.row, 7);
});

test('Zielkonflikte bei der Bewegung wechseln den Vorrang pro Runde', () => {
  const state = createCampaign({ seed: 14 });
  const player = makeRosterUnit(state, 'player', 'cavalry', 4, 3);
  const enemy = makeRosterUnit(state, 'enemy', 'cavalry', 0, 3);
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(player.row, 2);
  assert.equal(enemy.row, 0);
  resolveCombatRound(state);
  assert.equal(player.row, 2);
  assert.equal(enemy.row, 1);
  assert.equal(player.hp, 5);
  assert.equal(enemy.hp, 5);
});

test('Nahkampfschaden wird simultan verursacht', () => {
  const state = createCampaign({ seed: 15 });
  const player = makeRosterUnit(state, 'player', 'light', 4, 3);
  const enemy = makeRosterUnit(state, 'enemy', 'light', 3, 3);
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(player.hp, 4);
  assert.equal(enemy.hp, 4);
  assert.equal(state.units.length, 2);
});

test('Gleichzeitig tödlicher Schaden endet unentschieden und erhält die Roster-Einträge', () => {
  const state = createCampaign({ seed: 16 });
  const player = makeRosterUnit(state, 'player', 'light', 4, 3, 0, { hp: 2 });
  const enemy = makeRosterUnit(state, 'enemy', 'light', 3, 3, 0, { hp: 2 });
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(state.units.length, 2);
  assert.equal(state.units.every((unit) => unit.hp <= 0), true);
  assert.equal(state.winner, 'draw');
  assert.equal(state.winReason, 'annihilation');
  assert.equal(state.phase, 'gameover');
  assert.equal(state.score.draw, 1);
});

test('Bogenschützen greifen über Distanz an, ohne selbst erreicht zu werden', () => {
  const state = createCampaign({ seed: 17 });
  const archer = makeRosterUnit(state, 'player', 'archer', 5, 3);
  const playerHeavy = makeRosterUnit(state, 'player', 'heavy', 4, 3);
  const enemyHeavy = makeRosterUnit(state, 'enemy', 'heavy', 3, 3);
  const enemyLight = makeRosterUnit(state, 'enemy', 'light', 2, 3);
  state.units = [archer, playerHeavy, enemyHeavy, enemyLight];
  resolveFirstCombatRound(state);
  assert.equal(archer.hp, 5);
  assert.equal(enemyHeavy.hp, 5);
  assert.equal(playerHeavy.hp, 7);
  assert.equal(enemyLight.hp, 6);
});

test('Das Erreichen der gegnerischen Grundlinie gewinnt vor dem Nahkampf', () => {
  const state = createCampaign({ seed: 18 });
  const cavalry = makeRosterUnit(state, 'player', 'cavalry', 2, 0);
  const enemy = makeRosterUnit(state, 'enemy', 'heavy', 0, 11);
  state.units = [cavalry, enemy];
  resolveFirstCombatRound(state);
  assert.equal(cavalry.row, 0);
  assert.equal(state.winner, 'player');
  assert.equal(state.winReason, 'baseline');
  assert.equal(enemy.hp, enemy.maxHp);
  assert.equal(state.score.player, 1);
});

test('Eine leere Kampfrunde erhöht den Rundenstand ohne Kampagnenwertung', () => {
  const state = createCampaign({ seed: 19 });
  state.units = [];
  resolveFirstCombatRound(state);
  assert.equal(state.round, 2);
  assert.equal(state.phase, 'resolving');
  assert.equal(state.winner, null);
  assert.equal(state.battleHistory.length, 0);
});

test('Nach fünf Kampfrunden entscheiden die verbleibenden Lebenspunkte', () => {
  const state = createCampaign({ seed: 21 });
  state.round = MAX_COMBAT_ROUNDS;
  const player = makeRosterUnit(state, 'player', 'heavy', 9, 0, 0, { hp: 4 });
  const enemy = makeRosterUnit(state, 'enemy', 'light', 0, 11, 0, { hp: 2 });
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(state.winner, 'player');
  assert.equal(state.winReason, 'strength');
  assert.equal(state.phase, 'gameover');
});

test('Gleiche Armeestärke nach fünf Kampfrunden endet unentschieden', () => {
  const state = createCampaign({ seed: 22 });
  state.round = MAX_COMBAT_ROUNDS;
  const player = makeRosterUnit(state, 'player', 'heavy', 9, 0, 0, { hp: 4 });
  const enemy = makeRosterUnit(state, 'enemy', 'light', 0, 11, 0, { hp: 4 });
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(state.winner, 'draw');
  assert.equal(state.winReason, 'strength');
});
