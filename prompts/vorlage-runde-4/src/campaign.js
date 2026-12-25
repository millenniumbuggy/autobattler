// Feldzug: Folge von Schlachten, in der beide Heere wachsen. Reine Logik, Zustand ist JSON.
import { createRandom, createBattle, stepBattle, buildNavigation, giveOrder } from './battle.js';
import { UNITS, STANDARD, ROSTERS, FIELDS, TRAINING, TRAINING_COST, BOONS, PACKS, ENEMY_START } from './catalog.js';

export const MAX_BATTLES = 10;
export const START_MORALE = 100;
export const RECRUITS = 3;
export const MOVES = 2;
export const MAX_LEVEL = 4;
export const income = (battle) => 5 + battle;
export const STANDARD_COLS = [4, 11];
export const START_VALUE = 26; // so viel Sold steckt in jedem Startheer; was fehlt, liegt in der Kasse

const navCache = {};
export function fieldNavigation(state) {
  const key = state.enemy + (state.mirror ? '-m' : '');
  if (!navCache[key]) navCache[key] = buildNavigation(fieldRows(state));
  return navCache[key];
}
export function fieldRows(state) {
  const rows = FIELDS[state.enemy].rows;
  return state.mirror ? rows.map((row) => [...row].reverse().join('')) : rows;
}

const applyChange = (value, [mode, amount]) => (mode === 'x' ? value * amount : mode === '+' ? value + amount : amount);
export function unitStats(state, side, key) {
  const stats = { ...UNITS[key] };
  const army = state.sides[side];
  for (const id of army.training[key] ?? []) {
    const lesson = TRAINING[key].find((entry) => entry.key === id);
    for (const [field, change] of Object.entries(lesson.change)) if (change[0] !== 'x' || stats[field] !== undefined) stats[field] = applyChange(stats[field] ?? 0, change);
  }
  for (const id of army.boons) {
    const change = BOONS[id].army?.[UNITS[key].type];
    if (change) for (const [field, entry] of Object.entries(change)) if (stats[field] !== undefined) stats[field] = applyChange(stats[field], entry);
  }
  return stats;
}

// veterans: eigene Veteranentrupps [{ key, name }]; foeVeterans: Zahl der Veteranentrupps des Gegners.
export function createCampaign({ enemy, difficulty = 'normal', pack = 'legion', seed = 1, veterans = [], foeVeterans = 0 }) {
  const state = {
    enemy, difficulty, seed, battle: 1, over: false, winner: null, mirror: (seed & 1) === 1, history: [],
    sides: [0, 1].map(() => ({ nextId: 1, morale: START_MORALE, gold: 0, troops: [], training: {}, boons: [], offers: [], recruits: RECRUITS, moves: MOVES, freeTraining: 0, standards: 1, orderBonus: 0, chosen: true }))
  };
  const lists = [withVeterans(PACKS[pack].troops, veterans), withVeterans(ENEMY_START[enemy], foeKeys(enemy, foeVeterans, seed))];
  for (const side of [0, 1]) {
    const army = state.sides[side];
    for (const [index, spot] of lineUp(state, side, lists[side].map((entry) => entry.key)).entries()) {
      const entry = lists[side].find((e) => e.key === spot.key && !e.placed); entry.placed = true;
      const troop = addTroop(state, side, spot.key, spot, entry.name ? 2 : 1);
      troop.starter = index + 1; if (entry.name) troop.veteran = entry.name;
    }
    army.gold = income(1) + START_VALUE - lists[side].reduce((sum, entry) => sum + entry.price, 0);
  }
  return state;
}

// Ein Veteran ersetzt im Startheer einen Trupp: zuerst denselben, sonst einen derselben Gattung, sonst den ersten.
function withVeterans(keys, veterans) {
  const list = keys.map((key) => ({ key, name: null, price: UNITS[key].cost }));
  for (const veteran of veterans) {
    const free = list.filter((entry) => !entry.name);
    const entry = free.find((e) => e.key === veteran.key) ?? free.find((e) => UNITS[e.key].type === UNITS[veteran.key].type) ?? free[0];
    if (entry) { entry.key = veteran.key; entry.name = veteran.name; }
  }
  return list;
}
function foeKeys(enemy, count, seed) {
  const keys = ENEMY_START[enemy]; const random = createRandom(seed * 53 + 7);
  return Array.from({ length: count }, () => ({ key: keys[Math.floor(random() * keys.length)], name: 'Veteranen' }));
}

function addTroop(state, side, key, spot, level = 1) {
  const army = state.sides[side];
  const troop = { id: army.nextId, key, level, xp: 0, col: spot.col, row: spot.row, fresh: true, kills: 0, battles: 0 };
  army.nextId += 1;
  army.troops.push(troop);
  return troop;
}

export function xpNeeded(troop) { return UNITS[troop.key].cost * (troop.level === 1 ? 1.2 : troop.level === 2 ? 2.4 : 4); }
export function levelCost(troop) { return Math.ceil(UNITS[troop.key].cost / 2) + (troop.level - 1); }
export function trainingCost(state, side, key) { return state.sides[side].freeTraining > 0 ? 0 : TRAINING_COST[(state.sides[side].training[key] ?? []).length]; }

export function inZone(side, key, col, row) {
  if (col < 0 || col > 14 || row < 0 || row > 15) return false;
  const depth = side === 0 ? 15 - row : row;
  if (depth <= 4) return true;
  return Boolean(UNITS[key].mounted) && depth <= 7 && (col <= 2 || col >= 12);
}
// Startaufstellung: Schwere in der Mitte vorn, Leichte daneben, Fernkämpfer dahinter, Reiter außen.
export function lineUp(state, side, keys) {
  const row = (depth) => (side === 0 ? 15 - depth : depth); const out = [];
  const scratch = { ...state, sides: [{ troops: [] }, { troops: [] }] };
  const place = (key, depth, cols) => {
    for (const d of [depth, depth - 1, depth - 2, 3, 2, 1, 4]) for (const col of cols) {
      if (d >= 0 && canPlace(scratch, side, key, col, row(d))) { const spot = { key, col, row: row(d) }; scratch.sides[side].troops.push({ id: out.length, ...spot }); out.push(spot); return; }
    }
  };
  const middle = [7, 5, 9, 3, 11, 1, 13, 6, 8, 4, 10]; const wings = [2, 12, 4, 10, 1, 13, 3, 11, 0, 14, 5, 9];
  const kind = (key) => (UNITS[key].mounted ? 'mounted' : UNITS[key].type);
  for (const key of keys) if (kind(key) === 'heavy') place(key, 4, middle);
  for (const key of keys) if (kind(key) === 'mounted') place(key, 4, wings);
  for (const key of keys) if (kind(key) === 'light') place(key, 4, [3, 11, 1, 13, 5, 9, 7]);
  for (const key of keys) if (kind(key) === 'archer') place(key, 2, middle);
  return out;
}
export function canPlace(state, side, key, col, row, ignoreId = null) {
  if (!inZone(side, key, col, row)) return false;
  const rows = fieldRows(state);
  for (const c of [col, col + 1]) {
    const ground = rows[row][c];
    if (ground === '~' || ground === '#' || (ground === 'W' && UNITS[key].mounted)) return false;
    if (row === (side === 0 ? 15 : 0) && STANDARD_COLS.includes(c)) return false;
  }
  return !state.sides[side].troops.some((t) => t.id !== ignoreId && t.row === row && Math.abs(t.col - col) < 2);
}

export function recruit(state, side, key, col, row) {
  const army = state.sides[side];
  if (army.recruits <= 0 || army.gold < UNITS[key].cost || !canPlace(state, side, key, col, row)) return null;
  army.recruits -= 1; army.gold -= UNITS[key].cost;
  return addTroop(state, side, key, { col, row });
}
export function dismiss(state, side, id) {
  const army = state.sides[side]; const index = army.troops.findIndex((t) => t.id === id && t.fresh && !t.starter);
  if (index < 0) return false;
  army.gold += UNITS[army.troops[index].key].cost; army.recruits += 1; army.troops.splice(index, 1);
  return true;
}
export function moveTroop(state, side, id, col, row) {
  const army = state.sides[side]; const troop = army.troops.find((t) => t.id === id);
  if (!troop || (!troop.fresh && !troop.moved && army.moves <= 0) || !canPlace(state, side, troop.key, col, row, id)) return false;
  if (!troop.fresh && !troop.moved) { army.moves -= 1; troop.moved = true; }
  troop.col = col; troop.row = row;
  return true;
}
export function canLevel(state, side, troop) { return troop.level < MAX_LEVEL && troop.xp >= xpNeeded(troop) && state.sides[side].gold >= levelCost(troop); }
export function levelUp(state, side, id, free = false) {
  const troop = state.sides[side].troops.find((t) => t.id === id);
  if (!troop || (!free && !canLevel(state, side, troop)) || troop.level >= MAX_LEVEL) return false;
  if (!free) state.sides[side].gold -= levelCost(troop);
  troop.xp = 0; troop.level += 1;
  return true;
}
export function train(state, side, key, lesson) {
  const army = state.sides[side]; const known = army.training[key] ?? []; const cost = trainingCost(state, side, key);
  if (known.includes(lesson) || !TRAINING[key]?.some((t) => t.key === lesson) || army.gold < cost) return false;
  army.gold -= cost; if (army.freeTraining > 0) army.freeTraining -= 1;
  army.training[key] = [...known, lesson];
  return true;
}
export function chooseBoon(state, side, id) {
  const army = state.sides[side];
  if (!army.offers.includes(id)) return false;
  const boon = BOONS[id];
  if (boon.gold) army.gold += boon.gold;
  if (boon.recruits) army.recruits += boon.recruits;
  if (boon.moves) army.moves += boon.moves;
  if (boon.training) army.freeTraining += 1;
  if (boon.standards) army.standards *= boon.standards;
  if (boon.orders) army.orderBonus += boon.orders;
  if (boon.promotion) { const best = [...army.troops].filter((t) => t.level < MAX_LEVEL).sort((a, b) => b.kills - a.kills || b.xp - a.xp)[0]; if (best) levelUp(state, side, best.id, true); }
  army.boons.push(id); army.offers = [];
  return true;
}

export function armyOf(state, side) {
  const cache = {};
  return state.sides[side].troops.map((t) => ({ id: t.id, level: t.level, col: t.col, row: t.row, stats: (cache[t.key] ??= unitStats(state, side, t.key)) }));
}
export function prepareBattle(state, seed = state.seed * 1000 + state.battle, dt = 0.05) {
  const standards = [0, 1].flatMap((side) => STANDARD_COLS.map((col) => ({ side, col, row: side === 0 ? 14.65 : 0.35, stats: { ...STANDARD, hp: STANDARD.hp * state.sides[side].standards } })));
  const B = createBattle({ armies: [armyOf(state, 0), armyOf(state, 1)], terrain: fieldNavigation(state), standards, seed, dt });
  B.orderBonus = [state.sides[0].orderBonus, state.sides[1].orderBonus];
  return B;
}

// Regel, nach der ein Computer seine drei Befehle gibt.
export function commandArmy(B, side) {
  const own = B.troops.filter((t) => t.side === side && !t.standard);
  const active = own.filter((t) => t.state === 'march' || t.state === 'fight');
  if (!active.length) return;
  const engaged = active.filter((t) => t.engaged > 0.3).length / active.length;
  const flying = B.shots.filter((s) => B.side[s.from] !== side && s.kind !== 'spear').length;
  if (flying >= 9 && engaged < 0.3) giveOrder(B, side, 'shields');
  if (engaged > 0.45 && B.time > 3) giveOrder(B, side, 'storm');
  const fled = own.filter((t) => t.state === 'flight' && t.alive >= 1).length;
  if (fled >= 2 || (engaged > 0.3 && active.length <= own.length * 0.6)) giveOrder(B, side, 'rally');
}

export const DAMAGE_FACTOR = 0.8;
export function applyResult(state, B) {
  const result = { battle: state.battle, winner: B.winner, reason: B.reason, time: B.time, survivors: B.survivors, loss: [0, 0], troops: [] };
  if (B.winner !== null) {
    const loser = 1 - B.winner;
    result.loss[loser] = Math.round(5 + B.survivors[B.winner] * DAMAGE_FACTOR);
    state.sides[loser].morale = Math.max(0, state.sides[loser].morale - result.loss[loser]);
  }
  for (const troop of B.troops) {
    if (troop.standard) continue;
    const own = state.sides[troop.side].troops.find((t) => t.id === troop.id);
    if (!own) continue;
    own.xp = Math.min(xpNeeded(own), own.xp + troop.xp); own.kills += troop.kills; own.battles += 1;
    result.troops.push({ id: own.id, side: troop.side, key: own.key, kills: troop.kills, dealt: Math.round(troop.dealt), taken: Math.round(troop.taken), alive: troop.alive, size: troop.size });
  }
  state.history.push({ ...result, troops: undefined });
  const [a, b] = state.sides.map((s) => s.morale);
  if (a <= 0 || b <= 0 || state.battle >= MAX_BATTLES) {
    state.over = true; state.winner = a === b ? (B.winner ?? 0) : a > b ? 0 : 1;
  }
  return result;
}
export function nextBattle(state) {
  if (state.over) return;
  state.battle += 1;
  state.sides.forEach((army, side) => {
    army.gold += income(state.battle) + (side === 1 ? LEVELS[state.difficulty].bonus : 0); army.recruits = RECRUITS; army.moves = MOVES;
    army.troops.forEach((t) => { t.fresh = false; t.moved = false; });
    army.offers = drawBoons(state, side);
  });
}
function drawBoons(state, side) {
  const random = createRandom(state.seed * 131 + state.battle * 17 + side);
  const types = new Set(state.sides[side].troops.map((t) => UNITS[t.key].type));
  const pool = Object.keys(BOONS).filter((id) => {
    const boon = BOONS[id];
    if (boon.army && !Object.keys(boon.army).some((type) => types.has(type))) return false;
    if (boon.standards && state.sides[side].standards > 1) return false;
    if (boon.promotion && !state.sides[side].troops.some((t) => t.level < MAX_LEVEL)) return false;
    return true;
  });
  const offers = [];
  while (offers.length < 3) offers.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  return offers;
}

// ---------------------------------------------------------------- Planung des Computers
const DEPTHS = { heavy: [4, 4, 3, 3, 2], light: [4, 4, 3, 2], archer: [2, 2, 1, 1, 3], cavalry: [4, 3, 3, 2, 6, 7] };
export function findSpot(state, side, key, random) {
  const unit = UNITS[key]; const depths = DEPTHS[unit.type]; let best = null; let bestScore = -1e9;
  const own = state.sides[side].troops;
  for (let n = 0; n < 14; n += 1) {
    const depth = depths[Math.floor(random() * depths.length)];
    const row = side === 0 ? 15 - depth : depth;
    let col = Math.floor(random() * 15);
    if (unit.type === 'cavalry' && random() < 0.7) col = random() < 0.5 ? Math.floor(random() * 4) : 11 + Math.floor(random() * 4);
    else if (unit.type !== 'cavalry' && random() < 0.7) col = 2 + Math.floor(random() * 11);
    if (!canPlace(state, side, key, col, row)) continue;
    let score = random() * 1.2;
    for (const t of own) {
      if (t.row === row && Math.abs(t.col - col) === 2) score += 1; // Reihe schließen
      if (unit.type === 'archer' && Math.abs(t.col - col) < 2 && (side === 0 ? t.row === row - 1 || t.row === row - 2 : t.row === row + 1 || t.row === row + 2)) score += 1;
    }
    if (score > bestScore) { bestScore = score; best = { col, row }; }
  }
  if (best) return best;
  for (let depth = 0; depth <= 4; depth += 1) for (let col = 0; col <= 14; col += 1) { const row = side === 0 ? 15 - depth : depth; if (canPlace(state, side, key, col, row)) return { col, row }; }
  return null;
}

const copy = (value) => JSON.parse(JSON.stringify(value));
export function randomPlan(state, side, random) {
  const army = state.sides[side]; const roster = ROSTERS[side === 0 ? 'rome' : state.enemy];
  if (army.offers.length) chooseBoon(state, side, army.offers[Math.floor(random() * army.offers.length)]);
  // Vorlieben: Wer eine Einheit ausgebildet hat, wirbt sie öfter an. In jedem Plan sind nur einige Einheiten gefragt.
  const taste = Object.fromEntries(roster.map((key) => [key, (random() < 0.45 ? 0.05 : 0.2 + random() ** 2) * (1 + 0.7 * (army.training[key] ?? []).length)]));
  const wantLevel = random(); const wantTrain = random() * 0.9; const save = random() < 0.15;
  for (let guard = 0; guard < 14; guard += 1) {
    if (army.freeTraining > 0) { trainRandom(state, side, random); }
    const options = [];
    const ready = army.troops.filter((t) => canLevel(state, side, t));
    if (ready.length) options.push(['level', wantLevel + 0.4]);
    if (army.recruits > 0) options.push(['recruit', 1]);
    if (state.battle > 1 && army.troops.some((t) => (army.training[t.key] ?? []).length < TRAINING[t.key].length && trainingCost(state, side, t.key) <= army.gold)) options.push(['train', wantTrain * 0.8]);
    if (!options.length) break;
    let pick = random() * options.reduce((s, o) => s + o[1], 0); let action = options[0][0];
    for (const [name, weight] of options) { pick -= weight; if (pick <= 0) { action = name; break; } }
    if (action === 'level') levelUp(state, side, ready[Math.floor(random() * ready.length)].id);
    else if (action === 'train') trainRandom(state, side, random);
    else {
      const affordable = roster.filter((key) => UNITS[key].cost <= army.gold);
      if (!affordable.length) { if (save || !ready.length) break; levelUp(state, side, ready[0].id); continue; }
      let roll = random() * affordable.reduce((s, key) => s + taste[key], 0); let key = affordable[0];
      for (const k of affordable) { roll -= taste[k]; if (roll <= 0) { key = k; break; } }
      const spot = findSpot(state, side, key, random);
      if (!spot) break;
      recruit(state, side, key, spot.col, spot.row);
    }
  }
  if (random() < 0.5) shuffleTroops(state, side, random);
  return state;
}
function trainRandom(state, side, random) {
  const army = state.sides[side]; const pool = [];
  for (const troop of army.troops) for (const lesson of TRAINING[troop.key]) if (!(army.training[troop.key] ?? []).includes(lesson.key) && trainingCost(state, side, troop.key) <= army.gold) pool.push([troop.key, lesson.key]);
  if (!pool.length) { army.freeTraining = 0; return; }
  const [key, lesson] = pool[Math.floor(random() * pool.length)]; train(state, side, key, lesson);
}
function shuffleTroops(state, side, random) {
  const army = state.sides[side];
  for (let n = 0; n < 1 + Math.floor(random() * 3) && army.troops.length; n += 1) {
    const troop = army.troops[Math.floor(random() * army.troops.length)];
    if (!troop.fresh && army.moves <= 0) continue;
    const spot = findSpot(state, side, troop.key, random);
    if (spot) moveTroop(state, side, troop.id, spot.col, spot.row);
  }
}

// Probiert Pläne im Kopf durch und nimmt den besten. foresight = wie viele Gegenpläne er sich vorstellt.
export function* planSide(state, side, { samples, foresight = 1, random }) {
  const rivals = [];
  for (let n = 0; n < foresight; n += 1) rivals.push(randomPlan(copy(state), 1 - side, random).sides[1 - side]);
  let best = null; let bestScore = -Infinity;
  for (let n = 0; n < samples; n += 1) {
    const trial = randomPlan(copy(state), side, random); let score = 0;
    for (const rival of rivals) {
      const scene = { ...trial, sides: side === 0 ? [trial.sides[0], rival] : [rival, trial.sides[1]] };
      const B = prepareBattle(scene, 5 + n, 0.1);
      while (!B.over) { // alle 8 Takte eine Pause, damit die Oberfläche flüssig bleibt
        if (B.tick % 10 === 0) { commandArmy(B, 0); commandArmy(B, 1); }
        stepBattle(B);
        if (B.tick % 8 === 0) yield best;
      }
      score += (B.survivors[side] / B.startValue[side] - B.survivors[1 - side] / B.startValue[1 - side]) / rivals.length;
    }
    score += Math.min(6, trial.sides[side].gold) * 0.004;
    if (score > bestScore) { bestScore = score; best = trial.sides[side]; }
  }
  return best;
}
export function planNow(state, side, options) {
  const run = planSide(state, side, options); let step = run.next();
  while (!step.done) step = run.next();
  return step.value;
}
// bonus: zusätzliche Denare des Gegners vor jeder Schlacht
export const LEVELS = {
  easy: { name: 'Leicht', text: 'Der Gegner stellt sich ohne viel Plan auf', samples: 1, foresight: 1, bonus: 0 },
  normal: { name: 'Normal', text: 'Er probiert fünf Pläne im Kopf durch', samples: 5, foresight: 1, bonus: 0 },
  hard: { name: 'Schwer', text: 'Vierzehn Pläne und 1 Denar mehr je Schlacht', samples: 14, foresight: 2, bonus: 1 }
};
