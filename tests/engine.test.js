import test from 'node:test';
import assert from 'node:assert/strict';
import { getUnitStats } from '../src/data.js';
import { createInitialState, getUnitAt, playCard, resolveRound } from '../src/engine.js';
import { makeUnit, takeCard, totalCards } from './helpers.js';

test('Der Startzustand enthält zwei vollständige Decks und sechs Handkarten pro Seite', () => {
  const state = createInitialState({ seed: 123 });
  assert.equal(state.round, 1);
  assert.equal(state.phase, 'planning');
  assert.equal(state.actionsLeft.player, 3);
  assert.equal(state.actionsLeft.enemy, 3);
  for (const side of ['player', 'enemy']) {
    assert.equal(state.hands[side].length, 6);
    assert.equal(state.decks[side].length, 4);
    assert.equal(state.discard[side].length, 0);
    assert.equal(totalCards(state, side), 10);
    assert.equal(new Set(state.hands[side].map((card) => card.id)).size, 6);
  }
});

test('Gleiche Seeds erzeugen reproduzierbare Starthände', () => {
  const first = createInitialState({ seed: 42 });
  const second = createInitialState({ seed: 42 });
  assert.deepEqual(first.hands.player, second.hands.player);
  assert.deepEqual(first.hands.enemy, second.hands.enemy);
});

test('Einheitenkarten stellen nur in der eigenen Zone auf und kosten eine Aktion', () => {
  const state = createInitialState({ seed: 5 });
  const card = takeCard(state, 'player', 'light');
  const result = playCard(state, 'player', card.id, { row: 6, col: 2 });
  assert.equal(result.unit.side, 'player');
  assert.equal(result.unit.type, 'light');
  assert.equal(getUnitAt(state, 6, 2).id, result.unit.id);
  assert.equal(state.actionsLeft.player, 2);
  assert.equal(state.hands.player.length, 5);
  assert.equal(state.discard.player.length, 1);
  const invalidCard = takeCard(state, 'player', 'heavy');
  assert.throws(() => playCard(state, 'player', invalidCard.id, { row: 5, col: 2 }), /eigenen Reihen/);
  assert.throws(() => playCard(state, 'player', invalidCard.id, { row: 6, col: 2 }), /besetzt/);
  assert.equal(state.actionsLeft.player, 2);
  assert.equal(state.hands.player.includes(invalidCard), true);
});

test('Training erhöht Stufe, Lebenspunkte und Schaden bis maximal Stufe 3', () => {
  const state = createInitialState({ seed: 8 });
  const unitCard = takeCard(state, 'player', 'light');
  const { unit } = playCard(state, 'player', unitCard.id, { row: 6, col: 1 });
  const upgrade = takeCard(state, 'player', 'upgrade');
  playCard(state, 'player', upgrade.id, { unitId: unit.id });
  assert.equal(unit.level, 2);
  assert.equal(unit.maxHp, 8);
  assert.equal(unit.hp, 8);
  assert.equal(getUnitStats(unit).damage, 3);
  state.actionsLeft.player = 3;
  const secondUpgrade = takeCard(state, 'player', 'upgrade');
  playCard(state, 'player', secondUpgrade.id, { unitId: unit.id });
  assert.equal(unit.level, 3);
  assert.equal(unit.maxHp, 10);
  assert.equal(getUnitStats(unit).damage, 4);
  state.actionsLeft.player = 3;
  const thirdUpgrade = takeCard(state, 'player', 'upgrade');
  assert.throws(() => playCard(state, 'player', thirdUpgrade.id, { unitId: unit.id }), /maximale Stufe/);
});

test('Der Flankenbefehl verschiebt eine Einheit seitwärts und respektiert besetzte Felder', () => {
  const state = createInitialState({ seed: 11 });
  const light = takeCard(state, 'player', 'light');
  const heavy = takeCard(state, 'player', 'heavy');
  const { unit } = playCard(state, 'player', light.id, { row: 6, col: 3 });
  playCard(state, 'player', heavy.id, { row: 6, col: 2 });
  const flank = takeCard(state, 'player', 'flank');
  assert.throws(() => playCard(state, 'player', flank.id, { unitId: unit.id, direction: -1 }), /besetzt/);
  assert.equal(unit.col, 3);
  playCard(state, 'player', flank.id, { unitId: unit.id, direction: 1 });
  assert.equal(unit.col, 4);
  assert.equal(state.actionsLeft.player, 0);
});

test('Einheiten bewegen sich geradeaus und Kavallerie bis zu zwei Felder', () => {
  const state = createInitialState({ seed: 12 });
  const light = makeUnit('unit-1', 'player', 'light', 6, 3);
  const cavalry = makeUnit('unit-2', 'player', 'cavalry', 6, 0);
  const enemy = makeUnit('unit-3', 'enemy', 'heavy', 0, 7);
  state.units = [light, cavalry, enemy];
  resolveRound(state);
  assert.equal(light.row, 5);
  assert.equal(cavalry.row, 4);
  assert.equal(enemy.row, 1);
  assert.equal(state.round, 2);
});

test('Freundliche Einheiten blockieren die Bewegung', () => {
  const state = createInitialState({ seed: 13 });
  const rear = makeUnit('unit-1', 'player', 'light', 6, 3);
  const front = makeUnit('unit-2', 'player', 'heavy', 5, 3);
  const enemy = makeUnit('unit-3', 'enemy', 'heavy', 0, 7);
  state.units = [rear, front, enemy];
  resolveRound(state);
  assert.equal(rear.row, 6);
  assert.equal(front.row, 4);
});

test('Zielkonflikte bei der Bewegung wechseln den Vorrang pro Runde', () => {
  const state = createInitialState({ seed: 14 });
  const player = makeUnit('unit-1', 'player', 'cavalry', 4, 3);
  const enemy = makeUnit('unit-2', 'enemy', 'cavalry', 0, 3);
  state.units = [player, enemy];
  resolveRound(state);
  assert.equal(player.row, 2);
  assert.equal(enemy.row, 0);
  resolveRound(state);
  assert.equal(player.row, 2);
  assert.equal(enemy.row, 1);
  assert.equal(player.hp, 5);
  assert.equal(enemy.hp, 5);
});

test('Nahkampfschaden wird simultan verursacht', () => {
  const state = createInitialState({ seed: 15 });
  const player = makeUnit('unit-1', 'player', 'light', 4, 3);
  const enemy = makeUnit('unit-2', 'enemy', 'light', 3, 3);
  state.units = [player, enemy];
  resolveRound(state);
  assert.equal(player.hp, 4);
  assert.equal(enemy.hp, 4);
  assert.equal(state.units.length, 2);
});

test('Gleichzeitig tödlicher Schaden endet in einem Unentschieden', () => {
  const state = createInitialState({ seed: 16 });
  const player = makeUnit('unit-1', 'player', 'light', 4, 3, { hp: 2 });
  const enemy = makeUnit('unit-2', 'enemy', 'light', 3, 3, { hp: 2 });
  state.units = [player, enemy];
  resolveRound(state);
  assert.equal(state.units.length, 0);
  assert.equal(state.winner, 'draw');
  assert.equal(state.winReason, 'annihilation');
  assert.equal(state.phase, 'gameover');
});

test('Bogenschützen greifen über Distanz an, ohne selbst erreicht zu werden', () => {
  const state = createInitialState({ seed: 17 });
  const archer = makeUnit('unit-1', 'player', 'archer', 5, 3);
  const playerHeavy = makeUnit('unit-2', 'player', 'heavy', 4, 3);
  const enemyHeavy = makeUnit('unit-3', 'enemy', 'heavy', 3, 3);
  const enemyLight = makeUnit('unit-4', 'enemy', 'light', 2, 3);
  state.units = [archer, playerHeavy, enemyHeavy, enemyLight];
  resolveRound(state);
  assert.equal(archer.hp, 5);
  assert.equal(enemyHeavy.hp, 5);
  assert.equal(playerHeavy.hp, 7);
  assert.equal(enemyLight.hp, 6);
});

test('Das Erreichen der gegnerischen Grundlinie gewinnt vor dem Nahkampf', () => {
  const state = createInitialState({ seed: 18 });
  const cavalry = makeUnit('unit-1', 'player', 'cavalry', 2, 0);
  const enemy = makeUnit('unit-2', 'enemy', 'heavy', 0, 7);
  state.units = [cavalry, enemy];
  resolveRound(state);
  assert.equal(cavalry.row, 0);
  assert.equal(state.winner, 'player');
  assert.equal(state.winReason, 'baseline');
  assert.equal(enemy.hp, enemy.maxHp);
});

test('Eine leere Runde startet den nächsten Zug und erhält alle Karten', () => {
  const state = createInitialState({ seed: 19 });
  resolveRound(state);
  assert.equal(state.round, 2);
  assert.equal(state.phase, 'planning');
  assert.equal(state.winner, null);
  for (const side of ['player', 'enemy']) {
    assert.equal(state.hands[side].length, 6);
    assert.equal(totalCards(state, side), 10);
    assert.equal(state.actionsLeft[side], 3);
  }
});
