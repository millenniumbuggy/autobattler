import { BOARD_ROWS, BOARD_COLS, DIFFICULTIES, SIDES } from './data.js';
import {
  assignRosterDeployment,
  getSideUnits,
  getUnitAt,
  moveAdjustedUnit
} from './engine.js';
import {
  ORDER_KEYS,
  ORDER_WEIGHTS,
  assignmentsAllowTerrain,
  isOrderCandidateOnTerrain,
  nearestTerrainOrderCandidate,
  createOrderCandidate,
  fillOrder,
  findOrderCandidate,
  getAllowedDepths,
  getOrderDefinition,
  makeOrderCandidate,
  withOrderLayout,
  withOrderUnits
} from './orders-of-battle.js';
import { cloneBattleState, cloneState, simulateBattle, simulateClonedBattle } from './simulation.js';
import { canPlay, confirmOrders, hasCardEffect, playCard, releaseHold, swingDirections } from './cards.js';
import { terrainCellAt } from './terrain.js';

export const AI_DEPLOYMENT_SETTINGS = DIFFICULTIES.normal;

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
    bonusSamples: Math.max(0, Math.floor(merged.bonusSamples)),
    cardSamples: Math.max(0, Math.floor(merged.cardSamples)),
    cardPlays: Math.max(0, Math.floor(merged.cardPlays)),
    isCurrent: typeof merged.isCurrent === 'function' ? merged.isCurrent : null
  };
}

function emptyPlan() {
  return { events: [], assignments: [], score: null, startScore: null };
}

function copyCandidate(candidate) {
  return withOrderUnits(candidate, [...candidate.unitIds]);
}

function startingAssignments(state) {
  return getSideUnits(state, SIDES.ENEMY).map((unit) => ({
    unitId: unit.id,
    row: unit.row,
    col: unit.col
  }));
}

function startingCandidate(state) {
  return findOrderCandidate(startingAssignments(state), SIDES.ENEMY) ?? createOrderCandidate(
    'line',
    getSideUnits(state, SIDES.ENEMY).length === 8 ? getSideUnits(state, SIDES.ENEMY) : state.roster[SIDES.ENEMY],
    { side: SIDES.ENEMY }
  );
}

function previousCandidate(state) {
  const history = state.formationHistory?.[SIDES.ENEMY] ?? [];
  const formation = history[history.length - 1];
  return formation ? findOrderCandidate(formation, SIDES.ENEMY) : null;
}

function shuffled(values, state) {
  const copy = [...values];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random(state) * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

function weightedOrder(state) {
  const weights = ORDER_WEIGHTS[state.enemyFaction] ?? {};
  const total = ORDER_KEYS.reduce((sum, key) => sum + (weights[key] ?? 1), 0);
  let roll = random(state) * total;
  for (const key of ORDER_KEYS) {
    roll -= weights[key] ?? 1;
    if (roll < 0) {
      return key;
    }
  }
  return ORDER_KEYS[ORDER_KEYS.length - 1];
}

export function randomOrderCandidate(state) {
  const order = weightedOrder(state);
  const definition = getOrderDefinition(order);
  const depths = getAllowedDepths(definition);
  const depth = depths[Math.floor(random(state) * depths.length)];
  const offset = Math.floor(random(state) * (BOARD_COLS - definition.width + 1));
  const mirrored = random(state) < 0.5;
  const units = fillOrder(definition, state.roster[SIDES.ENEMY], () => random(state) * 1.3);
  return makeOrderCandidate(order, units.map((unit) => unit.id), {
    side: SIDES.ENEMY,
    depth,
    offset,
    mirrored
  });
}

function knownPlayerFormations(state) {
  const units = getSideUnits(state, SIDES.PLAYER);
  const current = units.map((unit) => ({ unitId: unit.id, row: unit.row, col: unit.col }));
  if (state.deploysFirst === SIDES.PLAYER && state.enemyRevealed === false) {
    return [current];
  }
  const history = state.formationHistory?.[SIDES.PLAYER] ?? [];
  const line = createOrderCandidate('line', units.length === 8 ? units : state.roster[SIDES.PLAYER], {
    side: SIDES.PLAYER
  });
  const formations = history.length > 0
    ? history.map((formation) => formation.map((entry) => ({ ...entry })))
    : [line.assignments];
  const valid = formations.filter((formation) => assignmentsAllowTerrain(formation, state.terrain));
  if (valid.length > 0) {
    return valid;
  }
  if (assignmentsAllowTerrain(current, state.terrain)) {
    return [current];
  }
  const fallback = nearestTerrainOrderCandidate(line, state.terrain);
  return [fallback?.assignments ?? current];
}

function prepareCandidateState(state, candidate) {
  const copy = cloneState(state);
  copy.phase = 'deployment';
  copy.logEnabled = false;
  assignRosterDeployment(copy, SIDES.ENEMY, candidate.assignments);
  return copy;
}

function prepareEvaluation(candidateState, playerFormation) {
  const copy = cloneState(candidateState);
  assignRosterDeployment(copy, SIDES.PLAYER, playerFormation);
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
      return row >= 0 && row < BOARD_ROWS && terrainCellAt(state.terrain, row, unit.col) !== '~' && !getUnitAt(state, row, unit.col);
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

function shiftedCandidate(state, candidate) {
  const definition = getOrderDefinition(candidate.order);
  const maximum = BOARD_COLS - definition.width;
  const direction = random(state) < 0.5 ? -1 : 1;
  const distance = 1 + Math.floor(random(state) * 2);
  let offset = Math.max(0, Math.min(maximum, candidate.offset + direction * distance));
  if (offset === candidate.offset) {
    offset = Math.max(0, Math.min(maximum, candidate.offset - direction * distance));
  }
  return withOrderLayout(candidate, { offset });
}

export function improveOrderCandidate(state, candidate) {
  const roll = random(state);
  if (roll < 0.3) {
    return shiftedCandidate(state, candidate);
  }
  if (roll < 0.4) {
    return withOrderLayout(candidate, { mirrored: !candidate.mirrored });
  }
  if (roll < 0.5) {
    const depths = getAllowedDepths(candidate.order).filter((depth) => depth !== candidate.depth);
    if (depths.length === 0) {
      return withOrderLayout(candidate, { mirrored: !candidate.mirrored });
    }
    return withOrderLayout(candidate, { depth: depths[Math.floor(random(state) * depths.length)] });
  }
  if (roll < 0.75) {
    const unitIds = [...candidate.unitIds];
    const first = Math.floor(random(state) * unitIds.length);
    const secondOffset = Math.floor(random(state) * (unitIds.length - 1));
    const second = secondOffset >= first ? secondOffset + 1 : secondOffset;
    [unitIds[first], unitIds[second]] = [unitIds[second], unitIds[first]];
    return withOrderUnits(candidate, unitIds);
  }
  const unitIds = [...candidate.unitIds];
  const selected = new Set(unitIds);
  const reserve = state.roster[SIDES.ENEMY].filter((unit) => !selected.has(unit.id));
  const slot = Math.floor(random(state) * unitIds.length);
  const replacement = reserve[Math.floor(random(state) * reserve.length)];
  unitIds[slot] = replacement.id;
  return withOrderUnits(candidate, unitIds);
}

function* deploymentPlan(state, settings) {
  const playerFormations = knownPlayerFormations(state);
  const randomSource = () => random(state);
  const previous = previousCandidate(state);
  const starting = startingCandidate(state);
  const initial = previous ? [previous, starting] : [starting];
  let best = null;
  let startScore = null;
  for (const candidate of initial) {
    if (!isOrderCandidateOnTerrain(candidate, state.terrain)) {
      yield;
      continue;
    }
    const score = evaluateCandidate(state, candidate, playerFormations, settings, randomSource);
    if (candidate === starting) {
      startScore = score;
    }
    if (!best || score > best.score) {
      best = { ...copyCandidate(candidate), score };
    }
    yield;
  }
  for (let index = 0; index < settings.randomTries; index += 1) {
    const candidate = randomOrderCandidate(state);
    if (isOrderCandidateOnTerrain(candidate, state.terrain)) {
      const score = evaluateCandidate(state, candidate, playerFormations, settings, randomSource);
      if (!best || score > best.score) {
        best = { ...copyCandidate(candidate), score };
      }
    }
    yield;
  }
  if (!best) {
    const fallback = nearestTerrainOrderCandidate(createOrderCandidate('line', state.roster[SIDES.ENEMY], {
      side: SIDES.ENEMY
    }), state.terrain);
    if (!fallback) {
      throw new Error('Keine Aufstellung ohne Flussfeld verfügbar.');
    }
    const score = evaluateCandidate(state, fallback, playerFormations, settings, randomSource);
    best = { ...copyCandidate(fallback), score };
    startScore = score;
  }
  for (let index = 0; index < settings.improveTries; index += 1) {
    const candidate = improveOrderCandidate(state, best);
    if (isOrderCandidateOnTerrain(candidate, state.terrain)) {
      const score = evaluateCandidate(state, candidate, playerFormations, settings, randomSource);
      if (score > best.score) {
        best = { ...copyCandidate(candidate), score };
      }
    }
    yield;
  }
  const events = assignRosterDeployment(state, SIDES.ENEMY, best.assignments);
  state.enemyRevealed = true;
  return {
    ...best,
    events,
    assignments: best.assignments.map((assignment) => ({ ...assignment })),
    score: best.score,
    startScore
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

function legalConnectedAdjustments(state, side) {
  const directions = side === SIDES.PLAYER
    ? [[-1, 0], [1, 0], [0, -1], [0, 1]]
    : [[1, 0], [-1, 0], [0, -1], [0, 1]];
  const moves = [];
  for (const unit of getSideUnits(state, side)) {
    if (state.initiative.movedUnitIds.includes(unit.id)) {
      continue;
    }
    for (const [rowOffset, colOffset] of directions) {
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

function planExactAdjustment(state, side, bonusSamples) {
  const events = [];
  let currentScore = battleValue(simulateBattle(state));
  while (state.initiative.remaining > 0) {
    const legalMoves = legalConnectedAdjustments(state, side);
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
  if (side !== SIDES.ENEMY || state.phase !== 'adjustment' || state.initiative?.winner !== side || resolved.bonusSamples === 0) {
    return [];
  }
  return planExactAdjustment(state, side, resolved.bonusSamples);
}

function cloneOrdersState(state) {
  const copy = cloneBattleState(state);
  copy.phase = 'orders';
  copy.orders = {
    number: state.orders.number,
    plays: {
      player: [],
      enemy: state.orders.plays.enemy.map((play) => ({ ...play }))
    }
  };
  copy.cards = {
    player: { deck: [], hand: [] },
    enemy: {
      deck: state.cards.enemy.deck.map((card) => ({ ...card })),
      hand: state.cards.enemy.hand.map((card) => ({ ...card }))
    }
  };
  copy.cardRngState = state.cardRngState;
  copy.rngState = state.rngState;
  return copy;
}

function legalOrderPlays(state) {
  const cards = new Map();
  for (const card of state.cards.enemy.hand) {
    if (!cards.has(card.key)) {
      cards.set(card.key, card);
    }
  }
  const commandedUnitIds = new Set(state.orders.plays.enemy.map((play) => play.unitId));
  const plays = [];
  for (const card of cards.values()) {
    for (const unit of getSideUnits(state, SIDES.ENEMY)) {
      if (commandedUnitIds.has(unit.id)) {
        continue;
      }
      const directions = card.key === 'schwenken' ? swingDirections(unit) : [null];
      for (const direction of directions) {
        const play = { cardId: card.id, unitId: unit.id, direction };
        if (canPlay(state, SIDES.ENEMY, play)) {
          plays.push(play);
        }
      }
    }
  }
  return plays;
}

function orderPlayValue(state, play) {
  const copy = cloneOrdersState(state);
  playCard(copy, SIDES.ENEMY, play);
  confirmOrders(copy);
  return battleValue(simulateBattle(copy));
}

function releaseHoldValue(state, unitId) {
  const copy = cloneOrdersState(state);
  releaseHold(copy, unitId);
  return battleValue(simulateBattle(copy));
}

function copiedPlays(state) {
  return state.orders.plays.enemy.map((play) => ({ ...play }));
}

function* ordersPlan(state, settings) {
  if (state.phase !== 'orders') {
    return [];
  }
  if (state.aiOrdersPause === state.orders.number) {
    return copiedPlays(state);
  }
  const active = () => !settings.isCurrent || settings.isCurrent();
  if (!active()) {
    return [];
  }
  const planning = cloneOrdersState(state);
  let currentScore = battleValue(simulateBattle(planning));
  const releasedUnitIds = [];
  for (const unit of getSideUnits(planning, SIDES.ENEMY)) {
    if (!hasCardEffect(unit, 'halten')) {
      continue;
    }
    if (!active()) {
      return [];
    }
    const score = releaseHoldValue(planning, unit.id);
    if (score > currentScore) {
      releaseHold(planning, unit.id);
      releasedUnitIds.push(unit.id);
      currentScore = score;
    }
    yield;
  }
  while (planning.orders.plays.enemy.length < settings.cardPlays) {
    const legal = legalOrderPlays(planning);
    if (legal.length === 0) {
      break;
    }
    const samples = shuffled(legal, state).slice(0, settings.cardSamples);
    let best = null;
    for (const play of samples) {
      if (!active()) {
        return [];
      }
      const score = orderPlayValue(planning, play);
      if (score > currentScore && (!best || score > best.score)) {
        best = { play, score };
      }
      yield;
    }
    if (!best) {
      break;
    }
    playCard(planning, SIDES.ENEMY, best.play);
    currentScore = best.score;
  }
  if (!active()) {
    return [];
  }
  for (const unitId of releasedUnitIds) {
    releaseHold(state, unitId);
  }
  const plays = state.orders.plays.enemy;
  for (const play of planning.orders.plays.enemy) {
    if (!plays.some((candidate) => candidate.cardId === play.cardId)) {
      plays.push({ ...play });
    }
  }
  state.aiOrdersPause = state.orders.number;
  return copiedPlays(state);
}

export function planAiOrders(state, settings = {}) {
  const iterator = ordersPlan(state, resolvedSettings(settings, state.difficulty));
  let step = iterator.next();
  while (!step.done) {
    step = iterator.next();
  }
  return step.value;
}

export async function planAiOrdersAsync(state, settings = {}) {
  const iterator = ordersPlan(state, resolvedSettings(settings, state.difficulty));
  let step = iterator.next();
  while (!step.done) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    step = iterator.next();
  }
  return step.value;
}
