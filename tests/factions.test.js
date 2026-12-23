import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BOARD_COLS, UNIT_TYPES } from '../src/data.js';
import { FACTION_ORDER, getFaction } from '../src/factions.js';
import { UNITS, getUnitDef } from '../src/units.js';
import { createCampaign, prepareNextBattle } from '../src/engine.js';

const GAUL_ABILITIES = {
  gaul_javelin: { id: 'skirmish' },
  gaul_warrior: { id: 'cover' },
  gaul_nervian: { id: 'frenzy', bonus: 2 },
  gaul_archer: null,
  gaul_noble_rider: { id: 'charge', bonus: 1 }
};

test('Jede Fraktion hat eine gültige Armee mit acht eindeutigen Plätzen und eingehaltenen Limits', () => {
  for (const key of FACTION_ORDER) {
    const faction = getFaction(key);
    assert.equal(faction.army.length, 8);
    const positions = new Set();
    const counts = {};
    for (const slot of faction.army) {
      const definition = UNITS[slot.unit];
      assert.ok(definition, `Unbekannte Einheit ${slot.unit}`);
      assert.equal(definition.faction, key);
      assert.ok(slot.row >= 0 && slot.row <= 2);
      assert.ok(slot.col >= 0 && slot.col < BOARD_COLS);
      const position = `${slot.row}:${slot.col}`;
      assert.equal(positions.has(position), false);
      positions.add(position);
      counts[slot.unit] = (counts[slot.unit] ?? 0) + 1;
      assert.ok(counts[slot.unit] <= faction.limits[slot.unit]);
    }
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

test('createCampaign baut das gegnerische Roster aus der Fraktionsarmee', () => {
  const state = createCampaign({ seed: 7, enemyFaction: 'gauls' });
  const army = getFaction('gauls').army;
  assert.equal(state.enemyFaction, 'gauls');
  assert.deepEqual(state.roster.enemy.map((unit) => unit.unitKey), army.map((slot) => slot.unit));
  assert.deepEqual(state.units.filter((unit) => unit.side === 'enemy').map((unit) => unit.unitKey), army.map((slot) => slot.unit));
  for (const unit of state.roster.enemy) {
    const slot = army[unit.armyIndex];
    const active = state.units.find((candidate) => candidate.id === unit.id);
    assert.equal(active.row, slot.row);
    assert.equal(active.col, slot.col);
    assert.equal(active.type, UNITS[slot.unit].type);
    assert.deepEqual(active.ability, UNITS[slot.unit].ability);
    if (active.ability) {
      assert.notEqual(active.ability, UNITS[slot.unit].ability);
    }
  }
});

test('Eine unbekannte Fraktion wirft eine deutsche Fehlermeldung', () => {
  assert.throws(() => createCampaign({ enemyFaction: 'unbekannt' }), /Unbekannte Fraktion/);
});

test('EP, Stufen und Kills beider Seiten bleiben über zwei Partien erhalten und eine neue Serie startet neu', () => {
  const state = createCampaign({ seed: 8, enemyFaction: 'gauls' });
  state.roster.player[0].xp = 20;
  state.roster.player[0].level = 2;
  state.roster.player[0].kills = 1;
  state.roster.enemy[0].xp = 50;
  state.roster.enemy[0].level = 3;
  state.roster.enemy[0].kills = 2;
  state.phase = 'gameover';
  prepareNextBattle(state);
  for (const side of ['player', 'enemy']) {
    for (const rosterUnit of state.roster[side]) {
      const active = state.units.find((unit) => unit.id === rosterUnit.id);
      assert.equal(active.xp, rosterUnit.xp);
      assert.equal(active.level, rosterUnit.level);
      assert.equal(active.kills, rosterUnit.kills);
      assert.equal(active.hp, active.maxHp);
    }
  }
  assert.equal(state.units.find((unit) => unit.id === state.roster.player[0].id).xp, 20);
  assert.equal(state.units.find((unit) => unit.id === state.roster.player[0].id).level, 2);
  assert.equal(state.units.find((unit) => unit.id === state.roster.enemy[0].id).xp, 50);
  assert.equal(state.units.find((unit) => unit.id === state.roster.enemy[0].id).level, 3);
  const fresh = createCampaign({ seed: 9, enemyFaction: 'gauls' });
  for (const side of ['player', 'enemy']) {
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
