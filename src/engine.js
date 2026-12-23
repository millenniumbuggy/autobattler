import {
  BOARD_ROWS,
  BOARD_COLS,
  RULES_VERSION,
  CLASS_ADVANTAGE,
  CLASS_ADVANTAGE_DAMAGE,
  DEFAULT_DIFFICULTY,
  DIFFICULTIES,
  MAX_BATTLES,
  MAX_COMBAT_ROUNDS,
  MAX_UNITS_PER_SIDE,
  MARCH_MARGIN,
  ROSTER_RECIPE,
  SIDES,
  XP_PER_KILL,
  getRomanClassChangeError,
  getStandardFormation,
  isDeploymentRow,
  levelForXp
} from './data.js';
import { getFaction } from './factions.js';
import { createFormationSnapshot, formationDamage, getBattleLine } from './formations.js';
import { getEffectiveClass, getMaxHp, getUnitDef, getUnitStats } from './units.js';
import { applyEnemyVeterans, applyPlayerVeterans } from './veterans.js';

export { getEffectiveClass } from './units.js';

const PLAYER_FACTION = 'rome';
const PLAYER_UNIT_KEYS = Object.freeze({
  light: 'rome_javelin',
  heavy: 'rome_legionary',
  archer: 'rome_cretan_archer',
  cavalry: 'rome_gallic_rider'
});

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

function addLog(state, message, tone = 'info') {
  if (state.logEnabled === false) {
    return;
  }
  state.log.push({ battle: state.battleNumber, round: state.round, message, tone });
  if (state.log.length > 100) {
    state.log.splice(0, state.log.length - 100);
  }
}

function createRoster(side, enemyFaction, veterans, enemyVeterans) {
  const variants = { light: 0, heavy: 0, archer: 0, cavalry: 0 };
  if (side === SIDES.PLAYER) {
    const roster = ROSTER_RECIPE.map((type) => {
      const variant = variants[type];
      variants[type] += 1;
      return {
        id: `${side}-${type}-${variant + 1}`,
        side,
        type,
        unitKey: PLAYER_UNIT_KEYS[type],
        variant,
        xp: 0,
        level: 1,
        kills: 0
      };
    });
    return applyPlayerVeterans(roster, veterans);
  }
  const roster = getFaction(enemyFaction).army.map((slot, armyIndex) => {
    const definition = getUnitDef({ unitKey: slot.unit });
    const type = definition.type;
    const variant = variants[type];
    variants[type] += 1;
    return {
      id: `${side}-${type}-${variant + 1}`,
      side,
      type,
      unitKey: slot.unit,
      variant,
      armyIndex,
      xp: 0,
      level: 1,
      kills: 0,
      swappedIn: false
    };
  });
  return applyEnemyVeterans(roster, enemyVeterans);
}

function createActiveUnits(state) {
  const standardFormation = getStandardFormation(state.roster[SIDES.PLAYER]);
  return [SIDES.PLAYER, SIDES.ENEMY].flatMap((side) => state.roster[side].map((rosterUnit) => {
    const previousFormation = side === SIDES.PLAYER
      ? state.lastPlayerFormation.find((formation) => formation.unitId === rosterUnit.id)
      : null;
    const position = side === SIDES.ENEMY
      ? getFaction(state.enemyFaction).army[rosterUnit.armyIndex]
      : previousFormation ?? standardFormation.get(rosterUnit.id);
    const definition = getUnitDef(rosterUnit);
    const maxHp = getMaxHp(rosterUnit);
    return {
      ...rosterUnit,
      row: position.row,
      col: position.col,
      hp: maxHp,
      maxHp,
      ability: definition.ability ? { ...definition.ability } : null,
      hasAttacked: false,
      movedThisRound: false,
      escortActive: false,
      rampageActive: false,
      destroyedByScythe: false,
      battleKills: 0,
      swappedIn: false
    };
  }));
}

function prepareBattle(state) {
  state.round = 1;
  state.phase = 'deployment';
  state.winner = null;
  state.winReason = null;
  state.initiative = null;
  state.enemyRevealed = state.deploysFirst !== SIDES.PLAYER;
  for (const unit of state.roster[SIDES.ENEMY]) {
    unit.swappedIn = false;
  }
  state.units = createActiveUnits(state);
  state.battleStartLoadout = Object.fromEntries(state.roster[SIDES.PLAYER].map((unit) => [unit.id, unit.unitKey]));
  state.battleStartEnemyLoadout = Object.fromEntries(state.roster[SIDES.ENEMY].map((unit) => [unit.id, unit.unitKey]));
  state.loadoutChange = null;
  state.enemyLoadoutChange = null;
}

export function createCampaign({ seed = 1, enemyFaction = 'gauls', difficulty = DEFAULT_DIFFICULTY, veterans = [], enemyVeterans = 0 } = {}) {
  if (!getFaction(enemyFaction)?.army) {
    throw new Error(`Unbekannte Fraktion: ${enemyFaction}.`);
  }
  if (!DIFFICULTIES[difficulty]) {
    throw new Error(`Unbekannter Schwierigkeitsgrad: ${difficulty}.`);
  }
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
    battleStartLoadout: {},
    battleStartEnemyLoadout: {},
    loadoutChange: null,
    enemyLoadoutChange: null,
    formationHistory: { player: [], enemy: [] },
    units: [],
    roster: {
      player: createRoster(SIDES.PLAYER, enemyFaction, veterans, enemyVeterans),
      enemy: createRoster(SIDES.ENEMY, enemyFaction, veterans, enemyVeterans)
    },
    score: { player: 0, enemy: 0, draw: 0 },
    battleHistory: [],
    campaignOver: false,
    campaignWinner: null,
    campaignMessage: '',
    lastBattleMessage: '',
    log: [],
    rngState: seed >>> 0,
    aiRngState: seed >>> 0
  };
  prepareBattle(state);
  addLog(state, `Serie gestartet: ${MAX_BATTLES} Partien auf einem ${BOARD_ROWS}×${BOARD_COLS}-Feld.`, 'info');
  return state;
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

export function setUnitLoadout(state, unitId, unitKey) {
  if (state.phase !== 'deployment') {
    throw new Error('Die Armee kann nur vor dem Initiative-Wurf in der Aufstellungsphase geändert werden.');
  }
  const unit = state.units.find((candidate) => candidate.id === unitId && candidate.side === SIDES.PLAYER && candidate.hp > 0);
  const rosterUnit = state.roster[SIDES.PLAYER].find((candidate) => candidate.id === unitId);
  if (!unit || !rosterUnit) {
    throw new Error('Du kannst nur eigene römische Einheiten tauschen.');
  }
  const definition = getUnitDef({ unitKey });
  if (!definition) {
    throw new Error(`Unbekannte Einheit: ${unitKey}.`);
  }
  if (definition.faction !== PLAYER_FACTION) {
    throw new Error('Die gewählte Einheit gehört nicht zur römischen Fraktion.');
  }
  const previousUnitKey = rosterUnit.unitKey;
  const previousDefinition = getUnitDef(rosterUnit);
  if (previousUnitKey === unitKey) {
    return { unit, rosterUnit, changed: false, message: `${definition.shortName} bleibt auf diesem Platz.` };
  }
  if (rosterUnit.veteran) {
    throw new Error('Veteranen behalten ihre Einheit die ganze Serie und können nicht getauscht werden.');
  }
  const baselineKey = state.battleStartLoadout[unitId] ?? previousUnitKey;
  if (state.battleNumber > 1) {
    const change = state.loadoutChange;
    const isUndo = change?.unitId === unitId && change.from === unitKey;
    if (change && !isUndo) {
      throw new Error('Ab Partie 2 ist nur ein Platztausch erlaubt. Nimm den bestehenden Tausch zuerst zurück.');
    }
    const changedElsewhere = state.roster[SIDES.PLAYER].some((candidate) => (
      candidate.id !== unitId && candidate.unitKey !== (state.battleStartLoadout[candidate.id] ?? candidate.unitKey)
    ));
    if (changedElsewhere && unitKey !== baselineKey) {
      throw new Error('Ab Partie 2 ist nur ein Platztausch erlaubt. Nimm den bestehenden Tausch zuerst zurück.');
    }
  }
  const classError = getRomanClassChangeError(state.roster[SIDES.PLAYER], rosterUnit, definition);
  if (classError) {
    throw new Error(classError);
  }
  rosterUnit.unitKey = unitKey;
  rosterUnit.type = definition.type;
  unit.unitKey = unitKey;
  unit.type = definition.type;
  unit.ability = definition.ability ? { ...definition.ability } : null;
  unit.hasAttacked = false;
  unit.movedThisRound = false;
  unit.escortActive = false;
  unit.rampageActive = false;
  unit.destroyedByScythe = false;
  unit.maxHp = getMaxHp(unit);
  unit.hp = unit.maxHp;
  if (state.battleNumber > 1) {
    state.loadoutChange = unitKey === baselineKey ? null : { unitId, from: baselineKey, to: unitKey };
  }
  return {
    unit,
    rosterUnit,
    changed: true,
    message: `${previousDefinition.shortName} gegen ${definition.shortName} getauscht.`
  };
}

export function setEnemyUnitLoadout(state, unitId, unitKey) {
  if (!['deployment', 'aiPlanning'].includes(state.phase)) {
    throw new Error('Die gegnerische Armee kann nur vor dem Initiative-Wurf geändert werden.');
  }
  if (state.battleNumber <= 1) {
    throw new Error('Der Computer tauscht erst ab Partie 2 Einheiten aus.');
  }
  const unit = state.units.find((candidate) => candidate.id === unitId && candidate.side === SIDES.ENEMY && candidate.hp > 0);
  const rosterUnit = state.roster[SIDES.ENEMY].find((candidate) => candidate.id === unitId);
  if (!unit || !rosterUnit) {
    throw new Error('Der Computer kann nur eigene Einheiten tauschen.');
  }
  const definition = getUnitDef({ unitKey });
  if (!definition) {
    throw new Error(`Unbekannte Einheit: ${unitKey}.`);
  }
  if (definition.faction !== state.enemyFaction) {
    throw new Error('Die gewählte Einheit gehört nicht zur Fraktion des Computers.');
  }
  const previousUnitKey = rosterUnit.unitKey;
  const previousDefinition = getUnitDef(rosterUnit);
  if (previousUnitKey === unitKey) {
    return { unit, rosterUnit, changed: false, message: `${definition.shortName} bleibt auf diesem Platz.` };
  }
  if (rosterUnit.veteran) {
    throw new Error('Veteranen behalten ihre Einheit die ganze Serie und können nicht getauscht werden.');
  }
  const baselineLoadout = state.battleStartEnemyLoadout ?? Object.fromEntries(state.roster[SIDES.ENEMY].map((candidate) => [candidate.id, candidate.unitKey]));
  state.battleStartEnemyLoadout = baselineLoadout;
  const baselineKey = baselineLoadout[unitId] ?? previousUnitKey;
  const changedElsewhere = state.roster[SIDES.ENEMY].some((candidate) => (
    candidate.id !== unitId && candidate.unitKey !== (baselineLoadout[candidate.id] ?? candidate.unitKey)
  ));
  if (changedElsewhere && unitKey !== baselineKey) {
    throw new Error('Ab Partie 2 ist nur ein gegnerischer Truppentausch pro Partie erlaubt.');
  }
  const count = state.roster[SIDES.ENEMY].filter((candidate) => (
    (candidate.id === unitId ? unitKey : candidate.unitKey) === unitKey
  )).length;
  const limit = getFaction(state.enemyFaction).limits[unitKey] ?? 0;
  if (count > limit) {
    throw new Error(`Die Höchstzahl für ${definition.name} ist ${limit}.`);
  }
  rosterUnit.unitKey = unitKey;
  rosterUnit.type = definition.type;
  unit.unitKey = unitKey;
  unit.type = definition.type;
  unit.ability = definition.ability ? { ...definition.ability } : null;
  unit.hasAttacked = false;
  unit.movedThisRound = false;
  unit.escortActive = false;
  unit.rampageActive = false;
  unit.destroyedByScythe = false;
  unit.maxHp = getMaxHp(unit);
  unit.hp = unit.maxHp;
  for (const candidate of state.roster[SIDES.ENEMY]) {
    const swappedIn = candidate.unitKey !== (baselineLoadout[candidate.id] ?? candidate.unitKey);
    candidate.swappedIn = swappedIn;
    const active = state.units.find((other) => other.id === candidate.id);
    if (active) {
      active.swappedIn = swappedIn;
    }
  }
  const changed = state.roster[SIDES.ENEMY].find((candidate) => candidate.swappedIn);
  state.enemyLoadoutChange = changed ? { unitId: changed.id, from: baselineLoadout[changed.id], to: changed.unitKey } : null;
  const message = `${getFaction(state.enemyFaction).commander} ersetzt ${previousDefinition.name} durch ${definition.name}.`;
  addLog(state, message, SIDES.ENEMY);
  return {
    unit,
    rosterUnit,
    changed: true,
    event: { type: 'enemySwap', unitId, side: SIDES.ENEMY, from: previousUnitKey, to: unitKey },
    message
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
  if (Math.abs(unit.row - row) + Math.abs(unit.col - col) !== 1) {
    throw new Error('Eine Einheit darf genau ein orthogonales Feld verschoben werden.');
  }
  if (getUnitAt(state, row, col)) {
    throw new Error('Das Zielfeld ist bereits besetzt.');
  }
  const from = { row: unit.row, col: unit.col };
  unit.row = row;
  unit.col = col;
  state.initiative.remaining -= 1;
  state.initiative.movedUnitIds.push(unit.id);
  const event = { type: 'adjust', unitId: unit.id, side, from, to: { row, col } };
  const message = `${sideName(state, side)}: ${getUnitDef(unit).name} verschiebt sich nach ${coordinate(row, col)}. Noch ${state.initiative.remaining} Verschiebungen.`;
  addLog(state, message, side);
  return { unit, event, message };
}

export function startBattle(state) {
  if (state.phase !== 'adjustment' || !state.initiative) {
    throw new Error('Der Kampf kann erst nach dem Initiative-Wurf starten.');
  }
  state.phase = 'resolving';
  addLog(state, `Die Aufstellung ist beendet. Kampfrunde ${state.round} von ${MAX_COMBAT_ROUNDS} beginnt.`, 'info');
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

function chooseMovementTarget(unit, living) {
  const opponents = living.filter((candidate) => candidate.side !== unit.side);
  const archers = opponents.filter((candidate) => getEffectiveClass(candidate) === 'archer');
  const candidates = getEffectiveClass(unit) === 'cavalry' && archers.length > 0 ? archers : opponents;
  return candidates.sort((left, right) => compareTargets(unit, left, right))[0] ?? null;
}

function getEffectiveRange(unit) {
  const baseRange = getUnitStats(unit).range;
  return unit.ability?.id === 'salvo' && !unit.hasAttacked ? Math.max(2, baseRange) : baseRange;
}

function findMovementStep(unit, target, occupied) {
  const range = getEffectiveRange(unit);
  const forward = unit.side === SIDES.PLAYER ? -1 : 1;
  const directions = [[forward, 0], [0, -1], [0, 1], [-forward, 0]];
  const queue = [{ row: unit.row, col: unit.col, firstStep: null }];
  const visited = new Set([positionKey(unit.row, unit.col)]);
  for (let index = 0; index < queue.length; index += 1) {
    const current = queue[index];
    if (distance(current, target) <= range) {
      return current.firstStep;
    }
    for (const [rowOffset, colOffset] of directions) {
      const row = current.row + rowOffset;
      const col = current.col + colOffset;
      const key = positionKey(row, col);
      if (row < 0 || row >= BOARD_ROWS || col < 0 || col >= BOARD_COLS || occupied.has(key) || visited.has(key)) {
        continue;
      }
      visited.add(key);
      queue.push({ row, col, firstStep: current.firstStep ?? { row, col } });
    }
  }
  return null;
}

function hasAdjacentOpponent(unit, living) {
  return living.some((candidate) => candidate.side !== unit.side && distance(unit, candidate) === 1);
}

function findSkirmishStep(unit, living, occupied) {
  const backward = unit.side === SIDES.PLAYER ? 1 : -1;
  const candidates = [
    { row: unit.row + backward, col: unit.col },
    { row: unit.row, col: unit.col - 1 },
    { row: unit.row, col: unit.col + 1 }
  ];
  let best = null;
  for (const candidate of candidates) {
    if (candidate.row < 0 || candidate.row >= BOARD_ROWS || candidate.col < 0 || candidate.col >= BOARD_COLS || occupied.has(positionKey(candidate.row, candidate.col))) {
      continue;
    }
    const nearest = Math.min(...living
      .filter((other) => other.side !== unit.side)
      .map((other) => distance(candidate, other)));
    if (nearest >= 2 && (!best || nearest > best.distance)) {
      best = { ...candidate, distance: nearest };
    }
  }
  return best ? { row: best.row, col: best.col } : null;
}

function nearestOpponentDistance(unit, living) {
  const distances = living
    .filter((candidate) => candidate.side !== unit.side)
    .map((candidate) => distance(unit, candidate));
  return distances.length > 0 ? Math.min(...distances) : null;
}

function hasOpponentInRangeAt(unit, row, col, living) {
  const range = getEffectiveRange(unit);
  return living.some((candidate) => (
    candidate.side !== unit.side && candidate.hp > 0 &&
    Math.abs(candidate.row - row) + Math.abs(candidate.col - col) <= range
  ));
}

function battleLineHold(unit, living, blocked) {
  if (unit.type !== 'heavy' || chooseTarget(unit, living)) {
    return { holds: false, next: null };
  }
  const line = getBattleLine(unit, living);
  const supported = line.some((candidate) => candidate.id !== unit.id && chooseTarget(candidate, living));
  if (line.length < 2 || !supported) {
    return { holds: false, next: null };
  }
  const forward = unit.side === SIDES.PLAYER ? -1 : 1;
  const row = unit.row + forward;
  const col = unit.col;
  if (row < 0 || row >= BOARD_ROWS || blocked.has(positionKey(row, col))) {
    return { holds: true, next: null };
  }
  const reachesOpponent = hasOpponentInRangeAt(unit, row, col, living);
  const remainsInLine = living.some((candidate) => (
    candidate.id !== unit.id && candidate.hp > 0 && candidate.side === unit.side &&
    candidate.type === 'heavy' && Math.abs(candidate.col - col) === 1 &&
    Math.abs(candidate.row - row) <= 1
  ));
  return reachesOpponent && remainsInLine
    ? { holds: true, next: { row, col } }
    : { holds: true, next: null };
}

function moveUnits(state) {
  const living = state.units.filter((unit) => unit.hp > 0);
  const starts = new Map(living.map((unit) => [unit.id, { row: unit.row, col: unit.col }]));
  const movedUnitIds = new Set();
  const maxMovement = Math.max(0, ...living.map((unit) => getEffectiveMovement(unit)));
  for (let step = 1; step <= maxMovement; step += 1) {
    const occupied = new Set(living.map((unit) => positionKey(unit.row, unit.col)));
    const sides = [...new Set(living.map((unit) => unit.side))];
    const blockedBySide = new Map(sides.map((side) => [side, new Set(occupied)]));
    const stateOrder = new Map(living.map((unit, index) => [unit.id, index]));
    const ordered = sides.flatMap((side) => living
      .filter((unit) => unit.side === side)
      .sort((left, right) => {
        const rowDifference = side === SIDES.PLAYER ? left.row - right.row : right.row - left.row;
        return rowDifference || stateOrder.get(left.id) - stateOrder.get(right.id);
      }));
    const intentions = [];
    const plan = (unit, next) => {
      if (!next) {
        return;
      }
      intentions.push({ unit, next });
      blockedBySide.get(unit.side).delete(positionKey(unit.row, unit.col));
    };
    for (const unit of ordered) {
      if (getEffectiveMovement(unit) < step) {
        continue;
      }
      const blocked = blockedBySide.get(unit.side);
      if (unit.ability?.id === 'skirmish' && hasAdjacentOpponent(unit, living)) {
        plan(unit, findSkirmishStep(unit, living, occupied));
        continue;
      }
      if (chooseTarget(unit, living)) {
        continue;
      }
      const hold = battleLineHold(unit, living, blocked);
      if (hold.holds) {
        plan(unit, hold.next);
        continue;
      }
      const forward = unit.side === SIDES.PLAYER ? -1 : 1;
      const nearest = nearestOpponentDistance(unit, living);
      let next = null;
      if (getEffectiveClass(unit) !== 'cavalry' && nearest !== null && nearest > getEffectiveRange(unit) + MARCH_MARGIN) {
        const row = unit.row + forward;
        if (row >= 0 && row < BOARD_ROWS) {
          if (blocked.has(positionKey(row, unit.col))) {
            continue;
          }
          next = { row, col: unit.col };
        }
      }
      if (!next) {
        const target = chooseMovementTarget(unit, living);
        if (!target) {
          continue;
        }
        next = findMovementStep(unit, target, blocked);
      }
      plan(unit, next);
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
    const preferredSide = state.round % 2 === 0 ? SIDES.ENEMY : SIDES.PLAYER;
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

function chooseTarget(attacker, snapshot) {
  const range = getEffectiveRange(attacker);
  return snapshot
    .filter((candidate) => candidate.side !== attacker.side && candidate.hp > 0 && distance(attacker, candidate) <= range)
    .sort((left, right) => compareTargets(attacker, left, right))[0] ?? null;
}

function computeDamage(attacker, target, snapshot, formations = createFormationSnapshot(snapshot)) {
  const stats = getUnitStats(attacker);
  const ability = attacker.ability;
  const targetAbility = target.ability;
  let damage = stats.damage;
  if (CLASS_ADVANTAGE[getEffectiveClass(attacker)] === getEffectiveClass(target)) {
    damage += CLASS_ADVANTAGE_DAMAGE;
  }
  if (ability?.id === 'charge' && attacker.movedThisRound && targetAbility?.id !== 'brace') {
    damage += ability.bonus ?? 0;
  }
  if (ability?.id === 'salvo' && !attacker.hasAttacked) {
    damage += ability.bonus ?? 0;
  }
  if (ability?.id === 'brace' && getEffectiveClass(target) === 'cavalry') {
    damage += 1;
  }
  if (ability?.id === 'lead' && getEffectiveClass(target) === 'heavy') {
    damage += 1;
  }
  if (ability?.id === 'escort' && attacker.escortActive) {
    damage += 1;
  }
  if (ability?.id === 'frenzy' && attacker.hp * 2 <= stats.maxHp) {
    damage += ability.bonus ?? 0;
  }
  if (targetAbility?.id === 'cover' && distance(attacker, target) >= 2) {
    damage -= 1;
  }
  if (targetAbility?.id === 'dismount' && target.hasAttacked) {
    damage -= 1;
  }
  damage += formationDamage(attacker, target, formations);
  return Math.max(1, damage);
}

function getAttackTargets(attacker, snapshot, formations) {
  if (attacker.ability?.id === 'rampage' && attacker.rampageActive) {
    return snapshot
      .filter((candidate) => candidate.id !== attacker.id && distance(attacker, candidate) === 1)
      .map((target) => ({ target, amount: getUnitStats(attacker).damage }));
  }
  const target = chooseTarget(attacker, snapshot);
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
  return targets.map((candidate) => ({ target: candidate, amount: computeDamage(attacker, candidate, snapshot, formations) }));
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
  const formations = createFormationSnapshot(snapshot);
  const damage = new Map();
  const attacks = [];
  const scytheAttackerIds = new Set();
  for (const attacker of snapshot) {
    const targets = getAttackTargets(attacker, snapshot, formations);
    if (targets.length === 0) {
      continue;
    }
    if (attacker.ability?.id === 'scythe' && !attacker.hasAttacked) {
      scytheAttackerIds.add(attacker.id);
    }
    for (const { target, amount } of targets) {
      damage.set(target.id, (damage.get(target.id) ?? 0) + amount);
      attacks.push({ type: 'attack', attackerId: attacker.id, targetId: target.id, amount });
    }
  }
  for (const attack of attacks) {
    const attacker = state.units.find((unit) => unit.id === attack.attackerId);
    const firstAttack = !attacker.hasAttacked;
    attacker.hasAttacked = true;
    if (firstAttack && attacker.ability?.id === 'dismount') {
      addLog(state, `${sideName(state, attacker.side)}: ${getUnitDef(attacker).name} sitzt ab.`, attacker.side);
    }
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
    deaths.push({ type: 'death', unitId: unit.id, side: unit.side, unitType: unit.type });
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
  const levelUps = recordBattle(state, winner, reason);
  const player = factionForSide(state, SIDES.PLAYER);
  const enemy = factionForSide(state, SIDES.ENEMY);
  const messages = {
    'player:annihilation': `Sieg! Die ${enemy.adjective} Armee wurde vollständig vernichtet.`,
    'enemy:annihilation': `Niederlage. Die ${player.adjective} Armee wurde vollständig vernichtet.`,
    'draw:annihilation': 'Unentschieden: Beide Armeen wurden gleichzeitig vernichtet.',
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
    const message = unit.destroyedByScythe
      ? `${sideName(state, death.side)}: ${getUnitDef(unit).name} wird durch Sichelräder zerstört.`
      : `${sideName(state, death.side)}: ${getUnitDef(unit).name} wird vernichtet.`;
    addLog(state, message, death.side);
  }
  addLog(state, `Kampfrunde ${completedRound}: ${combat.attacks.length} Angriffe, ${combat.deaths.length} Verluste, ${combat.experience.length} EP-Vergaben.`);
  let winner = annihilationWinner(state, hadUnits);
  let reason = winner ? 'annihilation' : null;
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
  addLog(state, `Kampfrunde ${state.round} von ${MAX_COMBAT_ROUNDS} beginnt.`, 'info');
  return events;
}
