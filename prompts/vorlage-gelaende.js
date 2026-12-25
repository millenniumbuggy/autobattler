// Vorlage zu Auftrag 35 und 36. Quelle: Game Director. Die Zahlen sind auf das Aussehen abgestimmt.
// Teil 1 gehört nach src/terrain.js, Teil 2 nach src/terrain-art.js.

// ---------------------------------------------------------------- Teil 1: Karte erzeugen
// Zeichen: . frei, W Wald, H Hügel, ~ Fluss, f Furt. cells hat 16 Texte (Reihe 0 bis 15) mit je 10 Zeichen (Spalte 0 bis 9).
export const TERRAIN_KINDS = Object.freeze({
  plain: 'Ebene', hills: 'Hügelland', woods: 'Waldrand', river: 'Flusstal', bank: 'Flussufer', mixed: 'Wald und Hügel'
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
    // Felder mit mehr gleichen Nachbarn kommen öfter in den Topf. So wächst der Fleck rundlich.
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

// ---------------------------------------------------------------- Teil 2: Karte malen
// Das Spielfeld liegt quer: Bildschirmspalte = 15 - Reihe, Bildschirmzeile = Spalte.
export function toScreenCells(cells) {
  return Array.from({ length: COLS }, (_, col) => Array.from({ length: ROWS }, (__, x) => cells[ROWS - 1 - x][col]).join(''));
}

export const CELL = 64;
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const PAL = {
  grass: ['#3d5a39', '#446540', '#4c7046', '#567b4c'].map(hex),
  wood: ['#26422b', '#2c4b31', '#335538'].map(hex),
  hill: ['#4b5c35', '#5d7040', '#70834a', '#849656', '#9aab66', '#b0bf7b'].map(hex),
  water: ['#27557b', '#2f6490', '#3a74a0', '#5593b8'].map(hex),
  ford: ['#5f8f9c', '#73a3aa', '#8fbab9'].map(hex),
  sand: ['#8a7a4f', '#b39c67'].map(hex)
};
function hash(x, y, s) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function noise(x, y, size, s) { const u = x / size, v = y / size, i = Math.floor(u), j = Math.floor(v); let f = u - i, g = v - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return (a + (b - a) * f) * (1 - g) + (c + (d - c) * f) * g; }
// cells kommt aus toScreenCells. Ergebnis: Pixel für ein Bild von 1024 x 640, einmal je Partie malen und zwischenspeichern.
export function paintTerrain(cells, seed = 1) {
  const rows = cells.length, cols = cells[0].length, w = cols * CELL, h = rows * CELL, px = new Uint8ClampedArray(w * h * 4);
  const at = (r, c) => cells[Math.max(0, Math.min(rows - 1, r))][Math.max(0, Math.min(cols - 1, c))];
  const field = (x, y, set) => { const u = x / CELL - 0.5, v = y / CELL - 0.5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j; const o = (r, c) => (set.includes(at(r, c)) ? 1 : 0);
    return (o(j, i) * (1 - f) + o(j, i + 1) * f) * (1 - g) + (o(j + 1, i) * (1 - f) + o(j + 1, i + 1) * f) * g; };
  const wobble = (x, y, s) => (noise(x, y, 17, s) - 0.5) * 0.26 + (noise(x, y, 6, s + 1) - 0.5) * 0.1;
  const put = (x, y, c, a = 1) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const k = (y * w + x) * 4; px[k] = px[k] * (1 - a) + c[0] * a; px[k + 1] = px[k + 1] * (1 - a) + c[1] * a; px[k + 2] = px[k + 2] * (1 - a) + c[2] * a; px[k + 3] = 255; };
  const height = (x, y) => { const v = field(x, y, 'H'); return v <= 0 ? 0 : v + wobble(x, y, seed + 40) * Math.min(1, v * 2); };
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const g = 0.55 * noise(x, y, 90, seed) + 0.3 * noise(x, y, 26, seed + 1) + 0.15 * noise(x, y, 5, seed + 2);
    let c = PAL.grass[g < 0.4 ? 0 : g < 0.53 ? 1 : g < 0.66 ? 2 : 3];
    const hv = height(x, y);
    if (hv > 0.5) { // Hügel: Licht von links oben, dazu zwei Höhenstufen
      const slope = (height(x - 5, y - 5) - height(x + 5, y + 5)) * -1; const top = hv > 0.86 ? 1 : 0; let k = 2 + top + (slope > 0.06 ? 1 : 0) + (slope > 0.16 ? 1 : 0) - (slope < -0.05 ? 1 : 0) - (slope < -0.14 ? 1 : 0) - (slope < -0.24 ? 1 : 0);
      k = Math.max(0, Math.min(5, k)); c = PAL.hill[k]; if (hv < 0.56 && slope < 0) c = PAL.hill[0]; if (hv > 0.84 && hv < 0.88 && slope > 0) c = PAL.hill[5];
    } else if (height(x - 3, y - 6) > 0.5) c = PAL.grass[0].map((v) => v * 0.78);
    const fw = field(x, y, 'W') + wobble(x, y, seed + 60);
    if (fw > 0.42 && hv <= 0.5) c = PAL.wood[fw < 0.5 ? 2 : noise(x, y, 9, seed + 7) > 0.55 ? 1 : 0];
    const r0 = field(x, y, '~f'); if (r0 > 0) { const r = r0 + wobble(x, y, seed + 80) * 0.75; const ford = field(x, y, 'f') + (noise(x, y, 8, seed + 90) - 0.5) * 0.5;
      if (r > 0.36) c = PAL.sand[0]; if (r > 0.42) c = PAL.sand[1];
      if (r > 0.48) { const shimmer = noise(x, y * 3, 22, seed + 11); if (ford > 0.45) c = PAL.ford[r < 0.58 ? 2 : shimmer > 0.6 ? 2 : shimmer > 0.4 ? 1 : 0]; else c = PAL.water[r < 0.56 ? 3 : r < 0.68 ? 2 : shimmer > 0.66 ? 2 : shimmer > 0.38 ? 1 : 0]; if (ford <= 0.45 && shimmer > 0.8 && y % 5 === 0) c = PAL.water[3]; } }
    put(x, y, c);
  }
  const free = (x, y) => field(x, y, 'W~fH') < 0.3;
  for (let j = 0; j < h / 16; j += 1) for (let i = 0; i < w / 16; i += 1) { // Grasbüschel, Blumen, Steine
    const x = Math.floor(i * 16 + 2 + hash(i, j, seed + 20) * 12), y = Math.floor(j * 16 + 4 + hash(i, j, seed + 21) * 10), k = hash(i, j, seed + 22); if (!free(x, y)) continue;
    if (k < 0.34) { for (const [dx, n] of [[-1, 2], [0, 4], [1, 3]]) for (let q = 0; q < n; q += 1) put(x + dx, y - q, PAL.grass[3], 0.9); put(x, y + 1, PAL.grass[0]); }
    else if (k < 0.37) { put(x, y, hex('#e9dfa6')); put(x + 1, y, hex('#d8b65a')); put(x, y + 1, PAL.grass[0]); }
    else if (k < 0.39) { for (let q = 0; q < 5; q += 1) { put(x + q, y, hex('#a4a799')); put(x + q, y + 1, hex('#80847a')); put(x + q, y + 2, hex('#2d4230')); } }
  }
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) if (cells[r][c] === 'f') for (let q = 0; q < 9; q += 1) { // Trittsteine
    const x = Math.floor(c * CELL + 6 + hash(c * 9 + q, r, seed + 31) * 52), y = Math.floor(r * CELL + 6 + hash(c * 9 + q, r, seed + 32) * 52); if (field(x, y, '~f') < 0.62) continue;
    for (let b = -3; b <= 3; b += 1) for (let a = -5; a <= 5; a += 1) if ((a / 5) ** 2 + (b / 3) ** 2 <= 1) put(x + a, y + b, hex(b < -1 ? '#e2d6ad' : b < 2 ? '#c0b184' : '#85795a')); }
  const trees = []; const step = 19; for (let j = -1; j < h / (step * 0.86) + 1; j += 1) for (let i = -1; i < w / step + 1; i += 1) { const x = i * step + (j % 2 ? 9 : 0) + hash(i + 5, j + 5, seed + 50) * 9, y = j * step * 0.86 + hash(i + 5, j + 5, seed + 51) * 7; if (field(x, y + 4, 'W') > 0.52 && field(x, y, '~f') < 0.2) trees.push([Math.round(x), Math.round(y), 9.5 + hash(i + 5, j + 5, seed + 52) * 3.5, i * 31 + j]); }
  trees.sort((a, b) => a[1] - b[1]);
  const olive = ['#1f3420', '#35502b', '#486934', '#5f8040', '#7b9a50'].map(hex);
  const leaf = ['#1a3320', '#28492d', '#356037', '#467842', '#5f9350'].map(hex);
  for (const [x, y, R, k] of trees) { for (let b = 0; b < 5; b += 1) for (let a = -R; a <= R; a += 1) put(Math.round(x + a + 2), Math.round(y + R - 1 + b), [18, 34, 22], 0.45 * (1 - Math.abs(a) / R));
    for (let b = 0; b < 5; b += 1) { put(x - 1, Math.round(y + R - 2 + b), hex('#6a4a2e')); put(x, Math.round(y + R - 2 + b), hex('#6a4a2e')); put(x + 1, Math.round(y + R - 2 + b), hex('#46301f')); }
    for (let b = -14; b <= 14; b += 1) for (let a = -14; a <= 14; a += 1) { const t = Math.atan2(b, a), d = Math.hypot(a, b * 1.06) + 1.1 * Math.sin(t * 5 + k) + 0.6 * Math.sin(t * 9 + k * 2); if (d > R) continue;
      const l = (-a * 0.5 - b * 0.85) / R + (noise(x + a, y + b, 3.2, k) - 0.5) * 0.55; const tone = hash(k, 3, seed) < 0.3 ? olive : leaf; put(x + a, y + b, tone[d > R - 1.3 ? 0 : l > 0.55 ? 4 : l > 0.14 ? 3 : l > -0.35 ? 2 : 1]); } }
  return { width: w, height: h, data: px };
}
