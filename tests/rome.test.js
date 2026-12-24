import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCampaign,
  moveAdjustedUnit,
  moveDeploymentUnit,
  prepareNextBattle,
  rollInitiative,
  setCadreUnit
} from '../src/engine.js';
import { SPRITES } from '../src/renderer.js';
import { UNITS } from '../src/units.js';

const ROME_UNITS = {
  rome_javelin: ['Hilfstruppen-Speerwerfer', 'Speerwerfer', 'light', 7, 2, 2, 1, { id: 'skirmish' }],
  rome_antesignani: ['Antesignani', 'Vorkämpfer', 'light', 8, 3, 1, 1, { id: 'escort' }],
  rome_legionary: ['Legionäre', 'Legionär', 'heavy', 10, 3, 1, 1, { id: 'salvo', bonus: 1 }],
  rome_fourth_line: ['Kohorte der vierten Linie', 'Vierte Linie', 'heavy', 11, 3, 1, 1, { id: 'brace' }],
  rome_cretan_archer: ['Kretische Bogenschützen', 'Kreter', 'archer', 4, 2, 4, 1, null],
  rome_balearic_slinger: ['Balearische Schleuderer', 'Balearer', 'archer', 5, 2, 3, 1, { id: 'lead' }],
  rome_gallic_rider: ['Gallische Hilfsreiter', 'Gall. Reiter', 'cavalry', 7, 3, 1, 2, { id: 'charge', bonus: 1 }],
  rome_german_rider: ['Germanische Söldnerreiter', 'Germ. Reiter', 'cavalry', 7, 3, 1, 2, { id: 'dismount' }]
};

function alternativeFor(unit) {
  return Object.values(UNITS).find((definition) => (
    definition.faction === 'rome' && definition.type === unit.type && definition.key !== unit.unitKey
  )).key;
}

function beginSecondBattle(state) {
  state.phase = 'gameover';
  state.campaignOver = false;
  prepareNextBattle(state);
  assert.equal(state.battleNumber, 2);
}

test('Alle acht römischen Einheiten haben genau die Werte und Fähigkeiten aus der Tabelle', () => {
  for (const [key, expected] of Object.entries(ROME_UNITS)) {
    const definition = UNITS[key];
    assert.ok(definition, key);
    assert.equal(definition.faction, 'rome');
    assert.deepEqual([
      definition.name,
      definition.shortName,
      definition.type,
      definition.hp,
      definition.damage,
      definition.range,
      definition.movement,
      definition.ability
    ], expected);
    assert.ok(definition.description.length > 0);
  }
});

test('Vor dem Wurf von Partie 1 sind alle zwölf Kaderplätze umbaubar, danach gesperrt', () => {
  const state = createCampaign({ seed: 401 });
  const expected = new Map(state.roster.player.map((unit) => [unit.id, alternativeFor(unit)]));
  for (const rosterUnit of state.roster.player) {
    const result = setCadreUnit(state, rosterUnit.id, expected.get(rosterUnit.id));
    assert.equal(result.changed, true);
  }
  assert.equal(state.roster.player.length, 12);
  assert.equal(state.roster.player.every((unit) => unit.unitKey === expected.get(unit.id)), true);
  for (const active of state.units.filter((unit) => unit.side === 'player')) {
    assert.equal(active.unitKey, expected.get(active.id));
  }
  rollInitiative(state);
  assert.throws(() => setCadreUnit(state, 'player-light-1', 'rome_antesignani'), /Aufstellungsphase/);
});

test('Fremde Fraktionen und gegnerische Kaderplätze werden beim Umbau abgelehnt', () => {
  const state = createCampaign({ seed: 404 });
  assert.throws(() => setCadreUnit(state, 'player-light-1', 'gaul_javelin'), /Fraktion/);
  assert.throws(() => setCadreUnit(state, 'enemy-light-1', 'rome_antesignani'), /eigene/);
  const reserve = state.roster.player.find((unit) => unit.id === 'player-light-3');
  const result = setCadreUnit(state, reserve.id, 'rome_javelin');
  assert.equal(result.changed, true);
  assert.equal(reserve.unitKey, 'rome_javelin');
  assert.equal(state.units.some((unit) => unit.id === reserve.id), false);
});

test('Ein Umbau erhält Platz, Position, EP, Stufe und Kills und füllt die neuen maximalen LP auf', () => {
  const state = createCampaign({ seed: 405 });
  const rosterUnit = state.roster.player.find((unit) => unit.id === 'player-heavy-1');
  const unit = state.units.find((candidate) => candidate.id === rosterUnit.id);
  rosterUnit.xp = 50;
  rosterUnit.level = 3;
  rosterUnit.kills = 2;
  unit.xp = 50;
  unit.level = 3;
  unit.kills = 2;
  unit.hp = 1;
  const position = { row: unit.row, col: unit.col };
  const result = setCadreUnit(state, unit.id, 'rome_fourth_line');
  assert.equal(result.changed, true);
  assert.equal(unit.id, 'player-heavy-1');
  assert.deepEqual({ row: unit.row, col: unit.col }, position);
  assert.equal(unit.xp, 50);
  assert.equal(unit.level, 3);
  assert.equal(unit.kills, 2);
  assert.equal(rosterUnit.xp, 50);
  assert.equal(rosterUnit.level, 3);
  assert.equal(rosterUnit.kills, 2);
  assert.equal(unit.maxHp, 15);
  assert.equal(unit.hp, 15);
  assert.deepEqual(unit.ability, { id: 'brace' });
  assert.notEqual(unit.ability, UNITS.rome_fourth_line.ability);
});

test('Partie 2 übernimmt dieselben acht Einheiten und die Aufstellung vom Initiative-Wurf, nicht von Bonuszügen', () => {
  const state = createCampaign({ seed: 682 });
  setCadreUnit(state, 'player-heavy-1', 'rome_fourth_line');
  moveDeploymentUnit(state, 'player', 'player-light-1', { row: 13, col: 0 });
  const initiative = rollInitiative(state);
  assert.equal(initiative.winner, 'player');
  const expected = state.lastPlayerFormation.map((formation) => ({ ...formation }));
  moveAdjustedUnit(state, 'player', 'player-light-1', { row: 13, col: 1 });
  beginSecondBattle(state);
  const actual = state.units
    .filter((unit) => unit.side === 'player')
    .map((unit) => ({ unitId: unit.id, unitKey: unit.unitKey, row: unit.row, col: unit.col }));
  assert.deepEqual(actual, expected);
  assert.equal(state.units.find((unit) => unit.id === 'player-light-1').row, 13);
  assert.equal(state.units.find((unit) => unit.id === 'player-heavy-1').unitKey, 'rome_fourth_line');
});

test('Jedes aktuelle und zukünftige Sprite hat 16 Zeilen mit 16 erlaubten Zeichen', () => {
  for (const key of Object.keys(ROME_UNITS)) {
    assert.ok(SPRITES[key], key);
  }
  for (const [key, rows] of Object.entries(SPRITES)) {
    assert.equal(rows.length, 16, key);
    for (const row of rows) {
      assert.equal(row.length, 16, key);
      assert.match(row, /^[.PMWBA]+$/, key);
    }
  }
});
