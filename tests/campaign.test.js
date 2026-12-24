import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_COLS, BOARD_ROWS, MAX_BATTLES, MAX_COMBAT_ROUNDS, levelForXp } from '../src/data.js';
import { getUnitDef, getUnitStats } from '../src/units.js';
import { createCampaign, prepareNextBattle, resolveCombatRound, rollInitiative, startBattle } from '../src/engine.js';
import { makeClassRosterUnit, setManualInitiative } from './helpers.js';
import { confirmOrders } from '../src/cards.js';

function resolveFirstCombatRound(state) {
  setManualInitiative(state);
  startBattle(state);
  confirmOrders(state);
  return resolveCombatRound(state);
}

test('Die Serie startet mit zwölf Kadereinheiten und acht aktiven Einheiten pro Seite', () => {
  const state = createCampaign({ seed: 1 });
  assert.equal(BOARD_ROWS, 16);
  assert.equal(BOARD_COLS, 10);
  assert.equal(MAX_COMBAT_ROUNDS, 20);
  assert.equal(state.battleNumber, 1);
  assert.equal(state.phase, 'deployment');
  assert.equal(state.units.length, 16);
  assert.equal('hands' in state, false);
  assert.equal('decks' in state, false);
  for (const side of ['player', 'enemy']) {
    assert.equal(state.roster[side].length, 12);
    assert.equal(state.units.filter((unit) => unit.side === side).length, 8);
  }
  for (const type of ['light', 'heavy', 'archer', 'cavalry']) {
    assert.equal(state.roster.player.filter((unit) => unit.type === type).length, 3);
    assert.equal(state.units.filter((unit) => unit.side === 'player' && unit.type === type).length, 2);
  }
  assert.equal(state.units.every((unit) => Boolean(unit.unitKey) && Boolean(unit.type)), true);
  for (const unit of state.units) {
    assert.deepEqual(unit.ability, getUnitDef(unit).ability);
  }
  assert.equal(state.units.every((unit) => unit.hp === unit.maxHp), true);
});

test('Beteiligte erhalten EP für Vernichtungen und dieselben Einheiten kehren mit EP zurück', () => {
  const state = createCampaign({ seed: 2 });
  const player = makeClassRosterUnit(state, 'player', 'light', 4, 3, 0, { hp: 2 });
  const enemy = makeClassRosterUnit(state, 'enemy', 'light', 3, 3, 0, { hp: 2 });
  state.units = [player, enemy];
  const events = resolveFirstCombatRound(state);
  assert.equal(events.filter((event) => event.type === 'experience').length, 2);
  assert.equal(state.roster.player.find((unit) => unit.id === player.id).xp, 10);
  assert.equal(state.roster.enemy.find((unit) => unit.id === enemy.id).xp, 10);
  assert.equal(state.roster.player.find((unit) => unit.id === player.id).kills, 1);
  assert.equal(state.roster.enemy.find((unit) => unit.id === enemy.id).kills, 1);
  prepareNextBattle(state);
  assert.equal(state.battleNumber, 2);
  assert.equal(state.units.length, 16);
  assert.equal(state.units.every((unit) => unit.hp === unit.maxHp), true);
  assert.equal(state.units.find((unit) => unit.id === player.id).xp, 10);
  assert.equal(state.units.find((unit) => unit.id === enemy.id).xp, 10);
});

test('Stufenaufstieg verbessert Werte und bleibt in der nächsten Partie erhalten', () => {
  const state = createCampaign({ seed: 3 });
  const player = makeClassRosterUnit(state, 'player', 'light', 4, 3, 0, { hp: 2, xp: 10 });
  const enemy = makeClassRosterUnit(state, 'enemy', 'light', 3, 3, 0, { hp: 2 });
  state.roster.player.find((unit) => unit.id === player.id).xp = 10;
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  const rosterPlayer = state.roster.player.find((unit) => unit.id === player.id);
  assert.equal(rosterPlayer.xp, 20);
  assert.equal(rosterPlayer.level, 2);
  prepareNextBattle(state);
  const returning = state.units.find((unit) => unit.id === player.id);
  assert.equal(returning.level, 2);
  assert.equal(returning.maxHp, 9);
  assert.equal(returning.hp, 9);
  assert.equal(getUnitStats(returning).damage, 2);
});

test('Die zehnte Partie beendet die Serie nach Siegen', () => {
  const state = createCampaign({ seed: 4 });
  state.battleNumber = MAX_BATTLES;
  state.score = { player: 4, enemy: 3, draw: 2 };
  const player = makeClassRosterUnit(state, 'player', 'cavalry', 4, 3);
  const enemy = makeClassRosterUnit(state, 'enemy', 'heavy', 3, 3, 0, { hp: 3 });
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(state.campaignOver, true);
  assert.equal(state.campaignWinner, 'player');
  assert.equal(state.winReason, 'annihilation');
  assert.equal(state.score.player, 5);
  assert.throws(() => prepareNextBattle(state), /nächste Partie/);
});

test('Bei Gleichstand der Siege entscheiden die gesammelten EP', () => {
  const state = createCampaign({ seed: 5 });
  state.battleNumber = MAX_BATTLES;
  state.score = { player: 2, enemy: 2, draw: 5 };
  const player = makeClassRosterUnit(state, 'player', 'light', 4, 3, 0, { hp: 2, xp: 20 });
  const enemy = makeClassRosterUnit(state, 'enemy', 'light', 3, 3, 0, { hp: 2 });
  state.roster.player.find((unit) => unit.id === player.id).xp = 20;
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(state.score.player, state.score.enemy);
  assert.equal(state.campaignOver, true);
  assert.equal(state.campaignWinner, 'player');
});

test('Die EP-Schwellen begrenzen Stufen auf maximal fünf', () => {
  assert.equal(levelForXp(0), 1);
  assert.equal(levelForXp(19), 1);
  assert.equal(levelForXp(20), 2);
  assert.equal(levelForXp(50), 3);
  assert.equal(levelForXp(90), 4);
  assert.equal(levelForXp(140), 5);
  assert.equal(levelForXp(999), 5);
});
