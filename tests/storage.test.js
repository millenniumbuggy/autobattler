import test from 'node:test';
import assert from 'node:assert/strict';
import { FACTION_ORDER } from '../src/factions.js';
import { createCampaign, rollInitiative } from '../src/engine.js';
import {
  STORAGE_KEY,
  createProgress,
  isGameCompleted,
  loadSavedGame,
  recordSeriesResult,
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

test('Eine gewonnene Serie besiegt die Fraktion, eine verlorene nicht', () => {
  const won = recordSeriesResult(createProgress(FACTION_ORDER), 'gauls', 'player', { player: 7, enemy: 3 });
  assert.equal(won.factions.gauls.defeated, true);
  assert.deepEqual(won.factions.gauls.defeatedScore, { player: 7, enemy: 3 });
  const lost = recordSeriesResult(createProgress(FACTION_ORDER), 'gauls', 'enemy', { player: 4, enemy: 6 });
  assert.equal(lost.factions.gauls.defeated, false);
  assert.equal(lost.factions.gauls.losses, 1);
});

test('Eine besiegte Fraktion bleibt nach einer verlorenen Revanche besiegt', () => {
  let progress = createProgress(FACTION_ORDER);
  progress = recordSeriesResult(progress, 'gauls', 'player', { player: 7, enemy: 3 });
  progress = recordSeriesResult(progress, 'gauls', 'enemy', { player: 4, enemy: 6 });
  assert.equal(progress.factions.gauls.defeated, true);
  assert.deepEqual(progress.factions.gauls.defeatedScore, { player: 7, enemy: 3 });
  assert.deepEqual(progress.factions.gauls.lastScore, { player: 4, enemy: 6 });
  assert.equal(progress.factions.gauls.played, 2);
});

test('Das Spiel ist genau dann geschafft, wenn alle Fraktionen besiegt sind', () => {
  const order = ['gauls', 'germans'];
  let progress = createProgress(order);
  assert.equal(isGameCompleted(progress, order), false);
  progress = recordSeriesResult(progress, 'gauls', 'player', { player: 6, enemy: 4 });
  assert.equal(isGameCompleted(progress, order), false);
  progress = recordSeriesResult(progress, 'germans', 'player', { player: 5, enemy: 5 });
  assert.equal(isGameCompleted(progress, order), true);
  progress = recordSeriesResult(progress, 'gauls', 'enemy', { player: 2, enemy: 8 });
  assert.equal(isGameCompleted(progress, order), true);
});

test('Speichern und Laden erhält den laufenden Zustand, KI-Gedächtnis und den nächsten Würfelwurf', () => {
  const storage = createStorage();
  const state = createCampaign({ seed: 682, enemyFaction: 'gauls' });
  state.seriesResultRecorded = false;
  state.aiRngState = 12345;
  for (const side of ['player', 'enemy']) {
    state.formationHistory[side].push(state.units
      .filter((unit) => unit.side === side)
      .map((unit) => ({ unitId: unit.id, row: unit.row, col: unit.col })));
  }
  const progress = createProgress(FACTION_ORDER);
  const saved = saveSavedGame({ progress, campaign: state }, storage);
  assert.equal(saved.ok, true);
  assert.equal(storage.values.has(STORAGE_KEY), true);
  const loaded = loadSavedGame(storage);
  assert.equal(loaded.warning, null);
  assert.deepEqual(loaded.data.campaign, state);
  assert.deepEqual(loaded.data.progress, progress);
  const expected = rollInitiative(state);
  const actual = rollInitiative(loaded.data.campaign);
  assert.deepEqual(actual, expected);
  assert.equal(loaded.data.campaign.rngState, state.rngState);
});

test('Beschädigte oder nicht verfügbare Speicherdaten führen nicht zum Absturz', () => {
  const storage = createStorage();
  storage.setItem(STORAGE_KEY, '{kaputt');
  const corrupt = loadSavedGame(storage);
  assert.equal(corrupt.data, null);
  assert.match(corrupt.warning, /beschädigt/);
  storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, progress: {}, campaign: { phase: 'resolving' } }));
  assert.equal(loadSavedGame(storage).data, null);
  const unknownFaction = createCampaign({ seed: 1 });
  unknownFaction.enemyFaction = 'unbekannt';
  storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, progress: {}, campaign: unknownFaction }));
  assert.equal(loadSavedGame(storage).data, null);
  const invalidHistory = createCampaign({ seed: 2 });
  invalidHistory.formationHistory.player = [[]];
  storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, progress: {}, campaign: invalidHistory }));
  assert.equal(loadSavedGame(storage).data, null);
  const unavailable = loadSavedGame({
    getItem() {
      throw new Error('verweigert');
    }
  });
  assert.equal(unavailable.data, null);
  assert.match(unavailable.warning, /nicht verfügbar/);
});

test('Mitten im Kampf wird nicht gespeichert', () => {
  const storage = createStorage();
  const state = createCampaign({ seed: 1 });
  state.phase = 'resolving';
  const result = saveSavedGame({ progress: createProgress(FACTION_ORDER), campaign: state }, storage);
  assert.equal(result.ok, true);
  assert.equal(result.skipped, true);
  assert.equal(storage.values.size, 0);
});
