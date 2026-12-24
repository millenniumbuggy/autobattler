import test from 'node:test';
import assert from 'node:assert/strict';
import { planAiDeployment } from '../src/ai.js';
import {
  MAX_BATTLES,
  MAX_COMBAT_ROUNDS,
  VETERAN_NAMES,
  VETERAN_XP_CAP,
  levelForXp
} from '../src/data.js';
import {
  createCampaign,
  getRosterXp,
  prepareNextBattle,
  resolveCombatRound,
  rollInitiative,
  setCadreUnit,
  startBattle
} from '../src/engine.js';
import { FACTION_ORDER } from '../src/factions.js';
import {
  STORAGE_KEY,
  createProgress,
  loadSavedGame,
  normalizeProgress,
  recordSeriesResult,
  saveSavedGame
} from '../src/storage.js';
import {
  capVeteranXp,
  createPendingVeteranChoice,
  getEnemyVeteranCount,
  getVeteranCandidates,
  getVeteranSlots,
  takeVeterans
} from '../src/veterans.js';
import { setManualInitiative } from './helpers.js';
import { confirmOrders } from '../src/cards.js';

const TITUS = Object.freeze({ unitKey: 'rome_legionary', name: 'Titus Pullo', xp: 50, kills: 2, series: 1 });

function progressWithDefeated(count, currentFaction = 'gauls') {
  let progress = createProgress(FACTION_ORDER);
  for (const key of FACTION_ORDER.filter((key) => key !== currentFaction).slice(0, count)) {
    progress = recordSeriesResult(progress, key, 'player', { player: 6, enemy: 4 });
  }
  return progress;
}

function completeChoice(candidates, slots = 2) {
  const filled = [...candidates];
  while (filled.length < 12) {
    filled.push({ unitKey: 'rome_javelin', xp: 0, level: 1, kills: 0 });
  }
  return { factionKey: 'gauls', slots, candidates: filled };
}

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

test('Veteranenplätze und Gegnerzahlen folgen den besiegten Fraktionen und dem Grad', () => {
  assert.deepEqual([1, 2, 3, 7].map(getVeteranSlots), [1, 1, 2, 2]);
  for (const [defeated, expected] of [[0, 0], [2, 0], [3, 1], [4, 1], [5, 2], [6, 2]]) {
    const progress = progressWithDefeated(defeated);
    assert.equal(getEnemyVeteranCount(progress, 'gauls', FACTION_ORDER, 'normal', 2), expected, `Normal ${defeated}`);
    assert.equal(getEnemyVeteranCount(progress, 'gauls', FACTION_ORDER, 'easy', 2), expected, `Leicht ${defeated}`);
    assert.equal(getEnemyVeteranCount(progress, 'gauls', FACTION_ORDER, 'normal', 0), 0, `Eigene ${defeated}`);
  }
  for (const [defeated, expected] of [[0, 1], [3, 2], [6, 2]]) {
    const progress = progressWithDefeated(defeated);
    assert.equal(getEnemyVeteranCount(progress, 'gauls', FACTION_ORDER, 'hard', 0), expected, `Schwer ${defeated}`);
  }
});

test('Die Auswahl kappt 90 auf 50 EP, erhält 20 EP und vergibt Namen der Reihe nach', () => {
  assert.equal(VETERAN_XP_CAP, 50);
  assert.equal(capVeteranXp(90), 50);
  assert.equal(capVeteranXp(20), 20);
  assert.deepEqual(VETERAN_NAMES, {
    heavy: ['Titus Pullo', 'Lucius Vorenus', 'Publius Sextius Baculus', 'Cassius Scaeva', 'Gaius Crastinus'],
    light: ['Lucius Fabius', 'Marcus Petronius', 'Quintus Lucanius', 'Titus Balventius'],
    cavalry: ['Gaius Volusenus', 'Quintus Atius Varus', 'Lucius Aemilius', 'Piso der Aquitanier'],
    archer: ['Kydon', 'Nikandros', 'Aristion', 'Dexion']
  });
  const state = createCampaign({ seed: 2400 });
  state.roster.player[0].xp = 90;
  state.roster.player[1].xp = 20;
  const candidates = getVeteranCandidates(state.roster.player);
  assert.equal(candidates.length, 12);
  assert.deepEqual(candidates.slice(0, 2).map((candidate) => candidate.xp), [90, 20]);
  const taken = takeVeterans(createProgress(FACTION_ORDER), completeChoice(candidates), [0, 1]);
  assert.deepEqual(taken.veterans.map((veteran) => veteran.xp), [50, 20]);
  assert.deepEqual(taken.veterans.map((veteran) => levelForXp(veteran.xp)), [3, 2]);
  assert.deepEqual(taken.veterans.map((veteran) => veteran.name), ['Lucius Fabius', 'Marcus Petronius']);
  assert.equal(taken.veteranNameCount.light, 2);
  assert.equal(taken.pendingVeteranChoice, null);
});

test('Ein Legionär mit 50 EP startet auf player-heavy-1 mit Stufe 3, 14 LP und null Serien-EP', () => {
  const state = createCampaign({ seed: 2401, veterans: [TITUS] });
  const rosterUnit = state.roster.player.find((unit) => unit.id === 'player-heavy-1');
  const active = state.units.find((unit) => unit.id === rosterUnit.id);
  assert.equal(rosterUnit.unitKey, 'rome_legionary');
  assert.equal(rosterUnit.xp, 50);
  assert.equal(rosterUnit.startXp, 50);
  assert.equal(rosterUnit.level, 3);
  assert.equal(rosterUnit.kills, 2);
  assert.deepEqual(rosterUnit.veteran, { name: 'Titus Pullo' });
  assert.deepEqual(active.veteran, { name: 'Titus Pullo' });
  assert.equal(active.maxHp, 14);
  assert.equal(active.hp, 14);
  assert.equal(getRosterXp(state, 'player'), 0);
  rosterUnit.xp = 60;
  assert.equal(getRosterXp(state, 'player'), 10);
  assert.equal(rosterUnit.level, 3);
});

test('Gegnerische Veteranen haben 50 EP und die vorgeschriebenen Einheiten und LP', () => {
  const parthians = createCampaign({ seed: 2402, enemyFaction: 'parthians', enemyVeterans: 2 });
  const parthianVeterans = parthians.roster.enemy.filter((unit) => unit.veteran);
  assert.equal(parthianVeterans.length, 2);
  assert.deepEqual(new Set(parthianVeterans.map((unit) => unit.unitKey)), new Set(['parthia_cataphract', 'parthia_horse_archer']));
  for (const unit of parthianVeterans) {
    assert.equal(unit.xp, 50);
    assert.equal(unit.startXp, 50);
    assert.equal(unit.level, 3);
    assert.deepEqual(unit.veteran, { name: null });
  }
  assert.equal(parthians.units.find((unit) => unit.unitKey === 'parthia_cataphract' && unit.veteran).maxHp, 14);
  assert.equal(parthians.units.find((unit) => unit.unitKey === 'parthia_horse_archer' && unit.veteran).maxHp, 8);
  assert.equal(getRosterXp(parthians, 'enemy'), 0);

  const numidians = createCampaign({ seed: 2403, enemyFaction: 'numidians', enemyVeterans: 2 });
  assert.deepEqual(new Set(numidians.roster.enemy.filter((unit) => unit.veteran).map((unit) => unit.unitKey)), new Set(['numidia_rider', 'numidia_legionary']));
});

test('Veteranen behalten Kaderplatz und Werte, während die KI acht andere Kader-IDs wählen darf', () => {
  const player = createCampaign({ seed: 2404, veterans: [TITUS] });
  assert.throws(() => setCadreUnit(player, 'player-heavy-1', 'rome_fourth_line'), /Veteranen/);
  for (let seed = 2410; seed < 2413; seed += 1) {
    const enemy = createCampaign({ seed, enemyFaction: 'parthians', enemyVeterans: 2 });
    enemy.phase = 'gameover';
    prepareNextBattle(enemy);
    const rosterBefore = enemy.roster.enemy.map((unit) => ({ ...unit }));
    const result = planAiDeployment(enemy, { randomTries: 4, improveTries: 20, diceTrials: 1 });
    const active = enemy.units.filter((unit) => unit.side === 'enemy');
    assert.deepEqual(enemy.roster.enemy, rosterBefore);
    assert.equal(active.length, 8);
    assert.equal(new Set(active.map((unit) => unit.id)).size, 8);
    for (const unit of active) {
      const rosterUnit = enemy.roster.enemy.find((candidate) => candidate.id === unit.id);
      assert.equal(Boolean(rosterUnit), true);
      assert.deepEqual(
        { xp: unit.xp, level: unit.level, kills: unit.kills, veteran: unit.veteran },
        { xp: rosterUnit.xp, level: rosterUnit.level, kills: rosterUnit.kills, veteran: rosterUnit.veteran }
      );
    }
    assert.equal('swap' in result, false);
  }
});

test('Eine neue Wahl ersetzt die alte und vermeidet doppelte aktive Namen auch nach Listenende', () => {
  const progress = createProgress(FACTION_ORDER);
  progress.veterans = [{ ...TITUS, series: 2, kills: 7 }];
  progress.veteranNameCount.heavy = VETERAN_NAMES.heavy.length;
  const choice = completeChoice([
    { unitKey: 'rome_legionary', xp: 50, level: 3, kills: 7, name: 'Titus Pullo' },
    { unitKey: 'rome_fourth_line', xp: 40, level: 2, kills: 3 }
  ]);
  const taken = takeVeterans(progress, choice, [0, 1]);
  assert.equal(taken.veterans.length, 2);
  assert.equal(taken.veterans[0].series, 3);
  assert.equal(taken.veterans[0].kills, 7);
  assert.equal(taken.veterans[1].name, 'Lucius Vorenus');
  assert.equal(new Set(taken.veterans.map((veteran) => veteran.name)).size, 2);
  const replaced = takeVeterans(progress, choice, [1]);
  assert.equal(replaced.veterans.length, 1);
  assert.equal(replaced.veterans.some((veteran) => veteran.unitKey === 'rome_legionary'), false);
  const empty = takeVeterans(progress, choice, []);
  assert.deepEqual(empty.veterans, []);
});

test('Niederlage und Unentschieden lassen Veteranen und Namenszähler unverändert', () => {
  const progress = createProgress(FACTION_ORDER);
  progress.veterans = [TITUS];
  progress.veteranNameCount.heavy = 1;
  const lost = recordSeriesResult(progress, 'gauls', 'enemy', { player: 3, enemy: 7 });
  const drawn = recordSeriesResult(progress, 'gauls', 'draw', { player: 5, enemy: 5 });
  assert.deepEqual(lost.veterans, progress.veterans);
  assert.deepEqual(drawn.veterans, progress.veterans);
  assert.deepEqual(lost.veteranNameCount, progress.veteranNameCount);
  assert.deepEqual(drawn.veteranNameCount, progress.veteranNameCount);
});

test('Alte Speicherstände erhalten leere Veteranenfelder und ungültige Einträge werden einzeln verworfen', () => {
  const legacy = createProgress(FACTION_ORDER);
  delete legacy.veterans;
  delete legacy.veteranNameCount;
  delete legacy.pendingVeteranChoice;
  const normalizedLegacy = normalizeProgress(legacy, FACTION_ORDER);
  assert.deepEqual(normalizedLegacy.veterans, []);
  assert.deepEqual(normalizedLegacy.veteranNameCount, { heavy: 0, light: 0, cavalry: 0, archer: 0 });
  assert.equal(normalizedLegacy.pendingVeteranChoice, null);

  const progress = createProgress(FACTION_ORDER);
  progress.veterans = [TITUS, null, { ...TITUS, name: 'Unbekannt' }, { ...TITUS, xp: 90 }, TITUS];
  progress.veteranNameCount.heavy = -4;
  const normalized = normalizeProgress(progress, FACTION_ORDER);
  assert.deepEqual(normalized.veterans, [TITUS]);
  assert.equal(normalized.veteranNameCount.heavy, 0);

  const storage = createStorage();
  const state = createCampaign({ seed: 2420, veterans: [TITUS] });
  saveSavedGame({ progress, campaign: state }, storage);
  const raw = JSON.parse(storage.values.get(STORAGE_KEY));
  assert.equal(raw.version, 1);
  delete raw.progress.veterans;
  delete raw.progress.veteranNameCount;
  delete raw.progress.pendingVeteranChoice;
  for (const unit of [...raw.campaign.roster.player, ...raw.campaign.units]) {
    delete unit.startXp;
    delete unit.veteran;
  }
  storage.setItem(STORAGE_KEY, JSON.stringify(raw));
  const loaded = loadSavedGame(storage);
  assert.equal(loaded.warning, null);
  assert.deepEqual(loaded.data.progress.veterans, []);
  assert.deepEqual(normalizeProgress(loaded.data.progress, FACTION_ORDER).veterans, []);
  assert.equal(loaded.data.campaign.roster.player.every((unit) => unit.startXp === 0 && !unit.veteran), true);
});

test('Pending Choice und Kandidaten bleiben sortiert und über Version 1 erhalten', () => {
  const progress = progressWithDefeated(1);
  const state = createCampaign({ seed: 2430 });
  state.roster.player[0].xp = 90;
  state.roster.player[1].xp = 20;
  progress.pendingVeteranChoice = createPendingVeteranChoice(progress, 'gauls', state.roster.player, FACTION_ORDER);
  assert.equal(progress.pendingVeteranChoice.slots, 1);
  assert.deepEqual(progress.pendingVeteranChoice.candidates.slice(0, 2).map((candidate) => candidate.xp), [90, 20]);
  const storage = createStorage();
  saveSavedGame({ progress, campaign: null }, storage);
  const loaded = loadSavedGame(storage);
  const normalized = normalizeProgress(loaded.data.progress, FACTION_ORDER);
  assert.deepEqual(normalized.pendingVeteranChoice, progress.pendingVeteranChoice);
});

test('Der Serien-Tiebreak zieht startXp ab und ignoriert mitgebrachte EP', () => {
  const state = createCampaign({ seed: 2440, veterans: [TITUS] });
  state.battleNumber = MAX_BATTLES;
  state.round = MAX_COMBAT_ROUNDS;
  state.score = { player: 2, enemy: 2, draw: 5 };
  const player = state.units.find((unit) => unit.id === 'player-heavy-1');
  const enemy = state.units.find((unit) => unit.side === 'enemy');
  Object.assign(player, { row: 0, col: 0, hp: 10, maxHp: 10 });
  Object.assign(enemy, { row: 15, col: 9, hp: 10, maxHp: 10 });
  state.units = [player, enemy];
  setManualInitiative(state);
  startBattle(state);
  confirmOrders(state);
  resolveCombatRound(state);
  assert.equal(state.campaignOver, true);
  assert.equal(getRosterXp(state, 'player'), 0);
  assert.equal(getRosterXp(state, 'enemy'), 0);
  assert.equal(state.campaignWinner, 'draw');
});
