import { BOARD_COLS, SIDES } from './data.js';
import { getEffectiveClass, getUnitDef } from './units.js';
import { terrainCellAt } from './terrain.js';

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
  return distance(attacker, target) === 1 &&
    attacker.col === target.col &&
    target.row === attacker.row + forwardRow(attacker.side);
}

function extendBattleLine(unit, units, columnDirection, terrain) {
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
    if (!next || terrainCellAt(terrain, next.row, next.col) === 'W') {
      break;
    }
    line.push(next);
    current = next;
  }
  return line;
}

export function getBattleLine(unit, units, terrain = null) {
  if (!unit || unit.hp <= 0) {
    return [];
  }
  if (unit.type !== 'heavy' || terrainCellAt(terrain, unit.row, unit.col) === 'W') {
    return [unit];
  }
  const left = extendBattleLine(unit, units, -1, terrain).reverse();
  const right = extendBattleLine(unit, units, 1, terrain);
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
  const row = unit.row + forwardRow(unit.side);
  return units.some((candidate) => (
    candidate.hp > 0 && candidate.side === unit.side &&
    (candidate.type === 'light' || candidate.type === 'heavy') &&
    candidate.row === row && candidate.col === unit.col
  ));
}

export function createFormationSnapshot(units, terrain = null) {
  const snapshot = new Map();
  for (const unit of units) {
    snapshot.set(unit.id, {
      battleLine: getBattleLine(unit, units, terrain),
      cavalryWedge: unit.hp > 0 && terrainCellAt(terrain, unit.row, unit.col) !== 'W' && hasCavalryWedge(unit, units),
      coveredArchers: unit.hp > 0 && hasCoveredArchers(unit, units),
      largeShield: Boolean(getUnitDef(unit).largeShield)
    });
  }
  return snapshot;
}

export function formationDescription(unit, units, terrain = null) {
  const formations = units instanceof Map ? units : createFormationSnapshot(units, terrain);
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

export function explainFormationDamage(attacker, target, units, terrain = null) {
  const formations = units instanceof Map ? units : createFormationSnapshot(units, terrain);
  const attackerFormation = formations.get(attacker.id);
  const targetFormation = formations.get(target.id);
  const attackerLine = attackerFormation?.battleLine.length ?? 0;
  const targetLine = targetFormation?.battleLine.length ?? 0;
  const ranged = distance(attacker, target) >= 2;
  const entries = [];
  if (isFrontalAttack(attacker, target)) {
    const ownBonus = battleLineBonus(attackerLine);
    const targetBonus = battleLineBonus(targetLine);
    if (ownBonus !== 0) {
      entries.push({ key: 'own-line', label: 'Eigene Schlachtreihe', value: ownBonus });
    }
    if (targetBonus !== 0) {
      entries.push({ key: 'target-line', label: 'Ziel in Schlachtreihe', value: -targetBonus });
    }
  }
  if (ranged && targetLine >= 2 && !targetFormation?.largeShield) {
    entries.push({ key: 'dense-target', label: 'Dichtes Ziel ohne Großschild', value: 1 });
  }
  const forestAttack = terrainCellAt(terrain, attacker.row, attacker.col) === 'W' || terrainCellAt(terrain, target.row, target.col) === 'W';
  if (attacker.movedThisRound && attackerFormation?.cavalryWedge && target.ability?.id !== 'brace' && !forestAttack) {
    entries.push({ key: 'cavalry-wedge', label: 'Reiterkeil', value: 1 });
  }
  if (ranged && targetFormation?.coveredArchers) {
    entries.push({ key: 'covered-archers', label: 'Gedeckte Schützen', value: -1 });
  }
  return entries;
}
