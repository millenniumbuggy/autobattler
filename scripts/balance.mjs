import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { patternAssignments, planAiAdjustment, planAiDeployment } from '../src/ai.js';
import {
  BOARD_SIZE,
  DEPLOYMENT_ROWS,
  DIFFICULTIES,
  MAX_UNITS_PER_SIDE,
  SIDES,
  getRomanClassChangeError,
  getStandardFormation
} from '../src/data.js';
import {
  assignDeployment,
  createCampaign,
  getSideUnits,
  getUnitAt,
  moveAdjustedUnit,
  prepareNextBattle,
  resolveCombatRound,
  rollInitiative,
  setUnitLoadout,
  startBattle
} from '../src/engine.js';
import { FACTION_ORDER, getFaction } from '../src/factions.js';
import { cloneState, simulateBattle, simulateClonedBattle } from '../src/simulation.js';
import { UNITS } from '../src/units.js';

export const DEFAULT_BALANCE_OPTIONS = Object.freeze({
  series: 40,
  k: 6,
  level: 'normal',
  faction: null
});

export const BALANCE_SEED = 0x00c0ffee;

export const TARGET_WINS = Object.freeze({
  gauls: Object.freeze({ easy: 7.4, normal: 6.1, hard: 3.5 }),
  germans: Object.freeze({ easy: 7.3, normal: 5.5, hard: 3.0 }),
  britons: Object.freeze({ easy: 6.8, normal: 5.1, hard: 2.7 }),
  pompeians: Object.freeze({ easy: 5.9, normal: 5.4, hard: 2.8 }),
  pontus: Object.freeze({ easy: 7.6, normal: 6.1, hard: 3.6 }),
  numidians: Object.freeze({ easy: 5.8, normal: 4.4, hard: 2.6 }),
  parthians: Object.freeze({ easy: 4.4, normal: 3.7, hard: 2.0 })
});

const PROBE_BATTLES = 6;
const BONUS_SAMPLES = 4;
const SWAP_PROBABILITY = 1 / 3;
const DIRECTIONS = Object.freeze([[-1, 0], [1, 0], [0, -1], [0, 1]]);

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

export function parseBalanceArgs(argv) {
  const options = { ...DEFAULT_BALANCE_OPTIONS };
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
    } else {
      throw new Error(`Unbekannte Option: --${name}.`);
    }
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

function standardAssignments(state, unitKeys) {
  const units = getSideUnits(state, SIDES.PLAYER).map((unit) => {
    const unitKey = unitKeys[unit.id];
    return { ...unit, unitKey, type: UNITS[unitKey].type };
  });
  const positions = getStandardFormation(units);
  return units.map((unit) => ({
    unitId: unit.id,
    ...positions.get(unit.id)
  }));
}

function randomAssignments(state, random) {
  const cells = [];
  for (let row = BOARD_SIZE - DEPLOYMENT_ROWS; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      cells.push({ row, col });
    }
  }
  const positions = shuffled(cells, random);
  return getSideUnits(state, SIDES.PLAYER).map((unit, index) => ({
    unitId: unit.id,
    ...positions[index]
  }));
}

function currentUnitKeys(state) {
  return Object.fromEntries(getSideUnits(state, SIDES.PLAYER).map((unit) => [unit.id, unit.unitKey]));
}

function romanChoices(units, unitKeys, unit, includeCurrent = false) {
  const projected = units.map((candidate) => {
    const unitKey = unitKeys[candidate.id];
    return { ...candidate, unitKey, type: UNITS[unitKey].type };
  });
  const current = projected.find((candidate) => candidate.id === unit.id);
  return Object.values(UNITS)
    .filter((definition) => (
      definition.faction === 'rome' && (includeCurrent || definition.key !== current.unitKey) &&
      !getRomanClassChangeError(projected, current, definition)
    ))
    .map((definition) => definition.key);
}

function candidateUnitKeys(state, candidateIndex, random) {
  const units = getSideUnits(state, SIDES.PLAYER);
  const unitKeys = currentUnitKeys(state);
  if (candidateIndex === 0) {
    return unitKeys;
  }
  if (state.battleNumber === 1) {
    for (const unit of units) {
      const choices = romanChoices(units, unitKeys, unit, true);
      if (choices.length > 0) {
        unitKeys[unit.id] = choices[randomIndex(random, choices.length)];
      }
    }
    return unitKeys;
  }
  if (random() < SWAP_PROBABILITY) {
    const unit = units[randomIndex(random, units.length)];
    const choices = romanChoices(units, unitKeys, unit);
    if (choices.length > 0) {
      unitKeys[unit.id] = choices[randomIndex(random, choices.length)];
    }
  }
  return unitKeys;
}

export function createPlayerCandidates(state, k, random) {
  return Array.from({ length: k }, (_, index) => {
    if (index === 0) {
      return { assignments: currentAssignments(state), unitKeys: candidateUnitKeys(state, index, random) };
    }
    if (index === 1) {
      const unitKeys = candidateUnitKeys(state, index, random);
      return { assignments: standardAssignments(state, unitKeys), unitKeys };
    }
    if (index % 2 === 0) {
      const unitKeys = candidateUnitKeys(state, index, random);
      const units = getSideUnits(state, SIDES.PLAYER).map((unit) => ({
        ...unit,
        unitKey: unitKeys[unit.id],
        type: UNITS[unitKeys[unit.id]].type
      }));
      return { assignments: patternAssignments(units, SIDES.PLAYER, random), unitKeys };
    }
    const assignments = randomAssignments(state, random);
    const unitKeys = candidateUnitKeys(state, index, random);
    return { assignments, unitKeys };
  });
}

function applyPlayerCandidate(state, candidate) {
  const pending = getSideUnits(state, SIDES.PLAYER)
    .filter((unit) => candidate.unitKeys[unit.id] !== unit.unitKey);
  while (pending.length > 0) {
    const roster = state.roster[SIDES.PLAYER];
    const index = pending.findIndex((unit) => {
      const rosterUnit = roster.find((candidateUnit) => candidateUnit.id === unit.id);
      const definition = UNITS[candidate.unitKeys[unit.id]];
      return !getRomanClassChangeError(roster, rosterUnit, definition);
    });
    if (index < 0) {
      throw new Error('Die Armeevariante verletzt die Klassenlimits.');
    }
    const [unit] = pending.splice(index, 1);
    setUnitLoadout(state, unit.id, candidate.unitKeys[unit.id]);
  }
  assignDeployment(state, SIDES.PLAYER, candidate.assignments);
}

function formationFromUnits(state, side) {
  return getSideUnits(state, side).map((unit) => ({
    unitId: unit.id,
    row: unit.row,
    col: unit.col
  }));
}

function historicalFormation(state, formation) {
  const units = getSideUnits(state, SIDES.ENEMY);
  const savedById = new Map(formation.map((entry) => [entry.unitId, entry]));
  if (units.some((unit) => !savedById.has(unit.id))) {
    return null;
  }
  return units.map((unit) => {
    const saved = savedById.get(unit.id);
    return { unitId: unit.id, row: saved.row, col: saved.col };
  });
}

function knownEnemyFormations(state) {
  if (state.enemyRevealed) {
    return [formationFromUnits(state, SIDES.ENEMY)];
  }
  const history = state.formationHistory?.[SIDES.ENEMY] ?? [];
  const formations = history.slice(-3).map((formation) => historicalFormation(state, formation)).filter(Boolean);
  return formations.length > 0 ? formations : [formationFromUnits(state, SIDES.ENEMY)];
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

function legalAdjustments(state, side) {
  const moves = [];
  for (const unit of getSideUnits(state, side)) {
    if (state.initiative.movedUnitIds.includes(unit.id)) {
      continue;
    }
    for (const [rowOffset, colOffset] of DIRECTIONS) {
      const row = unit.row + rowOffset;
      const col = unit.col + colOffset;
      if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE || getUnitAt(state, row, col)) {
        continue;
      }
      moves.push({ unitId: unit.id, row, col });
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

function evaluatePlayerCandidate(state, candidate, enemyFormations, random) {
  const candidateState = cloneState(state);
  candidateState.logEnabled = false;
  applyPlayerCandidate(candidateState, candidate);
  const values = [];
  for (let trial = 0; trial < PROBE_BATTLES; trial += 1) {
    const copy = cloneState(candidateState);
    assignDeployment(copy, SIDES.ENEMY, enemyFormations[trial % enemyFormations.length]);
    applyThoughtDice(copy, random);
    applyRandomAdjustments(copy, random);
    values.push(playerBattleValue(simulateClonedBattle(copy)));
  }
  const average = values.reduce((total, value) => total + value, 0) / values.length;
  const worst = Math.min(...values);
  return 0.7 * average + 0.3 * worst;
}

export function planPlayerDeployment(state, k, random) {
  const candidates = createPlayerCandidates(state, k, random);
  const enemyFormations = knownEnemyFormations(state);
  let best = null;
  for (const candidate of candidates) {
    const score = evaluatePlayerCandidate(state, candidate, enemyFormations, random);
    if (!best || score > best.score) {
      best = { candidate, score };
    }
  }
  return best;
}

export function planPlayerAdjustment(state, random) {
  if (state.phase !== 'adjustment' || state.initiative?.winner !== SIDES.PLAYER) {
    return [];
  }
  const events = [];
  let currentScore = playerBattleValue(simulateBattle(state));
  while (state.initiative.remaining > 0) {
    const samples = shuffled(legalAdjustments(state, SIDES.PLAYER), random).slice(0, BONUS_SAMPLES);
    let best = null;
    for (const move of samples) {
      const copy = cloneState(state);
      moveAdjustedUnit(copy, SIDES.PLAYER, move.unitId, { row: move.row, col: move.col });
      const score = playerBattleValue(simulateBattle(copy));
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

function playSeries(factionKey, level, k, random) {
  const state = createCampaign({ seed: nextSeed(random), enemyFaction: factionKey, difficulty: level });
  let playerSwaps = 0;
  let enemySwaps = 0;
  while (true) {
    let enemyPlan = null;
    if (state.deploysFirst === SIDES.ENEMY) {
      enemyPlan = planAiDeployment(state);
    }
    const playerPlan = planPlayerDeployment(state, k, random);
    applyPlayerCandidate(state, playerPlan.candidate);
    if (state.battleNumber > 1 && state.loadoutChange) {
      playerSwaps += 1;
    }
    if (state.deploysFirst === SIDES.PLAYER) {
      state.phase = 'aiPlanning';
      enemyPlan = planAiDeployment(state);
      state.phase = 'deployment';
    }
    if (enemyPlan?.swap) {
      enemySwaps += 1;
    }
    const initiative = rollInitiative(state);
    if (initiative.winner === SIDES.PLAYER) {
      planPlayerAdjustment(state, random);
    } else if (initiative.winner === SIDES.ENEMY) {
      planAiAdjustment(state, SIDES.ENEMY);
    }
    startBattle(state);
    while (state.phase === 'resolving') {
      resolveCombatRound(state);
    }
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
    swaps: { player: playerSwaps, enemy: enemySwaps }
  };
}

function factionSeed(seed, factionKey) {
  let hash = seed >>> 0;
  for (let index = 0; index < factionKey.length; index += 1) {
    hash = Math.imul(hash ^ factionKey.charCodeAt(index), 16777619) >>> 0;
  }
  return hash;
}

function summarize(factionKey, level, series, totals) {
  const averageWins = totals.playerWins / series;
  const targetWins = TARGET_WINS[factionKey][level];
  const deviation = averageWins - targetWins;
  return {
    faction: factionKey,
    level,
    series,
    seriesWinPercent: 100 * totals.seriesWins / series,
    averageWins,
    averageLosses: totals.enemyWins / series,
    earlyWinPercent: 100 * totals.earlyWins / totals.earlyBattles,
    lateWinPercent: 100 * totals.lateWins / totals.lateBattles,
    averagePlayerLevel: totals.playerLevels / (series * MAX_UNITS_PER_SIDE),
    averageEnemyLevel: totals.enemyLevels / (series * MAX_UNITS_PER_SIDE),
    playerSwaps: totals.playerSwaps,
    enemySwaps: totals.enemySwaps,
    targetWins,
    deviation,
    marked: Math.abs(deviation) > 1.0
  };
}

export function runBalance(options = {}) {
  const resolved = { ...DEFAULT_BALANCE_OPTIONS, ...options };
  const seed = resolved.seed ?? BALANCE_SEED;
  const factions = resolved.faction ? [resolved.faction] : [...FACTION_ORDER];
  return factions.map((factionKey) => {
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
      playerSwaps: 0,
      enemySwaps: 0
    };
    for (let index = 0; index < resolved.series; index += 1) {
      const result = playSeries(factionKey, resolved.level, resolved.k, random);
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
      totals.playerSwaps += result.swaps.player;
      totals.enemySwaps += result.swaps.enemy;
    }
    return summarize(factionKey, resolved.level, resolved.series, totals);
  });
}

function number(value, digits = 1) {
  return value.toFixed(digits).replace('.', ',');
}

function signed(value) {
  return `${value >= 0 ? '+' : ''}${number(value, 2)}`;
}

export function formatBalanceTable(rows) {
  const headers = ['Fraktion', 'Serien %', 'Siege Ø', 'Nied. Ø', 'P1–3 %', 'P8–10 %', 'Stufe R Ø', 'Stufe G Ø', 'Tausche R', 'Tausche G', 'Soll Ø', 'Δ', 'Mark'];
  const table = rows.map((row) => [
    getFaction(row.faction).name,
    number(row.seriesWinPercent),
    number(row.averageWins, 2),
    number(row.averageLosses, 2),
    number(row.earlyWinPercent),
    number(row.lateWinPercent),
    number(row.averagePlayerLevel, 2),
    number(row.averageEnemyLevel, 2),
    String(row.playerSwaps),
    String(row.enemySwaps),
    number(row.targetWins),
    signed(row.deviation),
    row.marked ? '*' : ''
  ]);
  const widths = headers.map((header, column) => Math.max(header.length, ...table.map((row) => row[column].length)));
  const line = (row) => row.map((value, column) => value.padEnd(widths[column])).join(' | ').trimEnd();
  const separator = widths.map((width) => '-'.repeat(width)).join('-+-');
  return [line(headers), separator, ...table.map(line)].join('\n');
}

export function formatBalanceReport(rows, options = {}) {
  const resolved = { ...DEFAULT_BALANCE_OPTIONS, ...options };
  const seed = resolved.seed ?? BALANCE_SEED;
  return [
    `Balance-Messung: ${resolved.series} Serien je Fraktion, k=${resolved.k}, Grad=${DIFFICULTIES[resolved.level].label}, fester Startwert=${seed >>> 0}`,
    'Tausche sind Summen über alle gemessenen Serien. * markiert eine Abweichung von mehr als 1,0 Siegen vom Richtwert.',
    formatBalanceTable(rows)
  ].join('\n');
}

function main() {
  try {
    const options = parseBalanceArgs(process.argv.slice(2));
    const rows = runBalance(options);
    console.log(formatBalanceReport(rows, options));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main();
}
