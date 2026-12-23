import { BOARD_ROWS, BOARD_COLS, RULES_VERSION, DEFAULT_DIFFICULTY, DIFFICULTIES, DIFFICULTY_ORDER, SIDES } from './data.js';
import { FACTION_ORDER, getFaction } from './factions.js';
import { UNITS } from './units.js';
import { normalizePendingVeteranChoice, normalizeVeteranNameCount, normalizeVeterans } from './veterans.js';

export const STORAGE_KEY = 'caesars-feldzuege-v1';

const STORAGE_VERSION = 1;
const UNAVAILABLE_WARNING = 'Speicherstand ist nicht verfügbar. Das Spiel läuft ohne Speicherstand weiter.';
const CORRUPT_WARNING = 'Der Speicherstand ist beschädigt und wurde nicht geladen. Das Spiel läuft ohne ihn weiter.';
const SAVE_WARNING = 'Der Speicherstand konnte nicht geschrieben werden. Das Spiel läuft ohne Speicherstand weiter.';
const OLD_RULES_WARNING = 'Die laufende Serie stammt aus einer älteren Version und wurde beendet.';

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

export function createProgress(factionOrder) {
  return {
    version: STORAGE_VERSION,
    factions: Object.fromEntries(factionOrder.map((key) => [key, createEntry()])),
    veterans: [],
    veteranNameCount: normalizeVeteranNameCount(null),
    pendingVeteranChoice: null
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
  const pendingVeteranChoice = normalizePendingVeteranChoice(progress.pendingVeteranChoice);
  normalized.pendingVeteranChoice = pendingVeteranChoice && factionOrder.includes(pendingVeteranChoice.factionKey)
    ? pendingVeteranChoice
    : null;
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

function validFormationHistory(history, roster) {
  if (!history || typeof history !== 'object') {
    return false;
  }
  return ['player', 'enemy'].every((side) => {
    const formations = history[side];
    if (!Array.isArray(formations) || formations.length > 3) {
      return false;
    }
    return formations.every((formation) => {
      if (!Array.isArray(formation) || formation.length !== roster[side].length) {
        return false;
      }
      const positions = new Set();
      for (const entry of formation) {
        if (!entry || typeof entry.unitId !== 'string' || !roster[side].some((unit) => unit.id === entry.unitId) ||
          !Number.isInteger(entry.row) || entry.row < 0 || entry.row >= BOARD_ROWS ||
          !Number.isInteger(entry.col) || entry.col < 0 || entry.col >= BOARD_COLS) {
          return false;
        }
        const key = `${entry.row}:${entry.col}`;
        if (positions.has(key)) {
          return false;
        }
        positions.add(key);
      }
      return true;
    });
  });
}

function validCampaign(campaign) {
  return campaign && typeof campaign === 'object' &&
    Number.isInteger(campaign.battleNumber) && campaign.battleNumber > 0 &&
    ['deployment', 'gameover'].includes(campaign.phase) &&
    Number.isInteger(campaign.rngState) &&
    (campaign.aiRngState === undefined || Number.isInteger(campaign.aiRngState)) &&
    (campaign.difficulty === undefined || Boolean(DIFFICULTIES[campaign.difficulty])) &&
    (campaign.deploysFirst === undefined || [SIDES.PLAYER, SIDES.ENEMY].includes(campaign.deploysFirst)) &&
    (campaign.enemyRevealed === undefined || typeof campaign.enemyRevealed === 'boolean') &&
    Boolean(getFaction(campaign.enemyFaction)?.army) &&
    Array.isArray(campaign.roster?.player) && campaign.roster.player.length === 8 && campaign.roster.player.every(validRosterUnit) &&
    Array.isArray(campaign.roster?.enemy) && campaign.roster.enemy.length === 8 && campaign.roster.enemy.every(validRosterUnit) &&
    Array.isArray(campaign.units) && campaign.units.length === 16 && campaign.units.every(validRosterUnit) &&
    (campaign.formationHistory === undefined || validFormationHistory(campaign.formationHistory, campaign.roster)) &&
    (campaign.battleStartEnemyLoadout === undefined || (campaign.battleStartEnemyLoadout && typeof campaign.battleStartEnemyLoadout === 'object')) &&
    Number.isFinite(campaign.score?.player) &&
    Number.isFinite(campaign.score?.enemy) &&
    Number.isFinite(campaign.score?.draw) &&
    Array.isArray(campaign.battleHistory) &&
    Array.isArray(campaign.lastPlayerFormation) &&
    campaign.battleStartLoadout && typeof campaign.battleStartLoadout === 'object' &&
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
  return {
    ...campaign,
    roster: {
      player: campaign.roster.player.map(normalizeUnit),
      enemy: campaign.roster.enemy.map(normalizeUnit)
    },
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
  if (versioned?.deploysFirst !== SIDES.PLAYER || versioned.enemyRevealed !== false) {
    return versioned;
  }
  return {
    ...versioned,
    units: versioned.units.map((unit) => unit.side === SIDES.ENEMY ? { ...unit, row: null, col: null } : unit)
  };
}

export function saveSavedGame(data, storage) {
  const resolved = resolveStorage(storage);
  if (resolved.warning) {
    return { ok: false, warning: resolved.warning };
  }
  if (data.campaign && !['deployment', 'gameover'].includes(data.campaign.phase)) {
    return { ok: true, skipped: true, warning: null };
  }
  try {
    const serialized = JSON.stringify({
      version: STORAGE_VERSION,
      progress: data.progress,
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
    return { ok: false, warning: SAVE_WARNING };
  }
}
