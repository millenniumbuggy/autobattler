import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BOARD_COLS,
  BOARD_ROWS,
  KADER_SIZE,
  MAX_UNITS_PER_SIDE,
  ROMAN_CLASS_MAX,
  ROMAN_CLASS_MIN,
  SIDES,
  UNIT_TYPES,
  getRomanClassCounts
} from '../src/data.js';
import { FACTION_ORDER, getFaction } from '../src/factions.js';
import { createOrderCandidate } from '../src/orders-of-battle.js';
import { UNITS, getUnitDef } from '../src/units.js';
import { createCampaign, getInitialActiveRoster, getReserveUnits, prepareNextBattle } from '../src/engine.js';

const GAUL_ABILITIES = {
  gaul_javelin: { id: 'skirmish' },
  gaul_warrior: { id: 'cover' },
  gaul_nervian: { id: 'frenzy', bonus: 2 },
  gaul_archer: null,
  gaul_noble_rider: { id: 'charge', bonus: 1 }
};

test('Jeder Kader hat zwölf gültige Einheiten und acht eindeutige Startfelder in der Schlachtlinie', () => {
  for (const key of ['rome', ...FACTION_ORDER]) {
    const faction = getFaction(key);
    assert.equal(faction.cadre.length, KADER_SIZE, key);
    for (const unitKey of faction.cadre) {
      assert.ok(UNITS[unitKey], `${key}: ${unitKey}`);
      assert.equal(UNITS[unitKey].faction, key);
    }
    if (key === 'rome') {
      const counts = getRomanClassCounts(faction.cadre.map((unitKey) => UNITS[unitKey]));
      assert.equal(Object.values(counts).every((count) => count >= ROMAN_CLASS_MIN && count <= ROMAN_CLASS_MAX), true);
    }
    const state = createCampaign({ seed: 7, enemyFaction: key === 'rome' ? 'gauls' : key });
    const side = key === 'rome' ? SIDES.PLAYER : SIDES.ENEMY;
    const roster = state.roster[side];
    assert.deepEqual(roster.map((unit) => unit.unitKey), [...faction.cadre]);
    const active = state.units.filter((unit) => unit.side === side);
    const expected = getInitialActiveRoster(roster);
    const line = createOrderCandidate('line', expected, { side });
    const positions = new Map(line.assignments.map((assignment) => [assignment.unitId, assignment]));
    assert.equal(active.length, MAX_UNITS_PER_SIDE, key);
    assert.deepEqual(active.map((unit) => unit.id), expected.map((unit) => unit.id), key);
    assert.equal(new Set(active.map((unit) => `${unit.row}:${unit.col}`)).size, MAX_UNITS_PER_SIDE, key);
    for (const unit of active) {
      const position = positions.get(unit.id);
      assert.deepEqual({ row: unit.row, col: unit.col }, { row: position.row, col: position.col }, `${key}/${unit.id}`);
      assert.ok(unit.row >= 0 && unit.row < BOARD_ROWS && unit.col >= 0 && unit.col < BOARD_COLS);
      if (side === SIDES.ENEMY) {
        assert.ok(unit.row <= 2);
      } else {
        assert.ok(unit.row >= BOARD_ROWS - 3);
      }
    }
    assert.equal(getReserveUnits(state, side).length, KADER_SIZE - MAX_UNITS_PER_SIDE);
  }
  const shortNamesByFaction = new Map();
  for (const definition of Object.values(UNITS)) {
    assert.ok(definition.shortName.length <= 12);
    if (!shortNamesByFaction.has(definition.faction)) {
      shortNamesByFaction.set(definition.faction, new Set());
    }
    const shortNames = shortNamesByFaction.get(definition.faction);
    assert.equal(shortNames.has(definition.shortName), false, `${definition.faction}: ${definition.shortName}`);
    shortNames.add(definition.shortName);
    if (definition.faction === 'gauls') {
      assert.deepEqual(definition.ability, GAUL_ABILITIES[definition.key]);
    }
  }
});

test('getUnitDef nutzt konkrete Einheiten und fällt ohne unitKey auf Klassenwerte zurück', () => {
  assert.equal(getUnitDef({ unitKey: 'rome_javelin' }), UNITS.rome_javelin);
  assert.equal(getUnitDef({ type: 'light' }), UNIT_TYPES.light);
});

test('createCampaign baut Kader und aktive Einheiten mit eigenen Fähigkeitskopien', () => {
  const state = createCampaign({ seed: 7, enemyFaction: 'gauls' });
  assert.equal(state.enemyFaction, 'gauls');
  assert.deepEqual(state.roster.enemy.map((unit) => unit.unitKey), [...getFaction('gauls').cadre]);
  const active = state.units.filter((unit) => unit.side === SIDES.ENEMY);
  assert.deepEqual(active.map((unit) => unit.id), getInitialActiveRoster(state.roster.enemy).map((unit) => unit.id));
  for (const unit of active) {
    assert.equal(unit.type, UNITS[unit.unitKey].type);
    assert.deepEqual(unit.ability, UNITS[unit.unitKey].ability);
    if (unit.ability) {
      assert.notEqual(unit.ability, UNITS[unit.unitKey].ability);
    }
  }
  assert.equal(getReserveUnits(state, SIDES.ENEMY).length, 4);
});

test('Eine unbekannte Fraktion wirft eine deutsche Fehlermeldung', () => {
  assert.throws(() => createCampaign({ enemyFaction: 'unbekannt' }), /Unbekannte Fraktion/);
});

test('EP, Stufen und Kills bleiben für Feld und Reserve erhalten und eine neue Serie startet neu', () => {
  const state = createCampaign({ seed: 8, enemyFaction: 'gauls' });
  state.roster.player[0].xp = 20;
  state.roster.player[0].level = 2;
  state.roster.player[0].kills = 1;
  state.roster.enemy[0].xp = 50;
  state.roster.enemy[0].level = 3;
  state.roster.enemy[0].kills = 2;
  const reserve = getReserveUnits(state, SIDES.PLAYER)[0];
  Object.assign(reserve, { xp: 30, level: 2, kills: 4 });
  state.phase = 'gameover';
  prepareNextBattle(state);
  for (const side of [SIDES.PLAYER, SIDES.ENEMY]) {
    for (const active of state.units.filter((unit) => unit.side === side)) {
      const rosterUnit = state.roster[side].find((unit) => unit.id === active.id);
      assert.equal(active.xp, rosterUnit.xp);
      assert.equal(active.level, rosterUnit.level);
      assert.equal(active.kills, rosterUnit.kills);
      assert.equal(active.hp, active.maxHp);
    }
    assert.equal(getReserveUnits(state, side).length, 4);
  }
  assert.equal(state.units.find((unit) => unit.id === state.roster.player[0].id).xp, 20);
  assert.equal(state.units.find((unit) => unit.id === state.roster.player[0].id).level, 2);
  assert.equal(state.units.find((unit) => unit.id === state.roster.enemy[0].id).xp, 50);
  assert.equal(state.units.find((unit) => unit.id === state.roster.enemy[0].id).level, 3);
  assert.deepEqual(
    (({ xp, level, kills }) => ({ xp, level, kills }))(state.roster.player.find((unit) => unit.id === reserve.id)),
    { xp: 30, level: 2, kills: 4 }
  );
  assert.equal(state.units.some((unit) => unit.id === reserve.id), false);
  const fresh = createCampaign({ seed: 9, enemyFaction: 'gauls' });
  for (const side of [SIDES.PLAYER, SIDES.ENEMY]) {
    assert.equal(fresh.roster[side].length, KADER_SIZE);
    assert.equal(fresh.roster[side].every((unit) => unit.xp === 0 && unit.level === 1 && unit.kills === 0), true);
  }
});

test('Engine, App, KI und HTML enthalten keine fest eingebauten Gallier-Namen', () => {
  for (const path of ['../src/engine.js', '../src/app.js', '../src/ai.js', '../index.html']) {
    const content = readFileSync(new URL(path, import.meta.url), 'utf8');
    assert.equal(content.includes('Gallier'), false, path);
    assert.equal(content.includes('gallisch'), false, path);
    assert.equal(content.includes('Gallien'), false, path);
  }
});
