import {
  BOARD_SIZE,
  DECK_RECIPE,
  DEPLOYMENT_ACTIONS,
  HAND_SIZE,
  MAX_COMBAT_ROUNDS,
  MAX_LEVEL,
  MAX_UNITS_PER_SIDE,
  SIDES,
  SIDE_NAMES,
  UNIT_TYPES,
  getUnitStats
} from './data.js';

function random(state) {
  state.rngState = (Math.imul(state.rngState, 1664525) + 1013904223) >>> 0;
  return state.rngState / 4294967296;
}

function shuffle(state, items) {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random(state) * (index + 1));
    [items[index], items[other]] = [items[other], items[index]];
  }
  return items;
}

function createCard(state, type) {
  const card = { id: `card-${state.nextCardId}`, type };
  state.nextCardId += 1;
  return card;
}

function createDeck(state) {
  return shuffle(state, DECK_RECIPE.map((type) => createCard(state, type)));
}

function addLog(state, message, tone = 'info') {
  state.log.push({ round: state.round, message, tone });
  if (state.log.length > 80) {
    state.log.splice(0, state.log.length - 80);
  }
}

function drawInitialHand(state, side) {
  while (state.hands[side].length < HAND_SIZE && state.decks[side].length > 0) {
    state.hands[side].push(state.decks[side].pop());
  }
}

function drawReplacement(state, side) {
  if (state.decks[side].length > 0) {
    state.hands[side].push(state.decks[side].pop());
  }
}

function beginDeployment(state) {
  state.phase = 'deployment';
  state.actionsLeft = {
    [SIDES.PLAYER]: DEPLOYMENT_ACTIONS,
    [SIDES.ENEMY]: DEPLOYMENT_ACTIONS
  };
  drawInitialHand(state, SIDES.PLAYER);
  drawInitialHand(state, SIDES.ENEMY);
}

export function createInitialState({ seed = 1 } = {}) {
  const state = {
    round: 1,
    phase: 'deployment',
    winner: null,
    winReason: null,
    initiative: null,
    units: [],
    decks: { player: [], enemy: [] },
    hands: { player: [], enemy: [] },
    discard: { player: [], enemy: [] },
    actionsLeft: {
      [SIDES.PLAYER]: DEPLOYMENT_ACTIONS,
      [SIDES.ENEMY]: DEPLOYMENT_ACTIONS
    },
    log: [],
    nextUnitId: 1,
    nextCardId: 1,
    rngState: seed >>> 0
  };
  state.decks.player = createDeck(state);
  state.decks.enemy = createDeck(state);
  beginDeployment(state);
  addLog(state, 'Aufstellungsphase: Stelle deine römische Armee mit bis zu acht Aktionen auf.', 'player');
  return state;
}

export function getUnitAt(state, row, col) {
  return state.units.find((unit) => unit.row === row && unit.col === col) ?? null;
}

export function getSideUnits(state, side) {
  return state.units.filter((unit) => unit.side === side);
}

function coordinate(row, col) {
  return `${String.fromCharCode(65 + col)}${row + 1}`;
}

function assertSide(side) {
  if (side !== SIDES.PLAYER && side !== SIDES.ENEMY) {
    throw new Error('Unbekannte Fraktion.');
  }
}

function deployUnit(state, side, card, target) {
  const { row, col } = target;
  const allowedRows = side === SIDES.PLAYER ? [6, 7] : [0, 1];
  if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) {
    throw new Error('Das Zielfeld liegt außerhalb des Schlachtfelds.');
  }
  if (!allowedRows.includes(row)) {
    throw new Error('Einheiten dürfen nur in den zwei eigenen Reihen aufgestellt werden.');
  }
  if (getSideUnits(state, side).length >= MAX_UNITS_PER_SIDE) {
    throw new Error(`Pro Seite sind maximal ${MAX_UNITS_PER_SIDE} Einheiten erlaubt.`);
  }
  if (getUnitAt(state, row, col)) {
    throw new Error('Das Zielfeld ist bereits besetzt.');
  }
  const base = UNIT_TYPES[card.type];
  const unit = {
    id: `unit-${state.nextUnitId}`,
    side,
    type: card.type,
    row,
    col,
    level: 1,
    hp: base.hp,
    maxHp: base.hp
  };
  state.nextUnitId += 1;
  state.units.push(unit);
  return {
    unit,
    message: `${SIDE_NAMES[side]} stellen ${base.name} auf ${coordinate(row, col)} auf.`
  };
}

function upgradeUnit(state, side, target) {
  const unit = state.units.find((candidate) => candidate.id === target.unitId);
  if (!unit || unit.side !== side) {
    throw new Error('Wähle eine eigene Einheit für das Training.');
  }
  if (unit.level >= MAX_LEVEL) {
    throw new Error('Diese Einheit hat bereits die maximale Stufe erreicht.');
  }
  unit.level += 1;
  unit.maxHp += 2;
  unit.hp = Math.min(unit.maxHp, unit.hp + 3);
  return {
    unit,
    message: `${SIDE_NAMES[side]}: ${UNIT_TYPES[unit.type].name} erreicht Stufe ${unit.level}.`
  };
}

function flankUnit(state, side, target) {
  const unit = state.units.find((candidate) => candidate.id === target.unitId);
  if (!unit || unit.side !== side) {
    throw new Error('Wähle eine eigene Einheit für den Flankenbefehl.');
  }
  if (target.direction !== -1 && target.direction !== 1) {
    throw new Error('Wähle links oder rechts als Flankenrichtung.');
  }
  const col = unit.col + target.direction;
  if (col < 0 || col >= BOARD_SIZE) {
    throw new Error('Die Flanke führt außerhalb des Schlachtfelds.');
  }
  if (getUnitAt(state, unit.row, col)) {
    throw new Error('Das seitliche Zielfeld ist bereits besetzt.');
  }
  const from = coordinate(unit.row, unit.col);
  unit.col = col;
  return {
    unit,
    message: `${SIDE_NAMES[side]}: ${UNIT_TYPES[unit.type].name} flankt von ${from} nach ${coordinate(unit.row, col)}.`
  };
}

export function playCard(state, side, cardId, target = {}) {
  assertSide(side);
  if (state.phase !== 'deployment') {
    throw new Error('Karten können nur in der Aufstellungsphase gespielt werden.');
  }
  if (state.actionsLeft[side] <= 0) {
    throw new Error('In der Aufstellung sind keine Aktionen mehr übrig.');
  }
  const hand = state.hands[side];
  const cardIndex = hand.findIndex((card) => card.id === cardId);
  if (cardIndex === -1) {
    throw new Error('Die Karte befindet sich nicht auf dieser Hand.');
  }
  const card = hand[cardIndex];
  let result;
  if (UNIT_TYPES[card.type]) {
    result = deployUnit(state, side, card, target);
  } else if (card.type === 'upgrade') {
    result = upgradeUnit(state, side, target);
  } else if (card.type === 'flank') {
    result = flankUnit(state, side, target);
  } else {
    throw new Error('Unbekannter Kartentyp.');
  }
  hand.splice(cardIndex, 1);
  state.discard[side].push(card);
  state.actionsLeft[side] -= 1;
  drawReplacement(state, side);
  addLog(state, result.message, side);
  return result;
}

function discardHands(state) {
  for (const side of [SIDES.PLAYER, SIDES.ENEMY]) {
    state.discard[side].push(...state.hands[side]);
    state.hands[side] = [];
  }
}

function positionKey(row, col) {
  return `${row}:${col}`;
}

function moveUnits(state) {
  const occupied = new Set(state.units.map((unit) => positionKey(unit.row, unit.col)));
  const intentions = [];
  for (const unit of state.units) {
    const stats = getUnitStats(unit);
    const direction = unit.side === SIDES.PLAYER ? -1 : 1;
    let row = unit.row;
    const col = unit.col;
    for (let step = 0; step < stats.movement; step += 1) {
      const nextRow = row + direction;
      if (nextRow < 0 || nextRow >= BOARD_SIZE || occupied.has(positionKey(nextRow, col))) {
        break;
      }
      row = nextRow;
      if (row === 0 || row === BOARD_SIZE - 1) {
        break;
      }
    }
    if (row !== unit.row) {
      intentions.push({ unit, fromRow: unit.row, toRow: row, col });
    }
  }
  const destinations = new Map();
  for (const intention of intentions) {
    const key = positionKey(intention.toRow, intention.col);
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
  const events = [];
  for (const intention of intentions) {
    if (!allowedUnitIds.has(intention.unit.id)) {
      continue;
    }
    intention.unit.row = intention.toRow;
    events.push({
      type: 'move',
      unitId: intention.unit.id,
      side: intention.unit.side,
      from: { row: intention.fromRow, col: intention.col },
      to: { row: intention.toRow, col: intention.col }
    });
  }
  return events;
}

function distance(left, right) {
  return Math.abs(left.row - right.row) + Math.abs(left.col - right.col);
}

function chooseTarget(attacker, snapshot) {
  const range = getUnitStats(attacker).range;
  return snapshot
    .filter((candidate) => candidate.side !== attacker.side && candidate.hp > 0 && distance(attacker, candidate) <= range)
    .sort((left, right) => {
      const distanceDifference = distance(attacker, left) - distance(attacker, right);
      if (distanceDifference !== 0) {
        return distanceDifference;
      }
      if (left.hp !== right.hp) {
        return left.hp - right.hp;
      }
      return left.id.localeCompare(right.id, undefined, { numeric: true });
    })[0] ?? null;
}

function attackUnits(state) {
  const snapshot = state.units.map((unit) => ({ ...unit }));
  const damage = new Map();
  const attacks = [];
  for (const attacker of snapshot) {
    const target = chooseTarget(attacker, snapshot);
    if (!target) {
      continue;
    }
    const amount = getUnitStats(attacker).damage;
    damage.set(target.id, (damage.get(target.id) ?? 0) + amount);
    attacks.push({ type: 'attack', attackerId: attacker.id, targetId: target.id, amount });
  }
  for (const unit of state.units) {
    unit.hp -= damage.get(unit.id) ?? 0;
  }
  const deaths = [];
  state.units = state.units.filter((unit) => {
    if (unit.hp > 0) {
      return true;
    }
    deaths.push({ type: 'death', unitId: unit.id, side: unit.side, unitType: unit.type });
    return false;
  });
  return { attacks, deaths };
}

function baselineWinner(state) {
  const playerReached = state.units.some((unit) => unit.side === SIDES.PLAYER && unit.row === 0);
  const enemyReached = state.units.some((unit) => unit.side === SIDES.ENEMY && unit.row === BOARD_SIZE - 1);
  if (playerReached && enemyReached) {
    return 'draw';
  }
  if (playerReached) {
    return SIDES.PLAYER;
  }
  if (enemyReached) {
    return SIDES.ENEMY;
  }
  return null;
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

function finishGame(state, winner, reason) {
  state.winner = winner;
  state.winReason = reason;
  state.phase = 'gameover';
  const messages = {
    'player:baseline': 'Sieg! Die Römer haben die gallische Grundlinie erreicht.',
    'enemy:baseline': 'Niederlage. Die Gallier haben die römische Grundlinie erreicht.',
    'draw:baseline': 'Unentschieden: Beide Armeen erreichen gleichzeitig die gegnerische Grundlinie.',
    'player:annihilation': 'Sieg! Die gallische Armee wurde vollständig vernichtet.',
    'enemy:annihilation': 'Niederlage. Die römische Armee wurde vollständig vernichtet.',
    'draw:annihilation': 'Unentschieden: Beide Armeen wurden gleichzeitig vernichtet.',
    'player:strength': `Sieg! Nach ${MAX_COMBAT_ROUNDS} Kampfrunden haben die Römer mehr Lebenspunkte übrig.`,
    'enemy:strength': `Niederlage. Nach ${MAX_COMBAT_ROUNDS} Kampfrunden haben die Gallier mehr Lebenspunkte übrig.`,
    'draw:strength': `Unentschieden: Nach ${MAX_COMBAT_ROUNDS} Kampfrunden sind beide Armeen gleich stark.`
  };
  addLog(state, messages[`${winner}:${reason}`], winner === 'draw' ? 'info' : winner);
}

export function rollInitiative(state) {
  if (state.phase !== 'deployment') {
    throw new Error('Die Initiative kann nur nach der Aufstellung gewürfelt werden.');
  }
  const playerRoll = 1 + Math.floor(random(state) * 6);
  const enemyRoll = 1 + Math.floor(random(state) * 6);
  const winner = playerRoll === enemyRoll ? 'draw' : playerRoll > enemyRoll ? SIDES.PLAYER : SIDES.ENEMY;
  const difference = Math.abs(playerRoll - enemyRoll);
  state.initiative = { playerRoll, enemyRoll, winner, difference, remaining: difference, movedUnitIds: [] };
  state.phase = 'adjustment';
  addLog(state, `Initiative: Römer ${playerRoll}, Gallier ${enemyRoll}.`, 'info');
  if (winner === 'draw') {
    addLog(state, 'Würfelgleichstand: Keine Einheit darf nachträglich verschoben werden.', 'info');
  } else {
    addLog(state, `${SIDE_NAMES[winner]} dürfen ${difference} eigene Einheiten um je ein Feld verschieben.`, winner);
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
  const unit = state.units.find((candidate) => candidate.id === unitId);
  if (!unit || unit.side !== side) {
    throw new Error('Wähle eine eigene Einheit für die Verschiebung.');
  }
  if (state.initiative.movedUnitIds.includes(unit.id)) {
    throw new Error('Diese Einheit wurde bereits verschoben.');
  }
  const { row, col } = target;
  if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) {
    throw new Error('Das Zielfeld liegt außerhalb des Schlachtfelds.');
  }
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
  const message = `${SIDE_NAMES[side]}: ${UNIT_TYPES[unit.type].name} verschiebt sich nach ${coordinate(row, col)}. Noch ${state.initiative.remaining} Verschiebungen.`;
  addLog(state, message, side);
  return { unit, event, message };
}

export function startBattle(state) {
  if (state.phase !== 'adjustment' || !state.initiative) {
    throw new Error('Der Kampf kann erst nach dem Initiative-Wurf starten.');
  }
  state.phase = 'resolving';
  state.actionsLeft = { player: 0, enemy: 0 };
  discardHands(state);
  addLog(state, `Die Aufstellung ist beendet. Kampfrunde ${state.round} von ${MAX_COMBAT_ROUNDS} beginnt.`, 'info');
}

export function resolveCombatRound(state) {
  if (state.phase !== 'resolving') {
    throw new Error('Der Kampf läuft derzeit nicht.');
  }
  const completedRound = state.round;
  const hadUnits = state.units.length > 0;
  const events = moveUnits(state);
  let winner = baselineWinner(state);
  let reason = winner ? 'baseline' : null;
  if (!winner) {
    const combat = attackUnits(state);
    events.push(...combat.attacks, ...combat.deaths);
    for (const death of combat.deaths) {
      addLog(state, `${SIDE_NAMES[death.side]}: ${UNIT_TYPES[death.unitType].name} wird vernichtet.`, death.side);
    }
    addLog(state, `Kampfrunde ${completedRound}: ${combat.attacks.length} Angriffe, ${combat.deaths.length} Verluste.`);
    winner = annihilationWinner(state, hadUnits);
    reason = winner ? 'annihilation' : null;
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
  addLog(state, `Kampfrunde ${state.round} von ${MAX_COMBAT_ROUNDS} beginnt.`, 'info');
  return events;
}
