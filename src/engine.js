import { ABILITIES } from './abilities.js';
import {
  beginOrders,
  clearCardEffect,
  confirmOrders,
  endOrderEffects,
  hasCardEffect,
  isOrderRound,
  resetCardDecks
} from './cards.js';
import {
  BOARD_ROWS,
  BOARD_COLS,
  RULES_VERSION,
  DEFAULT_DIFFICULTY,
  DIFFICULTIES,
  KADER_SIZE,
  MAX_BATTLES,
  MAX_COMBAT_ROUNDS,
  MAX_UNITS_PER_SIDE,
  CHARGE_DISTANCE,
  ROMAN_CLASS_MIN,
  ROMAN_CLASS_MAX,
  SIDES,
  XP_PER_KILL,
  getRomanClassChangeError,
  getRomanClassCounts,
  isDeploymentRow,
  levelForXp
} from './data.js';
import { getFaction } from './factions.js';
import { createOrderCandidate, shiftAssignmentsAwayFromRiver } from './orders-of-battle.js';
import {
  FACING_DIRECTIONS,
  createFormationSnapshot,
  directionOffset,
  facingForStep,
  explainFormationDamage,
  getBattleLine
} from './formations.js';
import { getEffectiveClass, getMaxHp, getUnitDef, getUnitStats } from './units.js';
import { applyEnemyVeterans, applyPlayerVeterans } from './veterans.js';
import { generateTerrain, terrainAt, terrainCellAt } from './terrain.js';

export { getEffectiveClass } from './units.js';
export { beginOrders, confirmOrders } from './cards.js';

const PLAYER_FACTION = 'rome';

function factionForSide(state, side) {
  return getFaction(side === SIDES.PLAYER ? PLAYER_FACTION : state.enemyFaction);
}

function sideName(state, side) {
  return factionForSide(state, side).name;
}

function random(state) {
  state.rngState = (Math.imul(state.rngState, 1664525) + 1013904223) >>> 0;
  return state.rngState / 4294967296;
}

function mapRandom(state) {
  state.mapRngState = (Math.imul(state.mapRngState, 1664525) + 1013904223) >>> 0;
  return state.mapRngState / 4294967296;
}

function prepareTerrain(state) {
  if (!Number.isInteger(state.mapRngState)) {
    state.mapRngState = state.rngState >>> 0;
  }
  const seed = state.mapRngState >>> 0;
  state.terrain = { ...generateTerrain(() => mapRandom(state)), seed };
}

function addLog(state, message, tone = 'info') {
  if (state.logEnabled === false) {
    return;
  }
  state.log.push({ battle: state.battleNumber, round: state.round, message, tone });
  if (state.log.length > 100) {
    state.log.splice(0, state.log.length - 100);
  }
}

function createRoster(side, enemyFaction, veterans, enemyVeterans, romanCadre) {
  const variants = { light: 0, heavy: 0, archer: 0, cavalry: 0 };
  const unitKeys = side === SIDES.PLAYER ? romanCadre : getFaction(enemyFaction).cadre;
  const roster = unitKeys.map((unitKey) => {
    const definition = getUnitDef({ unitKey });
    const type = definition.type;
    const variant = variants[type];
    variants[type] += 1;
    return {
      id: `${side}-${type}-${variant + 1}`,
      side,
      type,
      unitKey,
      variant,
      xp: 0,
      level: 1,
      kills: 0
    };
  });
  return side === SIDES.PLAYER
    ? applyPlayerVeterans(roster, veterans)
    : applyEnemyVeterans(roster, enemyVeterans);
}

export function getInitialActiveRoster(roster) {
  const counts = { light: 0, heavy: 0, archer: 0, cavalry: 0 };
  const selected = [];
  for (const unit of roster) {
    counts[unit.type] += 1;
    if (counts[unit.type] <= 2) {
      selected.push(unit);
    }
  }
  for (const unit of roster) {
    if (selected.length >= MAX_UNITS_PER_SIDE) {
      break;
    }
    if (!selected.includes(unit)) {
      selected.push(unit);
    }
  }
  return selected;
}

function createActiveUnit(rosterUnit, position) {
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
    battleKills: 0,
    order: null,
    cardEffects: []
  };
}

function createActiveUnits(state) {
  return [SIDES.PLAYER, SIDES.ENEMY].flatMap((side) => {
    const previousUnits = state.units.filter((unit) => unit.side === side);
    const previousIds = previousUnits.map((unit) => unit.id);
    const previousSelection = previousIds.map((id) => state.roster[side].find((unit) => unit.id === id)).filter(Boolean);
    const selected = previousUnits.length === MAX_UNITS_PER_SIDE && previousSelection.length === MAX_UNITS_PER_SIDE
      ? previousSelection
      : getInitialActiveRoster(state.roster[side]);
    const line = createOrderCandidate('line', selected, { side });
    const linePositions = new Map(line.assignments.map((assignment) => [assignment.unitId, assignment]));
    const saved = side === SIDES.PLAYER
      ? state.lastPlayerFormation
      : state.formationHistory[SIDES.ENEMY].at(-1) ?? [];
    const assignments = selected.map((rosterUnit) => {
      const savedPosition = saved.find((formation) => formation.unitId === rosterUnit.id);
      const previous = previousUnits.find((unit) => unit.id === rosterUnit.id);
      const position = savedPosition ?? previous ?? linePositions.get(rosterUnit.id);
      return { unitId: rosterUnit.id, row: position.row, col: position.col };
    });
    const positions = shiftAssignmentsAwayFromRiver(assignments, state.terrain) ??
      shiftAssignmentsAwayFromRiver(line.assignments, state.terrain) ?? line.assignments;
    return selected.map((rosterUnit, index) => createActiveUnit(rosterUnit, positions[index]));
  });
}

function prepareBattle(state) {
  state.round = 1;
  state.phase = 'deployment';
  state.winner = null;
  state.winReason = null;
  state.initiative = null;
  state.enemyRevealed = state.deploysFirst !== SIDES.PLAYER;
  prepareTerrain(state);
  resetCardDecks(state);
  state.aiOrdersPause = null;
  state.units = createActiveUnits(state);
}

function validateRomanCadre(romanCadre) {
  if (!Array.isArray(romanCadre) || romanCadre.length !== KADER_SIZE || romanCadre.some((unitKey) => getUnitDef({ unitKey })?.faction !== PLAYER_FACTION)) {
    throw new Error(`Der römische Kader muss ${KADER_SIZE} gültige römische Einheiten enthalten.`);
  }
  const counts = getRomanClassCounts(romanCadre.map((unitKey) => getUnitDef({ unitKey })));
  if (Object.values(counts).some((count) => count < ROMAN_CLASS_MIN)) {
    throw new Error('Jede Klasse braucht mindestens eine Einheit.');
  }
  if (Object.values(counts).some((count) => count > ROMAN_CLASS_MAX)) {
    throw new Error('Höchstens fünf Einheiten je Klasse.');
  }
}

export function createCampaign({
  seed = 1,
  enemyFaction = 'gauls',
  difficulty = DEFAULT_DIFFICULTY,
  veterans = [],
  enemyVeterans = 0,
  romanCadre = getFaction(PLAYER_FACTION).cadre
} = {}) {
  if (!getFaction(enemyFaction)?.cadre) {
    throw new Error(`Unbekannte Fraktion: ${enemyFaction}.`);
  }
  if (!DIFFICULTIES[difficulty]) {
    throw new Error(`Unbekannter Schwierigkeitsgrad: ${difficulty}.`);
  }
  validateRomanCadre(romanCadre);
  const state = {
    rulesVersion: RULES_VERSION,
    battleNumber: 1,
    round: 1,
    phase: 'deployment',
    winner: null,
    winReason: null,
    initiative: null,
    enemyFaction,
    difficulty,
    deploysFirst: SIDES.ENEMY,
    lastPlayerFormation: [],
    formationHistory: { player: [], enemy: [] },
    units: [],
    roster: {
      player: createRoster(SIDES.PLAYER, enemyFaction, veterans, enemyVeterans, romanCadre),
      enemy: createRoster(SIDES.ENEMY, enemyFaction, veterans, enemyVeterans, romanCadre)
    },
    score: { player: 0, enemy: 0, draw: 0 },
    battleHistory: [],
    campaignOver: false,
    campaignWinner: null,
    campaignMessage: '',
    lastBattleMessage: '',
    log: [],
    rngState: seed >>> 0,
    aiRngState: seed >>> 0,
    cardRngState: seed >>> 0,
    mapRngState: seed >>> 0
  };
  prepareBattle(state);
  addLog(state, `Serie gestartet: ${MAX_BATTLES} Partien auf einem ${BOARD_ROWS}×${BOARD_COLS}-Feld.`, 'info');
  return state;
}

export function restoreConcealedEnemyUnits(campaign) {
  const selected = getInitialActiveRoster(campaign.roster[SIDES.ENEMY]);
  const line = createOrderCandidate('line', selected, { side: SIDES.ENEMY });
  const assignments = shiftAssignmentsAwayFromRiver(line.assignments, campaign.terrain) ?? line.assignments;
  const positions = new Map(assignments.map((assignment) => [assignment.unitId, assignment]));
  const enemyUnits = selected.map((rosterUnit) => createActiveUnit(rosterUnit, positions.get(rosterUnit.id)));
  return {
    ...campaign,
    units: [...campaign.units.filter((unit) => unit.side === SIDES.PLAYER), ...enemyUnits],
    formationHistory: { ...campaign.formationHistory, [SIDES.ENEMY]: [] }
  };
}

export function prepareNextBattle(state) {
  if (state.phase !== 'gameover' || state.campaignOver) {
    throw new Error('Die nächste Partie kann derzeit nicht begonnen werden.');
  }
  if (state.winner === SIDES.PLAYER || state.winner === SIDES.ENEMY) {
    state.deploysFirst = state.winner;
  }
  state.battleNumber += 1;
  prepareBattle(state);
  addLog(state, `Partie ${state.battleNumber} von ${MAX_BATTLES}: Beide Armeen stehen mit vollen Lebenspunkten bereit.`, 'info');
}

export function getUnitAt(state, row, col) {
  return state.units.find((unit) => unit.hp > 0 && unit.row === row && unit.col === col) ?? null;
}

export function getSideUnits(state, side) {
  return state.units.filter((unit) => unit.side === side && unit.hp > 0);
}

export function getRosterXp(state, side) {
  return state.roster[side].reduce((total, unit) => total + unit.xp - (unit.startXp ?? 0), 0);
}

function coordinate(row, col) {
  return `${String.fromCharCode(65 + col)}${BOARD_ROWS - row}`;
}

function assertSide(side) {
  if (side !== SIDES.PLAYER && side !== SIDES.ENEMY) {
    throw new Error('Unbekannte Fraktion.');
  }
}

function validateCell(row, col) {
  if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || row >= BOARD_ROWS || col < 0 || col >= BOARD_COLS) {
    throw new Error('Das Zielfeld liegt außerhalb des Schlachtfelds.');
  }
}

function validateDeploymentTerrain(state, row, col) {
  if (terrainAt(state, row, col) === '~') {
    throw new Error('Auf Flussfeldern darf nicht aufgestellt werden.');
  }
}

export function moveDeploymentUnit(state, side, unitId, target) {
  assertSide(side);
  if (state.phase !== 'deployment') {
    throw new Error('Die Aufstellung ist bereits beendet.');
  }
  const unit = state.units.find((candidate) => candidate.id === unitId && candidate.side === side && candidate.hp > 0);
  if (!unit) {
    throw new Error('Wähle eine eigene Einheit für die Aufstellung.');
  }
  const { row, col } = target;
  validateCell(row, col);
  validateDeploymentTerrain(state, row, col);
  if (!isDeploymentRow(side, row)) {
    throw new Error('Einheiten dürfen nur in den drei eigenen Aufstellungsreihen stehen.');
  }
  if (getUnitAt(state, row, col)) {
    throw new Error('Das Zielfeld ist bereits besetzt.');
  }
  const from = { row: unit.row, col: unit.col };
  unit.row = row;
  unit.col = col;
  const event = { type: 'deploy', unitId: unit.id, side, from, to: { row, col } };
  const message = `${sideName(state, side)}: ${getUnitDef(unit).name} wird nach ${coordinate(row, col)} verlegt.`;
  addLog(state, message, side);
  return { unit, event, message };
}

export function assignDeployment(state, side, assignments) {
  assertSide(side);
  if ((state.phase === 'aiPlanning' && side === SIDES.PLAYER) || !['deployment', 'aiPlanning'].includes(state.phase)) {
    throw new Error('Die Aufstellung ist bereits beendet.');
  }
  const units = getSideUnits(state, side);
  if (assignments.length !== units.length || assignments.length !== MAX_UNITS_PER_SIDE) {
    throw new Error(`Die Formation muss alle ${MAX_UNITS_PER_SIDE} Einheiten enthalten.`);
  }
  const unitIds = new Set();
  const targets = new Set();
  for (const assignment of assignments) {
    const unit = units.find((candidate) => candidate.id === assignment.unitId);
    if (!unit || unitIds.has(assignment.unitId)) {
      throw new Error('Die Formation enthält eine unbekannte oder doppelte Einheit.');
    }
    validateCell(assignment.row, assignment.col);
    validateDeploymentTerrain(state, assignment.row, assignment.col);
    if (!isDeploymentRow(side, assignment.row)) {
      throw new Error('Die Formation verlässt die eigenen Aufstellungsreihen.');
    }
    const key = `${assignment.row}:${assignment.col}`;
    if (targets.has(key)) {
      throw new Error('Die Formation enthält doppelte Zielfelder.');
    }
    unitIds.add(assignment.unitId);
    targets.add(key);
  }
  const events = [];
  for (const assignment of assignments) {
    const unit = units.find((candidate) => candidate.id === assignment.unitId);
    const from = { row: unit.row, col: unit.col };
    unit.row = assignment.row;
    unit.col = assignment.col;
    events.push({ type: 'deploy', unitId: unit.id, side, from, to: { row: unit.row, col: unit.col } });
  }
  return events;
}

export function assignRosterDeployment(state, side, assignments) {
  assertSide(side);
  if ((state.phase === 'aiPlanning' && side === SIDES.PLAYER) || !['deployment', 'aiPlanning'].includes(state.phase)) {
    throw new Error('Die Aufstellung ist bereits beendet.');
  }
  if (!Array.isArray(assignments) || assignments.length !== MAX_UNITS_PER_SIDE) {
    throw new Error(`Die Formation muss alle ${MAX_UNITS_PER_SIDE} Einheiten enthalten.`);
  }
  const roster = state.roster[side];
  const unitIds = new Set();
  const targets = new Set();
  for (const assignment of assignments) {
    const rosterUnit = roster.find((candidate) => candidate.id === assignment.unitId);
    if (!rosterUnit || unitIds.has(assignment.unitId)) {
      throw new Error('Die Formation enthält eine unbekannte oder doppelte Einheit.');
    }
    validateCell(assignment.row, assignment.col);
    validateDeploymentTerrain(state, assignment.row, assignment.col);
    if (!isDeploymentRow(side, assignment.row)) {
      throw new Error('Die Formation verlässt die eigenen Aufstellungsreihen.');
    }
    const key = `${assignment.row}:${assignment.col}`;
    if (targets.has(key)) {
      throw new Error('Die Formation enthält doppelte Zielfelder.');
    }
    unitIds.add(assignment.unitId);
    targets.add(key);
  }
  const previousUnits = state.units.filter((unit) => unit.side === side);
  const positions = new Map(assignments.map((assignment) => [assignment.unitId, assignment]));
  const activeUnits = roster.filter((unit) => unitIds.has(unit.id)).map((rosterUnit) => (
    createActiveUnit(rosterUnit, positions.get(rosterUnit.id))
  ));
  const events = activeUnits.map((unit) => {
    const previous = previousUnits.find((candidate) => candidate.id === unit.id);
    return {
      type: 'deploy',
      unitId: unit.id,
      side,
      from: previous ? { row: previous.row, col: previous.col } : null,
      to: { row: unit.row, col: unit.col }
    };
  });
  state.units = [SIDES.PLAYER, SIDES.ENEMY].flatMap((currentSide) => (
    currentSide === side
      ? activeUnits
      : state.units.filter((unit) => unit.side === currentSide)
  ));
  return events;
}

export function getReserveUnits(state, side) {
  assertSide(side);
  const activeIds = new Set(state.units.filter((unit) => unit.side === side).map((unit) => unit.id));
  return state.roster[side].filter((unit) => !activeIds.has(unit.id));
}

export function deployUnit(state, side, rosterId, target) {
  assertSide(side);
  if (state.phase !== 'deployment') {
    throw new Error('Die Aufstellung ist bereits beendet.');
  }
  const rosterUnit = state.roster[side].find((unit) => unit.id === rosterId);
  const alreadyActive = state.units.some((unit) => unit.id === rosterId && unit.side === side);
  if (!rosterUnit || alreadyActive) {
    throw new Error('Wähle eine eigene Einheit aus der Reserve.');
  }
  const { row, col } = target;
  validateCell(row, col);
  validateDeploymentTerrain(state, row, col);
  if (!isDeploymentRow(side, row)) {
    throw new Error('Einheiten dürfen nur in den drei eigenen Aufstellungsreihen stehen.');
  }
  const occupant = getUnitAt(state, row, col);
  if (occupant && occupant.side !== side) {
    throw new Error('Das Zielfeld ist bereits besetzt.');
  }
  if (!occupant && getSideUnits(state, side).length >= MAX_UNITS_PER_SIDE) {
    throw new Error('Es stehen schon acht Einheiten auf dem Feld.');
  }
  let benchedUnit = null;
  if (occupant) {
    benchedUnit = occupant;
    state.units.splice(state.units.indexOf(occupant), 1);
  }
  const unit = createActiveUnit(rosterUnit, { row, col });
  state.units.push(unit);
  const event = {
    type: 'deploy',
    unitId: unit.id,
    side,
    from: null,
    to: { row, col },
    benchedUnitId: benchedUnit?.id ?? null
  };
  const message = benchedUnit
    ? `${sideName(state, side)}: ${getUnitDef(unit).name} wird nach ${coordinate(row, col)} gestellt; ${getUnitDef(benchedUnit).name} geht in die Reserve.`
    : `${sideName(state, side)}: ${getUnitDef(unit).name} wird aus der Reserve nach ${coordinate(row, col)} gestellt.`;
  addLog(state, message, side);
  return { unit, rosterUnit, benchedUnit, event, message };
}

export function benchUnit(state, side, unitId) {
  assertSide(side);
  if (state.phase !== 'deployment') {
    throw new Error('Die Aufstellung ist bereits beendet.');
  }
  const active = state.units.find((unit) => unit.id === unitId && unit.side === side && unit.hp > 0);
  const rosterUnit = state.roster[side].find((unit) => unit.id === unitId);
  if (!active || !rosterUnit) {
    throw new Error('Wähle eine eigene Einheit auf dem Feld.');
  }
  const from = { row: active.row, col: active.col };
  state.units.splice(state.units.indexOf(active), 1);
  const event = { type: 'bench', unitId, side, from };
  const message = `${sideName(state, side)}: ${getUnitDef(active).name} geht von ${coordinate(from.row, from.col)} in die Reserve.`;
  addLog(state, message, side);
  return { unit: rosterUnit, rosterUnit, activeUnit: active, event, message };
}

export function setCadreUnit(state, rosterId, unitKey) {
  if (state.phase !== 'deployment') {
    throw new Error('Der Kader kann nur in der Aufstellungsphase umgebaut werden.');
  }
  if (state.battleNumber !== 1) {
    throw new Error('Der Kader kann nur vor dem Wurf von Partie 1 umgebaut werden.');
  }
  const rosterUnit = state.roster[SIDES.PLAYER].find((unit) => unit.id === rosterId);
  if (!rosterUnit) {
    throw new Error('Du kannst nur eigene römische Kadereinheiten umbauen.');
  }
  const definition = getUnitDef({ unitKey });
  if (!definition) {
    throw new Error(`Unbekannte Einheit: ${unitKey}.`);
  }
  if (definition.faction !== PLAYER_FACTION) {
    throw new Error('Die gewählte Einheit gehört nicht zur römischen Fraktion.');
  }
  const active = state.units.find((unit) => unit.id === rosterId && unit.side === SIDES.PLAYER) ?? null;
  const previousDefinition = getUnitDef(rosterUnit);
  if (rosterUnit.unitKey === unitKey) {
    return { unit: active ?? rosterUnit, rosterUnit, changed: false, message: `${definition.shortName} bleibt auf diesem Kaderplatz.` };
  }
  if (rosterUnit.veteran) {
    throw new Error('Veteranen behalten ihre Einheit die ganze Serie; ihr Kaderplatz bleibt unverändert.');
  }
  const classError = getRomanClassChangeError(state.roster[SIDES.PLAYER], rosterUnit, definition);
  if (classError) {
    throw new Error(classError);
  }
  rosterUnit.unitKey = unitKey;
  rosterUnit.type = definition.type;
  if (active) {
    active.unitKey = unitKey;
    active.type = definition.type;
    active.ability = definition.ability ? { ...definition.ability } : null;
    active.hasAttacked = false;
    active.movedThisRound = false;
    active.escortActive = false;
    active.rampageActive = false;
    active.destroyedByScythe = false;
    active.maxHp = getMaxHp(active);
    active.hp = active.maxHp;
  }
  return {
    unit: active ?? rosterUnit,
    rosterUnit,
    changed: true,
    message: `${previousDefinition.shortName} durch ${definition.shortName} im Kader ersetzt.`
  };
}

function ensureFormationHistory(state) {
  if (!state.formationHistory || typeof state.formationHistory !== 'object') {
    state.formationHistory = { player: [], enemy: [] };
  }
  for (const side of [SIDES.PLAYER, SIDES.ENEMY]) {
    if (!Array.isArray(state.formationHistory[side])) {
      state.formationHistory[side] = [];
    }
  }
}

function recordFormationHistory(state) {
  ensureFormationHistory(state);
  for (const side of [SIDES.PLAYER, SIDES.ENEMY]) {
    const formation = getSideUnits(state, side).map((unit) => ({ unitId: unit.id, row: unit.row, col: unit.col }));
    const history = state.formationHistory[side];
    history.push(formation);
    if (history.length > 3) {
      history.splice(0, history.length - 3);
    }
  }
}

export function rollInitiative(state) {
  if (state.phase !== 'deployment') {
    throw new Error('Die Initiative kann nur nach der Aufstellung gewürfelt werden.');
  }
  for (const side of [SIDES.PLAYER, SIDES.ENEMY]) {
    if (getSideUnits(state, side).length !== MAX_UNITS_PER_SIDE) {
      throw new Error('Stelle zuerst acht Einheiten auf.');
    }
  }
  recordFormationHistory(state);
  state.lastPlayerFormation = state.units
    .filter((unit) => unit.side === SIDES.PLAYER && unit.hp > 0)
    .map((unit) => ({ unitId: unit.id, unitKey: unit.unitKey, row: unit.row, col: unit.col }));
  const playerRoll = 1 + Math.floor(random(state) * 6);
  const enemyRoll = 1 + Math.floor(random(state) * 6);
  const winner = playerRoll === enemyRoll ? 'draw' : playerRoll > enemyRoll ? SIDES.PLAYER : SIDES.ENEMY;
  const difference = Math.abs(playerRoll - enemyRoll);
  state.initiative = { playerRoll, enemyRoll, winner, difference, remaining: difference, movedUnitIds: [] };
  state.phase = 'adjustment';
  addLog(state, `Initiative: ${sideName(state, SIDES.PLAYER)} ${playerRoll}, ${sideName(state, SIDES.ENEMY)} ${enemyRoll}.`, 'info');
  if (winner === 'draw') {
    addLog(state, 'Würfelgleichstand: Keine Einheit darf nachträglich verschoben werden.', 'info');
  } else {
    addLog(state, `${sideName(state, winner)} dürfen ${difference} eigene Einheiten um je ein Feld verschieben.`, winner);
  }
  return state.initiative;
}

export function moveAdjustedUnit(state, side, unitId, target) {
  if (state.phase !== 'adjustment' || !state.initiative) {
    throw new Error('Einheiten können nur nach dem Initiative-Wurf verschoben werden.');
  }
  if (state.initiative.winner !== side) {
    throw new Error('Nur der Gewinner des Initiative-Wurfs darf Einheiten verschieben.');
  }
  if (state.initiative.remaining <= 0) {
    throw new Error('Es sind keine Verschiebungen mehr übrig.');
  }
  const unit = state.units.find((candidate) => candidate.id === unitId && candidate.side === side && candidate.hp > 0);
  if (!unit) {
    throw new Error('Wähle eine eigene Einheit für die Verschiebung.');
  }
  if (state.initiative.movedUnitIds.includes(unit.id)) {
    throw new Error('Diese Einheit wurde bereits verschoben.');
  }
  const { row, col } = target;
  validateCell(row, col);
  validateDeploymentTerrain(state, row, col);
  if (Math.abs(unit.row - row) + Math.abs(unit.col - col) !== 1) {
    throw new Error('Eine Einheit darf genau ein orthogonales Feld verschoben werden.');
  }
  if (getUnitAt(state, row, col)) {
    throw new Error('Das Zielfeld ist bereits besetzt.');
  }
  const from = { row: unit.row, col: unit.col };
  unit.row = row;
  unit.col = col;
  unit.facing = facingForStep(side, from, unit) ?? unit.facing ?? 'vor';
  state.initiative.remaining -= 1;
  state.initiative.movedUnitIds.push(unit.id);
  const event = { type: 'adjust', unitId: unit.id, side, from, to: { row, col } };
  const message = `${sideName(state, side)}: ${getUnitDef(unit).name} verschiebt sich nach ${coordinate(row, col)}. Noch ${state.initiative.remaining} Verschiebungen.`;
  addLog(state, message, side);
  return { unit, event, message };
}

export function startBattle(state) {
  if (state.phase === 'orders') {
    return confirmOrders(state);
  }
  if (state.phase !== 'adjustment' || !state.initiative) {
    throw new Error('Der Kampf kann erst nach dem Initiative-Wurf starten.');
  }
  const orders = beginOrders(state);
  addLog(state, `Die Aufstellung ist beendet. Vor Kampfrunde ${state.round} von ${MAX_COMBAT_ROUNDS} steht die erste Befehlspause an.`, 'info');
  return orders;
}

function positionKey(row, col) {
  return row * BOARD_COLS + col;
}

function compareTargets(attacker, left, right) {
  const distanceDifference = distance(attacker, left) - distance(attacker, right);
  if (distanceDifference !== 0) {
    return distanceDifference;
  }
  if (left.hp !== right.hp) {
    return left.hp - right.hp;
  }
  return left.id.localeCompare(right.id, undefined, { numeric: true });
}

function getEffectiveMovement(unit) {
  if (unit.ability?.id === 'dismount' && unit.hasAttacked) {
    return 1;
  }
  return getUnitStats(unit).movement + (unit.ability?.id === 'escort' && unit.escortActive ? 1 : 0);
}

function getEffectiveRange(unit, terrain = null, row = unit.row, col = unit.col) {
  const baseRange = getUnitStats(unit).range;
  const salvoRange = unit.ability?.id === 'salvo' && !unit.hasAttacked ? Math.max(2, baseRange) : baseRange;
  return salvoRange + (unit.type === 'archer' && terrainCellAt(terrain, row, col) === 'H' ? 1 : 0);
}

function isHoldingOrWaiting(unit) {
  return unit.order?.type === 'warten' || hasCardEffect(unit, 'halten');
}

function activeSwing(unit) {
  return unit.order?.type === 'schwenken' && unit.order.steps > 0 ? unit.order : null;
}

function isOutside(row, col) {
  return row < 0 || row >= BOARD_ROWS || col < 0 || col >= BOARD_COLS;
}

function hasAdjacentOpponent(unit, living) {
  return living.some((candidate) => candidate.side !== unit.side && distance(unit, candidate) === 1);
}

function nearestOpponentDistance(unit, living) {
  const distances = living
    .filter((candidate) => candidate.side !== unit.side)
    .map((candidate) => distance(unit, candidate));
  return distances.length > 0 ? Math.min(...distances) : null;
}

function hasOpponentInRangeAt(unit, row, col, living, terrain) {
  const range = getEffectiveRange(unit, terrain, row, col);
  return living.some((candidate) => (
    candidate.side !== unit.side && candidate.hp > 0 &&
    Math.abs(candidate.row - row) + Math.abs(candidate.col - col) <= range
  ));
}

function isBlocked(blocked, row, col) {
  return row < 0 || row >= BOARD_ROWS || col < 0 || col >= BOARD_COLS || blocked.has(positionKey(row, col));
}

function stepInDirection(unit, facing) {
  const offset = directionOffset(unit.side, facing);
  return { row: unit.row + offset.row, col: unit.col + offset.col, facing };
}

function findSkirmishStep(unit, living, blocked) {
  let best = null;
  for (const facing of ['zurueck', 'links', 'rechts']) {
    const candidate = stepInDirection(unit, facing);
    if (isBlocked(blocked, candidate.row, candidate.col)) {
      continue;
    }
    const nearest = Math.min(...living
      .filter((other) => other.side !== unit.side)
      .map((other) => distance(candidate, other)));
    if (nearest >= 2 && (!best || nearest > best.distance)) {
      best = { ...candidate, distance: nearest };
    }
  }
  return best ? { row: best.row, col: best.col, facing: best.facing } : null;
}

function findAccessStep(unit, living, blocked, terrain) {
  const swing = activeSwing(unit);
  if (swing) {
    const sideways = stepInDirection(unit, swing.direction);
    if (!isBlocked(blocked, sideways.row, sideways.col) && hasOpponentInRangeAt(unit, sideways.row, sideways.col, living, terrain)) {
      return sideways;
    }
    if (getEffectiveRange(unit, terrain) > 1) {
      return null;
    }
  }
  const directions = getEffectiveRange(unit, terrain) === 1 ? ['vor', 'links', 'rechts'] : ['vor'];
  for (const facing of directions) {
    const candidate = stepInDirection(unit, facing);
    if (!isBlocked(blocked, candidate.row, candidate.col) &&
      hasOpponentInRangeAt(unit, candidate.row, candidate.col, living, terrain)) {
      return candidate;
    }
  }
  return null;
}

function battleLineHold(unit, living, blocked, terrain) {
  if (unit.type !== 'heavy' || chooseTarget(unit, living, terrain)) {
    return { holds: false, next: null };
  }
  const line = getBattleLine(unit, living, terrain);
  const supported = line.some((candidate) => candidate.id !== unit.id && chooseTarget(candidate, living, terrain));
  if (line.length < 2 || !supported) {
    return { holds: false, next: null };
  }
  const next = stepInDirection(unit, 'vor');
  if (isBlocked(blocked, next.row, next.col)) {
    return { holds: true, next: null };
  }
  const reachesOpponent = hasOpponentInRangeAt(unit, next.row, next.col, living, terrain);
  const remainsInLine = living.some((candidate) => (
    candidate.id !== unit.id && candidate.hp > 0 && candidate.side === unit.side &&
    candidate.type === 'heavy' && Math.abs(candidate.col - next.col) === 1 &&
    Math.abs(candidate.row - next.row) <= 1
  ));
  return reachesOpponent && remainsInLine
    ? { holds: true, next }
    : { holds: true, next: null };
}

function nearestOpponent(unit, living) {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const candidate of living) {
    if (candidate.side === unit.side) {
      continue;
    }
    const candidateDistance = distance(unit, candidate);
    if (candidateDistance < nearestDistance) {
      nearest = candidate;
      nearestDistance = candidateDistance;
    }
  }
  return nearest;
}

function findBreakthroughStep(unit, living, blocked) {
  const target = nearestOpponent(unit, living);
  if (!target) {
    return null;
  }
  const rowDistance = Math.abs(unit.row - target.row);
  const colDistance = Math.abs(unit.col - target.col);
  const currentDistance = rowDistance + colDistance;
  const candidates = FACING_DIRECTIONS
    .map((facing) => stepInDirection(unit, facing))
    .filter((candidate) => distance(candidate, target) < currentDistance);
  candidates.sort((left, right) => {
    if (rowDistance !== colDistance) {
      const preferredAxis = rowDistance > colDistance ? 'row' : 'col';
      const leftAxis = left.row === unit.row ? 'col' : 'row';
      const rightAxis = right.row === unit.row ? 'col' : 'row';
      if (leftAxis !== rightAxis) {
        return leftAxis === preferredAxis ? -1 : 1;
      }
    }
    return FACING_DIRECTIONS.indexOf(left.facing) - FACING_DIRECTIONS.indexOf(right.facing);
  });
  return candidates.find((candidate) => !isBlocked(blocked, candidate.row, candidate.col)) ?? null;
}

function moveUnits(state) {
  const living = state.units.filter((unit) => unit.hp > 0);
  const starts = new Map(living.map((unit) => [unit.id, { row: unit.row, col: unit.col }]));
  const movementById = new Map(living.map((unit) => {
    const start = starts.get(unit.id);
    const restingInRiver = terrainAt(state, start.row, start.col) === '~' && (unit.riverRestUntil ?? -1) >= state.round;
    const startsInWoods = unit.type === 'cavalry' && terrainAt(state, start.row, start.col) === 'W';
    const movement = getEffectiveMovement(unit);
    const nearest = nearestOpponentDistance(unit, living);
    const tempo = movement > 1 && nearest !== null && nearest > CHARGE_DISTANCE ? 1 : movement;
    const allowed = startsInWoods ? 1 : tempo + (hasCardEffect(unit, 'eilmarsch') ? 1 : 0);
    return [unit.id, restingInRiver ? 0 : allowed];
  }));
  const movedUnitIds = new Set();
  const maxMovement = Math.max(0, ...movementById.values());
  for (let step = 1; step <= maxMovement; step += 1) {
    const occupied = new Set(living.map((unit) => positionKey(unit.row, unit.col)));
    const sides = [...new Set(living.map((unit) => unit.side))];
    const blockedBySide = new Map(sides.map((side) => [side, new Set(occupied)]));
    const stateOrder = new Map(living.map((unit, index) => [unit.id, index]));
    const preferredSide = state.round % 2 === 0 ? SIDES.ENEMY : SIDES.PLAYER;
    const ordered = sides.flatMap((side) => living
      .filter((unit) => unit.side === side)
      .sort((left, right) => {
        const rowDifference = side === SIDES.PLAYER ? left.row - right.row : right.row - left.row;
        return rowDifference || stateOrder.get(left.id) - stateOrder.get(right.id);
      }));
    const intentions = [];
    const plan = (unit, next, orderStep = null) => {
      if (!next) {
        return;
      }
      const facing = next.facing ?? facingForStep(unit.side, unit, next);
      intentions.push({ unit, next, facing, orderStep });
      blockedBySide.get(unit.side).delete(positionKey(unit.row, unit.col));
    };
    for (const unit of ordered) {
      if ((movementById.get(unit.id) ?? 0) < step) {
        continue;
      }
      const blocked = blockedBySide.get(unit.side);
      if (unit.order?.type === 'warten') {
        continue;
      }
      if (unit.order?.type === 'zurueckfallen' && unit.order.steps > 0) {
        const backward = stepInDirection(unit, 'zurueck');
        if (!isBlocked(blocked, backward.row, backward.col)) {
          plan(unit, { ...backward, facing: 'vor' }, 'zurueckfallen');
        }
        continue;
      }
      if (unit.ability?.id === 'skirmish' && !isHoldingOrWaiting(unit) && hasAdjacentOpponent(unit, living)) {
        plan(unit, findSkirmishStep(unit, living, blocked));
        continue;
      }
      if (chooseTarget(unit, living, state.terrain)) {
        continue;
      }
      if (isHoldingOrWaiting(unit)) {
        continue;
      }
      const hold = battleLineHold(unit, living, blocked, state.terrain);
      if (hold.holds) {
        plan(unit, hold.next);
        continue;
      }
      const access = findAccessStep(unit, living, blocked, state.terrain);
      if (access) {
        if (unit.side === preferredSide) {
          const swing = activeSwing(unit);
          const sideways = swing ? stepInDirection(unit, swing.direction) : null;
          const orderStep = sideways && access.row === sideways.row && access.col === sideways.col ? 'schwenken' : null;
          plan(unit, access, orderStep);
        }
        continue;
      }
      const swing = activeSwing(unit);
      if (swing) {
        const sideways = stepInDirection(unit, swing.direction);
        if (isOutside(sideways.row, sideways.col)) {
          unit.order = null;
          const forward = stepInDirection(unit, 'vor');
          if (!isBlocked(blocked, forward.row, forward.col)) {
            plan(unit, forward);
          }
          continue;
        }
        if (isBlocked(blocked, sideways.row, sideways.col)) {
          continue;
        }
        plan(unit, sideways, 'schwenken');
        continue;
      }
      const forward = stepInDirection(unit, 'vor');
      const opponentAhead = living.some((candidate) => (
        candidate.side !== unit.side &&
        (unit.side === SIDES.PLAYER ? candidate.row < unit.row : candidate.row > unit.row)
      ));
      if (opponentAhead) {
        if (!isBlocked(blocked, forward.row, forward.col)) {
          plan(unit, forward);
        }
        continue;
      }
      plan(unit, findBreakthroughStep(unit, living, blocked));
    }
    if (intentions.length === 0) {
      break;
    }
    const destinations = new Map();
    for (const intention of intentions) {
      const key = positionKey(intention.next.row, intention.next.col);
      if (!destinations.has(key)) {
        destinations.set(key, []);
      }
      destinations.get(key).push(intention);
    }
    const allowedUnitIds = new Set();
    for (const group of destinations.values()) {
      group.sort((left, right) => {
        const sideDifference = Number(left.unit.side !== preferredSide) - Number(right.unit.side !== preferredSide);
        if (sideDifference !== 0) {
          return sideDifference;
        }
        return left.unit.id.localeCompare(right.unit.id, undefined, { numeric: true });
      });
      allowedUnitIds.add(group[0].unit.id);
    }
    let changed = true;
    while (changed) {
      changed = false;
      for (const intention of intentions) {
        if (!allowedUnitIds.has(intention.unit.id)) {
          continue;
        }
        const occupant = living.find((unit) => (
          unit.id !== intention.unit.id && unit.row === intention.next.row && unit.col === intention.next.col
        ));
        if (occupant && !allowedUnitIds.has(occupant.id)) {
          allowedUnitIds.delete(intention.unit.id);
          changed = true;
        }
      }
    }
    if (allowedUnitIds.size === 0) {
      break;
    }
    for (const intention of intentions) {
      if (!allowedUnitIds.has(intention.unit.id)) {
        continue;
      }
      intention.unit.row = intention.next.row;
      intention.unit.col = intention.next.col;
      intention.unit.facing = intention.facing ?? intention.unit.facing ?? 'vor';
      if (intention.orderStep && intention.unit.order?.type === intention.orderStep) {
        const remaining = intention.unit.order.steps - 1;
        if (remaining > 0) {
          intention.unit.order = { ...intention.unit.order, steps: remaining };
        } else {
          intention.unit.order = intention.orderStep === 'zurueckfallen'
            ? { type: 'warten', direction: null, steps: 0 }
            : null;
        }
      }
      const destinationTerrain = terrainAt(state, intention.unit.row, intention.unit.col);
      if (destinationTerrain === '~') {
        intention.unit.riverRestUntil = state.round + 1;
        movementById.set(intention.unit.id, 0);
      } else if ((intention.unit.riverRestUntil ?? -1) < state.round) {
        delete intention.unit.riverRestUntil;
      }
      if (intention.unit.type === 'cavalry' && destinationTerrain === 'W') {
        movementById.set(intention.unit.id, 0);
      }
      intention.unit.movedThisRound = true;
      movedUnitIds.add(intention.unit.id);
    }
  }
  const events = [];
  for (const unit of living) {
    if (!movedUnitIds.has(unit.id)) {
      continue;
    }
    events.push({
      type: 'move',
      unitId: unit.id,
      side: unit.side,
      from: starts.get(unit.id),
      to: { row: unit.row, col: unit.col }
    });
  }
  return events;
}

function distance(left, right) {
  return Math.abs(left.row - right.row) + Math.abs(left.col - right.col);
}

function chooseTarget(attacker, snapshot, terrain = null) {
  const range = getEffectiveRange(attacker, terrain);
  return snapshot
    .filter((candidate) => candidate.side !== attacker.side && candidate.hp > 0 && distance(attacker, candidate) <= range)
    .sort((left, right) => compareTargets(attacker, left, right))[0] ?? null;
}

function damageTotal(entries) {
  return Math.max(1, entries.reduce((total, entry) => total + entry.value, 0));
}

function damageExplanationText(entries) {
  return entries.map((entry) => `${entry.label} ${entry.value > 0 ? '+' : ''}${entry.value}`).join(', ');
}

function abilityLabel(unit, id) {
  return getUnitDef(unit).abilityName ?? ABILITIES[id]?.name ?? id;
}

function isFrontalAttack(attacker, target) {
  return distance(attacker, target) === 1 && facingForStep(target.side, target, attacker) === (target.facing ?? 'vor');
}

function flankEntry(attacker, target) {
  if (distance(attacker, target) !== 1) {
    return null;
  }
  const attackDirection = facingForStep(target.side, target, attacker);
  const targetDirection = target.facing ?? 'vor';
  const relative = (FACING_DIRECTIONS.indexOf(attackDirection) - FACING_DIRECTIONS.indexOf(targetDirection) + FACING_DIRECTIONS.length) % FACING_DIRECTIONS.length;
  if (relative === 2) {
    return { key: 'back', label: 'Angriff in den Rücken', value: 3 };
  }
  if (relative !== 0) {
    return { key: 'flank', label: 'Angriff in die Flanke', value: 2 };
  }
  return null;
}

export function explainDamage(attacker, target, context = {}) {
  const settings = Array.isArray(context) ? { snapshot: context } : context ?? {};
  const snapshot = settings.snapshot ?? settings.units ?? [attacker, target];
  const terrain = settings.terrain ?? settings.state?.terrain ?? null;
  const formations = settings.formations ?? createFormationSnapshot(snapshot, terrain);
  const stats = getUnitStats(attacker);
  const baseDamage = attacker.damage ?? getUnitDef(attacker).damage;
  const entries = [{ key: 'base', label: 'Grundschaden', value: baseDamage }];
  const add = (key, label, value) => {
    if (value !== 0) {
      entries.push({ key, label, value });
    }
  };
  add('level', 'Stufe', stats.damage - baseDamage);
  if (settings.baseOnly) {
    return entries;
  }
  const attackerClass = getEffectiveClass(attacker);
  const targetClass = getEffectiveClass(target);
  const attackerTerrain = terrainCellAt(terrain, attacker.row, attacker.col);
  const targetTerrain = terrainCellAt(terrain, target.row, target.col);
  const forestAttack = attackerTerrain === 'W' || targetTerrain === 'W';
  const ability = attacker.ability;
  const targetAbility = target.ability;
  const targetHasBrace = targetAbility?.id === 'brace';
  if (attackerTerrain === 'H' && targetTerrain !== 'H') {
    add('hill', 'Hügel', 1);
  }
  if (attackerClass === 'cavalry' && targetClass !== 'cavalry' && !targetHasBrace && !forestAttack) {
    add('cavalry-foot', 'Reiter gegen Fußtruppen', 2);
  }
  if (ability?.id === 'brace' && targetClass === 'cavalry') {
    add('brace-cavalry', 'Speere gegen Reiter', 2);
  }
  if (attackerClass === 'light' && targetClass === 'heavy') {
    add('light-heavy', 'Leichte gegen Schwere', 1);
  }
  if (attackerClass === 'light' && attackerTerrain === 'W') {
    add('forest-fight', 'Kampf im Wald', 1);
  }
  const flank = flankEntry(attacker, target);
  if (flank) {
    entries.push(flank);
  }
  if (ability?.id === 'charge' && attacker.movedThisRound && !targetHasBrace && !forestAttack) {
    add('charge', abilityLabel(attacker, 'charge'), ability.bonus ?? 0);
  }
  if (ability?.id === 'salvo' && !attacker.hasAttacked) {
    add('salvo', abilityLabel(attacker, 'salvo'), ability.bonus ?? 0);
  }
  if (ability?.id === 'lead' && targetClass === 'heavy') {
    add('lead', abilityLabel(attacker, 'lead'), 1);
  }
  if (ability?.id === 'escort' && attacker.escortActive) {
    add('escort', abilityLabel(attacker, 'escort'), 1);
  }
  if (ability?.id === 'frenzy' && attacker.hp * 2 <= stats.maxHp) {
    add('frenzy', abilityLabel(attacker, 'frenzy'), ability.bonus ?? 0);
  }
  if (distance(attacker, target) >= 2 && (targetClass === 'light' || targetAbility?.id === 'cover')) {
    add('loose-order', 'Lockere Ordnung', -1);
  }
  if (distance(attacker, target) >= 2 && targetTerrain === 'W') {
    add('forest-cover', 'Schutz des Waldes', -1);
  }
  if (targetAbility?.id === 'dismount' && target.hasAttacked) {
    add('dismount', abilityLabel(target, 'dismount'), -1);
  }
  if (hasCardEffect(attacker, 'sturmangriff') && distance(attacker, target) === 1) {
    add('sturmangriff', 'Sturmangriff', 2);
  }
  if (hasCardEffect(attacker, 'ansporn')) {
    add('ansporn', 'Ansporn', 1);
  }
  if (hasCardEffect(target, 'schilde_hoch')) {
    add('schilde_hoch', 'Schilde hoch', distance(attacker, target) >= 2 ? -2 : -1);
  }
  if (hasCardEffect(target, 'halten') && isFrontalAttack(attacker, target)) {
    add('hold', 'Steht fest', -1);
  }
  if (attackerTerrain === '~') {
    add('water', 'Im Wasser', -1);
  }
  if (targetTerrain === '~') {
    add('target-water', 'Ziel im Wasser', 1);
  }
  entries.push(...explainFormationDamage(attacker, target, formations, terrain));
  return entries;
}

export function computeDamage(attacker, target, snapshot, formations = null, options = {}) {
  const terrain = options.terrain ?? options.state?.terrain ?? null;
  const resolved = formations ?? createFormationSnapshot(snapshot, terrain);
  return damageTotal(explainDamage(attacker, target, { ...options, snapshot, formations: resolved, terrain }));
}

function attackWithExplanation(attacker, target, snapshot, formations, terrain, baseOnly = false) {
  const explanation = explainDamage(attacker, target, { snapshot, formations, terrain, baseOnly });
  return { target, amount: damageTotal(explanation), explanation };
}

function getAttackTargets(attacker, snapshot, formations, terrain) {
  if (attacker.ability?.id === 'rampage' && attacker.rampageActive) {
    return snapshot
      .filter((candidate) => candidate.id !== attacker.id && distance(attacker, candidate) === 1)
      .map((target) => attackWithExplanation(attacker, target, snapshot, formations, terrain, true));
  }
  const target = chooseTarget(attacker, snapshot, terrain);
  if (!target) {
    return [];
  }
  const targets = [target];
  if (attacker.ability?.id === 'scythe' && !attacker.hasAttacked) {
    targets.push(...snapshot.filter((candidate) => (
      candidate.side !== attacker.side &&
      candidate.id !== target.id &&
      distance(candidate, target) === 1
    )));
  }
  return targets.map((candidate) => attackWithExplanation(attacker, candidate, snapshot, formations, terrain));
}

function attackUnits(state) {
  for (const unit of state.units) {
    if (unit.ability?.id !== 'rampage') {
      continue;
    }
    unit.rampageActive = unit.hp > 0 && unit.hp * 2 <= getUnitStats(unit).maxHp;
    if (unit.rampageActive) {
      addLog(state, `${sideName(state, unit.side)}: ${getUnitDef(unit).name} – Durchgehen!`, unit.side);
    }
  }
  const snapshot = state.units.filter((unit) => unit.hp > 0).map((unit) => ({ ...unit }));
  const formations = createFormationSnapshot(snapshot, state.terrain);
  const damage = new Map();
  const attacks = [];
  const scytheAttackerIds = new Set();
  const sturmangriffUnitIds = new Set();
  for (const attacker of snapshot) {
    const targets = getAttackTargets(attacker, snapshot, formations, state.terrain);
    if (targets.length === 0) {
      continue;
    }
    if (attacker.ability?.id === 'scythe' && !attacker.hasAttacked) {
      scytheAttackerIds.add(attacker.id);
    }
    for (const { target, amount, explanation } of targets) {
      damage.set(target.id, (damage.get(target.id) ?? 0) + amount);
      attacks.push({ type: 'attack', attackerId: attacker.id, targetId: target.id, amount, explanation });
    }
  }
  for (const attack of attacks) {
    const attacker = state.units.find((unit) => unit.id === attack.attackerId);
    const target = state.units.find((unit) => unit.id === attack.targetId);
    if (distance(attacker, target) === 1) {
      attacker.facing = facingForStep(attacker.side, attacker, target) ?? attacker.facing ?? 'vor';
      if (hasCardEffect(attacker, 'sturmangriff')) {
        sturmangriffUnitIds.add(attacker.id);
      }
    }
    const firstAttack = !attacker.hasAttacked;
    attacker.hasAttacked = true;
    if (firstAttack && attacker.ability?.id === 'dismount') {
      addLog(state, `${sideName(state, attacker.side)}: ${getUnitDef(attacker).name} sitzt ab.`, attacker.side);
    }
  }
  for (const unitId of sturmangriffUnitIds) {
    const unit = state.units.find((candidate) => candidate.id === unitId);
    clearCardEffect(unit, 'sturmangriff');
  }
  for (const unit of state.units) {
    if (unit.hp > 0) {
      unit.hp -= damage.get(unit.id) ?? 0;
    }
  }
  for (const unitId of scytheAttackerIds) {
    const unit = state.units.find((candidate) => candidate.id === unitId);
    unit.hp = 0;
    unit.destroyedByScythe = true;
  }
  const deaths = [];
  const experience = [];
  for (const previous of snapshot) {
    const unit = state.units.find((candidate) => candidate.id === previous.id);
    if (unit.hp > 0) {
      continue;
    }
    const causes = attacks
      .filter((attack) => attack.targetId === unit.id)
      .map((attack) => ({ attackerId: attack.attackerId, amount: attack.amount, explanation: attack.explanation }));
    deaths.push({ type: 'death', unitId: unit.id, side: unit.side, unitType: unit.type, causes });
    const contributorIds = new Set(attacks.filter((attack) => attack.targetId === unit.id).map((attack) => attack.attackerId));
    for (const contributorId of contributorIds) {
      const contributorPrevious = snapshot.find((candidate) => candidate.id === contributorId);
      if (contributorPrevious?.ability?.id === 'rampage' && contributorPrevious.rampageActive && contributorPrevious.side === previous.side) {
        continue;
      }
      const contributor = state.units.find((candidate) => candidate.id === contributorId);
      contributor.xp += XP_PER_KILL;
      contributor.battleKills += 1;
      experience.push({ type: 'experience', unitId: contributorId, targetId: unit.id, amount: XP_PER_KILL });
    }
  }
  return { attacks, deaths, experience };
}

function annihilationWinner(state, hadUnits) {
  const playerCount = getSideUnits(state, SIDES.PLAYER).length;
  const enemyCount = getSideUnits(state, SIDES.ENEMY).length;
  if (playerCount === 0 && enemyCount === 0) {
    return hadUnits ? 'draw' : null;
  }
  if (playerCount === 0) {
    return SIDES.ENEMY;
  }
  if (enemyCount === 0) {
    return SIDES.PLAYER;
  }
  return null;
}

function routWinner(state) {
  const playerCount = getSideUnits(state, SIDES.PLAYER).length;
  const enemyCount = getSideUnits(state, SIDES.ENEMY).length;
  if (playerCount === 0 || enemyCount === 0) {
    return null;
  }
  if (playerCount <= 2 && enemyCount >= playerCount * 2) {
    return SIDES.ENEMY;
  }
  if (enemyCount <= 2 && playerCount >= enemyCount * 2) {
    return SIDES.PLAYER;
  }
  return null;
}

function armyStrength(state, side) {
  return getSideUnits(state, side).reduce((total, unit) => total + unit.hp, 0);
}

function strengthWinner(state) {
  const playerStrength = armyStrength(state, SIDES.PLAYER);
  const enemyStrength = armyStrength(state, SIDES.ENEMY);
  if (playerStrength === enemyStrength) {
    return 'draw';
  }
  return playerStrength > enemyStrength ? SIDES.PLAYER : SIDES.ENEMY;
}

function recordBattle(state, winner, reason) {
  let playerXpGained = 0;
  let enemyXpGained = 0;
  const levelUps = [];
  for (const active of state.units) {
    const rosterUnit = state.roster[active.side].find((candidate) => candidate.id === active.id);
    if (!rosterUnit) {
      throw new Error(`Einheit ${active.id} fehlt im Roster.`);
    }
    const gained = Math.max(0, active.xp - rosterUnit.xp);
    if (active.side === SIDES.PLAYER) {
      playerXpGained += gained;
    } else {
      enemyXpGained += gained;
    }
    const previousLevel = rosterUnit.level;
    rosterUnit.xp = active.xp;
    rosterUnit.level = levelForXp(active.xp);
    rosterUnit.kills += active.battleKills;
    if (rosterUnit.level > previousLevel) {
      levelUps.push({ unitId: active.id, side: active.side, unitType: active.type, level: rosterUnit.level });
    }
  }
  state.score[winner] += 1;
  state.battleHistory.push({ battle: state.battleNumber, winner, reason, playerXpGained, enemyXpGained });
  state.campaignOver = state.battleNumber >= MAX_BATTLES;
  if (state.campaignOver) {
    if (state.score.player !== state.score.enemy) {
      state.campaignWinner = state.score.player > state.score.enemy ? SIDES.PLAYER : SIDES.ENEMY;
    } else {
      const playerXp = getRosterXp(state, SIDES.PLAYER);
      const enemyXp = getRosterXp(state, SIDES.ENEMY);
      state.campaignWinner = playerXp === enemyXp ? 'draw' : playerXp > enemyXp ? SIDES.PLAYER : SIDES.ENEMY;
    }
  }
  return levelUps;
}

function finishGame(state, winner, reason) {
  state.winner = winner;
  state.winReason = reason;
  state.phase = 'gameover';
  if (state.simulation) {
    return;
  }
  const levelUps = recordBattle(state, winner, reason);
  const player = factionForSide(state, SIDES.PLAYER);
  const enemy = factionForSide(state, SIDES.ENEMY);
  const messages = {
    'player:annihilation': `Sieg! Die ${enemy.adjective} Armee wurde vollständig vernichtet.`,
    'enemy:annihilation': `Niederlage. Die ${player.adjective} Armee wurde vollständig vernichtet.`,
    'draw:annihilation': 'Unentschieden: Beide Armeen wurden gleichzeitig vernichtet.',
    'player:rout': `Sieg! Die ${enemy.name} fliehen.`,
    'enemy:rout': `Niederlage. Die ${player.name} fliehen.`,
    'player:strength': `Sieg! Nach ${MAX_COMBAT_ROUNDS} Kampfrunden haben die ${player.name} mehr Lebenspunkte übrig.`,
    'enemy:strength': `Niederlage. Nach ${MAX_COMBAT_ROUNDS} Kampfrunden haben die ${enemy.name} mehr Lebenspunkte übrig.`,
    'draw:strength': `Unentschieden: Nach ${MAX_COMBAT_ROUNDS} Kampfrunden sind beide Armeen gleich stark.`
  };
  state.lastBattleMessage = `${messages[`${winner}:${reason}`]} Spielstand ${state.score.player} : ${state.score.enemy}.`;
  addLog(state, state.lastBattleMessage, winner === 'draw' ? 'info' : winner);
  for (const levelUp of levelUps) {
    const unit = state.units.find((candidate) => candidate.id === levelUp.unitId);
    addLog(state, `${sideName(state, levelUp.side)}: ${getUnitDef(unit).name} erreicht Stufe ${levelUp.level}.`, levelUp.side);
  }
  if (state.campaignOver) {
    const campaignMessages = {
      player: `Serie gewonnen: Die ${player.name} gehen als Sieger hervor!`,
      enemy: `Serie verloren: Die ${enemy.name} gehen als Sieger hervor.`,
      draw: 'Die Serie endet unentschieden.'
    };
    state.campaignMessage = `${campaignMessages[state.campaignWinner]} Endstand ${state.score.player} : ${state.score.enemy}, EP ${getRosterXp(state, SIDES.PLAYER)} : ${getRosterXp(state, SIDES.ENEMY)}.`;
    addLog(state, state.campaignMessage, state.campaignWinner === 'draw' ? 'info' : state.campaignWinner);
  }
}

function updateRoundStart(state) {
  const living = state.units.filter((unit) => unit.hp > 0);
  for (const unit of state.units) {
    unit.movedThisRound = false;
    if (unit.ability?.id !== 'escort') {
      continue;
    }
    unit.escortActive = unit.hp > 0 && living.some((other) => (
      other.id !== unit.id &&
      other.side === unit.side &&
      other.type === 'cavalry' &&
      Math.max(Math.abs(other.row - unit.row), Math.abs(other.col - unit.col)) === 1
    ));
  }
}

export function resolveCombatRound(state) {
  if (state.phase !== 'resolving') {
    throw new Error('Der Kampf läuft derzeit nicht.');
  }
  const completedRound = state.round;
  const hadUnits = state.units.some((unit) => unit.hp > 0);
  updateRoundStart(state);
  const events = moveUnits(state);
  const combat = attackUnits(state);
  events.push(...combat.attacks, ...combat.deaths, ...combat.experience);
  for (const death of combat.deaths) {
    const unit = state.units.find((candidate) => candidate.id === death.unitId);
    const causes = (death.causes ?? []).map((cause) => {
      const attacker = state.units.find((candidate) => candidate.id === cause.attackerId);
      return `${getUnitDef(attacker).name} (${damageExplanationText(cause.explanation)}; Summe ${cause.amount})`;
    }).join('; ');
    const baseMessage = unit.destroyedByScythe
      ? `${sideName(state, death.side)}: ${getUnitDef(unit).name} wird durch Sichelräder zerstört.`
      : `${sideName(state, death.side)}: ${getUnitDef(unit).name} wird vernichtet.`;
    const message = !unit.destroyedByScythe && causes ? `${baseMessage} Verursacht durch ${causes}.` : baseMessage;
    addLog(state, message, death.side);
  }
  addLog(state, `Kampfrunde ${completedRound}: ${combat.attacks.length} Angriffe, ${combat.deaths.length} Verluste, ${combat.experience.length} EP-Vergaben.`);
  let winner = annihilationWinner(state, hadUnits);
  let reason = winner ? 'annihilation' : null;
  if (!winner) {
    winner = routWinner(state);
    reason = winner ? 'rout' : null;
  }
  if (!winner && completedRound >= MAX_COMBAT_ROUNDS) {
    winner = strengthWinner(state);
    reason = 'strength';
  }
  if (winner) {
    finishGame(state, winner, reason);
    events.push({ type: 'victory', winner, reason });
    return events;
  }
  state.round += 1;
  if (isOrderRound(state.round)) {
    if (state.skipOrderPauses) {
      endOrderEffects(state);
      state.phase = 'resolving';
      if (state.orders) {
        state.orders.plays = { player: [], enemy: [] };
      }
    } else {
      beginOrders(state);
    }
  }
  if (state.phase === 'resolving') {
    addLog(state, `Kampfrunde ${state.round} von ${MAX_COMBAT_ROUNDS} beginnt.`, 'info');
  }
  return events;
}
