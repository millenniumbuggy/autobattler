import test from 'node:test';
import assert from 'node:assert/strict';
import { planAiDeployment } from '../src/ai.js';
import { KADER_SIZE, MAX_UNITS_PER_SIDE, SIDES } from '../src/data.js';
import {
  benchUnit,
  createCampaign,
  deployUnit,
  getReserveUnits,
  getUnitAt,
  prepareNextBattle,
  rollInitiative,
  setCadreUnit
} from '../src/engine.js';
import { FACTION_ORDER } from '../src/factions.js';
import {
  STORAGE_KEY,
  createProgress,
  loadSavedGame,
  saveSavedGame
} from '../src/storage.js';

function createStorage() {
  const values = new Map();
  return {
    values,
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    }
  };
}

function freePlayerCell(state) {
  for (let row = 13; row < 16; row += 1) {
    for (let col = 0; col < 10; col += 1) {
      if (!getUnitAt(state, row, col)) {
        return { row, col };
      }
    }
  }
  throw new Error('Kein freies Testfeld.');
}

test('Kadergröße und aktiver achte Platz bleiben getrennt', () => {
  const state = createCampaign({ seed: 3000 });
  assert.equal(KADER_SIZE, 12);
  assert.equal(MAX_UNITS_PER_SIDE, 8);
  assert.equal(state.roster.player.length, 12);
  assert.equal(state.roster.enemy.length, 12);
  assert.equal(state.units.length, 16);
  assert.equal(getReserveUnits(state, SIDES.PLAYER).length, 4);
  assert.equal(getReserveUnits(state, SIDES.ENEMY).length, 4);
});

test('Reserve aufstellen, mit Feldeinheit tauschen, herunternehmen, neunte Einheit und Wurf mit sieben ablehnen', () => {
  const state = createCampaign({ seed: 3001 });
  const firstActive = state.units.find((unit) => unit.side === SIDES.PLAYER);
  const firstReserve = getReserveUnits(state, SIDES.PLAYER)[0];
  benchUnit(state, SIDES.PLAYER, firstActive.id);
  assert.equal(state.units.filter((unit) => unit.side === SIDES.PLAYER).length, 7);
  assert.equal(getReserveUnits(state, SIDES.PLAYER).length, 5);
  const target = freePlayerCell(state);
  const deployed = deployUnit(state, SIDES.PLAYER, firstReserve.id, target);
  assert.equal(deployed.unit.id, firstReserve.id);
  assert.deepEqual({ row: deployed.unit.row, col: deployed.unit.col }, target);
  assert.equal(state.units.filter((unit) => unit.side === SIDES.PLAYER).length, 8);

  const secondReserve = getReserveUnits(state, SIDES.PLAYER).find((unit) => unit.id !== firstActive.id);
  const swapped = deployUnit(state, SIDES.PLAYER, secondReserve.id, target);
  assert.equal(swapped.unit.id, secondReserve.id);
  assert.equal(swapped.benchedUnit.id, firstReserve.id);
  assert.equal(getUnitAt(state, target.row, target.col).id, secondReserve.id);
  assert.equal(getReserveUnits(state, SIDES.PLAYER).some((unit) => unit.id === firstReserve.id), true);
  assert.equal(state.units.filter((unit) => unit.side === SIDES.PLAYER).length, 8);

  const thirdReserve = getReserveUnits(state, SIDES.PLAYER)[0];
  assert.throws(
    () => deployUnit(state, SIDES.PLAYER, thirdReserve.id, freePlayerCell(state)),
    (error) => error.message === 'Es stehen schon acht Einheiten auf dem Feld.'
  );
  benchUnit(state, SIDES.PLAYER, secondReserve.id);
  assert.throws(() => rollInitiative(state), (error) => error.message === 'Stelle zuerst acht Einheiten auf.');
});

test('Eine aussetzende Einheit behält EP und Stufe und kommt mit vollen LP zurück', () => {
  const state = createCampaign({ seed: 3002 });
  const reserve = getReserveUnits(state, SIDES.PLAYER)[0];
  Object.assign(reserve, { xp: 50, level: 3, kills: 2 });
  const occupied = state.units.find((unit) => unit.side === SIDES.PLAYER);
  deployUnit(state, SIDES.PLAYER, reserve.id, { row: occupied.row, col: occupied.col });
  let active = state.units.find((unit) => unit.id === reserve.id);
  assert.equal(active.hp, active.maxHp);
  assert.equal(active.level, 3);
  benchUnit(state, SIDES.PLAYER, reserve.id);
  const replacement = getReserveUnits(state, SIDES.PLAYER).find((unit) => unit.id === occupied.id);
  deployUnit(state, SIDES.PLAYER, replacement.id, freePlayerCell(state));
  state.phase = 'gameover';
  prepareNextBattle(state);
  const resting = state.roster.player.find((unit) => unit.id === reserve.id);
  assert.deepEqual([resting.xp, resting.level, resting.kills], [50, 3, 2]);
  assert.equal(state.units.some((unit) => unit.id === reserve.id), false);
  const target = state.units.find((unit) => unit.side === SIDES.PLAYER);
  deployUnit(state, SIDES.PLAYER, reserve.id, { row: target.row, col: target.col });
  active = state.units.find((unit) => unit.id === reserve.id);
  assert.equal(active.hp, active.maxHp);
  assert.deepEqual([active.xp, active.level, active.kills], [50, 3, 2]);
});

test('Zwei Veteranen derselben Klasse belegen die ersten beiden Kaderplätze dieser Klasse', () => {
  const state = createCampaign({
    seed: 3003,
    veterans: [
      { unitKey: 'rome_fourth_line', name: 'Titus Pullo', xp: 50, kills: 0, series: 1 },
      { unitKey: 'rome_legionary', name: 'Lucius Vorenus', xp: 20, kills: 0, series: 1 }
    ]
  });
  const heavy = state.roster.player.filter((unit) => unit.type === 'heavy');
  assert.deepEqual(heavy.slice(0, 2).map((unit) => unit.id), ['player-heavy-1', 'player-heavy-2']);
  assert.deepEqual(heavy.slice(0, 2).map((unit) => unit.unitKey), ['rome_fourth_line', 'rome_legionary']);
  assert.deepEqual(heavy.slice(0, 2).map((unit) => unit.veteran.name), ['Titus Pullo', 'Lucius Vorenus']);
});

test('Speichern und Laden mitten in der Aufstellung erhält Reserve, Feld und Kader', () => {
  const storage = createStorage();
  const state = createCampaign({ seed: 3004 });
  const active = state.units.find((unit) => unit.side === SIDES.PLAYER);
  const reserve = getReserveUnits(state, SIDES.PLAYER)[0];
  benchUnit(state, SIDES.PLAYER, active.id);
  deployUnit(state, SIDES.PLAYER, reserve.id, freePlayerCell(state));
  setCadreUnit(state, 'player-light-3', 'rome_javelin');
  const expectedReserve = getReserveUnits(state, SIDES.PLAYER).map((unit) => unit.id);
  const expectedField = state.units.map((unit) => unit.id);
  const progress = createProgress(FACTION_ORDER);
  assert.equal(saveSavedGame({ progress, campaign: state }, storage).ok, true);
  const loaded = loadSavedGame(storage);
  assert.equal(loaded.warning, null);
  assert.deepEqual(loaded.data.campaign, state);
  assert.deepEqual(getReserveUnits(loaded.data.campaign, SIDES.PLAYER).map((unit) => unit.id), expectedReserve);
  assert.deepEqual(loaded.data.campaign.units.map((unit) => unit.id), expectedField);
  assert.deepEqual(loaded.data.progress.romanCadre, state.roster.player.map((unit) => unit.unitKey));
  const next = createCampaign({ seed: 3005, romanCadre: loaded.data.progress.romanCadre });
  assert.deepEqual(next.roster.player.map((unit) => unit.unitKey), state.roster.player.map((unit) => unit.unitKey));
});

test('Bei Rom zuerst verrät der Speicherstand nicht die gewählten acht Gegner', () => {
  const storage = createStorage();
  const state = createCampaign({ seed: 3006 });
  state.deploysFirst = SIDES.PLAYER;
  state.enemyRevealed = false;
  const activeIds = state.units.filter((unit) => unit.side === SIDES.ENEMY).map((unit) => unit.id);
  saveSavedGame({ progress: createProgress(FACTION_ORDER), campaign: state }, storage);
  const raw = JSON.parse(storage.values.get(STORAGE_KEY));
  const hidden = raw.campaign.units.filter((unit) => unit.side === SIDES.ENEMY);
  assert.equal(hidden.length, 8);
  assert.equal(hidden.every((unit) => /^hidden-enemy-\d+$/.test(unit.id) && !activeIds.includes(unit.id)), true);
  assert.equal(hidden.every((unit) => unit.unitKey === null && unit.type === null && unit.row === null && unit.col === null), true);
  assert.deepEqual(raw.campaign.formationHistory.enemy, []);
  assert.deepEqual(raw.campaign.log, []);
  assert.equal(raw.campaign.roster.enemy.length, 12);
  const loaded = loadSavedGame(storage);
  assert.equal(loaded.warning, null);
  assert.equal(loaded.data.campaign.units.filter((unit) => unit.side === SIDES.ENEMY).length, 8);
  assert.equal(loaded.data.campaign.enemyRevealed, false);
});

test('Die Computer-Suche wählt acht Kader-IDs und verändert niemals Kader oder Erfahrungswerte', () => {
  const state = createCampaign({ seed: 3007, enemyFaction: 'gauls' });
  const rosterBefore = state.roster.enemy.map((unit) => ({ ...unit }));
  const result = planAiDeployment(state, { randomTries: 3, improveTries: 4, diceTrials: 1 });
  const active = state.units.filter((unit) => unit.side === SIDES.ENEMY);
  assert.deepEqual(state.roster.enemy, rosterBefore);
  assert.equal(active.length, 8);
  assert.equal(new Set(active.map((unit) => unit.id)).size, 8);
  assert.equal(active.every((unit) => state.roster.enemy.some((rosterUnit) => rosterUnit.id === unit.id)), true);
  assert.equal('swap' in result, false);
  assert.equal(result.assignments.length, 8);
});

test('Auch sieben Feldeinheiten bleiben beim Laden erhalten, der Wurf bleibt gesperrt', () => {
  const storage = createStorage();
  const state = createCampaign({ seed: 3008 });
  const active = state.units.find((unit) => unit.side === SIDES.PLAYER);
  benchUnit(state, SIDES.PLAYER, active.id);
  saveSavedGame({ progress: createProgress(FACTION_ORDER), campaign: state }, storage);
  const loaded = loadSavedGame(storage);
  assert.equal(loaded.warning, null);
  assert.equal(loaded.data.campaign.units.filter((unit) => unit.side === SIDES.PLAYER).length, 7);
  assert.equal(getReserveUnits(loaded.data.campaign, SIDES.PLAYER).length, 5);
  assert.throws(() => rollInitiative(loaded.data.campaign), (error) => error.message === 'Stelle zuerst acht Einheiten auf.');
});
