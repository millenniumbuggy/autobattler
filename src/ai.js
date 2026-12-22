import { BOARD_SIZE, SIDES } from './data.js';
import { getFaction } from './factions.js';
import { assignDeployment, getSideUnits, getUnitAt, moveAdjustedUnit } from './engine.js';

function opposingSide(side) {
  return side === SIDES.PLAYER ? SIDES.ENEMY : SIDES.PLAYER;
}

export function planAiDeployment(state) {
  if (state.phase !== 'deployment') {
    return [];
  }
  const assignments = [];
  const army = getFaction(state.enemyFaction).army;
  const unitKeys = [...new Set(army.map((slot) => slot.unit))];
  for (const unitKey of unitKeys) {
    const slots = army.filter((slot) => slot.unit === unitKey);
    const units = getSideUnits(state, SIDES.ENEMY)
      .filter((unit) => unit.unitKey === unitKey)
      .sort((left, right) => {
        if (left.level !== right.level) {
          return right.level - left.level;
        }
        if (left.xp !== right.xp) {
          return right.xp - left.xp;
        }
        return left.id.localeCompare(right.id, undefined, { numeric: true });
      });
    units.forEach((unit, index) => {
      const position = slots[index];
      assignments.push({ unitId: unit.id, row: position.row, col: position.col });
    });
  }
  return assignDeployment(state, SIDES.ENEMY, assignments);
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

export function planAiAdjustment(state, side = SIDES.ENEMY) {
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
      for (const [rowOffset, colOffset] of directions) {
        const row = unit.row + rowOffset;
        const col = unit.col + colOffset;
        if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE || getUnitAt(state, row, col)) {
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
