import { BOARD_COLS, SIDES } from './data.js';
import { getEffectiveClass, getUnitDef } from './units.js';

export const FACING_DIRECTIONS = Object.freeze(['vor', 'links', 'zurueck', 'rechts']);

export function directionOffset(side, facing) {
  const forward = side === SIDES.PLAYER ? -1 : 1;
  const left = side === SIDES.PLAYER ? -1 : 1;
  if (facing === 'links') {
    return { row: 0, col: left };
  }
  if (facing === 'zurueck') {
    return { row: -forward, col: 0 };
  }
  if (facing === 'rechts') {
    return { row: 0, col: -left };
  }
  return { row: forward, col: 0 };
}

export function facingForStep(side, from, to) {
  for (const facing of FACING_DIRECTIONS) {
    const offset = directionOffset(side, facing);
    if (to.row - from.row === offset.row && to.col - from.col === offset.col) {
      return facing;
    }
  }
  return null;
}

function distance(left, right) {
  return Math.abs(left.row - right.row) + Math.abs(left.col - right.col);
}

function forwardRow(side) {
  return side === SIDES.PLAYER ? -1 : 1;
}

function isFrontalAttack(attacker, target) {
  const offset = directionOffset(attacker.side, attacker.facing ?? 'vor');
  return distance(attacker, target) === 1 &&
    target.row === attacker.row + offset.row &&
    target.col === attacker.col + offset.col;
}

function extendBattleLine(unit, units, columnDirection) {
  const line = [];
  let current = unit;
  while (true) {
    const col = current.col + columnDirection;
    if (col < 0 || col >= BOARD_COLS) {
      break;
    }
    const forward = forwardRow(current.side);
    const rows = [current.row, current.row + forward, current.row - forward];
    let next = null;
    for (const row of rows) {
      next = units.find((candidate) => (
        candidate.hp > 0 && candidate.side === unit.side && candidate.type === 'heavy' &&
        candidate.row === row && candidate.col === col
      )) ?? null;
      if (next) {
        break;
      }
    }
    if (!next) {
      break;
    }
    line.push(next);
    current = next;
  }
  return line;
}

export function getBattleLine(unit, units) {
  if (!unit || unit.hp <= 0) {
    return [];
  }
  if (unit.type !== 'heavy') {
    return [unit];
  }
  const left = extendBattleLine(unit, units, -1).reverse();
  const right = extendBattleLine(unit, units, 1);
  return [...left, unit, ...right];
}

export function battleLineBonus(length) {
  return length >= 3 ? 2 : length === 2 ? 1 : 0;
}

function hasCavalryWedge(unit, units) {
  if (unit.type !== 'cavalry' || getEffectiveClass(unit) !== 'cavalry') {
    return false;
  }
  return units.some((candidate) => (
    candidate.id !== unit.id && candidate.hp > 0 && candidate.side === unit.side &&
    candidate.type === 'cavalry' && getEffectiveClass(candidate) === 'cavalry' &&
    Math.abs(candidate.row - unit.row) <= 1 && Math.abs(candidate.col - unit.col) <= 1
  ));
}

function hasCoveredArchers(unit, units) {
  if (unit.type !== 'archer') {
    return false;
  }
  const offset = directionOffset(unit.side, unit.facing ?? 'vor');
  const row = unit.row + offset.row;
  const col = unit.col + offset.col;
  return units.some((candidate) => (
    candidate.hp > 0 && candidate.side === unit.side &&
    (candidate.type === 'light' || candidate.type === 'heavy') &&
    candidate.row === row && candidate.col === col
  ));
}

export function createFormationSnapshot(units) {
  const snapshot = new Map();
  for (const unit of units) {
    snapshot.set(unit.id, {
      battleLine: getBattleLine(unit, units),
      cavalryWedge: unit.hp > 0 && hasCavalryWedge(unit, units),
      coveredArchers: unit.hp > 0 && hasCoveredArchers(unit, units),
      largeShield: Boolean(getUnitDef(unit).largeShield)
    });
  }
  return snapshot;
}

export function formationDescription(unit, units) {
  const formations = units instanceof Map ? units : createFormationSnapshot(units);
  const formation = formations.get(unit.id);
  const parts = [];
  const lineLength = formation?.battleLine.length ?? 0;
  if (lineLength >= 2) {
    const bonus = battleLineBonus(lineLength);
    parts.push(`Schlachtreihe aus ${lineLength}: +${bonus} Schaden nach vorn, ${bonus} weniger von vorn`);
    if (!formation.largeShield) {
      parts.push('Fernangriffe treffen 1 stärker');
    }
  }
  if (formation?.cavalryWedge) {
    parts.push('Reiterkeil: +1 Schaden nach Bewegung');
  }
  if (formation?.coveredArchers) {
    parts.push('Gedeckte Schützen: 1 weniger Schaden aus Abstand 2 oder mehr');
  }
  return parts.length > 0 ? parts.join(' · ') : 'Keine';
}

export function formationDamage(attacker, target, units) {
  const formations = units instanceof Map ? units : createFormationSnapshot(units);
  const attackerFormation = formations.get(attacker.id);
  const targetFormation = formations.get(target.id);
  const attackerLine = attackerFormation?.battleLine.length ?? 0;
  const targetLine = targetFormation?.battleLine.length ?? 0;
  const ranged = distance(attacker, target) >= 2;
  let modifier = 0;
  if (isFrontalAttack(attacker, target)) {
    modifier += battleLineBonus(attackerLine);
    modifier -= battleLineBonus(targetLine);
  }
  if (ranged && targetLine >= 2 && !targetFormation?.largeShield) {
    modifier += 1;
  }
  if (attacker.movedThisRound && attackerFormation?.cavalryWedge) {
    modifier += 1;
  }
  if (ranged && targetFormation?.coveredArchers) {
    modifier -= 1;
  }
  return modifier;
}
