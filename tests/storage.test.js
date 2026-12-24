import test from 'node:test';
import assert from 'node:assert/strict';
import { RULES_VERSION } from '../src/data.js';
import { FACTION_ORDER } from '../src/factions.js';
import { createCampaign, rollInitiative, setCadreUnit } from '../src/engine.js';
import { UNITS } from '../src/units.js';
import { createPendingVeteranChoice } from '../src/veterans.js';
import {
  STORAGE_KEY,
  createProgress,
  isGameCompleted,
  loadSavedGame,
  normalizeProgress,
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
  assert.deepEqual(won.factions.gauls.defeatedScore, { player: 7, enemy: 3, difficulty: 'normal' });
  const lost = recordSeriesResult(createProgress(FACTION_ORDER), 'gauls', 'enemy', { player: 4, enemy: 6 });
  assert.equal(lost.factions.gauls.defeated, false);
  assert.equal(lost.factions.gauls.losses, 1);
});

test('Eine besiegte Fraktion bleibt nach einer verlorenen Revanche besiegt', () => {
  let progress = createProgress(FACTION_ORDER);
  progress = recordSeriesResult(progress, 'gauls', 'player', { player: 7, enemy: 3 });
  progress = recordSeriesResult(progress, 'gauls', 'enemy', { player: 4, enemy: 6 });
  assert.equal(progress.factions.gauls.defeated, true);
  assert.deepEqual(progress.factions.gauls.defeatedScore, { player: 7, enemy: 3, difficulty: 'normal' });
  assert.deepEqual(progress.factions.gauls.lastScore, { player: 4, enemy: 6, difficulty: 'normal' });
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

test('Der höchste besiegte Grad bleibt nach späteren Siegen auf niedrigeren Graden erhalten', () => {
  const order = ['gauls'];
  let progress = createProgress(order);
  progress = recordSeriesResult(progress, 'gauls', 'player', { player: 6, enemy: 4 }, 'easy');
  assert.equal(progress.factions.gauls.bestDefeatedDifficulty, 'easy');
  progress = recordSeriesResult(progress, 'gauls', 'player', { player: 7, enemy: 3 }, 'hard');
  assert.equal(progress.factions.gauls.bestDefeatedDifficulty, 'hard');
  assert.equal(progress.factions.gauls.defeatedScore.difficulty, 'hard');
  progress = recordSeriesResult(progress, 'gauls', 'player', { player: 5, enemy: 5 }, 'normal');
  assert.equal(progress.factions.gauls.bestDefeatedDifficulty, 'hard');
  assert.equal(progress.factions.gauls.defeatedScore.difficulty, 'hard');
  assert.equal(progress.factions.gauls.lastScore.difficulty, 'normal');
  const normalized = normalizeProgress(JSON.parse(JSON.stringify(progress)), order);
  assert.equal(normalized.factions.gauls.bestDefeatedDifficulty, 'hard');
  assert.equal(normalized.factions.gauls.lastScore.difficulty, 'normal');
});

test('Speichern und Laden erhält den laufenden Zustand, Grad, KI-Gedächtnis und den nächsten Würfelwurf', () => {
  const storage = createStorage();
  const state = createCampaign({ seed: 682, enemyFaction: 'gauls', difficulty: 'hard' });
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
  assert.equal(JSON.parse(storage.values.get(STORAGE_KEY)).campaign.rulesVersion, RULES_VERSION);
  const loaded = loadSavedGame(storage);
  assert.equal(loaded.warning, null);
  assert.deepEqual(loaded.data.campaign, state);
  assert.equal(loaded.data.campaign.difficulty, 'hard');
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
  storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, progress: {}, campaign: { phase: 'resolving', rulesVersion: RULES_VERSION } }));
  assert.equal(loadSavedGame(storage).data, null);
  storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, progress: {}, campaign: false }));
  const invalidCampaign = loadSavedGame(storage);
  assert.equal(invalidCampaign.data, null);
  assert.match(invalidCampaign.warning, /beschädigt/);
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

test('Ein Alt-Spielstand verwirft nur die Serie und erhält Fortschritt und Veteranenwahl', () => {
  const state = createCampaign({ seed: 683 });
  let progress = createProgress(FACTION_ORDER);
  progress = recordSeriesResult(progress, 'gauls', 'player', { player: 6, enemy: 4 });
  progress = recordSeriesResult(progress, 'germans', 'player', { player: 5, enemy: 3 });
  progress.veterans = [{ unitKey: 'rome_legionary', name: 'Titus Pullo', xp: 50, kills: 2, series: 1 }];
  progress.pendingVeteranChoice = createPendingVeteranChoice(progress, 'gauls', state.roster.player, FACTION_ORDER);
  for (const rulesVersion of [undefined, RULES_VERSION - 1]) {
    const storage = createStorage();
    saveSavedGame({ progress, campaign: state }, storage);
    const raw = JSON.parse(storage.values.get(STORAGE_KEY));
    if (rulesVersion === undefined) {
      delete raw.campaign.rulesVersion;
    } else {
      raw.campaign.rulesVersion = rulesVersion;
    }
    storage.setItem(STORAGE_KEY, JSON.stringify(raw));
    const loaded = loadSavedGame(storage);
    assert.equal(loaded.warning, 'Die laufende Serie stammt aus einer älteren Version und wurde beendet.');
    assert.equal(loaded.data.campaign, null);
    assert.equal(loaded.data.progress.factions.gauls.defeated, true);
    assert.equal(loaded.data.progress.factions.germans.defeated, true);
    assert.deepEqual(loaded.data.progress.veterans, progress.veterans);
    assert.deepEqual(loaded.data.progress.pendingVeteranChoice, progress.pendingVeteranChoice);
  }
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

test('Speichern und Laden erhält einen umgebauten Kader mit vier schweren Einheiten in Version 1', () => {
  const storage = createStorage();
  const state = createCampaign({ seed: 2208 });
  setCadreUnit(state, 'player-light-1', 'rome_legionary');
  assert.equal(state.roster.player.filter((unit) => unit.type === 'heavy').length, 4);
  saveSavedGame({ progress: createProgress(FACTION_ORDER), campaign: state }, storage);
  const raw = JSON.parse(storage.values.get(STORAGE_KEY));
  assert.equal(raw.version, 1);
  const loaded = loadSavedGame(storage);
  assert.equal(loaded.warning, null);
  assert.equal(loaded.data.campaign.roster.player.filter((unit) => unit.type === 'heavy').length, 4);
  assert.deepEqual(loaded.data.campaign, state);
});

test('Beim Laden hat unitKey Vorrang vor einem abweichenden type', () => {
  const storage = createStorage();
  const state = createCampaign({ seed: 2209 });
  saveSavedGame({ progress: createProgress(FACTION_ORDER), campaign: state }, storage);
  const raw = JSON.parse(storage.values.get(STORAGE_KEY));
  const units = [
    ...raw.campaign.roster.player,
    ...raw.campaign.roster.enemy,
    ...raw.campaign.units
  ];
  for (const unit of units) {
    unit.type = 'abweichend';
  }
  storage.setItem(STORAGE_KEY, JSON.stringify(raw));
  const loaded = loadSavedGame(storage);
  assert.equal(loaded.warning, null);
  const loadedUnits = [
    ...loaded.data.campaign.roster.player,
    ...loaded.data.campaign.roster.enemy,
    ...loaded.data.campaign.units
  ];
  assert.equal(loadedUnits.every((unit) => unit.type === UNITS[unit.unitKey].type), true);
});

test('Eine offene Veteranenwahl mit acht alten Kandidaten bleibt mit zwölf Kandidaten erhalten', () => {
  const storage = createStorage();
  const state = createCampaign({ seed: 3010 });
  const progress = createProgress(FACTION_ORDER);
  progress.pendingVeteranChoice = createPendingVeteranChoice(progress, 'gauls', state.roster.player, FACTION_ORDER);
  progress.pendingVeteranChoice.slots = 1;
  progress.pendingVeteranChoice.candidates = progress.pendingVeteranChoice.candidates.slice(0, 8);
  storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, progress, campaign: null }));
  const loaded = loadSavedGame(storage);
  assert.equal(loaded.warning, null);
  assert.equal(loaded.data.progress.pendingVeteranChoice.candidates.length, 12);
  assert.deepEqual(
    loaded.data.progress.pendingVeteranChoice.candidates.slice(-4).map((candidate) => candidate.unitKey),
    ['rome_antesignani', 'rome_fourth_line', 'rome_balearic_slinger', 'rome_german_rider']
  );
  assert.equal(loaded.data.progress.pendingVeteranChoice.candidates.slice(-4).every((candidate) => candidate.xp === 0 && candidate.level === 1), true);
});
