import { SIDES } from './data.js';
import { resolveCombatRound } from './engine.js';

export function cloneState(state) {
  if (typeof globalThis.structuredClone === 'function') {
    return globalThis.structuredClone(state);
  }
  return JSON.parse(JSON.stringify(state));
}

function cloneUnit(unit) {
  return {
    ...unit,
    ability: unit.ability ? { ...unit.ability } : unit.ability,
    order: unit.order ? { ...unit.order } : unit.order,
    cardEffects: (unit.cardEffects ?? []).map((effect) => ({ ...effect }))
  };
}

export function cloneBattleState(state) {
  return {
    units: state.units.map(cloneUnit),
    round: state.round,
    phase: state.phase,
    winner: state.winner,
    winReason: state.winReason,
    enemyFaction: state.enemyFaction,
    terrain: state.terrain,
    logEnabled: false,
    simulation: true
  };
}

function remainingShare(state, side) {
  const units = state.units.filter((unit) => unit.side === side);
  const maximum = units.reduce((total, unit) => total + unit.maxHp, 0);
  if (maximum <= 0) {
    return 0;
  }
  const remaining = units.reduce((total, unit) => total + Math.max(0, unit.hp), 0);
  return remaining / maximum;
}

export function simulateClonedBattle(copy) {
  copy.skipOrderPauses = true;
  copy.phase = 'resolving';
  copy.winner = null;
  copy.winReason = null;
  copy.logEnabled = false;
  copy.simulation = true;
  delete copy.log;
  delete copy.battleHistory;
  delete copy.formationHistory;
  if (copy.orders) {
    copy.orders.plays = { player: [], enemy: [] };
  }
  let rounds = 0;
  while (copy.phase === 'resolving') {
    resolveCombatRound(copy);
    rounds += 1;
  }
  return {
    winner: copy.winner,
    playerShare: remainingShare(copy, SIDES.PLAYER),
    enemyShare: remainingShare(copy, SIDES.ENEMY),
    rounds
  };
}

export function simulateBattle(state) {
  return simulateClonedBattle(cloneBattleState(state));
}
