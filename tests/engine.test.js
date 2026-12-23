import test from 'node:test';
import assert from 'node:assert/strict';
import { MARCH_MARGIN, MAX_COMBAT_ROUNDS } from '../src/data.js';
import {
  assignDeployment,
  createCampaign,
  moveDeploymentUnit,
  resolveCombatRound,
  rollInitiative,
  startBattle
} from '../src/engine.js';
import { makeClassRosterUnit } from './helpers.js';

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

test('Einheiten suchen Gegner und Kavallerie bewegt sich in zwei Teilschritten', () => {
  const state = createCampaign({ seed: 12 });
  const light = makeClassRosterUnit(state, 'player', 'light', 9, 3);
  const cavalry = makeClassRosterUnit(state, 'player', 'cavalry', 9, 0);
  const enemy = makeClassRosterUnit(state, 'enemy', 'heavy', 0, 11);
  state.units = [light, cavalry, enemy];
  resolveFirstCombatRound(state);
  assert.equal(light.row, 8);
  assert.equal(cavalry.row, 7);
  assert.equal(enemy.row, 1);
  assert.equal(state.round, 2);
  assert.equal(state.phase, 'resolving');
});

test('Leichte Infanterie rückt hinter der schweren Linie geradeaus nach', () => {
  assert.equal(MARCH_MARGIN, 2);
  const state = createCampaign({ seed: 13 });
  const light = makeClassRosterUnit(state, 'player', 'light', 9, 3);
  const front = makeClassRosterUnit(state, 'player', 'heavy', 8, 3);
  const enemy = makeClassRosterUnit(state, 'enemy', 'heavy', 0, 11);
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

test('Kavallerie bevorzugt den nächsten Fernkämpfer als Bewegungsziel', () => {
  const state = createCampaign({ seed: 101 });
  const cavalry = makeClassRosterUnit(state, 'player', 'cavalry', 9, 5);
  const heavy = makeClassRosterUnit(state, 'enemy', 'heavy', 6, 5);
  const archer = makeClassRosterUnit(state, 'enemy', 'archer', 9, 11);
  state.units = [cavalry, heavy, archer];
  const events = resolveFirstCombatRound(state);
  assert.equal(cavalry.row, 9);
  assert.equal(cavalry.col, 7);
  const movement = events.filter((event) => event.type === 'move' && event.unitId === cavalry.id);
  assert.equal(movement.length, 1);
  assert.deepEqual(movement[0].from, { row: 9, col: 5 });
  assert.deepEqual(movement[0].to, { row: 9, col: 7 });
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

test('Schwere Infanterie nutzt den Klassenvorteil gegen Kavallerie', () => {
  const state = createCampaign({ seed: 104 });
  const player = makeClassRosterUnit(state, 'player', 'heavy', 4, 3);
  const enemy = makeClassRosterUnit(state, 'enemy', 'cavalry', 3, 3);
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(player.hp, 7);
  assert.equal(enemy.hp, 4);
});

test('Leichte Infanterie nutzt den Klassenvorteil gegen schwere Infanterie', () => {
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
  const enemy = makeClassRosterUnit(state, 'enemy', 'heavy', 11, 11);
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

test('Nach zwölf Kampfrunden entscheiden die verbleibenden Lebenspunkte', () => {
  const state = createCampaign({ seed: 21 });
  state.round = MAX_COMBAT_ROUNDS;
  const player = makeClassRosterUnit(state, 'player', 'heavy', 9, 0, 0, { hp: 4 });
  const enemy = makeClassRosterUnit(state, 'enemy', 'light', 0, 11, 0, { hp: 2 });
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(state.winner, 'player');
  assert.equal(state.winReason, 'strength');
  assert.equal(state.phase, 'gameover');
});

test('Gleiche Armeestärke nach zwölf Kampfrunden endet unentschieden', () => {
  const state = createCampaign({ seed: 22 });
  state.round = MAX_COMBAT_ROUNDS;
  const player = makeClassRosterUnit(state, 'player', 'heavy', 9, 0, 0, { hp: 4 });
  const enemy = makeClassRosterUnit(state, 'enemy', 'light', 0, 11, 0, { hp: 4 });
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(state.winner, 'draw');
  assert.equal(state.winReason, 'strength');
});
