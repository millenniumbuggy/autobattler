import {
  BOARD_ROWS,
  BOARD_COLS,
  RULES_VERSION,
  DEFAULT_DIFFICULTY,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  CARD_PLAYS,
  HAND_SIZE,
  KADER_SIZE,
  MAX_UNITS_PER_SIDE,
  ROMAN_CLASS_MIN,
  ROMAN_CLASS_MAX,
  SIDES,
  getRomanClassCounts
} from './data.js';
import { restoreConcealedEnemyUnits } from './engine.js';
import { CARD_DEFINITIONS } from './cards.js';
import { FACTION_ORDER, getFaction } from './factions.js';
import { UNITS } from './units.js';
import { normalizePendingVeteranChoice, normalizeVeteranNameCount, normalizeVeterans } from './veterans.js';
import { TERRAIN_KINDS, terrainAt } from './terrain.js';

export const STORAGE_KEY = 'caesars-feldzuege-v1';

const STORAGE_VERSION = 1;
const UNAVAILABLE_WARNING = 'Speicherstand ist nicht verfügbar. Das Spiel läuft ohne Speicherstand weiter.';
const CORRUPT_WARNING = 'Der Speicherstand ist beschädigt und wurde nicht geladen. Das Spiel läuft ohne ihn weiter.';
const SAVE_WARNING = 'Der Speicherstand konnte nicht geschrieben werden. Das Spiel läuft ohne Speicherstand weiter.';
const OLD_RULES_WARNING = 'Die laufende Serie stammt aus einer älteren Version und wurde beendet.';
const HIDDEN_UNIT_KEYS = Object.freeze(['col', 'hp', 'id', 'maxHp', 'row', 'side', 'type', 'unitKey']);

function createEntry() {
  return {
    played: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    defeated: false,
    lastResult: null,
    lastScore: { player: 0, enemy: 0, difficulty: DEFAULT_DIFFICULTY },
    defeatedScore: null,
    bestDefeatedDifficulty: null
  };
}

function validScore(score) {
  return {
    player: Number.isFinite(score?.player) && score.player >= 0 ? score.player : 0,
    enemy: Number.isFinite(score?.enemy) && score.enemy >= 0 ? score.enemy : 0,
    difficulty: DIFFICULTIES[score?.difficulty] ? score.difficulty : DEFAULT_DIFFICULTY
  };
}

function validRomanCadre(unitKeys) {
  if (!Array.isArray(unitKeys) || unitKeys.length !== KADER_SIZE || unitKeys.some((unitKey) => UNITS[unitKey]?.faction !== 'rome')) {
    return false;
  }
  const counts = getRomanClassCounts(unitKeys.map((unitKey) => UNITS[unitKey]));
  return Object.values(counts).every((count) => count >= ROMAN_CLASS_MIN && count <= ROMAN_CLASS_MAX);
}

function normalizeRomanCadre(unitKeys) {
  return validRomanCadre(unitKeys) ? [...unitKeys] : [...getFaction('rome').cadre];
}

function withLegacyVeteranCandidates(choice) {
  if (choice?.candidates?.length !== 8) {
    return choice;
  }
  const counts = { light: 0, heavy: 0, archer: 0, cavalry: 0 };
  const reserveKeys = getFaction('rome').cadre.filter((unitKey) => {
    const type = UNITS[unitKey].type;
    counts[type] += 1;
    return counts[type] > 2;
  });
  return {
    ...choice,
    candidates: [
      ...choice.candidates,
      ...reserveKeys.map((unitKey) => ({ unitKey, xp: 0, level: 1, kills: 0 }))
    ]
  };
}

export function createProgress(factionOrder) {
  return {
    version: STORAGE_VERSION,
    factions: Object.fromEntries(factionOrder.map((key) => [key, createEntry()])),
    veterans: [],
    veteranNameCount: normalizeVeteranNameCount(null),
    pendingVeteranChoice: null,
    romanCadre: [...getFaction('rome').cadre],
    cardHintDismissed: false
  };
}

export function normalizeProgress(progress, factionOrder) {
  const normalized = createProgress(factionOrder);
  if (!progress || typeof progress !== 'object') {
    return normalized;
  }
  for (const key of factionOrder) {
    const saved = progress.factions?.[key];
    if (!saved || typeof saved !== 'object') {
      continue;
    }
    const lastScore = validScore(saved.lastScore);
    const defeatedScore = saved.defeatedScore ? validScore(saved.defeatedScore) : null;
    const bestCandidate = saved.bestDefeatedDifficulty ?? defeatedScore?.difficulty;
    normalized.factions[key] = {
      played: Number.isFinite(saved.played) && saved.played >= 0 ? saved.played : 0,
      wins: Number.isFinite(saved.wins) && saved.wins >= 0 ? saved.wins : 0,
      losses: Number.isFinite(saved.losses) && saved.losses >= 0 ? saved.losses : 0,
      draws: Number.isFinite(saved.draws) && saved.draws >= 0 ? saved.draws : 0,
      defeated: saved.defeated === true,
      lastResult: ['player', 'enemy', 'draw'].includes(saved.lastResult) ? saved.lastResult : null,
      lastScore,
      defeatedScore,
      bestDefeatedDifficulty: DIFFICULTIES[bestCandidate] ? bestCandidate : null
    };
  }
  normalized.veterans = normalizeVeterans(progress.veterans);
  normalized.veteranNameCount = normalizeVeteranNameCount(progress.veteranNameCount);
  const pendingVeteranChoice = normalizePendingVeteranChoice(withLegacyVeteranCandidates(progress.pendingVeteranChoice));
  normalized.pendingVeteranChoice = pendingVeteranChoice && factionOrder.includes(pendingVeteranChoice.factionKey)
    ? pendingVeteranChoice
    : null;
  normalized.romanCadre = normalizeRomanCadre(progress.romanCadre);
  normalized.cardHintDismissed = progress.cardHintDismissed === true;
  return normalized;
}

export function recordSeriesResult(progress, factionKey, winner, score, difficulty = DEFAULT_DIFFICULTY) {
  if (!['player', 'enemy', 'draw'].includes(winner)) {
    throw new Error(`Unbekanntes Serienergebnis: ${winner}.`);
  }
  const previous = progress?.factions?.[factionKey] ?? createEntry();
  const selectedDifficulty = DIFFICULTIES[difficulty] ? difficulty : DEFAULT_DIFFICULTY;
  const finalScore = validScore({ ...score, difficulty: selectedDifficulty });
  const previousBest = previous.bestDefeatedDifficulty ?? previous.defeatedScore?.difficulty ?? null;
  const previousRank = previousBest ? DIFFICULTY_ORDER.indexOf(previousBest) : -1;
  const selectedRank = DIFFICULTY_ORDER.indexOf(selectedDifficulty);
  const improvesBest = winner === 'player' && selectedRank >= previousRank;
  const entry = {
    played: previous.played + 1,
    wins: previous.wins + (winner === 'player' ? 1 : 0),
    losses: previous.losses + (winner === 'enemy' ? 1 : 0),
    draws: previous.draws + (winner === 'draw' ? 1 : 0),
    defeated: previous.defeated || winner === 'player',
    lastResult: winner,
    lastScore: finalScore,
    defeatedScore: improvesBest ? finalScore : previous.defeatedScore,
    bestDefeatedDifficulty: improvesBest ? selectedDifficulty : previousBest
  };
  return {
    ...progress,
    factions: { ...progress.factions, [factionKey]: entry }
  };
}

export function isGameCompleted(progress, factionOrder) {
  return factionOrder.length > 0 && factionOrder.every((key) => progress?.factions?.[key]?.defeated === true);
}

function resolveStorage(storage) {
  if (storage !== undefined) {
    return { storage, warning: storage ? null : UNAVAILABLE_WARNING };
  }
  try {
    const target = globalThis.localStorage ?? null;
    return { storage: target, warning: target ? null : UNAVAILABLE_WARNING };
  } catch {
    return { storage: null, warning: UNAVAILABLE_WARNING };
  }
}

function validRosterUnit(unit) {
  return unit && typeof unit.id === 'string' && Boolean(UNITS[unit.unitKey]);
}

function validRoster(roster, side, enemyFaction) {
  if (!Array.isArray(roster) || roster.length !== KADER_SIZE || !roster.every(validRosterUnit)) {
    return false;
  }
  const ids = new Set();
  const expectedFaction = side === SIDES.PLAYER ? 'rome' : enemyFaction;
  for (const unit of roster) {
    if (unit.side !== side || UNITS[unit.unitKey].faction !== expectedFaction || ids.has(unit.id)) {
      return false;
    }
    ids.add(unit.id);
  }
  return side !== SIDES.PLAYER || validRomanCadre(roster.map((unit) => unit.unitKey));
}

function validFormationHistory(history, roster) {
  if (!history || typeof history !== 'object') {
    return false;
  }
  return [SIDES.PLAYER, SIDES.ENEMY].every((side) => {
    const formations = history[side];
    if (!Array.isArray(formations) || formations.length > 3) {
      return false;
    }
    return formations.every((formation) => {
      if (!Array.isArray(formation) || formation.length !== MAX_UNITS_PER_SIDE) {
        return false;
      }
      const positions = new Set();
      const unitIds = new Set();
      for (const entry of formation) {
        if (!entry || typeof entry.unitId !== 'string' || !roster[side].some((unit) => unit.id === entry.unitId) || unitIds.has(entry.unitId) ||
          !Number.isInteger(entry.row) || entry.row < 0 || entry.row >= BOARD_ROWS ||
          !Number.isInteger(entry.col) || entry.col < 0 || entry.col >= BOARD_COLS) {
          return false;
        }
        const key = `${entry.row}:${entry.col}`;
        if (positions.has(key)) {
          return false;
        }
        positions.add(key);
        unitIds.add(entry.unitId);
      }
      return true;
    });
  });
}

function concealedCampaign(campaign) {
  return campaign?.deploysFirst === SIDES.PLAYER && campaign.enemyRevealed === false;
}

function validHiddenEnemyUnit(unit) {
  return unit && Object.keys(unit).sort().join(',') === HIDDEN_UNIT_KEYS.join(',') &&
    /^hidden-enemy-\d+$/.test(unit.id) && unit.side === SIDES.ENEMY &&
    unit.unitKey === null && unit.type === null && unit.row === null && unit.col === null &&
    unit.hp === 0 && unit.maxHp === 0;
}

function validTerrain(terrain) {
  return terrain && typeof terrain === 'object' && Object.hasOwn(TERRAIN_KINDS, terrain.kind) &&
    Number.isInteger(terrain.seed) && Array.isArray(terrain.cells) && terrain.cells.length === BOARD_ROWS &&
    terrain.cells.every((row) => typeof row === 'string' && row.length === BOARD_COLS && [...row].every((cell) => ['.', 'W', 'H', '~', 'f'].includes(cell)));
}

function validActiveUnits(campaign) {
  if (!Array.isArray(campaign.units)) {
    return false;
  }
  const concealed = concealedCampaign(campaign);
  const ids = new Set();
  const positions = new Set();
  const counts = { player: 0, enemy: 0 };
  for (const unit of campaign.units) {
    if (!unit || !['player', 'enemy'].includes(unit.side)) {
      return false;
    }
    counts[unit.side] += 1;
    if (concealed && unit.side === SIDES.ENEMY) {
      if (!validHiddenEnemyUnit(unit) || ids.has(unit.id)) {
        return false;
      }
      ids.add(unit.id);
      continue;
    }
    if (!validRosterUnit(unit) || !campaign.roster[unit.side].some((rosterUnit) => rosterUnit.id === unit.id) || ids.has(unit.id) ||
      !Number.isInteger(unit.row) || unit.row < 0 || unit.row >= BOARD_ROWS ||
      !Number.isInteger(unit.col) || unit.col < 0 || unit.col >= BOARD_COLS) {
      return false;
    }
    const key = `${unit.row}:${unit.col}`;
    if (unit.hp > 0 && positions.has(key)) {
      return false;
    }
    ids.add(unit.id);
    if (unit.hp > 0) {
      if (campaign.phase === 'deployment' && terrainAt(campaign, unit.row, unit.col) === '~') {
        return false;
      }
      positions.add(key);
    }
  }
  if (counts.player > MAX_UNITS_PER_SIDE || counts.enemy > MAX_UNITS_PER_SIDE) {
    return false;
  }
  return campaign.phase === 'deployment' || (counts.player === MAX_UNITS_PER_SIDE && counts.enemy === MAX_UNITS_PER_SIDE);
}

function validCardState(campaign) {
  if (!campaign.cards || !campaign.orders || !Number.isInteger(campaign.orders.number) || campaign.orders.number < 0 ||
    !campaign.orders.plays || typeof campaign.orders.plays !== 'object') {
    return false;
  }
  for (const side of [SIDES.PLAYER, SIDES.ENEMY]) {
    const cards = campaign.cards[side];
    const plays = campaign.orders.plays[side];
    if (!cards || !Array.isArray(cards.deck) || !Array.isArray(cards.hand) || cards.hand.length > HAND_SIZE ||
      !Array.isArray(plays) || plays.length > CARD_PLAYS || (campaign.phase !== 'orders' && plays.length > 0)) {
      return false;
    }
    const ids = new Set();
    const counts = {};
    for (const card of [...cards.deck, ...cards.hand]) {
      if (!card || typeof card.id !== 'string' || !CARD_DEFINITIONS[card.key] || ids.has(card.id)) {
        return false;
      }
      ids.add(card.id);
      counts[card.key] = (counts[card.key] ?? 0) + 1;
      if (counts[card.key] > CARD_DEFINITIONS[card.key].count) {
        return false;
      }
    }
    const cardIds = new Set();
    const unitIds = new Set();
    for (const play of plays) {
      if (!play || typeof play.cardId !== 'string' || typeof play.unitId !== 'string' ||
        cardIds.has(play.cardId) || unitIds.has(play.unitId)) {
        return false;
      }
      cardIds.add(play.cardId);
      unitIds.add(play.unitId);
      const card = cards.hand.find((candidate) => candidate.id === play.cardId);
      const unit = campaign.units.find((candidate) => candidate.id === play.unitId && candidate.side === side && candidate.hp > 0);
      if (!card || !unit) {
        return false;
      }
      if (card.key === 'schwenken' ? !['links', 'rechts'].includes(play.direction) : play.direction !== null) {
        return false;
      }
    }
  }
  return true;
}

function validCampaign(campaign) {
  return campaign && typeof campaign === 'object' &&
    Number.isInteger(campaign.battleNumber) && campaign.battleNumber > 0 &&
    ['deployment', 'orders', 'gameover'].includes(campaign.phase) &&
    Number.isInteger(campaign.rngState) &&
    Number.isInteger(campaign.cardRngState) &&
    Number.isInteger(campaign.mapRngState) &&
    validTerrain(campaign.terrain) &&
    (campaign.aiRngState === undefined || Number.isInteger(campaign.aiRngState)) &&
    (campaign.difficulty === undefined || Boolean(DIFFICULTIES[campaign.difficulty])) &&
    (campaign.deploysFirst === undefined || [SIDES.PLAYER, SIDES.ENEMY].includes(campaign.deploysFirst)) &&
    (campaign.enemyRevealed === undefined || typeof campaign.enemyRevealed === 'boolean') &&
    Boolean(getFaction(campaign.enemyFaction)?.cadre) &&
    validRoster(campaign.roster?.player, SIDES.PLAYER, campaign.enemyFaction) &&
    validRoster(campaign.roster?.enemy, SIDES.ENEMY, campaign.enemyFaction) &&
    validActiveUnits(campaign) &&
    validCardState(campaign) &&
    (campaign.formationHistory === undefined || validFormationHistory(campaign.formationHistory, campaign.roster)) &&
    Number.isFinite(campaign.score?.player) &&
    Number.isFinite(campaign.score?.enemy) &&
    Number.isFinite(campaign.score?.draw) &&
    Array.isArray(campaign.battleHistory) &&
    Array.isArray(campaign.lastPlayerFormation) &&
    Array.isArray(campaign.log) &&
    typeof campaign.campaignOver === 'boolean';
}

function normalizeCampaign(campaign) {
  if (!campaign) {
    return campaign;
  }
  const normalizeUnit = (unit) => {
    const normalized = {
      ...unit,
      type: UNITS[unit.unitKey].type,
      startXp: Number.isFinite(unit.startXp) && unit.startXp >= 0 ? unit.startXp : 0
    };
    if (unit.veteran && typeof unit.veteran === 'object' &&
      (unit.veteran.name === null || (typeof unit.veteran.name === 'string' && unit.veteran.name.length > 0))) {
      normalized.veteran = { name: unit.veteran.name };
    } else {
      delete normalized.veteran;
    }
    return normalized;
  };
  const concealed = concealedCampaign(campaign);
  const normalized = {
    ...campaign,
    roster: {
      player: campaign.roster.player.map(normalizeUnit),
      enemy: campaign.roster.enemy.map(normalizeUnit)
    },
    units: campaign.units.filter((unit) => !concealed || unit.side !== SIDES.ENEMY).map(normalizeUnit),
    formationHistory: { player: [], enemy: [], ...campaign.formationHistory }
  };
  return concealed ? restoreConcealedEnemyUnits(normalized) : {
    ...normalized,
    units: campaign.units.map(normalizeUnit)
  };
}

export function loadSavedGame(storage) {
  const resolved = resolveStorage(storage);
  if (resolved.warning) {
    return { data: null, warning: resolved.warning };
  }
  let raw;
  try {
    raw = resolved.storage.getItem(STORAGE_KEY);
  } catch {
    return { data: null, warning: UNAVAILABLE_WARNING };
  }
  if (!raw) {
    return { data: null, warning: null };
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.version !== STORAGE_VERSION || !parsed.progress || typeof parsed.progress !== 'object') {
      return { data: null, warning: CORRUPT_WARNING };
    }
    const progress = normalizeProgress(parsed.progress, FACTION_ORDER);
    if (parsed.campaign !== null && typeof parsed.campaign === 'object' && !Array.isArray(parsed.campaign) &&
      (!Number.isFinite(parsed.campaign.rulesVersion) || parsed.campaign.rulesVersion < RULES_VERSION)) {
      return { data: { progress, campaign: null }, warning: OLD_RULES_WARNING };
    }
    if (parsed.campaign !== null && !validCampaign(parsed.campaign)) {
      return { data: null, warning: CORRUPT_WARNING };
    }
    return { data: { progress, campaign: normalizeCampaign(parsed.campaign) }, warning: null };
  } catch {
    return { data: null, warning: CORRUPT_WARNING };
  }
}

function campaignForSave(campaign) {
  const versioned = campaign ? { ...campaign, rulesVersion: RULES_VERSION } : campaign;
  if (!concealedCampaign(versioned)) {
    return versioned;
  }
  let hiddenIndex = 0;
  return {
    ...versioned,
    units: versioned.units.map((unit) => {
      if (unit.side !== SIDES.ENEMY) {
        return unit;
      }
      hiddenIndex += 1;
      return {
        id: `hidden-enemy-${hiddenIndex}`,
        side: SIDES.ENEMY,
        unitKey: null,
        type: null,
        row: null,
        col: null,
        hp: 0,
        maxHp: 0
      };
    }),
    formationHistory: { ...versioned.formationHistory, [SIDES.ENEMY]: [] },
    log: []
  };
}

function progressForSave(data) {
  if (data.campaign?.battleNumber === 1 && data.campaign.phase === 'deployment' &&
    validRomanCadre(data.campaign.roster?.player?.map((unit) => unit.unitKey))) {
    return { ...data.progress, romanCadre: data.campaign.roster.player.map((unit) => unit.unitKey) };
  }
  return data.progress;
}

export function saveSavedGame(data, storage) {
  const resolved = resolveStorage(storage);
  if (resolved.warning) {
    return { ok: false, warning: resolved.warning };
  }
  if (data.campaign && !['deployment', 'orders', 'gameover'].includes(data.campaign.phase)) {
    return { ok: true, skipped: true, warning: null };
  }
  try {
    const serialized = JSON.stringify({
      version: STORAGE_VERSION,
      progress: progressForSave(data),
      campaign: campaignForSave(data.campaign ?? null)
    });
    resolved.storage.setItem(STORAGE_KEY, serialized);
    return { ok: true, skipped: false, warning: null };
  } catch {
    return { ok: false, skipped: false, warning: SAVE_WARNING };
  }
}

export function clearSavedGame(storage) {
  const resolved = resolveStorage(storage);
  if (resolved.warning) {
    return { ok: false, warning: resolved.warning };
  }
  try {
    resolved.storage.removeItem(STORAGE_KEY);
    return { ok: true, warning: null };
  } catch {
    return { ok: false, skipped: false, warning: SAVE_WARNING };
  }
}
