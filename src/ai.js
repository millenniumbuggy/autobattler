import { BOARD_ROWS, BOARD_COLS, DEPLOYMENT_ROWS, DIFFICULTIES, SIDES, getStandardFormation } from './data.js';
import { getFaction } from './factions.js';
import { UNITS } from './units.js';
import {
  assignDeployment,
  getSideUnits,
  getUnitAt,
  moveAdjustedUnit,
  setEnemyUnitLoadout
} from './engine.js';
import { cloneState, simulateBattle, simulateClonedBattle } from './simulation.js';

export const AI_DEPLOYMENT_SETTINGS = DIFFICULTIES.normal;

function opposingSide(side) {
  return side === SIDES.PLAYER ? SIDES.ENEMY : SIDES.PLAYER;
}

function random(state) {
  if (!Number.isInteger(state.aiRngState)) {
    state.aiRngState = state.rngState >>> 0;
  }
  state.aiRngState = (Math.imul(state.aiRngState, 1664525) + 1013904223) >>> 0;
  return state.aiRngState / 4294967296;
}

function resolvedSettings(settings, difficulty) {
  const merged = { ...(DIFFICULTIES[difficulty] ?? AI_DEPLOYMENT_SETTINGS), ...settings };
  return {
    randomTries: Math.max(0, Math.floor(merged.randomTries)),
    improveTries: Math.max(0, Math.floor(merged.improveTries)),
    diceTrials: merged.diceTrials === 2 ? 2 : 1,
    swap: merged.swap !== false,
    bonusSamples: Math.max(0, Math.floor(merged.bonusSamples))
  };
}

function emptyPlan() {
  return { events: [], assignments: [], score: null, startScore: null, swap: null };
}

function createCandidate(state, assignments) {
  return {
    assignments: assignments.map((assignment) => ({ ...assignment })),
    unitKeys: Object.fromEntries(getSideUnits(state, SIDES.ENEMY).map((unit) => [unit.id, unit.unitKey]))
  };
}

function copyCandidate(candidate) {
  return {
    assignments: candidate.assignments.map((assignment) => ({ ...assignment })),
    unitKeys: { ...candidate.unitKeys }
  };
}

function startingAssignments(state) {
  const army = getFaction(state.enemyFaction).army;
  return getSideUnits(state, SIDES.ENEMY).map((unit, index) => {
    const position = army[unit.armyIndex ?? index] ?? army[index];
    return { unitId: unit.id, row: position.row, col: position.col };
  });
}

function previousAssignments(state) {
  const history = state.formationHistory?.[SIDES.ENEMY] ?? [];
  const formation = history[history.length - 1];
  if (!formation) {
    return null;
  }
  const units = getSideUnits(state, SIDES.ENEMY);
  if (formation.length !== units.length) {
    return null;
  }
  const assignments = units.map((unit) => {
    const saved = formation.find((entry) => entry.unitId === unit.id);
    return saved ? { unitId: unit.id, row: saved.row, col: saved.col } : null;
  });
  return assignments.every(Boolean) ? assignments : null;
}

function shuffled(values, state) {
  const copy = [...values];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random(state) * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

function randomAssignments(state) {
  const cells = [];
  for (let row = 0; row < DEPLOYMENT_ROWS; row += 1) {
    for (let col = 0; col < BOARD_COLS; col += 1) {
      cells.push({ row, col });
    }
  }
  const units = shuffled(getSideUnits(state, SIDES.ENEMY), state);
  const positions = shuffled(cells, state);
  return units.map((unit, index) => ({ unitId: unit.id, ...positions[index] }));
}

export function patternAssignments(units, side, randomSource) {
  const occupied = new Set();
  const positions = new Map();
  const rowForDepth = (depth) => side === SIDES.ENEMY ? depth : BOARD_ROWS - 1 - depth;
  const keyFor = (row, col) => `${row}:${col}`;
  const ownCells = [];
  for (let depth = 0; depth < DEPLOYMENT_ROWS; depth += 1) {
    for (let col = 0; col < BOARD_COLS; col += 1) {
      ownCells.push({ depth, col });
    }
  }

  function place(unit, sequence) {
    let position = null;
    for (const desired of sequence) {
      const row = rowForDepth(desired.depth);
      const col = desired.col;
      if (row < 0 || row >= BOARD_ROWS || col < 0 || col >= BOARD_COLS || occupied.has(keyFor(row, col))) {
        continue;
      }
      position = { row, col };
      break;
    }
    if (!position) {
      const free = ownCells.filter((cell) => !occupied.has(keyFor(rowForDepth(cell.depth), cell.col)));
      const chosen = free[Math.floor(randomSource() * free.length)];
      position = { row: rowForDepth(chosen.depth), col: chosen.col };
    }
    occupied.add(keyFor(position.row, position.col));
    positions.set(unit.id, { unitId: unit.id, ...position });
  }

  const heavy = units.filter((unit) => unit.type === 'heavy');
  const archers = units.filter((unit) => unit.type === 'archer');
  const light = units.filter((unit) => unit.type === 'light');
  const cavalry = units.filter((unit) => unit.type === 'cavalry');
  const heavyDepth = 1 + Math.floor(randomSource() * 2);
  const breite = Math.max(heavy.length, 3);
  const firstCol = Math.floor(randomSource() * (BOARD_COLS - breite + 1));

  const heavySequence = heavy.map((unused, index) => ({ depth: heavyDepth, col: firstCol + index }));
  heavy.forEach((unit) => place(unit, heavySequence));

  const archerSequence = Array.from({ length: BOARD_COLS }, (unused, index) => ({
    depth: heavyDepth - 1,
    col: firstCol + index
  }));
  archers.forEach((unit) => place(unit, archerSequence));

  const lightSequence = Array.from({ length: BOARD_COLS * 2 }, (unused, index) => {
    const offset = Math.floor(index / 2);
    return {
      depth: heavyDepth,
      col: index % 2 === 0 ? firstCol - 1 - offset : firstCol + breite + offset
    };
  });
  light.forEach((unit) => place(unit, lightSequence));

  const edgeSequences = {
    left: [{ depth: 2, col: 0 }, { depth: 2, col: 1 }, { depth: 1, col: 0 }, { depth: 1, col: 1 }],
    right: [{ depth: 2, col: BOARD_COLS - 1 }, { depth: 2, col: BOARD_COLS - 2 }, { depth: 1, col: BOARD_COLS - 1 }, { depth: 1, col: BOARD_COLS - 2 }]
  };
  const splitCavalry = randomSource() < 0.5;
  const firstSide = randomSource() < 0.5 ? 'left' : 'right';
  const secondSide = firstSide === 'left' ? 'right' : 'left';
  const firstCount = splitCavalry ? Math.ceil(cavalry.length / 2) : cavalry.length;
  cavalry.forEach((unit, index) => {
    const onFirstSide = index < firstCount;
    const edge = onFirstSide ? firstSide : secondSide;
    const edgeIndex = onFirstSide ? index : index - firstCount;
    place(unit, edgeSequences[edge].slice(edgeIndex));
  });

  return units.map((unit) => positions.get(unit.id));
}

function knownPlayerFormations(state) {
  const units = getSideUnits(state, SIDES.PLAYER);
  if (state.deploysFirst === SIDES.PLAYER && state.enemyRevealed === false) {
    return [units.map((unit) => ({ unitId: unit.id, row: unit.row, col: unit.col }))];
  }
  const positions = getStandardFormation(units);
  const standard = new Map(units.map((unit) => [
    unit.id,
    { unitId: unit.id, ...positions.get(unit.id) }
  ]));
  const history = state.formationHistory?.[SIDES.PLAYER] ?? [];
  if (history.length === 0) {
    return [[...standard.values()]];
  }
  return history.map((formation) => units.map((unit) => {
    const saved = formation.find((entry) => entry.unitId === unit.id);
    return saved ? { unitId: unit.id, row: saved.row, col: saved.col } : { ...standard.get(unit.id) };
  }));
}

function prepareCandidateState(state, candidate) {
  const copy = cloneState(state);
  copy.phase = 'deployment';
  copy.logEnabled = false;
  for (const unit of getSideUnits(copy, SIDES.ENEMY)) {
    const unitKey = candidate.unitKeys[unit.id];
    if (unitKey && unitKey !== unit.unitKey) {
      setEnemyUnitLoadout(copy, unit.id, unitKey);
    }
  }
  assignDeployment(copy, SIDES.ENEMY, candidate.assignments);
  return copy;
}

function prepareEvaluation(candidateState, playerFormation) {
  const copy = cloneState(candidateState);
  assignDeployment(copy, SIDES.PLAYER, playerFormation);
  return copy;
}

function applyThoughtDice(state, randomSource) {
  const playerRoll = 1 + Math.floor(randomSource() * 6);
  const enemyRoll = 1 + Math.floor(randomSource() * 6);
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
  if (winner === 'draw') {
    return;
  }
  const forward = winner === SIDES.PLAYER ? -1 : 1;
  while (state.initiative.remaining > 0) {
    const candidates = getSideUnits(state, winner).filter((unit) => {
      if (state.initiative.movedUnitIds.includes(unit.id)) {
        return false;
      }
      const row = unit.row + forward;
      return row >= 0 && row < BOARD_ROWS && !getUnitAt(state, row, unit.col);
    });
    if (candidates.length === 0) {
      break;
    }
    const unit = candidates[Math.floor(randomSource() * candidates.length)];
    moveAdjustedUnit(state, winner, unit.id, { row: unit.row + forward, col: unit.col });
  }
}

function battleValue(result) {
  const victoryBonus = result.winner === SIDES.ENEMY ? 1 : result.winner === SIDES.PLAYER ? -1 : 0;
  return result.enemyShare - result.playerShare + victoryBonus;
}

function evaluateCandidate(state, candidate, playerFormations, settings, randomSource) {
  const values = [];
  const candidateState = prepareCandidateState(state, candidate);
  for (const formation of playerFormations) {
    for (let trial = 0; trial < settings.diceTrials; trial += 1) {
      const evaluation = prepareEvaluation(candidateState, formation);
      if (settings.diceTrials === 2) {
        applyThoughtDice(evaluation, randomSource);
      }
      values.push(battleValue(simulateClonedBattle(evaluation)));
    }
  }
  const average = values.reduce((total, value) => total + value, 0) / values.length;
  const worst = Math.min(...values);
  return 0.7 * average + 0.3 * worst;
}

function validCandidateArmy(state, candidate) {
  const units = getSideUnits(state, SIDES.ENEMY);
  if (units.some((unit) => unit.veteran && candidate.unitKeys[unit.id] !== unit.unitKey)) {
    return false;
  }
  const baseline = state.battleStartEnemyLoadout ?? Object.fromEntries(units.map((unit) => [unit.id, unit.unitKey]));
  const changes = units.filter((unit) => candidate.unitKeys[unit.id] !== (baseline[unit.id] ?? unit.unitKey));
  if (state.battleNumber <= 1 ? changes.length > 0 : changes.length > 1) {
    return false;
  }
  const limits = getFaction(state.enemyFaction).limits;
  const counts = {};
  for (const unit of units) {
    const unitKey = candidate.unitKeys[unit.id];
    if (!UNITS[unitKey] || UNITS[unitKey].faction !== state.enemyFaction) {
      return false;
    }
    counts[unitKey] = (counts[unitKey] ?? 0) + 1;
  }
  return Object.entries(counts).every(([unitKey, count]) => count <= (limits[unitKey] ?? 0));
}

function moveCandidate(state, candidate) {
  const next = copyCandidate(candidate);
  const unitIndex = Math.floor(random(state) * next.assignments.length);
  const target = {
    row: Math.floor(random(state) * DEPLOYMENT_ROWS),
    col: Math.floor(random(state) * BOARD_COLS)
  };
  const moving = next.assignments[unitIndex];
  const occupantIndex = next.assignments.findIndex((assignment) => assignment.row === target.row && assignment.col === target.col);
  if (occupantIndex === unitIndex) {
    return next;
  }
  const previous = { row: moving.row, col: moving.col };
  moving.row = target.row;
  moving.col = target.col;
  if (occupantIndex >= 0) {
    next.assignments[occupantIndex].row = previous.row;
    next.assignments[occupantIndex].col = previous.col;
  }
  return next;
}

function swapPositionsCandidate(candidate, state) {
  const next = copyCandidate(candidate);
  const first = Math.floor(random(state) * next.assignments.length);
  const secondOffset = Math.floor(random(state) * (next.assignments.length - 1));
  const second = secondOffset >= first ? secondOffset + 1 : secondOffset;
  const left = next.assignments[first];
  const right = next.assignments[second];
  [left.row, right.row] = [right.row, left.row];
  [left.col, right.col] = [right.col, left.col];
  return next;
}

function swapUnitCandidate(state, candidate) {
  const units = getSideUnits(state, SIDES.ENEMY).filter((unit) => !unit.veteran);
  if (units.length === 0) {
    return null;
  }
  const unit = units[Math.floor(random(state) * units.length)];
  const currentKey = candidate.unitKeys[unit.id];
  const definitions = Object.values(UNITS).filter((definition) => definition.faction === state.enemyFaction && definition.key !== currentKey);
  if (definitions.length === 0) {
    return null;
  }
  const definition = definitions[Math.floor(random(state) * definitions.length)];
  const next = copyCandidate(candidate);
  next.unitKeys[unit.id] = definition.key;
  return validCandidateArmy(state, next) ? next : null;
}

function improvementCandidate(state, candidate, settings) {
  const roll = random(state);
  const swapEnabled = settings.swap && state.battleNumber > 1;
  if (swapEnabled) {
    if (roll < 0.5) {
      return moveCandidate(state, candidate);
    }
    if (roll < 0.75) {
      return swapPositionsCandidate(candidate, state);
    }
    return swapUnitCandidate(state, candidate);
  }
  return roll < 2 / 3 ? moveCandidate(state, candidate) : swapPositionsCandidate(candidate, state);
}

function* deploymentPlan(state, settings) {
  const playerFormations = knownPlayerFormations(state);
  const randomSource = () => random(state);
  const previous = previousAssignments(state);
  const initial = [];
  if (previous) {
    initial.push(createCandidate(state, previous));
  }
  const starting = createCandidate(state, startingAssignments(state));
  initial.push(starting);
  let best = null;
  let startScore = null;
  for (const candidate of initial) {
    const score = evaluateCandidate(state, candidate, playerFormations, settings, randomSource);
    if (candidate === starting) {
      startScore = score;
    }
    if (!best || score > best.score) {
      best = { ...candidate, score };
    }
    yield;
  }
  for (let index = 0; index < settings.randomTries; index += 1) {
    const assignments = index % 2 === 0
      ? patternAssignments(getSideUnits(state, SIDES.ENEMY), SIDES.ENEMY, randomSource)
      : randomAssignments(state);
    const candidate = createCandidate(state, assignments);
    const score = evaluateCandidate(state, candidate, playerFormations, settings, randomSource);
    if (score > best.score) {
      best = { ...candidate, score };
    }
    yield;
  }
  for (let index = 0; index < settings.improveTries; index += 1) {
    const candidate = improvementCandidate(state, best, settings);
    if (candidate) {
      const score = evaluateCandidate(state, candidate, playerFormations, settings, randomSource);
      if (score > best.score) {
        best = { ...candidate, score };
      }
    }
    yield;
  }
  const events = [];
  for (const unit of getSideUnits(state, SIDES.ENEMY)) {
    const unitKey = best.unitKeys[unit.id];
    if (unitKey !== unit.unitKey) {
      const result = setEnemyUnitLoadout(state, unit.id, unitKey);
      if (result.changed) {
        events.push(result.event);
      }
    }
  }
  events.push(...assignDeployment(state, SIDES.ENEMY, best.assignments));
  state.enemyRevealed = true;
  return {
    events,
    assignments: best.assignments.map((assignment) => ({ ...assignment })),
    score: best.score,
    startScore,
    swap: state.enemyLoadoutChange ? { ...state.enemyLoadoutChange } : null
  };
}

export function planAiDeployment(state, settings = {}) {
  if (!['deployment', 'aiPlanning'].includes(state.phase)) {
    return emptyPlan();
  }
  const iterator = deploymentPlan(state, resolvedSettings(settings, state.difficulty));
  let step = iterator.next();
  while (!step.done) {
    step = iterator.next();
  }
  return step.value;
}

export async function planAiDeploymentAsync(state, settings = {}) {
  if (!['deployment', 'aiPlanning'].includes(state.phase)) {
    return emptyPlan();
  }
  const iterator = deploymentPlan(state, resolvedSettings(settings, state.difficulty));
  let step = iterator.next();
  while (!step.done) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    step = iterator.next();
  }
  return step.value;
}

function nearestOpposingDistance(state, side, row, col) {
  const opponents = getSideUnits(state, opposingSide(side));
  if (opponents.length === 0) {
    return 0;
  }
  return Math.min(...opponents.map((unit) => Math.abs(unit.row - row) + Math.abs(unit.col - col)));
}

function adjustmentScore(state, side, unit, row, col) {
  const distance = nearestOpposingDistance(state, side, row, col);
  const forward = side === SIDES.PLAYER ? unit.row - row : row - unit.row;
  if (unit.type === 'archer') {
    return -Math.abs(distance - 2) * 3 - (distance === 1 ? 6 : 0) + forward * 0.2;
  }
  const cavalryBonus = unit.type === 'cavalry' ? forward : 0;
  return -distance * 2 + forward * 1.5 + cavalryBonus;
}

function planHeuristicAdjustment(state, side) {
  if (state.phase !== 'adjustment' || state.initiative?.winner !== side) {
    return [];
  }
  const events = [];
  const directions = side === SIDES.PLAYER
    ? [[-1, 0], [1, 0], [0, -1], [0, 1]]
    : [[1, 0], [-1, 0], [0, -1], [0, 1]];
  let guard = 0;
  while (state.initiative.remaining > 0 && guard < state.initiative.difference) {
    guard += 1;
    let best = null;
    for (const unit of getSideUnits(state, side)) {
      if (state.initiative.movedUnitIds.includes(unit.id)) {
        continue;
      }
      const currentScore = adjustmentScore(state, side, unit, unit.row, unit.col);
      const unitDirections = unit.type === 'archer' ? directions.slice(0, 1) : directions;
      for (const [rowOffset, colOffset] of unitDirections) {
        const row = unit.row + rowOffset;
        const col = unit.col + colOffset;
        if (row < 0 || row >= BOARD_ROWS || col < 0 || col >= BOARD_COLS || getUnitAt(state, row, col)) {
          continue;
        }
        const score = adjustmentScore(state, side, unit, row, col);
        if (score > currentScore && (!best || score > best.score)) {
          best = { unit, row, col, score };
        }
      }
    }
    if (!best) {
      break;
    }
    const result = moveAdjustedUnit(state, side, best.unit.id, { row: best.row, col: best.col });
    events.push(result.event);
  }
  return events;
}

function planExactAdjustment(state, side, bonusSamples) {
  const events = [];
  const directions = side === SIDES.PLAYER
    ? [[-1, 0], [1, 0], [0, -1], [0, 1]]
    : [[1, 0], [-1, 0], [0, -1], [0, 1]];
  let currentScore = battleValue(simulateBattle(state));
  while (state.initiative.remaining > 0) {
    const legalMoves = [];
    for (const unit of getSideUnits(state, side)) {
      if (state.initiative.movedUnitIds.includes(unit.id)) {
        continue;
      }
      for (const [rowOffset, colOffset] of directions) {
        const row = unit.row + rowOffset;
        const col = unit.col + colOffset;
        if (row < 0 || row >= BOARD_ROWS || col < 0 || col >= BOARD_COLS || getUnitAt(state, row, col)) {
          continue;
        }
        legalMoves.push({ unitId: unit.id, row, col });
      }
    }
    const moves = legalMoves.length > bonusSamples
      ? shuffled(legalMoves, state).slice(0, bonusSamples)
      : legalMoves;
    let best = null;
    for (const move of moves) {
      const copy = cloneState(state);
      moveAdjustedUnit(copy, side, move.unitId, { row: move.row, col: move.col });
      const score = battleValue(simulateBattle(copy));
      if (score > currentScore && (!best || score > best.score)) {
        best = { ...move, score };
      }
    }
    if (!best) {
      break;
    }
    const result = moveAdjustedUnit(state, side, best.unitId, { row: best.row, col: best.col });
    events.push(result.event);
    currentScore = best.score;
  }
  return events;
}

export function planAiAdjustment(state, side = SIDES.ENEMY, settings = {}) {
  const resolved = resolvedSettings(settings, state.difficulty);
  if (resolved.bonusSamples > 0 && side === SIDES.ENEMY && state.phase === 'adjustment' && state.initiative?.winner === side) {
    return planExactAdjustment(state, side, resolved.bonusSamples);
  }
  return planHeuristicAdjustment(state, side);
}
