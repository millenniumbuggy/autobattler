import { resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';
import { planAiAdjustment, planAiDeployment, planAiOrders } from '../src/ai.js';
import {
  BOARD_ROWS,
  BOARD_COLS,
  CARD_PLAYS,
  DIFFICULTIES,
  KADER_SIZE,
  SIDES,
  VETERAN_NAMES,
  VETERAN_XP_CAP
} from '../src/data.js';
import {
  ORDER_KEYS,
  fillOrder,
  getAllowedDepths,
  getOrderDefinition,
  createOrderCandidate,
  makeOrderCandidate,
  assignmentsAllowTerrain,
  nearestTerrainOrderCandidate,
  shiftAssignmentsAwayFromRiver
} from '../src/orders-of-battle.js';
import {
  assignRosterDeployment,
  createCampaign,
  getSideUnits,
  getUnitAt,
  moveAdjustedUnit,
  prepareNextBattle,
  resolveCombatRound,
  rollInitiative,
  startBattle
} from '../src/engine.js';
import { FACTION_ORDER, getFaction } from '../src/factions.js';
import { directionOffset, getBattleLine } from '../src/formations.js';
import { cloneState, simulateBattle, simulateClonedBattle } from '../src/simulation.js';
import { UNITS, getEffectiveClass, getUnitDef, getUnitStats } from '../src/units.js';
import {
  CARD_DEFINITIONS,
  CARD_KEYS,
  canPlay,
  confirmOrders,
  hasCardEffect,
  playCard,
  releaseHold,
  swingDirections
} from '../src/cards.js';
import { TERRAIN_KINDS, terrainCellAt } from '../src/terrain.js';

export const DEFAULT_BALANCE_OPTIONS = Object.freeze({
  series: 40,
  k: 3,
  level: 'normal',
  faction: null,
  veterans: 0,
  enemyVeterans: 0,
  player: 'thumb'
});

export const BALANCE_SEED = 0x00c0ffee;

export const TARGET_WINS = Object.freeze({
  gauls: Object.freeze({
    easy: Object.freeze({ '0:0': 6.6 }),
    normal: Object.freeze({ '0:0': 5.1, '2:2': 4.6 }),
    hard: Object.freeze({ '0:1': 4.1 })
  }),
  germans: Object.freeze({
    easy: Object.freeze({ '0:0': 6.4 }),
    normal: Object.freeze({ '0:0': 5.4, '2:2': 4.4 }),
    hard: Object.freeze({ '0:1': 3.0 })
  }),
  britons: Object.freeze({
    easy: Object.freeze({ '0:0': 5.7 }),
    normal: Object.freeze({ '0:0': 4.7, '2:2': 3.8 }),
    hard: Object.freeze({ '0:1': 3.0 })
  }),
  pompeians: Object.freeze({
    easy: Object.freeze({ '0:0': 5.9 }),
    normal: Object.freeze({ '0:0': 4.0, '2:2': 4.2 }),
    hard: Object.freeze({ '0:1': 2.4 })
  }),
  pontus: Object.freeze({
    easy: Object.freeze({ '0:0': 6.3 }),
    normal: Object.freeze({ '0:0': 4.1, '2:2': 4.4 }),
    hard: Object.freeze({ '0:1': 3.2 })
  }),
  numidians: Object.freeze({
    easy: Object.freeze({ '0:0': 5.0 }),
    normal: Object.freeze({ '0:0': 4.2, '2:2': 3.4 }),
    hard: Object.freeze({ '0:1': 2.4 })
  }),
  parthians: Object.freeze({
    easy: Object.freeze({ '0:0': 5.3 }),
    normal: Object.freeze({ '0:0': 3.7, '2:2': 3.7 }),
    hard: Object.freeze({ '0:1': 2.5 })
  })
});

const PROBE_BATTLES = 6;
const BONUS_SAMPLES = 4;
const DIRECTIONS = Object.freeze([[-1, 0], [1, 0], [0, -1], [0, 1]]);
const BALANCE_VETERAN_UNIT_KEYS = Object.freeze(['rome_gallic_rider', 'rome_legionary']);
const CLASS_KEYS = Object.freeze(['light', 'heavy', 'archer', 'cavalry']);
const ROMAN_UNIT_KEYS = Object.freeze(Object.entries(UNITS)
  .filter(([, definition]) => definition.faction === 'rome')
  .map(([key]) => key));
const TIMING_KEYS = Object.freeze(['probe', 'playerDeployment', 'enemyDeployment', 'playerOrders', 'enemyOrders']);

function emptyCardStats() {
  return Object.fromEntries(CARD_KEYS.map((key) => [key, { hand: 0, played: 0 }]));
}

function emptyOrderStats() {
  return Object.fromEntries([...ORDER_KEYS, 'free'].map((key) => [key, { battles: 0, wins: 0 }]));
}

export function createBalanceMetrics() {
  return {
    battles: 0,
    roundsTotal: 0,
    firstDamageRoundTotal: 0,
    firstDamageBattles: 0,
    endings: { annihilation: 0, rout: 0, strength: 0 },
    terrain: Object.fromEntries(Object.keys(TERRAIN_KINDS).map((key) => [key, { battles: 0, wins: 0 }])),
    orders: { player: emptyOrderStats(), enemy: emptyOrderStats() },
    romanUnits: Object.fromEntries(ROMAN_UNIT_KEYS.map((key) => [key, { fields: 0, battles: 0 }])),
    romanClasses: Object.fromEntries(CLASS_KEYS.map((key) => [key, 0])),
    cards: { player: emptyCardStats(), enemy: emptyCardStats() },
    timings: Object.fromEntries(TIMING_KEYS.map((key) => [key, { count: 0, totalMs: 0, maxMs: 0 }]))
  };
}

function measureTiming(metrics, key, callback) {
  if (!metrics) {
    return callback();
  }
  const started = performance.now();
  try {
    return callback();
  } finally {
    const elapsed = performance.now() - started;
    const timing = metrics.timings[key];
    timing.count += 1;
    timing.totalMs += elapsed;
    timing.maxMs = Math.max(timing.maxMs, elapsed);
  }
}

function probeBattle(state, metrics, cloned = false) {
  return measureTiming(metrics, 'probe', () => (cloned ? simulateClonedBattle(state) : simulateBattle(state)));
}

function recordCardHands(state, metrics) {
  for (const side of [SIDES.PLAYER, SIDES.ENEMY]) {
    for (const card of state.cards[side].hand) {
      metrics.cards[side][card.key].hand += 1;
    }
  }
}

function recordCardPlays(state, metrics) {
  for (const side of [SIDES.PLAYER, SIDES.ENEMY]) {
    for (const play of state.orders.plays[side]) {
      const card = state.cards[side].hand.find((candidate) => candidate.id === play.cardId);
      if (card) {
        metrics.cards[side][card.key].played += 1;
      }
    }
  }
}

function recordBattleAnalytics(metrics, battle) {
  metrics.battles += 1;
  metrics.roundsTotal += battle.rounds;
  if (battle.firstDamageRound !== null) {
    metrics.firstDamageBattles += 1;
    metrics.firstDamageRoundTotal += battle.firstDamageRound;
  }
  metrics.endings[battle.reason] += 1;
  const terrain = metrics.terrain[battle.terrainKind];
  terrain.battles += 1;
  terrain.wins += Number(battle.winner === SIDES.PLAYER);
  for (const side of [SIDES.PLAYER, SIDES.ENEMY]) {
    const order = metrics.orders[side][battle.orders[side]];
    order.battles += 1;
    order.wins += Number(battle.winner === side);
  }
  for (const unit of battle.playerUnits) {
    metrics.romanUnits[unit.unitKey].fields += 1;
    metrics.romanClasses[unit.type] += 1;
  }
  for (const key of new Set(battle.playerUnits.map((unit) => unit.unitKey))) {
    metrics.romanUnits[key].battles += 1;
  }
}

export function createRandom(seed = BALANCE_SEED) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function randomIndex(random, length) {
  return Math.floor(random() * length);
}

function shuffled(values, random) {
  const copy = [...values];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = randomIndex(random, index + 1);
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

function nextSeed(random) {
  return Math.floor(random() * 4294967296) >>> 0;
}

function positiveInteger(value, name) {
  if (!/^[1-9]\d*$/.test(value ?? '') || !Number.isSafeInteger(Number(value))) {
    throw new Error(`${name} muss eine positive ganze Zahl sein.`);
  }
  return Number(value);
}

function veteranOption(value, name) {
  if (!/^[0-2]$/.test(String(value ?? ''))) {
    throw new Error(`${name} muss 0, 1 oder 2 sein.`);
  }
  return Number(value);
}

function resolvedOptions(options = {}) {
  const resolved = { ...DEFAULT_BALANCE_OPTIONS, ...options };
  if (resolved.player === 'search' && options.k === undefined) {
    resolved.k = 6;
  }
  if (!['thumb', 'search'].includes(resolved.player)) {
    throw new Error(`Unbekannter Spieler: ${resolved.player}. Erlaubt sind thumb, search.`);
  }
  resolved.veterans = veteranOption(resolved.veterans, 'veterans');
  resolved.enemyVeterans = veteranOption(resolved.enemyVeterans, 'enemyVeterans');
  return resolved;
}

export function parseBalanceArgs(argv) {
  const options = { ...DEFAULT_BALANCE_OPTIONS };
  let kProvided = false;
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (!argument.startsWith('--')) {
      throw new Error(`Unbekanntes Argument: ${argument}.`);
    }
    const equals = argument.indexOf('=');
    const name = equals === -1 ? argument.slice(2) : argument.slice(2, equals);
    let value = equals === -1 ? null : argument.slice(equals + 1);
    if (value === null) {
      index += 1;
      value = argv[index];
    }
    if (value === undefined) {
      throw new Error(`Für --${name} fehlt ein Wert.`);
    }
    if (name === 'series') {
      options.series = positiveInteger(value, 'series');
    } else if (name === 'k') {
      options.k = positiveInteger(value, 'k');
      kProvided = true;
    } else if (name === 'level') {
      if (!DIFFICULTIES[value]) {
        throw new Error(`Unbekannter Grad: ${value}. Erlaubt sind ${Object.keys(DIFFICULTIES).join(', ')}.`);
      }
      options.level = value;
    } else if (name === 'faction') {
      if (!FACTION_ORDER.includes(value)) {
        throw new Error(`Unbekannte Fraktion: ${value}. Erlaubt sind ${FACTION_ORDER.join(', ')}.`);
      }
      options.faction = value;
    } else if (name === 'veterans' || name === 'enemy-veterans') {
      const optionName = name === 'veterans' ? 'veterans' : 'enemyVeterans';
      options[optionName] = veteranOption(value, name);
    } else if (name === 'player') {
      if (!['thumb', 'search'].includes(value)) {
        throw new Error(`Unbekannter Spieler: ${value}. Erlaubt sind thumb, search.`);
      }
      options.player = value;
    } else {
      throw new Error(`Unbekannte Option: --${name}.`);
    }
  }
  if (options.player === 'search' && !kProvided) {
    options.k = 6;
  }
  return options;
}

function currentAssignments(state) {
  return getSideUnits(state, SIDES.PLAYER).map((unit) => ({
    unitId: unit.id,
    row: unit.row,
    col: unit.col
  }));
}

function randomOrderCandidate(state, side, units, random) {
  const order = ORDER_KEYS[randomIndex(random, ORDER_KEYS.length)];
  const definition = getOrderDefinition(order);
  const depths = getAllowedDepths(definition);
  const depth = depths[randomIndex(random, depths.length)];
  const offset = randomIndex(random, BOARD_COLS - definition.width + 1);
  const mirrored = random() < 0.5;
  const selected = fillOrder(definition, units, () => random() * 1.3);
  return makeOrderCandidate(order, selected.map((unit) => unit.id), {
    side,
    depth,
    offset,
    mirrored
  });
}

function randomPlayerCandidate(state, random) {
  return randomOrderCandidate(state, SIDES.PLAYER, state.roster[SIDES.PLAYER], random);
}

export function createPlayerCandidates(state, k, random) {
  const candidates = [
    { assignments: currentAssignments(state) },
    ...Array.from({ length: k }, () => randomPlayerCandidate(state, random))
  ];
  return candidates.map((candidate) => candidate.order
    ? nearestTerrainOrderCandidate(candidate, state.terrain) ?? candidate
    : { ...candidate, assignments: shiftAssignmentsAwayFromRiver(candidate.assignments, state.terrain) ?? candidate.assignments });
}

function applyPlayerCandidate(state, candidate) {
  assignRosterDeployment(state, SIDES.PLAYER, candidate.assignments);
}

function formationFromUnits(state, side) {
  return getSideUnits(state, side).map((unit) => ({
    unitId: unit.id,
    row: unit.row,
    col: unit.col
  }));
}

function knownEnemyFormations(state, random) {
  if (state.enemyRevealed) {
    return [formationFromUnits(state, SIDES.ENEMY)];
  }
  const history = state.formationHistory?.[SIDES.ENEMY] ?? [];
  const formations = history.slice(-3).map((formation) => formation.map((entry) => ({ ...entry })));
  const valid = formations.filter((formation) => assignmentsAllowTerrain(formation, state.terrain));
  if (valid.length > 0) {
    return valid;
  }
  if (formations.length === 0 && state.battleNumber === 1) {
    const candidate = randomOrderCandidate(state, SIDES.ENEMY, state.roster[SIDES.ENEMY], random);
    const nearest = nearestTerrainOrderCandidate(candidate, state.terrain) ?? candidate;
    return [nearest.assignments];
  }
  const current = formationFromUnits(state, SIDES.ENEMY);
  if (assignmentsAllowTerrain(current, state.terrain)) {
    return [current];
  }
  const fallback = nearestTerrainOrderCandidate(createOrderCandidate('line', state.roster[SIDES.ENEMY], {
    side: SIDES.ENEMY
  }), state.terrain);
  return [fallback?.assignments ?? current];
}

function applyThoughtDice(state, random) {
  const playerRoll = 1 + randomIndex(random, 6);
  const enemyRoll = 1 + randomIndex(random, 6);
  const winner = playerRoll === enemyRoll ? 'draw' : playerRoll > enemyRoll ? SIDES.PLAYER : SIDES.ENEMY;
  const difference = Math.abs(playerRoll - enemyRoll);
  state.phase = 'adjustment';
  state.initiative = {
    playerRoll,
    enemyRoll,
    winner,
    difference,
    remaining: difference,
    movedUnitIds: []
  };
}

function hasOwnNeighbor(state, unit) {
  return getSideUnits(state, unit.side).some((other) => (
    other.id !== unit.id &&
    Math.abs(other.row - unit.row) <= 1 &&
    Math.abs(other.col - unit.col) <= 1
  ));
}

function connectedAdjustment(state, side, move) {
  const copy = cloneState(state);
  moveAdjustedUnit(copy, side, move.unitId, { row: move.row, col: move.col });
  return getSideUnits(copy, side).every((unit) => hasOwnNeighbor(copy, unit));
}

export function legalAdjustments(state, side) {
  const moves = [];
  for (const unit of getSideUnits(state, side)) {
    if (state.initiative.movedUnitIds.includes(unit.id)) {
      continue;
    }
    for (const [rowOffset, colOffset] of DIRECTIONS) {
      const row = unit.row + rowOffset;
      const col = unit.col + colOffset;
      if (row < 0 || row >= BOARD_ROWS || col < 0 || col >= BOARD_COLS ||
        terrainCellAt(state.terrain, row, col) === '~' || getUnitAt(state, row, col)) {
        continue;
      }
      const move = { unitId: unit.id, row, col };
      if (connectedAdjustment(state, side, move)) {
        moves.push(move);
      }
    }
  }
  return moves;
}

function applyRandomAdjustments(state, random) {
  const side = state.initiative.winner;
  if (side === 'draw') {
    return;
  }
  while (state.initiative.remaining > 0) {
    const moves = legalAdjustments(state, side);
    if (moves.length === 0) {
      break;
    }
    const move = moves[randomIndex(random, moves.length)];
    moveAdjustedUnit(state, side, move.unitId, { row: move.row, col: move.col });
  }
}

function playerBattleValue(result) {
  const victoryBonus = result.winner === SIDES.PLAYER ? 1 : result.winner === SIDES.ENEMY ? -1 : 0;
  return result.playerShare - result.enemyShare + victoryBonus;
}

function evaluatePlayerCandidate(state, candidate, enemyFormations, random, metrics) {
  const candidateState = cloneState(state);
  candidateState.logEnabled = false;
  applyPlayerCandidate(candidateState, candidate);
  const values = [];
  for (let trial = 0; trial < PROBE_BATTLES; trial += 1) {
    const copy = cloneState(candidateState);
    assignRosterDeployment(copy, SIDES.ENEMY, enemyFormations[trial % enemyFormations.length]);
    applyThoughtDice(copy, random);
    applyRandomAdjustments(copy, random);
    values.push(playerBattleValue(probeBattle(copy, metrics, true)));
  }
  const average = values.reduce((total, value) => total + value, 0) / values.length;
  const worst = Math.min(...values);
  return 0.7 * average + 0.3 * worst;
}

export function planPlayerDeployment(state, k, random, metrics = null) {
  const candidates = createPlayerCandidates(state, k, random);
  const enemyFormations = knownEnemyFormations(state, random);
  let best = null;
  for (const candidate of candidates) {
    const score = evaluatePlayerCandidate(state, candidate, enemyFormations, random, metrics);
    if (!best || score > best.score) {
      best = { candidate, score };
    }
  }
  return best;
}

export function planPlayerAdjustment(state, random, metrics = null) {
  if (state.phase !== 'adjustment' || state.initiative?.winner !== SIDES.PLAYER) {
    return [];
  }
  const events = [];
  let currentScore = playerBattleValue(probeBattle(state, metrics));
  while (state.initiative.remaining > 0) {
    const samples = shuffled(legalAdjustments(state, SIDES.PLAYER), random).slice(0, BONUS_SAMPLES);
    let best = null;
    for (const move of samples) {
      const copy = cloneState(state);
      moveAdjustedUnit(copy, SIDES.PLAYER, move.unitId, { row: move.row, col: move.col });
      const score = playerBattleValue(probeBattle(copy, metrics));
      if (score > currentScore && (!best || score > best.score)) {
        best = { ...move, score };
      }
    }
    if (!best) {
      break;
    }
    const result = moveAdjustedUnit(state, SIDES.PLAYER, best.unitId, { row: best.row, col: best.col });
    events.push(result.event);
    currentScore = best.score;
  }
  return events;
}


function unitDistance(left, right) {
  return Math.abs(left.row - right.row) + Math.abs(left.col - right.col);
}

function nearestOpponent(state, unit, row = unit.row, col = unit.col) {
  let nearest = null;
  for (const candidate of state.units) {
    if (candidate.hp <= 0 || candidate.side === unit.side) {
      continue;
    }
    const distance = Math.abs(candidate.row - row) + Math.abs(candidate.col - col);
    if (!nearest || distance < nearest.distance) {
      nearest = { unit: candidate, distance };
    }
  }
  return nearest;
}

function nearestOpponentDistance(state, unit) {
  return nearestOpponent(state, unit)?.distance ?? Number.POSITIVE_INFINITY;
}

function forwardGap(state, unit, row = unit.row, col = unit.col) {
  let gap = Number.POSITIVE_INFINITY;
  for (const candidate of state.units) {
    if (candidate.hp <= 0 || candidate.side === unit.side) {
      continue;
    }
    const ahead = unit.side === SIDES.PLAYER ? candidate.row < row : candidate.row > row;
    if (ahead) {
      gap = Math.min(gap, Math.abs(candidate.col - col));
    }
  }
  return gap;
}

function effectiveRange(state, unit) {
  const stats = getUnitStats(unit);
  const salvo = unit.ability?.id === 'salvo' && !unit.hasAttacked ? Math.max(2, stats.range) : stats.range;
  return salvo + (unit.type === 'archer' && terrainCellAt(state.terrain, unit.row, unit.col) === 'H' ? 1 : 0);
}

function gapAfterSwing(state, unit, direction) {
  const offset = directionOffset(unit.side, direction);
  let row = unit.row;
  let col = unit.col;
  for (let step = 0; step < 3; step += 1) {
    const nextRow = row + offset.row;
    const nextCol = col + offset.col;
    if (nextRow < 0 || nextRow >= BOARD_ROWS || nextCol < 0 || nextCol >= BOARD_COLS || getUnitAt(state, nextRow, nextCol)) {
      break;
    }
    row = nextRow;
    col = nextCol;
  }
  return forwardGap(state, unit, row, col);
}

export function scoreThumbPlay(state, play) {
  const card = state.cards?.[SIDES.PLAYER]?.hand.find((candidate) => candidate.id === play.cardId);
  const unit = getSideUnits(state, SIDES.PLAYER).find((candidate) => candidate.id === play.unitId);
  if (!card || !unit) {
    return null;
  }
  const nearest = nearestOpponent(state, unit);
  const distance = nearest?.distance ?? Number.POSITIVE_INFINITY;
  const unitClass = getEffectiveClass(unit);
  if (card.key === 'schwenken') {
    const gap = forwardGap(state, unit);
    const after = gapAfterSwing(state, unit, play.direction);
    if (gap >= effectiveRange(state, unit) && after < gap) {
      return 1.2 * (gap - after);
    }
    return null;
  }
  if (card.key === 'halten') {
    const brace = unit.ability?.id === 'brace' || getUnitDef(unit).ability?.id === 'brace';
    const cavalryNear = state.units.some((candidate) => (
      candidate.hp > 0 && candidate.side !== unit.side && getEffectiveClass(candidate) === 'cavalry' && unitDistance(unit, candidate) <= 5
    ));
    return brace && cavalryNear ? 1 : null;
  }
  if (card.key === 'eilmarsch') {
    const archerNear = state.units.some((candidate) => (
      candidate.hp > 0 && candidate.side !== unit.side && getEffectiveClass(candidate) === 'archer' && unitDistance(unit, candidate) <= 9
    ));
    return unitClass === 'cavalry' && archerNear ? 1 : null;
  }
  if (card.key === 'zurueckfallen') {
    return unitClass === 'archer' && distance === 1 ? 2 : null;
  }
  if (card.key === 'sturmangriff') {
    if (effectiveRange(state, unit) !== 1 || distance > 7) {
      return null;
    }
    return (unitClass === 'cavalry' ? 3 : 2) - 0.5 * Math.max(0, distance - 4);
  }
  if (card.key === 'ansporn') {
    if (distance > 8) {
      return null;
    }
    const strengthened = [unit];
    for (const [rowOffset, colOffset] of DIRECTIONS) {
      const neighbor = getSideUnits(state, SIDES.PLAYER).find((candidate) => (
        candidate.row === unit.row + rowOffset && candidate.col === unit.col + colOffset
      ));
      if (neighbor) {
        strengthened.push(neighbor);
      }
    }
    const count = strengthened.filter((candidate) => nearestOpponentDistance(state, candidate) <= 8).length;
    return 1.1 * count;
  }
  if (card.key === 'schilde_hoch') {
    if (distance > 7) {
      return null;
    }
    return 1.5 + 0.05 * (8 - distance) + (unitClass === 'heavy' ? 1 : 0);
  }
  if (card.key === 'versorgen') {
    const healed = Math.min(3, getUnitStats(unit).maxHp - unit.hp);
    return healed > 0 ? 0.8 * healed : null;
  }
  return null;
}

export function planThumbOrders(state) {
  if (state.phase !== 'orders') {
    return [];
  }
  while (state.orders.plays[SIDES.PLAYER].length < CARD_PLAYS) {
    let best = null;
    for (const card of state.cards[SIDES.PLAYER].hand) {
      for (const unit of getSideUnits(state, SIDES.PLAYER)) {
        const rosterIndex = state.roster[SIDES.PLAYER].findIndex((candidate) => candidate.id === unit.id);
        const directions = card.key === 'schwenken' ? swingDirections(unit) : [null];
        for (const direction of directions) {
          const play = { cardId: card.id, unitId: unit.id, direction };
          if (!canPlay(state, SIDES.PLAYER, play)) {
            continue;
          }
          const score = scoreThumbPlay(state, play);
          if (score === null) {
            continue;
          }
          if (!best || score > best.score || (score === best.score && rosterIndex < best.rosterIndex)) {
            best = { play, score, rosterIndex };
          }
        }
      }
    }
    if (!best || best.score <= 0.5) {
      break;
    }
    playCard(state, SIDES.PLAYER, best.play);
  }
  return state.orders.plays[SIDES.PLAYER].map((play) => ({ ...play }));
}

function rotatePosition(unit) {
  return {
    ...unit,
    row: Number.isInteger(unit.row) ? BOARD_ROWS - 1 - unit.row : unit.row,
    col: Number.isInteger(unit.col) ? BOARD_COLS - 1 - unit.col : unit.col
  };
}

function createSearchCopy(state, random) {
  const copy = cloneState(state);
  copy.units = copy.units.map((unit) => ({
    ...rotatePosition(unit),
    side: unit.side === SIDES.PLAYER ? SIDES.ENEMY : SIDES.PLAYER
  }));
  const roster = copy.roster;
  copy.roster = { player: roster.enemy, enemy: roster.player };
  const cards = copy.cards;
  copy.cards = { player: cards.enemy, enemy: cards.player };
  const plays = copy.orders.plays;
  copy.orders.plays = { player: plays.enemy, enemy: plays.player };
  if (copy.terrain?.cells) {
    copy.terrain = {
      ...copy.terrain,
      cells: Array.from({ length: BOARD_ROWS }, (_, row) => (
        Array.from({ length: BOARD_COLS }, (__, col) => copy.terrain.cells[BOARD_ROWS - 1 - row][BOARD_COLS - 1 - col]).join('')
      ))
    };
  }
  copy.aiOrdersPause = null;
  copy.aiRngState = nextSeed(random);
  copy.logEnabled = false;
  return copy;
}

export function planSearchOrders(state, random) {
  if (state.phase !== 'orders') {
    return [];
  }
  const copy = createSearchCopy(state, random);
  const plays = planAiOrders(copy, { cardSamples: 12, cardPlays: CARD_PLAYS });
  for (const unit of getSideUnits(state, SIDES.PLAYER)) {
    if (!hasCardEffect(unit, 'halten')) {
      continue;
    }
    const rotated = copy.units.find((candidate) => candidate.id === unit.id);
    if (rotated && !hasCardEffect(rotated, 'halten')) {
      releaseHold(state, unit.id);
    }
  }
  for (const play of plays) {
    if (!state.orders.plays[SIDES.PLAYER].some((candidate) => candidate.cardId === play.cardId)) {
      playCard(state, SIDES.PLAYER, play);
    }
  }
  return state.orders.plays[SIDES.PLAYER].map((play) => ({ ...play }));
}

export function createBalanceVeterans(count) {
  return BALANCE_VETERAN_UNIT_KEYS.slice(0, count).map((unitKey) => ({
    unitKey,
    name: VETERAN_NAMES[UNITS[unitKey].type][0],
    xp: VETERAN_XP_CAP,
    kills: 0,
    series: 1
  }));
}

export function measureHeavyAttacks(state, events) {
  const deathIds = new Set(events
    .filter((event) => event.type === 'death')
    .map((event) => event.unitId));
  const snapshot = state.units
    .filter((unit) => unit.hp > 0 || deathIds.has(unit.id))
    .map((unit) => ({ ...unit, hp: unit.hp > 0 ? unit.hp : 1 }));
  let heavyAttacks = 0;
  let frontalHeavyAttacks = 0;
  for (const event of events) {
    if (event.type !== 'attack') {
      continue;
    }
    const attacker = snapshot.find((unit) => unit.id === event.attackerId);
    if (attacker?.type !== 'heavy') {
      continue;
    }
    heavyAttacks += 1;
    const target = snapshot.find((unit) => unit.id === event.targetId);
    const forward = attacker.side === SIDES.PLAYER ? -1 : 1;
    const frontal = target && attacker.col === target.col && target.row === attacker.row + forward;
    if (frontal && getBattleLine(attacker, snapshot, state.terrain).length >= 2) {
      frontalHeavyAttacks += 1;
    }
  }
  return { heavyAttacks, frontalHeavyAttacks };
}

export function orderForCandidate(candidate, previous = 'line') {
  return candidate?.order ?? previous;
}

function playSeries(factionKey, options, random, metrics) {
  const { level, k, veterans, enemyVeterans, player } = options;
  const state = createCampaign({
    seed: nextSeed(random),
    enemyFaction: factionKey,
    difficulty: level,
    veterans: createBalanceVeterans(veterans),
    enemyVeterans
  });
  let heavyAttacks = 0;
  let frontalHeavyAttacks = 0;
  const selectedOrders = { player: 'line', enemy: 'line' };
  while (true) {
    if (state.deploysFirst === SIDES.ENEMY) {
      const enemyPlan = measureTiming(metrics, 'enemyDeployment', () => planAiDeployment(state));
      selectedOrders.enemy = orderForCandidate(enemyPlan, selectedOrders.enemy);
    }
    const playerPlan = measureTiming(metrics, 'playerDeployment', () => planPlayerDeployment(state, k, random, metrics));
    selectedOrders.player = orderForCandidate(playerPlan.candidate, selectedOrders.player);
    applyPlayerCandidate(state, playerPlan.candidate);
    if (state.deploysFirst === SIDES.PLAYER) {
      state.phase = 'aiPlanning';
      const enemyPlan = measureTiming(metrics, 'enemyDeployment', () => planAiDeployment(state));
      selectedOrders.enemy = orderForCandidate(enemyPlan, selectedOrders.enemy);
      state.phase = 'deployment';
    }
    const orders = { ...selectedOrders };
    const playerUnits = getSideUnits(state, SIDES.PLAYER).map((unit) => ({
      unitKey: unit.unitKey,
      type: unit.type
    }));
    const terrainKind = state.terrain.kind;
    const initiative = rollInitiative(state);
    if (initiative.winner === SIDES.PLAYER) {
      planPlayerAdjustment(state, random, metrics);
    } else if (initiative.winner === SIDES.ENEMY) {
      planAiAdjustment(state, SIDES.ENEMY);
    }
    startBattle(state);
    let rounds = 0;
    let firstDamageRound = null;
    while (state.phase !== 'gameover') {
      if (state.phase === 'orders') {
        recordCardHands(state, metrics);
        measureTiming(metrics, 'playerOrders', () => (
          player === 'search' ? planSearchOrders(state, random) : planThumbOrders(state)
        ));
        measureTiming(metrics, 'enemyOrders', () => planAiOrders(state));
        recordCardPlays(state, metrics);
        confirmOrders(state);
      }
      const events = resolveCombatRound(state);
      rounds += 1;
      if (firstDamageRound === null && events.some((event) => event.type === 'attack' && event.amount > 0)) {
        firstDamageRound = rounds;
      }
      const measured = measureHeavyAttacks(state, events);
      heavyAttacks += measured.heavyAttacks;
      frontalHeavyAttacks += measured.frontalHeavyAttacks;
    }
    recordBattleAnalytics(metrics, {
      winner: state.winner,
      reason: state.winReason,
      rounds,
      firstDamageRound,
      terrainKind,
      orders,
      playerUnits
    });
    if (state.campaignOver) {
      break;
    }
    prepareNextBattle(state);
  }
  return {
    campaignWinner: state.campaignWinner,
    score: { ...state.score },
    battleHistory: state.battleHistory.map((battle) => ({ ...battle })),
    finalLevels: {
      player: state.roster[SIDES.PLAYER].map((unit) => unit.level),
      enemy: state.roster[SIDES.ENEMY].map((unit) => unit.level)
    },
    finalHeavyCount: state.roster[SIDES.PLAYER].filter((unit) => unit.type === 'heavy').length,
    heavyAttacks,
    frontalHeavyAttacks
  };
}

function factionSeed(seed, factionKey) {
  let hash = seed >>> 0;
  for (let index = 0; index < factionKey.length; index += 1) {
    hash = Math.imul(hash ^ factionKey.charCodeAt(index), 16777619) >>> 0;
  }
  return hash;
}

export function isBalanceDeviationMarked(deviation) {
  return Math.abs(deviation) > 1.2 + 1e-9;
}

function summarize(factionKey, options, totals) {
  const { level, series, veterans, enemyVeterans, player } = options;
  const averageWins = totals.playerWins / series;
  const targetWins = player === 'thumb'
    ? TARGET_WINS[factionKey][level]?.[`${veterans}:${enemyVeterans}`] ?? null
    : null;
  const deviation = targetWins === null ? null : averageWins - targetWins;
  return {
    faction: factionKey,
    level,
    player,
    series,
    seriesWinPercent: 100 * totals.seriesWins / series,
    averageWins,
    averageLosses: totals.enemyWins / series,
    earlyWinPercent: 100 * totals.earlyWins / totals.earlyBattles,
    lateWinPercent: 100 * totals.lateWins / totals.lateBattles,
    averagePlayerLevel: totals.playerLevels / (series * KADER_SIZE),
    averageEnemyLevel: totals.enemyLevels / (series * KADER_SIZE),
    heavyCounts: totals.heavyCounts.slice(1),
    heavyPercentages: totals.heavyCounts.slice(1).map((count) => 100 * count / series),
    heavyAttacks: totals.heavyAttacks,
    frontalHeavyAttacks: totals.frontalHeavyAttacks,
    frontalHeavyAttackPercent: totals.heavyAttacks === 0 ? 0 : 100 * totals.frontalHeavyAttacks / totals.heavyAttacks,
    targetWins,
    deviation,
    marked: targetWins !== null && isBalanceDeviationMarked(deviation)
  };
}

export function runBalanceDetailed(options = {}) {
  const resolved = resolvedOptions(options);
  const seed = resolved.seed ?? BALANCE_SEED;
  const factions = resolved.faction ? [resolved.faction] : [...FACTION_ORDER];
  const metrics = createBalanceMetrics();
  const rows = factions.map((factionKey) => {
    const random = createRandom(factionSeed(seed, factionKey));
    const totals = {
      seriesWins: 0,
      playerWins: 0,
      enemyWins: 0,
      earlyWins: 0,
      earlyBattles: 0,
      lateWins: 0,
      lateBattles: 0,
      playerLevels: 0,
      enemyLevels: 0,
      heavyCounts: [0, 0, 0, 0, 0, 0],
      heavyAttacks: 0,
      frontalHeavyAttacks: 0
    };
    for (let index = 0; index < resolved.series; index += 1) {
      const result = playSeries(factionKey, resolved, random, metrics);
      totals.seriesWins += Number(result.campaignWinner === SIDES.PLAYER);
      totals.playerWins += result.score.player;
      totals.enemyWins += result.score.enemy;
      for (const battle of result.battleHistory) {
        if (battle.battle <= 3) {
          totals.earlyBattles += 1;
          totals.earlyWins += Number(battle.winner === SIDES.PLAYER);
        }
        if (battle.battle >= 8) {
          totals.lateBattles += 1;
          totals.lateWins += Number(battle.winner === SIDES.PLAYER);
        }
      }
      totals.playerLevels += result.finalLevels.player.reduce((total, level) => total + level, 0);
      totals.enemyLevels += result.finalLevels.enemy.reduce((total, level) => total + level, 0);
      totals.heavyCounts[result.finalHeavyCount] += 1;
      totals.heavyAttacks += result.heavyAttacks;
      totals.frontalHeavyAttacks += result.frontalHeavyAttacks;
    }
    return summarize(factionKey, resolved, totals);
  });
  return { rows, metrics };
}

export function runBalance(options = {}) {
  return runBalanceDetailed(options).rows;
}

function number(value, digits = 1) {
  return value.toFixed(digits).replace('.', ',');
}

function signed(value) {
  return `${value >= 0 ? '+' : ''}${number(value, 2)}`;
}

export function formatBalanceTable(rows) {
  const headers = ['Fraktion', 'Serien %', 'Siege Ø', 'Nied. Ø', 'P1–3 %', 'P8–10 %', 'Stufe R Ø', 'Stufe G Ø', 'Soll Ø', 'Δ', 'Mark'];
  const table = rows.map((row) => [
    getFaction(row.faction).name,
    number(row.seriesWinPercent),
    number(row.averageWins, 2),
    number(row.averageLosses, 2),
    number(row.earlyWinPercent),
    number(row.lateWinPercent),
    number(row.averagePlayerLevel, 2),
    number(row.averageEnemyLevel, 2),
    row.targetWins === null ? '–' : number(row.targetWins),
    row.deviation === null ? '–' : signed(row.deviation),
    row.marked ? '*' : ''
  ]);
  const widths = headers.map((header, column) => Math.max(header.length, ...table.map((row) => row[column].length)));
  const line = (row) => row.map((value, column) => value.padEnd(widths[column])).join(' | ').trimEnd();
  const separator = widths.map((width) => '-'.repeat(width)).join('-+-');
  return [line(headers), separator, ...table.map(line)].join('\n');
}

export function formatBalanceExtras(rows) {
  const headers = ['Fraktion', '1 Schwer %', '2 Schwere %', '3 Schwere %', '4 Schwere %', '5 Schwere %', 'Frontal %', 'Frontal / schwere Angriffe'];
  const table = rows.map((row) => [
    getFaction(row.faction).name,
    ...row.heavyPercentages.map((value) => number(value)),
    number(row.frontalHeavyAttackPercent),
    `${row.frontalHeavyAttacks}/${row.heavyAttacks}`
  ]);
  const widths = headers.map((header, column) => Math.max(header.length, ...table.map((row) => row[column].length)));
  const line = (row) => row.map((value, column) => value.padEnd(widths[column])).join(' | ').trimEnd();
  const separator = widths.map((width) => '-'.repeat(width)).join('-+-');
  return [line(headers), separator, ...table.map(line)].join('\n');
}

function percent(part, whole) {
  return whole === 0 ? 0 : 100 * part / whole;
}

function formatSimpleTable(headers, rows) {
  const table = rows.map((row) => row.map((value) => String(value)));
  const widths = headers.map((header, column) => Math.max(header.length, ...table.map((row) => row[column].length)));
  const line = (row) => row.map((value, column) => value.padEnd(widths[column])).join(' | ').trimEnd();
  const separator = widths.map((width) => '-'.repeat(width)).join('-+-');
  return [line(headers), separator, ...table.map(line)].join('\n');
}

export function formatBalanceAnalytics(metrics) {
  const battles = metrics.battles;
  const averageRounds = battles === 0 ? 0 : metrics.roundsTotal / battles;
  const averageFirstDamage = metrics.firstDamageBattles === 0
    ? null
    : metrics.firstDamageRoundTotal / metrics.firstDamageBattles;
  const orderRows = [SIDES.PLAYER, SIDES.ENEMY].flatMap((side) => (
    [...ORDER_KEYS, 'free']
      .filter((key) => key !== 'free' || metrics.orders[side][key].battles > 0)
      .map((key) => {
        const stat = metrics.orders[side][key];
        return [
          side === SIDES.PLAYER ? 'Rom' : 'Gegner',
          key === 'free' ? 'frei' : getOrderDefinition(key).name,
          stat.battles,
          number(percent(stat.wins, stat.battles))
        ];
      })
  ));
  const unitRows = ROMAN_UNIT_KEYS.map((key) => {
    const stat = metrics.romanUnits[key];
    return [
      getUnitDef({ unitKey: key }).shortName,
      number(stat.fields / Math.max(1, battles), 2),
      stat.battles,
      number(percent(stat.battles, battles))
    ];
  });
  const classRows = CLASS_KEYS.map((key) => [key, number(metrics.romanClasses[key] / Math.max(1, battles), 2)]);
  const cardRows = [SIDES.PLAYER, SIDES.ENEMY].flatMap((side) => CARD_KEYS.map((key) => {
    const stat = metrics.cards[side][key];
    return [
      side === SIDES.PLAYER ? 'Rom' : 'Gegner',
      CARD_DEFINITIONS[key].name,
      stat.hand,
      stat.played,
      number(percent(stat.played, stat.hand))
    ];
  }));
  const terrainRows = Object.entries(TERRAIN_KINDS).map(([key, name]) => {
    const stat = metrics.terrain[key];
    return [name, stat.battles, stat.wins, number(percent(stat.wins, stat.battles))];
  });
  const timingLabels = {
    probe: 'Direkte Probekämpfe',
    playerDeployment: 'Rom-Aufstellung',
    enemyDeployment: 'Gegner-Aufstellung',
    playerOrders: 'Rom-Befehlspause',
    enemyOrders: 'Gegner-Befehlspause'
  };
  const timingRows = TIMING_KEYS.map((key) => {
    const timing = metrics.timings[key];
    return [
      timingLabels[key],
      timing.count,
      number(timing.count === 0 ? 0 : timing.totalMs / timing.count, 3),
      number(timing.maxMs, 3)
    ];
  });
  return [
    `Auswertung: ${battles} Partien, Ø ${number(averageRounds, 2)} Runden, erster Schaden Ø ${averageFirstDamage === null ? '–' : number(averageFirstDamage, 2)}.`,
    `Enden: Vernichtung ${metrics.endings.annihilation} (${number(percent(metrics.endings.annihilation, battles))} %), Flucht ${metrics.endings.rout} (${number(percent(metrics.endings.rout, battles))} %), Rundenlimit ${metrics.endings.strength} (${number(percent(metrics.endings.strength, battles))} %).`,
    'Schlachtordnungen: Auswahl und Siegquote der jeweiligen Seite.',
    formatSimpleTable(['Seite', 'Ordnung', 'Partien', 'Sieg %'], orderRows),
    'Römische Einheiten: Ø Anzahl und Partien mit Feldeinsatz; Klassen als Ø Anzahl je Partie.',
    formatSimpleTable(['Einheit', 'Ø Anzahl', 'Partien', 'Anteil %'], unitRows),
    formatSimpleTable(['Klasse', 'Ø je Partie'], classRows),
    'Karten: gespielte Karten und Anteil an Kartenhand-Vorkommen.',
    formatSimpleTable(['Seite', 'Karte', 'Hand', 'Gespielt', 'Anteil %'], cardRows),
    'Gelände: Partien und Siege Roms.',
    formatSimpleTable(['Karte', 'Partien', 'Siege Rom', 'Sieg %'], terrainRows),
    'Zeiten in ms: direkte Probekämpfe des Balance-Skripts; Aufstellungs- und Pausenzeiten einschließlich der dortigen KI-Proben.',
    formatSimpleTable(['Messung', 'Aufrufe', 'Ø ms', 'Max ms'], timingRows)
  ].join('\n');
}

export function formatBalanceReport(rows, options = {}, metrics = null) {
  const resolved = resolvedOptions(options);
  const seed = resolved.seed ?? BALANCE_SEED;
  const cardText = resolved.player === 'search'
    ? 'Karten: Rom mit planAiOrders (cardSamples=12, höchstens 3); der Gegner plant nach Grad.'
    : 'Karten: Rom nach Faustregeln ohne Probekampf; der Gegner plant nach Grad.';
  const sections = [
    `Balance-Messung: ${resolved.series} Serien je Fraktion, k=${resolved.k}, Grad=${DIFFICULTIES[resolved.level].label}, Spieler=${resolved.player}, fester Startwert=${seed >>> 0}`,
    `Veteranen: Rom=${resolved.veterans}, Gegner=${resolved.enemyVeterans}.`,
    cardText,
    'Aufstellung: letzte Formation plus k Zufallskandidaten aus allen zwölf Kadereinheiten, alle Ordnungen mit Gewicht 1; Kaderwerte bleiben unverändert. * markiert bei thumb mehr als 1,2 Siege Abweichung; – bedeutet kein Richtwert.',
    formatBalanceTable(rows),
    'Zusatz: Serienend-Verteilung der römischen Schwere; Frontal = Schlachtreihe ab Länge 2 bei allen schweren Angriffen beider Seiten.',
    formatBalanceExtras(rows)
  ];
  if (resolved.player === 'search') {
    sections.push('Search-Referenz Normal 0:0: 7,8 Siege (nur Information, kein Richtwert und kein Testkriterium).');
  }
  if (metrics) {
    sections.push(formatBalanceAnalytics(metrics));
  }
  return sections.join('\n');
}

function main() {
  try {
    const options = parseBalanceArgs(process.argv.slice(2));
    const { rows, metrics } = runBalanceDetailed(options);
    console.log(formatBalanceReport(rows, options, metrics));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main();
}
