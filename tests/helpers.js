import { BOARD_COLS, BOARD_ROWS, UNIT_TYPES } from '../src/data.js';
import { getMaxHp, getUnitDef } from '../src/units.js';

export function makeUnit(id, side, type, row, col, overrides = {}) {
  const base = UNIT_TYPES[type];
  const level = overrides.level ?? 1;
  const maxHp = overrides.maxHp ?? base.hp + (level - 1) * 2;
  return {
    id,
    side,
    type,
    variant: 0,
    row,
    col,
    facing: 'vor',
    level,
    xp: 0,
    kills: 0,
    hasAttacked: false,
    movedThisRound: false,
    escortActive: false,
    rampageActive: false,
    destroyedByScythe: false,
    battleKills: 0,
    order: null,
    cardEffects: [],
    hp: maxHp,
    maxHp,
    ...overrides
  };
}

export function makeRosterUnit(state, side, type, row, col, variant = 0, overrides = {}) {
  const rosterUnit = state.roster[side].find((unit) => unit.type === type && unit.variant === variant);
  if (!rosterUnit) {
    throw new Error(`Roster-Einheit nicht gefunden: ${side}-${type}-${variant}`);
  }
  const level = overrides.level ?? rosterUnit.level;
  const maxHp = overrides.maxHp ?? getMaxHp({ ...rosterUnit, ...overrides, level });
  return {
    ...rosterUnit,
    row,
    col,
    facing: 'vor',
    level,
    maxHp,
    hp: maxHp,
    hasAttacked: false,
    movedThisRound: false,
    escortActive: false,
    rampageActive: false,
    destroyedByScythe: false,
    battleKills: 0,
    order: null,
    cardEffects: [],
    ...overrides
  };
}

export function makeConcreteUnit(state, side, unitKey, row, col, overrides = {}) {
  const rosterUnit = state.roster[side].find((unit) => unit.unitKey === unitKey);
  if (!rosterUnit) {
    throw new Error(`Kadereinheit nicht gefunden: ${unitKey}`);
  }
  const definition = getUnitDef(rosterUnit);
  const maxHp = getMaxHp(rosterUnit);
  return {
    ...rosterUnit,
    row,
    col,
    facing: 'vor',
    hp: maxHp,
    maxHp,
    ability: definition.ability ? { ...definition.ability } : null,
    hasAttacked: false,
    movedThisRound: false,
    escortActive: false,
    rampageActive: false,
    destroyedByScythe: false,
    battleKills: 0,
    order: null,
    cardEffects: [],
    ...overrides
  };
}

export function makeClassRosterUnit(state, side, type, row, col, variant = 0, overrides = {}) {
  return makeRosterUnit(state, side, type, row, col, variant, { unitKey: null, ability: null, ...overrides });
}

export function setPlainTerrain(state) {
  state.terrain = {
    kind: 'plain',
    cells: Array.from({ length: BOARD_ROWS }, () => '.'.repeat(BOARD_COLS)),
    seed: state.terrain?.seed ?? 0
  };
  return state;
}

export function setManualInitiative(state, winner = 'player', difference = 4) {
  setPlainTerrain(state);
  state.phase = 'adjustment';
  state.initiative = {
    playerRoll: winner === 'player' ? 6 : winner === 'enemy' ? 2 : 3,
    enemyRoll: winner === 'enemy' ? 6 : winner === 'player' ? 2 : 3,
    winner,
    difference,
    remaining: difference,
    movedUnitIds: []
  };
}
