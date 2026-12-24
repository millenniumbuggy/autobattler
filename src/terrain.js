export const TERRAIN_KINDS = Object.freeze({
  plain: 'Ebene',
  hills: 'Hügelland',
  woods: 'Waldrand',
  river: 'Flusstal',
  bank: 'Flussufer',
  mixed: 'Wald und Hügel'
});

const KIND_POOL = ['plain', 'hills', 'hills', 'woods', 'woods', 'river', 'river', 'bank', 'mixed', 'mixed'];
const ROWS = 16;
const COLS = 10;
const NEIGHBOURS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

function growBlob(grid, random, sign, size, minRow, maxRow, minCol, maxCol) {
  const isFree = (row, col) => row >= minRow && row <= maxRow && col >= minCol && col <= maxCol && grid[row][col] === '.';
  const between = (low, high) => low + Math.floor(random() * (high - low + 1));
  let row = 0;
  let col = 0;
  let tries = 0;
  do {
    row = between(minRow, maxRow);
    col = between(minCol, maxCol);
    tries += 1;
  } while (!isFree(row, col) && tries < 60);
  if (!isFree(row, col)) return;
  grid[row][col] = sign;
  for (let count = 1; count < size; count += 1) {
    const pool = [];
    for (let r = minRow; r <= maxRow; r += 1) for (let c = minCol; c <= maxCol; c += 1) {
      if (!isFree(r, c)) continue;
      const same = NEIGHBOURS.filter(([dr, dc]) => grid[r + dr]?.[c + dc] === sign).length;
      for (let i = 0; i < same * same; i += 1) pool.push([r, c]);
    }
    if (pool.length === 0) return;
    const [r, c] = pool[Math.floor(random() * pool.length)];
    grid[r][c] = sign;
  }
}

export function generateTerrain(random, forcedKind = null) {
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill('.'));
  const between = (low, high) => low + Math.floor(random() * (high - low + 1));
  const kind = forcedKind ?? KIND_POOL[between(0, KIND_POOL.length - 1)];
  if (kind === 'river') {
    let row = between(7, 8);
    for (let col = 0; col < COLS; col += 1) {
      grid[row][col] = '~';
      if (col < COLS - 1 && random() < 0.45) {
        const next = Math.max(6, Math.min(9, row + (random() < 0.5 ? -1 : 1)));
        if (next !== row) {
          grid[next][col] = '~';
          row = next;
        }
      }
    }
    for (const first of [between(1, 3), between(6, 8)]) for (const col of [first, first + 1]) {
      for (let r = 0; r < ROWS; r += 1) if (grid[r][col] === '~') grid[r][col] = 'f';
    }
    if (random() < 0.6) growBlob(grid, random, random() < 0.5 ? 'W' : 'H', between(3, 5), 3, 12, 0, 9);
  }
  if (kind === 'bank') {
    const left = random() < 0.5;
    let width = random() < 0.5 ? 1 : 2;
    for (let row = 0; row < ROWS; row += 1) {
      for (let k = 0; k < width; k += 1) grid[row][left ? k : COLS - 1 - k] = '~';
      if (random() < 0.25) width = 3 - width;
    }
    if (random() < 0.7) growBlob(grid, random, 'H', between(3, 6), 5, 10, 2, 7);
  }
  if (kind === 'hills') {
    growBlob(grid, random, 'H', between(5, 8), 5, 10, 1, 8);
    if (random() < 0.6) growBlob(grid, random, 'H', between(3, 4), 4, 11, 0, 9);
  }
  if (kind === 'woods') {
    const left = random() < 0.5;
    growBlob(grid, random, 'W', between(7, 11), 3, 12, left ? 0 : 6, left ? 3 : 9);
    if (random() < 0.5) growBlob(grid, random, 'W', between(3, 4), 5, 10, left ? 6 : 0, left ? 9 : 3);
  }
  if (kind === 'mixed') {
    growBlob(grid, random, 'H', between(4, 6), 5, 10, 1, 8);
    growBlob(grid, random, 'W', between(4, 7), 3, 12, 0, 9);
  }
  return { kind, cells: grid.map((line) => line.join('')) };
}

export const TERRAIN_RULES = Object.freeze({
  '.': Object.freeze({ name: 'Ebene', hint: 'frei passierbar', description: 'Keine Wirkung.' }),
  W: Object.freeze({
    name: 'Wald',
    hint: 'Schutz gegen Fernangriffe; Kavallerie wird gebremst',
    description: 'Fernangriffe ab Abstand 2 machen 1 weniger Schaden; Leichte machen +1. Reiterbonus, Ansturm und Reiterkeil entfallen, wenn Angreifer oder Ziel im Wald steht. Schwere zählen nicht zur Schlachtreihe. Kavallerie hat im Wald zu Rundenbeginn 1 Bewegung, auch mit Eilmarsch; das Betreten beendet ihre Bewegung.'
  }),
  H: Object.freeze({
    name: 'Hügel',
    hint: '+1 Schaden nach unten; Fernkämpfer +1 Reichweite',
    description: 'Angriffe auf Ziele außerhalb des Hügels machen +1 Schaden. Fernkämpfer (Type archer) haben hier +1 Reichweite.'
  }),
  '~': Object.freeze({
    name: 'Fluss',
    hint: 'Betreten stoppt die Bewegung bis nach der nächsten Runde',
    description: 'Das Betreten beendet die Bewegung; in der nächsten Runde kann die Einheit nicht ziehen. Angriffe aus dem Fluss machen 1 weniger, Angriffe auf Einheiten im Fluss 1 mehr Schaden. Aufstellung und Bonusverschiebungen sind hier verboten.'
  }),
  f: Object.freeze({ name: 'Furt', hint: 'frei passierbar', description: 'Keine Wirkung. Die Furt ist der schnelle Weg über den Fluss.' })
});

export function terrainCellAt(terrain, row, col) {
  if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || row >= ROWS || col < 0 || col >= COLS) {
    return '.';
  }
  const grid = terrain?.terrain ?? terrain;
  const cell = grid?.cells?.[row]?.[col] ?? '.';
  return Object.hasOwn(TERRAIN_RULES, cell) ? cell : '.';
}

export function terrainAt(state, row, col) {
  return terrainCellAt(state?.terrain, row, col);
}

export function terrainRuleAt(state, row, col) {
  return TERRAIN_RULES[terrainAt(state, row, col)];
}
