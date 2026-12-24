import { BOARD_COLS, BOARD_ROWS, MAX_UNITS_PER_SIDE, SIDES, isDeploymentRow } from './data.js';
import { canTargetCard } from './cards.js';
import { facingForStep } from './formations.js';
import { getMaxHp, getUnitDef } from './units.js';
import { terrainAt } from './terrain.js';

export const DRAG_THRESHOLD = 6;

function pointerPosition(pointer) {
  return { x: pointer.x, y: pointer.y };
}

export function createDragState(source, pointer) {
  return {
    source: { ...source },
    pointerId: pointer.pointerId,
    startX: pointer.x,
    startY: pointer.y,
    x: pointer.x,
    y: pointer.y,
    dragging: false
  };
}

export function moveDragState(drag, pointer) {
  const next = { ...drag, ...pointerPosition(pointer) };
  next.dragging = drag.dragging || Math.hypot(pointer.x - drag.startX, pointer.y - drag.startY) >= DRAG_THRESHOLD;
  return next;
}

function livingUnitAt(units, row, col) {
  return units.find((unit) => unit.hp > 0 && unit.row === row && unit.col === col) ?? null;
}

function sourceUnit(state, source) {
  if (!source) {
    return null;
  }
  if (source.kind === 'field') {
    return state.units.find((unit) => unit.id === source.unitId && unit.side === SIDES.PLAYER && unit.hp > 0) ?? null;
  }
  if (source.kind === 'reserve' && state.phase === 'deployment') {
    const activeIds = state.units.filter((unit) => unit.side === SIDES.PLAYER && unit.hp > 0).map((unit) => unit.id);
    return state.roster[SIDES.PLAYER].find((unit) => unit.id === source.unitId && !activeIds.includes(unit.id)) ?? null;
  }
  if (source.kind === 'card' && state.phase === 'orders') {
    return state.cards[SIDES.PLAYER].hand.find((card) => card.id === source.cardId) ?? null;
  }
  return null;
}

export function canStartDrag(state, source, isResolving = false) {
  if (!state || isResolving || !sourceUnit(state, source)) {
    return false;
  }
  if (state.phase === 'orders') {
    return source.kind === 'card';
  }
  if (state.phase === 'deployment') {
    return source.kind === 'field' || source.kind === 'reserve';
  }
  if (state.phase !== 'adjustment' || source.kind !== 'field' || state.initiative?.winner !== SIDES.PLAYER || state.initiative.remaining <= 0) {
    return false;
  }
  return !state.initiative.movedUnitIds.includes(source.unitId);
}

function previewRosterUnit(rosterUnit, position = { row: 0, col: 0 }) {
  const definition = getUnitDef(rosterUnit);
  const maxHp = getMaxHp(rosterUnit);
  return {
    ...rosterUnit,
    row: position.row,
    col: position.col,
    facing: 'vor',
    hp: maxHp,
    maxHp,
    ability: definition.ability ? { ...definition.ability } : null,
    hasAttacked: false,
    movedThisRound: false,
    escortActive: false,
    rampageActive: false,
    destroyedByScythe: false,
    battleKills: 0
  };
}

function dragUnit(state, source) {
  if (source.kind === 'card') {
    return null;
  }
  const unit = sourceUnit(state, source);
  if (!unit) {
    return null;
  }
  return source.kind === 'reserve' ? previewRosterUnit(unit) : { ...unit };
}

function copyUnits(state) {
  return state.units.map((unit) => ({ ...unit }));
}

function cellTarget(row, col) {
  return { kind: 'cell', row, col };
}

function sameCell(target, row, col) {
  return target?.kind === 'cell' && target.row === row && target.col === col;
}

function allowedTargets(state, source, unit) {
  const targets = [];
  if (source.kind === 'card') {
    return state.units.filter((candidate) => candidate.side === SIDES.PLAYER && candidate.hp > 0 &&
      canTargetCard(state, SIDES.PLAYER, unit.id, candidate.id)).map((candidate) => ({
      kind: 'unit',
      unitId: candidate.id,
      row: candidate.row,
      col: candidate.col
    }));
  }
  if (state.phase === 'deployment') {
    const activeCount = state.units.filter((candidate) => candidate.side === SIDES.PLAYER && candidate.hp > 0).length;
    for (let row = 0; row < BOARD_ROWS; row += 1) {
      if (!isDeploymentRow(SIDES.PLAYER, row)) {
        continue;
      }
      for (let col = 0; col < BOARD_COLS; col += 1) {
        if (terrainAt(state, row, col) === '~') {
          continue;
        }
        const occupant = livingUnitAt(state.units, row, col);
        if (occupant?.id === unit.id || occupant?.side === SIDES.ENEMY) {
          continue;
        }
        if (source.kind === 'field' || occupant || activeCount < MAX_UNITS_PER_SIDE) {
          targets.push(cellTarget(row, col));
        }
      }
    }
    if (source.kind === 'field') {
      targets.push({ kind: 'reserve' });
    }
    return targets;
  }
  if (state.phase === 'adjustment' && source.kind === 'field') {
    for (const [rowOffset, colOffset] of [[-1, 0], [0, -1], [0, 1], [1, 0]]) {
      const row = unit.row + rowOffset;
      const col = unit.col + colOffset;
      if (row >= 0 && row < BOARD_ROWS && col >= 0 && col < BOARD_COLS &&
        terrainAt(state, row, col) !== '~' && !livingUnitAt(state.units, row, col)) {
        targets.push(cellTarget(row, col));
      }
    }
  }
  return targets;
}

function targetAllowed(targets, target) {
  if (target?.kind === 'reserve') {
    return targets.some((candidate) => candidate.kind === 'reserve');
  }
  if (target?.kind === 'unit') {
    return targets.some((candidate) => candidate.kind === 'unit' && candidate.unitId === target.unitId);
  }
  return target?.kind === 'cell' && targets.some((candidate) => sameCell(candidate, target.row, target.col));
}

function actionFor(source, phase, target, occupant) {
  if (source.kind === 'card') {
    return 'play-card';
  }
  if (phase === 'adjustment') {
    return 'adjust';
  }
  if (target.kind === 'reserve') {
    return 'bench';
  }
  if (source.kind === 'reserve') {
    return occupant ? 'reserve-swap' : 'deploy';
  }
  return occupant ? 'swap' : 'move';
}

function previewUnits(state, source, unit, target, action) {
  const units = copyUnits(state);
  if (action === 'play-card') {
    return units;
  }
  const from = { row: unit.row, col: unit.col };
  if (action === 'deploy') {
    units.push(previewRosterUnit(unit, target));
  } else if (action === 'reserve-swap') {
    const index = units.findIndex((candidate) => candidate.row === target.row && candidate.col === target.col && candidate.hp > 0);
    units.splice(index, 1, previewRosterUnit(unit, target));
  } else if (action === 'bench') {
    return units.filter((candidate) => candidate.id !== unit.id);
  } else {
    const moving = units.find((candidate) => candidate.id === unit.id);
    if (action === 'swap') {
      const other = units.find((candidate) => candidate.row === target.row && candidate.col === target.col && candidate.hp > 0);
      other.row = from.row;
      other.col = from.col;
    }
    moving.row = target.row;
    moving.col = target.col;
    if (action === 'adjust') {
      moving.facing = facingForStep(SIDES.PLAYER, from, target) ?? moving.facing;
    }
  }
  return units;
}

export function getDragResult(state, drag, target = null) {
  const unit = sourceUnit(state, drag.source);
  const units = copyUnits(state);
  const base = {
    dragging: drag.dragging,
    source: { ...drag.source },
    sourcePosition: drag.source.kind === 'field' && unit ? { row: unit.row, col: unit.col } : null,
    unit: dragUnit(state, drag.source),
    card: drag.source.kind === 'card' ? sourceUnit(state, drag.source) : null,
    target,
    allowed: false,
    action: drag.dragging ? 'cancel' : 'click',
    allowedTargets: [],
    previewUnits: units
  };
  if (!drag.dragging || !unit || !canStartDrag(state, drag.source)) {
    return base;
  }
  const targets = allowedTargets(state, drag.source, unit);
  const allowed = targetAllowed(targets, target);
  if (!allowed) {
    return { ...base, allowedTargets: targets };
  }
  const occupant = target.kind === 'cell' ? livingUnitAt(state.units, target.row, target.col) : null;
  const action = actionFor(drag.source, state.phase, target, occupant);
  return {
    ...base,
    target,
    allowed: true,
    action,
    allowedTargets: targets,
    previewUnits: previewUnits(state, drag.source, unit, target, action)
  };
}
