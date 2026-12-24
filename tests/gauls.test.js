import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_COLS, BOARD_ROWS, MAX_BATTLES, MAX_COMBAT_ROUNDS } from '../src/data.js';
import { getFaction } from '../src/factions.js';
import { planAiAdjustment } from '../src/ai.js';
import {
  createCampaign,
  prepareNextBattle,
  resolveCombatRound,
  rollInitiative,
  startBattle
} from '../src/engine.js';
import { SPRITES } from '../src/renderer.js';
import { UNITS } from '../src/units.js';

const GAUL_UNITS = {
  gaul_javelin: ['Gallische Speerwerfer', 'Speerwerfer', 'light', 6, 2, 2, 1, { id: 'skirmish' }, 3],
  gaul_warrior: ['Stammeskrieger', 'Krieger', 'heavy', 10, 3, 1, 1, { id: 'cover' }, 3],
  gaul_nervian: ['Nervische Krieger', 'Nervier', 'heavy', 11, 3, 1, 1, { id: 'frenzy', bonus: 2 }, 3],
  gaul_archer: ['Gallische Bogenschützen', 'Bogenschütze', 'archer', 5, 2, 3, 1, null, 3],
  gaul_noble_rider: ['Adelsreiter', 'Adelsreiter', 'cavalry', 8, 3, 1, 2, { id: 'charge', bonus: 1 }, 3]
};

function installThreeNervians(state) {
  for (const unitId of ['enemy-heavy-1', 'enemy-heavy-2', 'enemy-light-1']) {
    const rosterUnit = state.roster.enemy.find((unit) => unit.id === unitId);
    const active = state.units.find((unit) => unit.id === unitId);
    rosterUnit.unitKey = 'gaul_nervian';
    rosterUnit.type = 'heavy';
    active.unitKey = 'gaul_nervian';
    active.type = 'heavy';
    active.maxHp = UNITS.gaul_nervian.hp + (active.level - 1) * 2;
    active.hp = active.maxHp;
    active.ability = { ...UNITS.gaul_nervian.ability };
  }
}

test('Gallische Einheiten, Höchstzahlen, Metadaten und Startaufstellung entsprechen dem Auftrag', () => {
  for (const [key, expected] of Object.entries(GAUL_UNITS)) {
    const definition = UNITS[key];
    assert.ok(definition, key);
    assert.equal(definition.faction, 'gauls');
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
  const faction = getFaction('gauls');
  assert.equal(faction.name, 'Gallier');
  assert.equal(faction.adjective, 'gallische');
  assert.equal(faction.land, 'Gallien');
  assert.equal(faction.commander, 'Vercingetorix');
  assert.equal(faction.years, '52 v. Chr.');
  assert.equal(faction.theatre, 'Alesia');
  assert.equal(faction.difficulty, 1);
  assert.equal(faction.palette.P, '#4f7d4a');
  assert.equal(faction.intro, 'Vercingetorix hat die Stämme Galliens vereint. Zum ersten Mal steht dir ein ganzes Land gegenüber.');
  assert.equal(faction.hint, 'Achte auf die Adelsreiter neben der Mitte. Schwere Infanterie hält sie auf.');
  assert.deepEqual(faction.limits, Object.fromEntries(Object.entries(GAUL_UNITS).map(([key, values]) => [key, values[8]])));
  assert.deepEqual(faction.army.map((slot) => [slot.unit, slot.row, slot.col]), [
    ['gaul_archer', 0, 5],
    ['gaul_archer', 0, 6],
    ['gaul_noble_rider', 1, 4],
    ['gaul_noble_rider', 1, 7],
    ['gaul_warrior', 1, 5],
    ['gaul_warrior', 1, 6],
    ['gaul_javelin', 2, 3],
    ['gaul_javelin', 2, 8]
  ]);
  assert.equal(faction.army.some((slot) => slot.unit === 'gaul_nervian'), false);
});

test('Eine simulierte Serie läuft auch mit drei Nerviern fehlerfrei durch', () => {
  const state = createCampaign({ seed: 707, enemyFaction: 'gauls' });
  installThreeNervians(state);
  for (let battle = 1; battle <= MAX_BATTLES; battle += 1) {
    assert.equal(state.units.filter((unit) => unit.side === 'enemy' && unit.unitKey === 'gaul_nervian').length, 3);
    const initiative = rollInitiative(state);
    if (initiative.winner !== 'draw') {
      planAiAdjustment(state, initiative.winner);
    }
    startBattle(state);
    let rounds = 0;
    while (state.phase === 'resolving' && rounds < MAX_COMBAT_ROUNDS) {
      resolveCombatRound(state);
      rounds += 1;
      const living = state.units.filter((unit) => unit.hp > 0);
      const positions = living.map((unit) => `${unit.row}:${unit.col}`);
      assert.equal(new Set(positions).size, positions.length);
      assert.equal(living.every((unit) => unit.row >= 0 && unit.row < BOARD_ROWS && unit.col >= 0 && unit.col < BOARD_COLS), true);
    }
    assert.equal(state.phase, 'gameover');
    if (battle < MAX_BATTLES) {
      prepareNextBattle(state);
    }
  }
  assert.equal(state.campaignOver, true);
  assert.equal(state.roster.enemy.filter((unit) => unit.unitKey === 'gaul_nervian').length, 3);
});
