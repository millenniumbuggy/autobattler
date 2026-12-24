import { BOARD_COLS, BOARD_ROWS, DEPLOYMENT_ROWS, SIDES } from './data.js';
import { terrainCellAt } from './terrain.js';

const DEFINITIONS = Object.freeze({
  line: Object.freeze({ key: 'line', name: 'Schlachtlinie', rows: Object.freeze(['RSSSSR', '..FF..']) }),
  double: Object.freeze({ key: 'double', name: 'Zwei Treffen', rows: Object.freeze(['SSSS', 'RFFR']) }),
  wedge: Object.freeze({ key: 'wedge', name: 'Keil', rows: Object.freeze(['.SS.', 'RSSR', '.FF.']) }),
  oblique: Object.freeze({ key: 'oblique', name: 'Schiefe Ordnung', rows: Object.freeze(['RSS...', '.FFSS.', '.....R']) }),
  wing: Object.freeze({ key: 'wing', name: 'Starker Flügel', rows: Object.freeze(['SSSRR', 'FF.R.']) }),
  screen: Object.freeze({ key: 'screen', name: 'Plänklerschirm', rows: Object.freeze(['.L.L.', 'RSSSR', '..F..']) }),
  pincer: Object.freeze({ key: 'pincer', name: 'Zangen', rows: Object.freeze(['RRSSRR', '..FF..']) }),
  block: Object.freeze({ key: 'block', name: 'Block', rows: Object.freeze(['SSS', 'LFL', 'RF.']) })
});

const PREFERENCES = Object.freeze({
  S: Object.freeze(['heavy', 'light', 'cavalry', 'archer']),
  L: Object.freeze(['light', 'heavy', 'cavalry', 'archer']),
  F: Object.freeze(['archer', 'light', 'heavy', 'cavalry']),
  R: Object.freeze(['cavalry', 'light', 'heavy', 'archer'])
});

export const ORDER_KEYS = Object.freeze(Object.keys(DEFINITIONS));
export const ORDERS_OF_BATTLE = Object.freeze(Object.fromEntries(ORDER_KEYS.map((key) => {
  const definition = DEFINITIONS[key];
  const width = Math.max(...definition.rows.map((row) => row.length));
  const slots = definition.rows.flatMap((row, rowIndex) => [...row].flatMap((symbol, col) => (
    symbol === '.' ? [] : [Object.freeze({ symbol, row: rowIndex, col, index: slotsIndex(definition, rowIndex, col) })]
  )));
  return [key, Object.freeze({ ...definition, width, height: definition.rows.length, slots: Object.freeze(slots) })];
})));

export const ORDER_WEIGHTS = Object.freeze({
  gauls: Object.freeze({ wedge: 2, line: 2 }),
  germans: Object.freeze({ wedge: 3 }),
  britons: Object.freeze({ pincer: 3, screen: 2 }),
  pompeians: Object.freeze({ wing: 3, double: 2 }),
  pontus: Object.freeze({ line: 3, block: 2 }),
  numidians: Object.freeze({ pincer: 3, screen: 2 }),
  parthians: Object.freeze({ pincer: 3, wing: 2 })
});

function slotsIndex(definition, targetRow, targetCol) {
  let index = 0;
  for (let row = 0; row < definition.rows.length; row += 1) {
    for (let col = 0; col < definition.rows[row].length; col += 1) {
      if (definition.rows[row][col] === '.') {
        continue;
      }
      if (row === targetRow && col === targetCol) {
        return index;
      }
      index += 1;
    }
  }
  return -1;
}

export function getOrderDefinition(order) {
  const key = typeof order === 'string' ? order : order?.key ?? order?.order;
  const definition = ORDERS_OF_BATTLE[key];
  if (!definition) {
    throw new Error(`Unbekannte Schlachtordnung: ${key}.`);
  }
  return definition;
}

export function getAllowedDepths(order) {
  const definition = getOrderDefinition(order);
  return Array.from(
    { length: DEPLOYMENT_ROWS - definition.height + 1 },
    (_, index) => definition.height - 1 + index
  );
}

export function getCenteredOffset(order) {
  const definition = getOrderDefinition(order);
  return Math.floor((BOARD_COLS - definition.width) / 2);
}

export function fillOrder(order, units, noise = () => 0) {
  const definition = getOrderDefinition(order);
  if (!Array.isArray(units) || units.length < definition.slots.length) {
    throw new Error(`Die Schlachtordnung braucht mindestens ${definition.slots.length} Einheiten.`);
  }
  const used = new Set();
  const selected = [];
  for (const slot of definition.slots) {
    const preferences = PREFERENCES[slot.symbol];
    let bestIndex = -1;
    let bestScore = Infinity;
    units.forEach((unit, index) => {
      if (used.has(index)) {
        return;
      }
      const rank = preferences.indexOf(unit.type);
      const score = (rank < 0 ? preferences.length : rank) + noise();
      if (score < bestScore) {
        bestIndex = index;
        bestScore = score;
      }
    });
    used.add(bestIndex);
    selected.push(units[bestIndex]);
  }
  return selected;
}

export function getOrderAssignments(candidate, side = candidate.side) {
  if (side !== SIDES.PLAYER && side !== SIDES.ENEMY) {
    throw new Error('Unbekannte Seite für die Schlachtordnung.');
  }
  const definition = getOrderDefinition(candidate.order);
  if (!Array.isArray(candidate.unitIds) || candidate.unitIds.length !== definition.slots.length) {
    throw new Error(`Die Schlachtordnung braucht genau ${definition.slots.length} Einheiten.`);
  }
  const maximumOffset = BOARD_COLS - definition.width;
  if (!Number.isInteger(candidate.offset) || candidate.offset < 0 || candidate.offset > maximumOffset ||
    !getAllowedDepths(definition).includes(candidate.depth)) {
    throw new Error('Die Lage der Schlachtordnung ist ungültig.');
  }
  return definition.slots.map((slot, index) => {
    const depth = candidate.depth - slot.row;
    const col = candidate.offset + (candidate.mirrored ? definition.width - 1 - slot.col : slot.col);
    return {
      unitId: candidate.unitIds[index],
      row: side === SIDES.ENEMY ? depth : BOARD_ROWS - 1 - depth,
      col
    };
  });
}

export function makeOrderCandidate(order, unitIds, {
  side = SIDES.ENEMY,
  mirrored = false,
  offset = getCenteredOffset(order),
  depth = Math.max(...getAllowedDepths(order))
} = {}) {
  const candidate = {
    order: getOrderDefinition(order).key,
    side,
    mirrored: Boolean(mirrored),
    offset,
    depth,
    unitIds: [...unitIds]
  };
  return { ...candidate, assignments: getOrderAssignments(candidate, side) };
}

export function createOrderCandidate(order, units, layout = {}) {
  const selected = fillOrder(order, units, layout.noise ?? (() => 0));
  return makeOrderCandidate(order, selected.map((unit) => unit.id), layout);
}

export function withOrderLayout(candidate, changes = {}) {
  return makeOrderCandidate(candidate.order, candidate.unitIds, {
    side: candidate.side,
    mirrored: candidate.mirrored,
    offset: candidate.offset,
    depth: candidate.depth,
    ...changes
  });
}

export function withOrderUnits(candidate, unitIds) {
  return makeOrderCandidate(candidate.order, unitIds, candidate);
}

export function assignmentsAllowTerrain(assignments, terrain) {
  return Array.isArray(assignments) && assignments.every((assignment) => (
    Number.isInteger(assignment.row) && Number.isInteger(assignment.col) &&
    terrainCellAt(terrain, assignment.row, assignment.col) !== '~'
  ));
}

export function isOrderCandidateOnTerrain(candidate, terrain) {
  return assignmentsAllowTerrain(candidate?.assignments, terrain);
}

export function shiftAssignmentsAwayFromRiver(assignments, terrain) {
  if (!Array.isArray(assignments) || assignments.length === 0) {
    return null;
  }
  if (assignmentsAllowTerrain(assignments, terrain)) {
    return assignments.map((assignment) => ({ ...assignment }));
  }
  const minimumCol = Math.min(...assignments.map((assignment) => assignment.col));
  const maximumCol = Math.max(...assignments.map((assignment) => assignment.col));
  const center = (minimumCol + maximumCol) / 2;
  const candidates = [];
  for (let shift = -minimumCol; shift <= BOARD_COLS - 1 - maximumCol; shift += 1) {
    const shifted = assignments.map((assignment) => ({ ...assignment, col: assignment.col + shift }));
    if (assignmentsAllowTerrain(shifted, terrain)) {
      candidates.push({ shift, shifted });
    }
  }
  candidates.sort((left, right) => (
    Math.abs(left.shift) - Math.abs(right.shift) ||
    Math.abs(center + left.shift - (BOARD_COLS - 1) / 2) - Math.abs(center + right.shift - (BOARD_COLS - 1) / 2) ||
    left.shift - right.shift
  ));
  return candidates[0]?.shifted ?? null;
}

export function nearestTerrainOrderCandidate(candidate, terrain) {
  if (isOrderCandidateOnTerrain(candidate, terrain)) {
    return candidate;
  }
  const definition = getOrderDefinition(candidate.order);
  const center = (BOARD_COLS - definition.width) / 2;
  const offsets = Array.from({ length: BOARD_COLS - definition.width + 1 }, (_, offset) => offset);
  offsets.sort((left, right) => (
    Math.abs(left - center) - Math.abs(right - center) ||
    Math.abs(left - candidate.offset) - Math.abs(right - candidate.offset) || left - right
  ));
  for (const offset of offsets) {
    const shifted = withOrderLayout(candidate, { offset });
    if (isOrderCandidateOnTerrain(shifted, terrain)) {
      return shifted;
    }
  }
  return null;
}

export function findOrderCandidate(assignments, side) {
  if (!Array.isArray(assignments) || assignments.length !== 8 ||
    new Set(assignments.map((assignment) => assignment.unitId)).size !== 8 ||
    new Set(assignments.map((assignment) => `${assignment.row}:${assignment.col}`)).size !== 8) {
    return null;
  }
  const byPosition = new Map(assignments.map((assignment) => [`${assignment.row}:${assignment.col}`, assignment.unitId]));
  for (const key of ORDER_KEYS) {
    const definition = ORDERS_OF_BATTLE[key];
    for (const depth of getAllowedDepths(definition)) {
      for (let offset = 0; offset <= BOARD_COLS - definition.width; offset += 1) {
        for (const mirrored of [false, true]) {
          const candidate = makeOrderCandidate(key, Array(8).fill(''), { side, depth, offset, mirrored });
          const unitIds = candidate.assignments.map((assignment) => byPosition.get(`${assignment.row}:${assignment.col}`));
          if (unitIds.every(Boolean)) {
            return makeOrderCandidate(key, unitIds, { side, depth, offset, mirrored });
          }
        }
      }
    }
  }
  return null;
}

export function areOrderAssignmentsConnected(assignments) {
  if (!Array.isArray(assignments) || assignments.length === 0) {
    return false;
  }
  const positions = new Set(assignments.map((assignment) => `${assignment.row}:${assignment.col}`));
  const visited = new Set([assignments[0] && `${assignments[0].row}:${assignments[0].col}`]);
  const queue = assignments.length > 0 ? [assignments[0]] : [];
  while (queue.length > 0) {
    const current = queue.shift();
    for (let rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
      for (let colOffset = -1; colOffset <= 1; colOffset += 1) {
        if (rowOffset === 0 && colOffset === 0) {
          continue;
        }
        const key = `${current.row + rowOffset}:${current.col + colOffset}`;
        if (positions.has(key) && !visited.has(key)) {
          visited.add(key);
          queue.push({ row: current.row + rowOffset, col: current.col + colOffset });
        }
      }
    }
  }
  return visited.size === positions.size;
}
