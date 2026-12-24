import test from 'node:test';
import assert from 'node:assert/strict';
import { FACTION_ORDER, getFaction } from '../src/factions.js';
import {
  createCampaign,
  getEffectiveClass,
  resolveCombatRound,
  rollInitiative,
  startBattle
} from '../src/engine.js';
import { SPRITES } from '../src/renderer.js';
import { UNITS } from '../src/units.js';

const GERMAN_UNITS = {
  german_runner: ['Begleitläufer', 'Läufer', 'light', 8, 3, 1, 1, { id: 'escort' }, 3],
  german_spearman: ['Suebische Speerträger', 'Speerträger', 'heavy', 12, 3, 1, 1, { id: 'brace' }, 3],
  german_thrower: ['Framenwerfer', 'Framenwerfer', 'archer', 8, 3, 2, 1, null, 3],
  german_rider: ['Suebische Reiter', 'Suebenreiter', 'cavalry', 11, 3, 1, 2, { id: 'dismount' }, 3]
};

function resolveFirstRound(state) {
  rollInitiative(state);
  startBattle(state);
  return resolveCombatRound(state);
}

test('Germanische Einheiten, Höchstzahlen, Metadaten und Startaufstellung entsprechen dem Auftrag', () => {
  assert.deepEqual(FACTION_ORDER.slice(0, 2), ['gauls', 'germans']);
  for (const [key, expected] of Object.entries(GERMAN_UNITS)) {
    const definition = UNITS[key];
    assert.ok(definition, key);
    assert.equal(definition.faction, 'germans');
    assert.deepEqual([
      definition.name,
      definition.shortName,
      definition.type,
      definition.hp,
      definition.damage,
      definition.range,
      definition.movement,
      definition.ability
    ], expected.slice(0, 8));
    assert.ok(SPRITES[key], key);
  }
  const faction = getFaction('germans');
  assert.equal(faction.name, 'Germanen');
  assert.equal(faction.adjective, 'germanische');
  assert.equal(faction.land, 'Germanien');
  assert.equal(faction.commander, 'Ariovist');
  assert.equal(faction.years, '58 v. Chr.');
  assert.equal(faction.theatre, 'Elsass');
  assert.equal(faction.difficulty, 2);
  assert.deepEqual(faction.palette, { P: '#8a6a44', M: '#b9b3a6', W: '#e0b088', B: '#4e3b2a' });
  assert.equal(faction.intro, 'Ariovist hat seine Wagen um die Schlachtreihe gestellt. Flucht ist nicht vorgesehen.');
  assert.equal(faction.hint, 'Neben den Reitern laufen schnelle Fußkämpfer. Fernkämpfer treffen sie besonders hart.');
  assert.deepEqual(faction.limits, Object.fromEntries(Object.entries(GERMAN_UNITS).map(([key, values]) => [key, values[8]])));
  assert.deepEqual(faction.army.map((slot) => [slot.unit, slot.row, slot.col]), [
    ['german_thrower', 1, 5],
    ['german_thrower', 1, 6],
    ['german_rider', 2, 2],
    ['german_rider', 2, 9],
    ['german_spearman', 2, 5],
    ['german_spearman', 2, 6],
    ['german_runner', 2, 3],
    ['german_runner', 2, 8]
  ]);
});

test('Beide Läufer erhalten in Runde 1 den Escort-Bonus ihrer Startnachbarschaft', () => {
  const state = createCampaign({ seed: 801, enemyFaction: 'germans' });
  const runners = state.units.filter((unit) => unit.unitKey === 'german_runner');
  const riders = state.units.filter((unit) => unit.unitKey === 'german_rider');
  assert.equal(runners.length, 2);
  for (const runner of runners) {
    assert.equal(riders.some((rider) => Math.max(Math.abs(rider.row - runner.row), Math.abs(rider.col - runner.col)) === 1), true);
  }
  resolveFirstRound(state);
  assert.equal(runners.every((runner) => runner.escortActive), true);
});

test('Ein abgesessener Reiter gibt dem benachbarten Läufer weiterhin den Escort-Bonus', () => {
  const state = createCampaign({ seed: 802, enemyFaction: 'germans' });
  const runner = state.units.find((unit) => unit.unitKey === 'german_runner');
  const rider = state.units.find((unit) => unit.unitKey === 'german_rider');
  const opponent = state.units.find((unit) => unit.side === 'player');
  runner.row = 5;
  runner.col = 3;
  rider.row = 5;
  rider.col = 2;
  rider.hasAttacked = true;
  opponent.row = 11;
  opponent.col = 11;
  state.units = [runner, rider, opponent];
  resolveFirstRound(state);
  assert.equal(getEffectiveClass(rider), 'heavy');
  assert.equal(runner.escortActive, true);
});
