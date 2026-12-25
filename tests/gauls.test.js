import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_COLS, BOARD_ROWS, MAX_BATTLES, MAX_COMBAT_ROUNDS } from '../src/data.js';
import { getFaction } from '../src/factions.js';
import { planAiAdjustment } from '../src/ai.js';
import {
  createCampaign,
  deployUnit,
  getReserveUnits,
  prepareNextBattle,
  resolveCombatRound,
  rollInitiative,
  startBattle
} from '../src/engine.js';
import { SPRITES } from '../src/renderer.js';
import { UNITS } from '../src/units.js';
import { confirmOrders } from '../src/cards.js';

const GAUL_UNITS = {
  gaul_javelin: ['Gallische Speerwerfer', 'Speerwerfer', 'light', 6, 2, 2, 1, { id: 'skirmish' }, 3],
  gaul_warrior: ['Stammeskrieger', 'Krieger', 'heavy', 10, 3, 1, 1, { id: 'cover' }, 3],
  gaul_nervian: ['Nervische Krieger', 'Nervier', 'heavy', 11, 3, 1, 1, { id: 'frenzy', bonus: 2 }, 3],
  gaul_archer: ['Gallische Bogenschützen', 'Bogenschütze', 'archer', 5, 2, 3, 1, null, 3],
  gaul_noble_rider: ['Adelsreiter', 'Adelsreiter', 'cavalry', 8, 3, 1, 2, { id: 'charge', bonus: 1 }, 3]
};

function deployNervianReserves(state) {
  const reserves = getReserveUnits(state, 'enemy').filter((unit) => unit.unitKey === 'gaul_nervian');
  const targets = state.units.filter((unit) => unit.side === 'enemy').slice(0, reserves.length);
  for (const [index, rosterUnit] of reserves.entries()) {
    const target = targets[index];
    deployUnit(state, 'enemy', rosterUnit.id, { row: target.row, col: target.col });
  }
}

test('Gallische Einheiten, Kader und Metadaten entsprechen dem Auftrag', () => {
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
  assert.equal(faction.difficulty, 2);
  assert.equal(faction.palette.P, '#4f7d4a');
  assert.equal(faction.intro, 'Vercingetorix hat die Stämme Galliens vereint. Zum ersten Mal steht dir ein ganzes Land gegenüber.');
  assert.equal(faction.hint, 'Die Adelsreiter überrennen Fußtruppen. Die Vierte Linie hält sie mit ihrem Speerwall auf.');
  assert.deepEqual(faction.cadre, ['gaul_javelin', 'gaul_javelin', 'gaul_warrior', 'gaul_warrior', 'gaul_warrior', 'gaul_nervian', 'gaul_nervian', 'gaul_archer', 'gaul_archer', 'gaul_noble_rider', 'gaul_noble_rider', 'gaul_noble_rider']);
});

test('Eine simulierte Serie läuft mit zwei Nerviern aus der Reserve fehlerfrei durch', () => {
  const state = createCampaign({ seed: 707, enemyFaction: 'gauls' });
  deployNervianReserves(state);
  for (let battle = 1; battle <= MAX_BATTLES; battle += 1) {
    assert.equal(state.units.filter((unit) => unit.side === 'enemy' && unit.unitKey === 'gaul_nervian').length, 2);
    const initiative = rollInitiative(state);
    if (initiative.winner !== 'draw') {
      planAiAdjustment(state, initiative.winner);
    }
    startBattle(state);
    confirmOrders(state);
    let rounds = 0;
    while (state.phase !== 'gameover' && rounds < MAX_COMBAT_ROUNDS) {
      if (state.phase === 'orders') {
        confirmOrders(state);
      }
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
  assert.equal(state.roster.enemy.filter((unit) => unit.unitKey === 'gaul_nervian').length, 2);
});
