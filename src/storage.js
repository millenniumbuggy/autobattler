import { ENEMIES, UNITS } from './catalog.js';
import { LEVELS } from './campaign.js';
import { HINTS } from './hints.js';

const KEY = 'caesars-feldzug-2';
const OLD_KEY = 'caesars-feldzuege-v1';
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const count = (value) => Number.isInteger(value) && value >= 0 ? value : 0;

export function emptyStore() {
  return {
    version: 2,
    campaign: null,
    progress: {},
    veterans: [],
    settings: { speed: 1, muted: false, hints: true, seen: [] }
  };
}

export function validCampaign(state) {
  if (!object(state) || !ENEMIES[state.enemy] || !LEVELS[state.difficulty]) return false;
  if (!Number.isInteger(state.battle) || state.battle < 1 || state.battle > 10) return false;
  if (!Array.isArray(state.sides) || state.sides.length !== 2) return false;
  return state.sides.every((side) => {
    if (!object(side) || !Number.isFinite(side.morale) || side.morale < 0 || side.morale > 100) return false;
    if (!Number.isFinite(side.gold) || side.gold < 0 || !Array.isArray(side.troops)) return false;
    return side.troops.every((troop) => object(troop) && UNITS[troop.key] && Number.isInteger(troop.level) && troop.level >= 1 && troop.level <= 4 && Number.isInteger(troop.col) && troop.col >= 0 && troop.col <= 14 && Number.isInteger(troop.row) && troop.row >= 0 && troop.row <= 15);
  });
}

function best(value) {
  if (value === null) return null;
  if (!object(value) || !LEVELS[value.difficulty] || !Number.isInteger(value.battles) || value.battles < 1 || value.battles > 10) return null;
  return { difficulty: value.difficulty, battles: value.battles };
}

function normalize(raw) {
  const store = emptyStore();
  store.campaign = validCampaign(raw.campaign) ? raw.campaign : null;
  if (object(raw.progress)) {
    for (const [key, value] of Object.entries(raw.progress)) {
      if (!ENEMIES[key] || !object(value)) continue;
      store.progress[key] = { won: count(value.won), lost: count(value.lost), best: best(value.best) };
    }
  }
  if (Array.isArray(raw.veterans)) {
    store.veterans = raw.veterans.filter((entry) => object(entry) && UNITS[entry.key] && typeof entry.name === 'string').slice(0, 2).map((entry) => ({ key: entry.key, name: entry.name }));
  }
  if (object(raw.settings)) {
    store.settings.speed = [1, 2, 4].includes(raw.settings.speed) ? raw.settings.speed : 1;
    store.settings.muted = typeof raw.settings.muted === 'boolean' ? raw.settings.muted : false;
    store.settings.hints = typeof raw.settings.hints === 'boolean' ? raw.settings.hints : true;
    store.settings.seen = Array.isArray(raw.settings.seen) ? [...new Set(raw.settings.seen.filter((key) => typeof key === 'string' && Object.hasOwn(HINTS, key)))] : [];
  }
  return store;
}

function migrate(storage) {
  const store = emptyStore();
  const raw = storage.getItem(OLD_KEY);
  if (raw === null) return store;
  const old = JSON.parse(raw);
  if (!object(old) || !object(old.progress) || !object(old.progress.factions)) return store;
  for (const [key, value] of Object.entries(old.progress.factions)) {
    if (!ENEMIES[key] || !object(value)) continue;
    store.progress[key] = { won: value.defeated === true ? 1 : 0, lost: 0, best: null };
  }
  return store;
}

export function loadStore(storage = globalThis.localStorage) {
  try {
    const raw = storage.getItem(KEY);
    if (raw === null) return migrate(storage);
    const parsed = JSON.parse(raw);
    if (!object(parsed) || parsed.version !== 2) return emptyStore();
    return normalize(parsed);
  } catch {
    return emptyStore();
  }
}

export function saveStore(store, storage = globalThis.localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}
