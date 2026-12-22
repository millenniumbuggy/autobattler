import {
  DEPLOYMENT_ACTIONS,
  BOARD_SIZE,
  MAX_UNITS_PER_SIDE,
  SIDES,
  UNIT_TYPES
} from './data.js';
import { getSideUnits, getUnitAt, moveAdjustedUnit, playCard } from './engine.js';

function opposingSide(side) {
  return side === SIDES.PLAYER ? SIDES.ENEMY : SIDES.PLAYER;
}

function unitCards(hand) {
  return hand.filter((card) => Boolean(UNIT_TYPES[card.type]));
}

function chooseUnitCard(state, side) {
  const ownUnits = getSideUnits(state, side);
  const opposingUnits = getSideUnits(state, opposingSide(side));
  const ownCounts = Object.fromEntries(Object.keys(UNIT_TYPES).map((type) => [type, ownUnits.filter((unit) => unit.type === type).length]));
  const opposingCounts = Object.fromEntries(Object.keys(UNIT_TYPES).map((type) => [type, opposingUnits.filter((unit) => unit.type === type).length]));
  const scores = {
    heavy: 4 + opposingCounts.heavy * 2 + (ownCounts.heavy === 0 ? 2 : 0),
    archer: 3 + (ownCounts.archer === 0 ? 3 : 0) + opposingCounts.heavy,
    cavalry: 3 + opposingCounts.archer * 3 + (ownCounts.cavalry === 0 ? 1 : 0),
    light: 2 + opposingCounts.light + (ownCounts.light === 0 ? 1 : 0)
  };
  return unitCards(state.hands[side]).sort((left, right) => scores[right.type] - scores[left.type])[0] ?? null;
}

function deploymentRows(side, type) {
  if (side === SIDES.ENEMY) {
    return type === 'archer' ? [0, 1] : [1, 0];
  }
  return type === 'archer' ? [7, 6] : [6, 7];
}

function findDeploymentCell(state, side, type) {
  const opposingUnits = getSideUnits(state, opposingSide(side));
  const ownUnits = getSideUnits(state, side);
  let best = null;
  for (const row of deploymentRows(side, type)) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if (getUnitAt(state, row, col)) {
        continue;
      }
      const nearestOpposing = opposingUnits.length
        ? Math.min(...opposingUnits.map((unit) => Math.abs(unit.row - row) + Math.abs(unit.col - col)))
        : 0;
      const ownInColumn = ownUnits.filter((unit) => unit.col === col).length;
      const centerDistance = Math.abs(3.5 - col);
      let score = -nearestOpposing - centerDistance * 0.25 - ownInColumn * 0.8;
      if (type === 'archer') {
        score += row === deploymentRows(side, type)[0] ? 3 : 0;
      } else {
        score += row === deploymentRows(side, type)[0] ? 2 : 0;
      }
      if (!best || score > best.score) {
        best = { row, col, score };
      }
    }
  }
  return best;
}

function chooseUpgradeTarget(state, side) {
  return getSideUnits(state, side)
    .filter((unit) => unit.level < 3)
    .sort((left, right) => {
      const leftMissingHp = left.maxHp - left.hp;
      const rightMissingHp = right.maxHp - right.hp;
      if (leftMissingHp !== rightMissingHp) {
        return rightMissingHp - leftMissingHp;
      }
      if (left.level !== right.level) {
        return left.level - right.level;
      }
      return left.id.localeCompare(right.id, undefined, { numeric: true });
    })[0] ?? null;
}

function findFlankMove(state, side) {
  const units = getSideUnits(state, side).sort((left, right) => {
    if (left.type === 'cavalry' && right.type !== 'cavalry') {
      return -1;
    }
    if (right.type === 'cavalry' && left.type !== 'cavalry') {
      return 1;
    }
    return left.id.localeCompare(right.id, undefined, { numeric: true });
  });
  for (const unit of units) {
    const forward = unit.side === SIDES.PLAYER ? -1 : 1;
    const ahead = getUnitAt(state, unit.row + forward, unit.col);
    if (!ahead) {
      continue;
    }
    const unitNumber = Number(unit.id.split('-')[1]);
    const directions = unitNumber % 2 === 0 ? [-1, 1] : [1, -1];
    for (const direction of directions) {
      const col = unit.col + direction;
      if (col >= 0 && col < BOARD_SIZE && !getUnitAt(state, unit.row, col)) {
        return { unit, direction };
      }
    }
  }
  return null;
}

export function planAiTurn(state, side = SIDES.ENEMY) {
  if (state.phase !== 'deployment') {
    return;
  }
  let guard = 0;
  while (state.actionsLeft[side] > 0 && guard < DEPLOYMENT_ACTIONS + 2) {
    guard += 1;
    const ownUnits = getSideUnits(state, side);
    const upgrade = state.hands[side].find((card) => card.type === 'upgrade');
    const upgradeTarget = chooseUpgradeTarget(state, side);
    const shouldUpgrade = upgrade && upgradeTarget && (
      upgradeTarget.hp < upgradeTarget.maxHp ||
      ownUnits.length >= 2
    );
    if (shouldUpgrade) {
      playCard(state, side, upgrade.id, { unitId: upgradeTarget.id });
      continue;
    }
    const flank = state.hands[side].find((card) => card.type === 'flank');
    const flankMove = findFlankMove(state, side);
    if (flank && flankMove && ownUnits.length >= 2) {
      playCard(state, side, flank.id, { unitId: flankMove.unit.id, direction: flankMove.direction });
      continue;
    }
    const card = chooseUnitCard(state, side);
    if (!card || ownUnits.length >= MAX_UNITS_PER_SIDE) {
      break;
    }
    const cell = findDeploymentCell(state, side, card.type);
    if (!cell) {
      break;
    }
    playCard(state, side, card.id, cell);
  }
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
