import {
  DEFAULT_DIFFICULTY,
  KADER_SIZE,
  MAX_LEVEL,
  VETERAN_NAMES,
  VETERAN_XP_CAP,
  levelForXp
} from './data.js';
import { UNITS } from './units.js';

export function capVeteranXp(xp) {
  return Number.isFinite(xp) ? Math.min(VETERAN_XP_CAP, Math.max(0, xp)) : 0;
}

export function getVeteranSlots(defeatedCount) {
  const count = Math.max(0, Math.floor(Number(defeatedCount) || 0));
  return count >= 3 ? 2 : count >= 1 ? 1 : 0;
}

export function getEnemyVeteranCount(progress, factionKey, factionOrder, difficulty = DEFAULT_DIFFICULTY, playerVeteranCount = progress?.veterans?.length ?? 0) {
  const defeated = factionOrder.filter((key) => key !== factionKey && progress?.factions?.[key]?.defeated === true).length;
  const tableCount = defeated >= 5 ? 2 : defeated >= 3 ? 1 : 0;
  if (difficulty === 'hard') {
    return Math.min(2, tableCount + 1);
  }
  const ownCount = Math.max(0, Math.floor(Number(playerVeteranCount) || 0));
  return Math.min(tableCount, ownCount);
}

function sortedCandidates(candidates) {
  return candidates
    .map((candidate, index) => ({ candidate, index }))
    .sort((left, right) => right.candidate.xp - left.candidate.xp || left.index - right.index)
    .map(({ candidate }) => candidate);
}

export function getVeteranCandidates(roster) {
  const candidates = roster.map((unit) => {
    const xp = Number.isFinite(unit.xp) && unit.xp >= 0 ? unit.xp : 0;
    const candidate = {
      unitKey: unit.unitKey,
      xp,
      level: levelForXp(xp),
      kills: Number.isFinite(unit.kills) && unit.kills >= 0 ? unit.kills : 0
    };
    if (typeof unit.veteran?.name === 'string' && unit.veteran.name.length > 0) {
      candidate.name = unit.veteran.name;
    }
    return candidate;
  });
  return sortedCandidates(candidates);
}

export function createPendingVeteranChoice(progress, factionKey, roster, factionOrder) {
  const defeated = factionOrder.filter((key) => progress?.factions?.[key]?.defeated === true).length;
  return {
    factionKey,
    slots: getVeteranSlots(defeated),
    candidates: getVeteranCandidates(roster)
  };
}

export function normalizeVeteranNameCount(counts) {
  return Object.fromEntries(Object.keys(VETERAN_NAMES).map((type) => [
    type,
    Number.isInteger(counts?.[type]) && counts[type] >= 0 ? counts[type] : 0
  ]));
}

export function normalizeVeterans(veterans) {
  if (!Array.isArray(veterans)) {
    return [];
  }
  const normalized = [];
  const names = new Set();
  for (const entry of veterans) {
    const definition = UNITS[entry?.unitKey];
    const valid = definition?.faction === 'rome' &&
      typeof entry.name === 'string' && VETERAN_NAMES[definition.type]?.includes(entry.name) &&
      Number.isInteger(entry.xp) && entry.xp >= 0 && entry.xp <= VETERAN_XP_CAP &&
      Number.isInteger(entry.kills) && entry.kills >= 0 &&
      Number.isInteger(entry.series) && entry.series >= 1 && !names.has(entry.name);
    if (!valid) {
      continue;
    }
    normalized.push({
      unitKey: entry.unitKey,
      name: entry.name,
      xp: entry.xp,
      kills: entry.kills,
      series: entry.series
    });
    names.add(entry.name);
    if (normalized.length === 2) {
      break;
    }
  }
  return normalized;
}

function validCandidate(candidate) {
  const definition = UNITS[candidate?.unitKey];
  return definition?.faction === 'rome' &&
    Number.isInteger(candidate.xp) && candidate.xp >= 0 &&
    Number.isInteger(candidate.level) && candidate.level >= 1 && candidate.level <= MAX_LEVEL &&
    Number.isInteger(candidate.kills) && candidate.kills >= 0 &&
    (candidate.name === undefined || (typeof candidate.name === 'string' && candidate.name.length > 0));
}

export function normalizePendingVeteranChoice(choice) {
  if (!choice || typeof choice !== 'object' || typeof choice.factionKey !== 'string' ||
    !Number.isInteger(choice.slots) || choice.slots < 1 || choice.slots > 2 ||
    !Array.isArray(choice.candidates) || choice.candidates.length !== KADER_SIZE ||
    !choice.candidates.every(validCandidate)) {
    return null;
  }
  const candidates = choice.candidates.map((candidate) => {
    const normalized = {
      unitKey: candidate.unitKey,
      xp: candidate.xp,
      level: candidate.level,
      kills: candidate.kills
    };
    if (candidate.name !== undefined) {
      normalized.name = candidate.name;
    }
    return normalized;
  });
  return {
    factionKey: choice.factionKey,
    slots: choice.slots,
    candidates: sortedCandidates(candidates)
  };
}

export function takeVeterans(progress, choice, selectedIndices) {
  if (!Array.isArray(selectedIndices)) {
    throw new Error('Ungültige Veteranenauswahl.');
  }
  const indices = [...new Set(selectedIndices)];
  if (!choice || !Array.isArray(choice.candidates) ||
    indices.length !== selectedIndices.length || indices.length > choice.slots ||
    indices.some((index) => !Number.isInteger(index) || index < 0 || index >= choice.candidates.length)) {
    throw new Error('Ungültige Veteranenauswahl.');
  }
  const selected = indices.map((index) => choice.candidates[index]);
  const previousVeterans = normalizeVeterans(progress?.veterans);
  const veteranNameCount = normalizeVeteranNameCount(progress?.veteranNameCount);
  const reservedNames = new Set(selected.map((candidate) => candidate.name).filter(Boolean));
  const veterans = selected.map((candidate) => {
    const previous = previousVeterans.find((entry) => entry.unitKey === candidate.unitKey && entry.name === candidate.name);
    let name = previous?.name;
    if (!name) {
      const type = UNITS[candidate.unitKey].type;
      const names = VETERAN_NAMES[type];
      let nameIndex = veteranNameCount[type] % names.length;
      while (reservedNames.has(names[nameIndex])) {
        veteranNameCount[type] += 1;
        nameIndex = veteranNameCount[type] % names.length;
      }
      name = names[nameIndex];
      veteranNameCount[type] += 1;
      reservedNames.add(name);
    }
    return {
      unitKey: candidate.unitKey,
      name,
      xp: capVeteranXp(candidate.xp),
      kills: Math.max(0, candidate.kills),
      series: (previous?.series ?? 0) + 1
    };
  });
  return {
    ...progress,
    veterans,
    veteranNameCount,
    pendingVeteranChoice: null
  };
}

export function applyPlayerVeterans(roster, veterans) {
  const next = roster.map((unit) => ({ ...unit, xp: 0, level: 1, kills: 0, startXp: 0 }));
  for (const entry of normalizeVeterans(veterans)) {
    const definition = UNITS[entry.unitKey];
    const slot = next.find((unit) => unit.type === definition.type && !unit.veteran);
    if (!slot) {
      continue;
    }
    Object.assign(slot, {
      unitKey: entry.unitKey,
      type: definition.type,
      xp: entry.xp,
      level: levelForXp(entry.xp),
      kills: entry.kills,
      startXp: entry.xp,
      veteran: { name: entry.name }
    });
  }
  return next;
}

export function applyEnemyVeterans(roster, enemyVeterans) {
  const next = roster.map((unit) => ({ ...unit, xp: 0, level: 1, kills: 0, startXp: 0 }));
  const count = Math.max(0, Math.min(2, Math.floor(Number(enemyVeterans) || 0)));
  const first = next.find((unit) => unit.type === 'cavalry');
  const second = next.find((unit) => unit.type === 'heavy') ?? next.find((unit) => unit.type === 'archer');
  for (const slot of [first, second].slice(0, count)) {
    if (!slot) {
      continue;
    }
    Object.assign(slot, {
      xp: VETERAN_XP_CAP,
      level: levelForXp(VETERAN_XP_CAP),
      startXp: VETERAN_XP_CAP,
      veteran: { name: null }
    });
  }
  return next;
}
