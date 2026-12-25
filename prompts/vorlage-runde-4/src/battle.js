// Kampf in Echtzeit: Trupps aus einzelnen Soldaten, fester Takt, ohne DOM und ohne Math.random.
// Längen in Feldern (das Schlachtfeld ist 16 x 16), Zeiten in Sekunden. Rom steht unten und marschiert nach oben.
export const FIELD = 16;
export const TICK = 0.05;
export const TIME_LIMIT = 75;
export const FATIGUE_START = 38;
const NAV = 32; // zwei Wegpunkte je Feld
const CELL = 0.5;
const FAR = 1e9;
export const ORDERS = Object.freeze({
  storm: { name: 'Sturm', time: 6, speed: 1.35, damage: 1.35, taken: 1 },
  shields: { name: 'Schilde hoch', time: 6, speed: 0.6, damage: 0.9, taken: 0.5 },
  rally: { name: 'Sammeln', time: 0.05, speed: 1, damage: 1, taken: 1 }
});
export const LEVEL_FACTOR = [0, 1, 1.5, 2, 2.5];
export const HEALTH = 2.3; // streckt alle Gefechte

export function createRandom(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Baut aus Geländezeilen die Tempotabellen. W Wald, H Hügel, ~ Wasser, = Brücke, f Furt, # Wall.
export function buildNavigation(rows) {
  const foot = new Float32Array(NAV * NAV);
  const horse = new Float32Array(NAV * NAV);
  const kind = new Uint8Array(NAV * NAV);
  const codes = '.WH~=f#';
  for (let y = 0; y < NAV; y += 1) {
    for (let x = 0; x < NAV; x += 1) {
      const symbol = rows[y >> 1][x >> 1];
      const i = y * NAV + x;
      kind[i] = codes.indexOf(symbol);
      foot[i] = { '.': 1, W: 0.65, H: 0.85, '~': 0, '=': 1, f: 0.6, '#': 0 }[symbol];
      horse[i] = { '.': 1, W: 0, H: 0.8, '~': 0, '=': 0.9, f: 0.55, '#': 0 }[symbol];
    }
  }
  return { foot, horse, kind };
}

// armies: [römische Trupps, gegnerische Trupps]; ein Trupp: { id, stats, level, col, row }
// stats kommt aus unitStats() und enthält schon alle Ausbildungen und Karten.
// dt: 0.05 für die gezeigte Schlacht, 0.1 für die Probekämpfe des Computers.
export function createBattle({ armies, terrain, standards = [], seed = 1, dt = TICK }) {
  const nav = terrain.foot ? terrain : buildNavigation(terrain);
  const troops = [];
  let count = 0;
  for (const side of [0, 1]) {
    for (const source of armies[side]) count += source.stats.soldiers;
  }
  count += standards.length;
  const B = {
    nav, troops, count, dt, time: 0, tick: 0, over: false, winner: null, reason: null,
    random: createRandom(seed), events: [], shots: [], orders: [{}, {}], shaken: [0, 0], usedOrders: [[], []],
    x: new Float32Array(count), y: new Float32Array(count), hp: new Float32Array(count), maxHp: new Float32Array(count),
    side: new Uint8Array(count), troop: new Int16Array(count), slotX: new Float32Array(count), slotY: new Float32Array(count),
    target: new Int32Array(count).fill(-1), cool: new Float32Array(count), run: new Float32Array(count),
    faceX: new Float32Array(count), faceY: new Float32Array(count), alive: new Uint8Array(count), moving: new Uint8Array(count),
    strike: new Float32Array(count), hurt: new Float32Array(count), ammo: new Uint8Array(count), evade: new Float32Array(count),
    pushX: new Float32Array(count), pushY: new Float32Array(count),
    head: new Int32Array(NAV * NAV), next: new Int32Array(count), flow: null, flowTime: -99
  };
  let i = 0;
  const add = (side, source, isStandard) => {
    const stats = source.stats;
    const factor = LEVEL_FACTOR[source.level ?? 1];
    const troop = {
      index: troops.length, id: source.id, side, stats, level: source.level ?? 1, first: i, size: stats.soldiers, alive: stats.soldiers,
      x: source.col + (stats.width ?? 2) / 2, y: source.row + 0.5, state: 'march', engaged: 0, kills: 0, xp: 0, dealt: 0, taken: 0,
      damage: stats.damage * factor, standard: Boolean(isStandard), dismounted: false, frenzy: false, rampage: false, rallied: false
    };
    troops.push(troop);
    const columns = stats.columns;
    const lines = Math.ceil(stats.soldiers / columns);
    for (let k = 0; k < stats.soldiers; k += 1, i += 1) {
      const line = Math.floor(k / columns);
      const inLine = line === lines - 1 ? stats.soldiers - line * columns : columns;
      const across = ((k % columns) - (inLine - 1) / 2) * stats.gapX;
      const deep = (line - (lines - 1) / 2) * stats.gapY * (side === 0 ? 1 : -1);
      B.slotX[i] = across; B.slotY[i] = deep;
      B.x[i] = troop.x + across; B.y[i] = troop.y + deep;
      B.hp[i] = B.maxHp[i] = stats.hp * factor * HEALTH;
      B.side[i] = side; B.troop[i] = troop.index; B.alive[i] = 1;
      B.faceX[i] = 0; B.faceY[i] = side === 0 ? -1 : 1;
      B.cool[i] = B.random() * stats.interval * 0.6;
      B.ammo[i] = stats.volley ? 1 : 0;
    }
  };
  for (const side of [0, 1]) for (const source of armies[side]) add(side, source, false);
  for (const standard of standards) add(standard.side, standard, true);
  B.startValue = [0, 1].map((side) => troops.filter((t) => t.side === side && !t.standard).reduce((sum, t) => sum + troopValue(t), 0));
  return B;
}

export function troopValue(troop) {
  return troop.stats.cost * (1 + (troop.level - 1) * 0.5);
}

function rebuildIndex(B) {
  B.head.fill(-1);
  for (let i = 0; i < B.count; i += 1) {
    if (!B.alive[i]) continue;
    const cell = cellOf(B.x[i], B.y[i]);
    B.next[i] = B.head[cell];
    B.head[cell] = i;
  }
}

function cellOf(x, y) {
  const cx = x <= 0 ? 0 : x >= FIELD ? NAV - 1 : (x * 2) | 0;
  const cy = y <= 0 ? 0 : y >= FIELD ? NAV - 1 : (y * 2) | 0;
  return cy * NAV + cx;
}

// Entfernungskarte: Wie weit ist es von jedem Wegpunkt bis zum nächsten Gegner, außen herum um Wasser?
const heapCell = new Int32Array(NAV * NAV * 8);
const heapCost = new Float32Array(NAV * NAV * 8);
function distanceField(speed, sources, out) {
  out.fill(FAR);
  let size = 0;
  const push = (cell, cost) => {
    let k = size; size += 1;
    while (k > 0) {
      const parent = (k - 1) >> 1;
      if (heapCost[parent] <= cost) break;
      heapCell[k] = heapCell[parent]; heapCost[k] = heapCost[parent]; k = parent;
    }
    heapCell[k] = cell; heapCost[k] = cost;
  };
  for (const cell of sources) if (out[cell] !== 0) { out[cell] = 0; push(cell, 0); }
  while (size > 0) {
    const cell = heapCell[0]; const cost = heapCost[0];
    size -= 1;
    const lastCell = heapCell[size]; const lastCost = heapCost[size];
    let k = 0;
    for (;;) {
      let child = k * 2 + 1;
      if (child >= size) break;
      if (child + 1 < size && heapCost[child + 1] < heapCost[child]) child += 1;
      if (heapCost[child] >= lastCost) break;
      heapCell[k] = heapCell[child]; heapCost[k] = heapCost[child]; k = child;
    }
    heapCell[k] = lastCell; heapCost[k] = lastCost;
    if (cost > out[cell]) continue;
    const cx = cell % NAV; const cy = (cell / NAV) | 0;
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (!dx && !dy) continue;
        const nx = cx + dx; const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= NAV || ny >= NAV) continue;
        const to = ny * NAV + nx;
        if (speed[to] <= 0) continue;
        if (dx && dy && (speed[cy * NAV + nx] <= 0 || speed[ny * NAV + cx] <= 0)) continue;
        const total = cost + (dx && dy ? 1.414 : 1) / speed[to];
        if (total < out[to] - 1e-4) { out[to] = total; push(to, total); }
      }
    }
  }
}

function refreshFlow(B) {
  if (!B.flow) B.flow = [0, 1, 2, 3].map(() => new Float32Array(NAV * NAV));
  for (const side of [0, 1]) {
    const cells = [];
    for (let i = 0; i < B.count; i += 1) {
      if (B.alive[i] && B.side[i] !== side && B.troops[B.troop[i]].state !== 'flight') cells.push(cellOf(B.x[i], B.y[i]));
    }
    distanceField(B.nav.foot, cells, B.flow[side * 2]);
    if (B.troops.some((t) => t.side === side && t.alive && t.stats.mounted)) distanceField(B.nav.horse, cells, B.flow[side * 2 + 1]);
  }
}

const flowOut = [0, 0];
function flowDirection(B, field, x, y) {
  const cell = cellOf(x, y);
  const cx = cell % NAV; const cy = (cell / NAV) | 0;
  let vx = 0; let vy = 0;
  const here = field[cell];
  let best = here; let bx = 0; let by = 0;
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      if (!dx && !dy) continue;
      const nx = cx + dx; const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= NAV || ny >= NAV) continue;
      const value = field[ny * NAV + nx];
      if (value >= FAR) continue;
      if (dx && dy && (field[cy * NAV + nx] >= FAR || field[ny * NAV + cx] >= FAR)) continue;
      const gain = (here >= FAR ? 1 : here - value) / (dx && dy ? 1.414 : 1);
      if (gain > 0) { const w = gain * gain * gain; vx += dx * w; vy += dy * w; }
      if (value < best) { best = value; bx = dx; by = dy; }
    }
  }
  if (here >= FAR) { vx = bx; vy = by; }
  const length = Math.hypot(vx, vy);
  flowOut[0] = length ? vx / length : 0;
  flowOut[1] = length ? vy / length : 0;
}

function lineClear(speed, x0, y0, x1, y1) {
  const steps = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 4);
  for (let s = 1; s < steps; s += 1) {
    if (speed[cellOf(x0 + ((x1 - x0) * s) / steps, y0 + ((y1 - y0) * s) / steps)] <= 0) return false;
  }
  return true;
}

function nearestEnemy(B, i, radius) {
  const x = B.x[i]; const y = B.y[i]; const side = B.side[i];
  const reach = Math.ceil(radius / CELL);
  const cx = Math.min(NAV - 1, Math.max(0, (x * 2) | 0)); const cy = Math.min(NAV - 1, Math.max(0, (y * 2) | 0));
  let best = -1; let bestScore = radius * radius;
  for (let ring = 0; ring <= reach; ring += 1) {
    const inner = (ring - 1) * CELL;
    if (best >= 0 && inner > 0 && inner * inner > bestScore) break;
    for (let gy = cy - ring; gy <= cy + ring; gy += 1) {
      if (gy < 0 || gy >= NAV) continue;
      const step = gy === cy - ring || gy === cy + ring ? 1 : ring * 2 || 1;
      for (let gx = cx - ring; gx <= cx + ring; gx += step) {
        if (gx < 0 || gx >= NAV) continue;
        for (let j = B.head[gy * NAV + gx]; j >= 0; j = B.next[j]) {
          if (B.side[j] === side) continue;
          const dx = B.x[j] - x; const dy = B.y[j] - y;
          let score = dx * dx + dy * dy;
          if (B.troops[B.troop[j]].state === 'flight') score *= 4;
          if (score < bestScore) { bestScore = score; best = j; }
        }
      }
    }
  }
  return best;
}

export function giveOrder(B, side, key) {
  if (B.over || B.usedOrders[side].includes(key) || !ORDERS[key]) return false;
  B.usedOrders[side].push(key);
  B.orders[side] = { key, until: B.time + ORDERS[key].time * (1 + (B.orderBonus?.[side] ?? 0)) };
  if (key === 'rally') {
    for (const troop of B.troops) {
      if (troop.side !== side || troop.standard) continue;
      if (troop.state === 'flight') { troop.state = 'march'; troop.rallied = true; }
      for (let i = troop.first; i < troop.first + troop.size; i += 1) {
        if (B.alive[i]) B.hp[i] = Math.min(B.maxHp[i], B.hp[i] + B.maxHp[i] * 0.35);
      }
    }
  }
  B.events.push({ type: 'order', side, key, time: B.time });
  return true;
}

function orderEffect(B, side, field) {
  const order = B.orders[side];
  return order.key && B.time < order.until ? ORDERS[order.key][field] : 1;
}

function damageFactor(B, attacker, target, from, to, ranged) {
  const a = from.stats; const t = to.stats; let factor = 1;
  if (a.mounted && !from.dismounted && !t.mounted && !t.spear && !to.standard) factor *= 1.6;
  if (a.spear && t.mounted) factor *= a.spear; // auch gegen abgesessene Reiter
  if (a.type === 'light' && (t.type === 'archer' || t.big)) factor *= 1.5;
  if (a.versus && a.versus[t.type]) factor *= a.versus[t.type];
  const dot = B.faceX[target] * (B.x[attacker] - B.x[target]) + B.faceY[target] * (B.y[attacker] - B.y[target]);
  const distance = Math.hypot(B.x[attacker] - B.x[target], B.y[attacker] - B.y[target]) || 1;
  const front = dot / distance;
  if (ranged) {
    if (t.shield && front > 0.2 && !a.lead) factor *= t.shield;
    if (t.scatter) factor *= t.scatter;
    if (B.nav.kind[cellOf(B.x[target], B.y[target])] === 1) factor *= 0.5;
  } else if (front < -0.3 && !to.standard) factor *= 1.5;
  if (B.nav.kind[cellOf(B.x[attacker], B.y[attacker])] === 2 && B.nav.kind[cellOf(B.x[target], B.y[target])] !== 2) factor *= 1.25;
  if (B.nav.kind[cellOf(B.x[target], B.y[target])] === 5) factor *= 1.25;
  if (from.frenzy) factor *= 1.6;
  if (from.escorted) factor *= 1.3;
  if (to.dismounted) factor *= 0.8;
  factor *= orderEffect(B, from.side, 'damage') * orderEffect(B, to.side, 'taken');
  if (B.time < B.shaken[from.side]) factor *= 0.75;
  if (B.time > FATIGUE_START) factor *= 1 + (B.time - FATIGUE_START) * 0.06;
  return factor;
}

function hit(B, attacker, target, base, ranged) {
  if (!B.alive[target]) return;
  const from = B.troops[B.troop[attacker]]; const to = B.troops[B.troop[target]];
  const amount = Math.min(B.hp[target], base * damageFactor(B, attacker, target, from, to, ranged));
  B.hp[target] -= amount; B.hurt[target] = B.time;
  from.dealt += amount; to.taken += amount;
  if (B.hp[target] <= 0.001) kill(B, target, from);
}

function kill(B, i, by) {
  const troop = B.troops[B.troop[i]];
  B.alive[i] = 0; troop.alive -= 1;
  if (by && by.side !== troop.side && !troop.standard) { by.kills += 1; by.xp += troopValue(troop) / troop.size; }
  B.events.push({ type: 'death', index: i, x: B.x[i], y: B.y[i], troop: troop.index, time: B.time });
  if (troop.standard) {
    B.shaken[troop.side] = B.time + 9; troop.state = 'dead';
    B.events.push({ type: 'standard', side: troop.side, time: B.time });
    return;
  }
  if (troop.stats.frenzyTrait && troop.alive <= troop.size / 2) troop.frenzy = true;
  if (troop.alive === 0) troop.state = 'dead';
  else if (troop.state !== 'flight' && !troop.rallied && !troop.stats.steadfast && troop.alive <= troop.size * 0.25) {
    troop.state = 'flight';
    B.events.push({ type: 'flight', troop: troop.index, time: B.time });
  }
}

function shoot(B, i, target, power, speed, kind) {
  const distance = Math.hypot(B.x[target] - B.x[i], B.y[target] - B.y[i]);
  const spread = kind === 'arrow' ? 0.12 : 0.06;
  B.shots.push({ from: i, target, x0: B.x[i], y0: B.y[i], x1: B.x[target] + (B.random() - 0.5) * spread, y1: B.y[target] + (B.random() - 0.5) * spread, start: B.time, end: B.time + distance / speed, power, kind });
}

function attack(B, i, target, troop) {
  const stats = troop.stats;
  B.strike[i] = B.time;
  B.cool[i] = stats.interval * (0.92 + B.random() * 0.16) * (troop.supplied ? 0.75 : 1);
  let power = troop.damage;
  const dx = B.x[target] - B.x[i]; const dy = B.y[target] - B.y[i]; const distance = Math.hypot(dx, dy) || 1;
  if (stats.shots) { shoot(B, i, target, power, stats.shots === 'arrow' ? 11 : 9, stats.shots); return; }
  if (stats.charge && B.run[i] > 0.9 && !troop.dismounted) {
    const enemy = B.troops[B.troop[target]];
    if (!enemy.stats.spear) {
      power *= stats.charge;
      const table = enemy.stats.mounted && !enemy.dismounted ? B.nav.horse : B.nav.foot;
      const px = Math.fround(B.x[target] + (dx / distance) * 0.12); const py = Math.fround(B.y[target] + (dy / distance) * 0.12);
      if (!enemy.standard && px > 0 && px < FIELD && py > 0 && py < FIELD && table[cellOf(px, py)] > 0) { B.x[target] = px; B.y[target] = py; }
      B.events.push({ type: 'charge', x: B.x[target], y: B.y[target], time: B.time });
    }
  }
  B.run[i] = 0;
  hit(B, i, target, power, false);
  if (stats.splash) {
    for (const other of around(B, B.x[target], B.y[target], stats.splash)) {
      if (other !== target && B.side[other] !== B.side[i]) hit(B, i, other, power * 0.6, false);
      else if (troop.rampage && other !== i && B.troop[other] !== B.troop[i] && B.side[other] === B.side[i]) hit(B, i, other, power * 0.6, false);
    }
  }
  if (stats.dismount && !troop.dismounted) troop.dismounted = true;
}

function around(B, x, y, radius) {
  const found = [];
  const x0 = Math.max(0, ((x - radius) * 2) | 0); const x1 = Math.min(NAV - 1, ((x + radius) * 2) | 0);
  const y0 = Math.max(0, ((y - radius) * 2) | 0); const y1 = Math.min(NAV - 1, ((y + radius) * 2) | 0);
  for (let gy = y0; gy <= y1; gy += 1) for (let gx = x0; gx <= x1; gx += 1) {
    for (let j = B.head[gy * NAV + gx]; j >= 0; j = B.next[j]) {
      if (B.alive[j] && (B.x[j] - x) ** 2 + (B.y[j] - y) ** 2 <= radius * radius) found.push(j);
    }
  }
  return found;
}

function moveSoldier(B, i, troop, vx, vy, speed) {
  const table = troop.stats.mounted && !troop.dismounted ? B.nav.horse : B.nav.foot;
  const here = table[cellOf(B.x[i], B.y[i])] || 0.6;
  const step = speed * here * B.dt;
  const nx = Math.fround(B.x[i] + vx * step); const ny = Math.fround(B.y[i] + vy * step); // so gerundet, wie gespeichert wird
  if (table[cellOf(nx, ny)] > 0) { B.x[i] = nx; B.y[i] = ny; }
  else if (table[cellOf(nx, B.y[i])] > 0) B.x[i] = nx;
  else if (table[cellOf(B.x[i], ny)] > 0) B.y[i] = ny;
  B.moving[i] = 1;
  if (vx || vy) { B.faceX[i] = B.faceX[i] * 0.7 + vx * 0.3; B.faceY[i] = B.faceY[i] * 0.7 + vy * 0.3; }
  B.run[i] += B.dt;
}

function stepTroops(B) {
  for (const troop of B.troops) {
    if (troop.state === 'dead' || troop.standard) continue;
    let sx = 0; let sy = 0; let n = 0; let fighting = 0; let lag = 0;
    for (let i = troop.first; i < troop.first + troop.size; i += 1) {
      if (!B.alive[i]) continue;
      sx += B.x[i]; sy += B.y[i]; n += 1;
      if (B.target[i] >= 0) fighting += 1;
      lag += Math.hypot(troop.x + B.slotX[i] - B.x[i], troop.y + B.slotY[i] - B.y[i]);
    }
    if (!n) { troop.state = 'dead'; continue; }
    troop.engaged = fighting / n;
    if (troop.state === 'flight') continue;
    const mounted = troop.stats.mounted && !troop.dismounted;
    if (troop.engaged > 0.3) {
      troop.x += (sx / n - troop.x) * 0.2; troop.y += (sy / n - troop.y) * 0.2;
      troop.state = 'fight';
    } else {
      troop.state = 'march';
      const field = B.flow[troop.side * 2 + (mounted ? 1 : 0)];
      flowDirection(B, field, troop.x, troop.y);
      troop.dirX = flowOut[0]; troop.dirY = flowOut[1];
      const pace = lag / n > 0.9 ? 0.25 : lag / n > 0.55 ? 0.7 : 1;
      const table = mounted ? B.nav.horse : B.nav.foot;
      const step = troop.stats.speed * troopPace(B, troop) * (table[cellOf(troop.x, troop.y)] || 0.6) * pace * B.dt;
      troop.x += troop.dirX * step; troop.y += troop.dirY * step;
    }
    if (troop.stats.escort || troop.stats.needsSupply) {
      if (B.tick % 8 === 0) {
        troop.escorted = Boolean(troop.stats.escort) && B.troops.some((o) => o.side === troop.side && o !== troop && o.alive && o.stats.mounted && Math.hypot(o.x - troop.x, o.y - troop.y) < 3);
        troop.supplied = Boolean(troop.stats.needsSupply) && B.troops.some((o) => o.side === troop.side && o.alive && o.stats.supply && Math.hypot(o.x - troop.x, o.y - troop.y) < 4);
      }
    }
    if (troop.stats.rampageTrait && !troop.rampage) {
      let hp = 0; let max = 0;
      for (let i = troop.first; i < troop.first + troop.size; i += 1) { hp += Math.max(0, B.hp[i]); max += B.maxHp[i]; }
      if (hp < max * 0.4) { troop.rampage = true; B.events.push({ type: 'rampage', troop: troop.index, time: B.time }); }
    }
  }
}

function troopPace(B, troop) {
  let pace = orderEffect(B, troop.side, 'speed');
  if (B.time < B.shaken[troop.side]) pace *= 0.8;
  if (troop.escorted) pace *= 1.2;
  if (troop.dismounted) pace *= 0.5;
  return pace;
}

function stepSoldier(B, i) {
  const troop = B.troops[B.troop[i]]; const stats = troop.stats;
  B.moving[i] = 0;
  if (troop.standard) return;
  B.cool[i] -= B.dt;
  const mounted = stats.mounted && !troop.dismounted;
  const speed = stats.speed * troopPace(B, troop) * (stats.mounted && troop.dismounted ? 1 : 1);
  if (troop.state === 'flight') {
    B.target[i] = -1;
    moveSoldier(B, i, troop, 0, troop.side === 0 ? 1 : -1, stats.speed * 1.35);
    if (B.y[i] < 0.15 || B.y[i] > FIELD - 0.15) { B.alive[i] = 0; troop.alive -= 1; if (!troop.alive) troop.state = 'dead'; }
    return;
  }
  const table = mounted ? B.nav.horse : B.nav.foot;
  let range = stats.range;
  if (stats.shots && B.nav.kind[cellOf(B.x[i], B.y[i])] === 2) range += 1;
  const sight = Math.max(range, stats.shots ? range : 2.1);
  let target = B.target[i];
  if (target >= 0 && (!B.alive[target] || B.troops[B.troop[target]].state === 'flight')) target = -1;
  const beat = B.dt > 0.07 ? 1 : 2;
  if ((B.tick + i) % ((target < 0 ? 2 : 5) * beat) === 0) {
    target = nearestEnemy(B, i, sight);
    if (target >= 0 && !stats.shots && !lineClear(table, B.x[i], B.y[i], B.x[target], B.y[target])) target = -1;
  }
  B.target[i] = target;
  if (target >= 0) {
    const dx = B.x[target] - B.x[i]; const dy = B.y[target] - B.y[i]; const distance = Math.hypot(dx, dy) || 0.001;
    const enemy = B.troops[B.troop[target]];
    if (stats.evade && distance < 1.5 && !enemy.stats.shots && B.evade[i] < stats.evade && !enemy.standard) {
      const away = troop.side === 0 ? 1 : -1;
      B.evade[i] += B.dt;
      moveSoldier(B, i, troop, (-dx / distance) * 0.7, (-dy / distance) * 0.5 + away * 0.5, speed * 1.1);
      B.faceX[i] = dx / distance; B.faceY[i] = dy / distance; B.run[i] = 0;
      if (B.cool[i] <= 0 && stats.shots) attack(B, i, target, troop);
      return;
    }
    const contact = range + stats.radius + enemy.stats.radius;
    const reachVolley = B.ammo[i] && distance < 2.2 && distance > 0.9;
    if (reachVolley) {
      B.ammo[i] = 0; B.strike[i] = B.time; B.cool[i] = 0.45;
      shoot(B, i, target, troop.damage * stats.volley, 9, 'spear');
      B.faceX[i] = dx / distance; B.faceY[i] = dy / distance;
      return;
    }
    if (distance <= contact) {
      B.faceX[i] = B.faceX[i] * 0.6 + (dx / distance) * 0.4; B.faceY[i] = B.faceY[i] * 0.6 + (dy / distance) * 0.4;
      if (B.cool[i] <= 0) attack(B, i, target, troop);
      return;
    }
    moveSoldier(B, i, troop, dx / distance, dy / distance, speed);
    return;
  }
  // In Reih und Glied: zum eigenen Platz im Trupp, auf unübersichtlichem Boden dem Weg nach.
  const gx = troop.x + B.slotX[i] - B.x[i]; const gy = troop.y + B.slotY[i] - B.y[i]; const gap = Math.hypot(gx, gy);
  if (gap < 0.04) return;
  if (gap > 1.1 || !lineClear(table, B.x[i], B.y[i], troop.x + B.slotX[i], troop.y + B.slotY[i])) {
    flowDirection(B, B.flow[troop.side * 2 + (mounted ? 1 : 0)], B.x[i], B.y[i]);
    moveSoldier(B, i, troop, flowOut[0], flowOut[1], speed * 1.15);
    return;
  }
  const run = B.run[i];
  moveSoldier(B, i, troop, gx / gap, gy / gap, Math.min(speed * 1.3, gap / B.dt / (table[cellOf(B.x[i], B.y[i])] || 1)));
  if (gap < 0.02) B.run[i] = run;
  B.faceX[i] = B.faceX[i] * 0.85 + (troop.dirX ?? 0) * 0.15; B.faceY[i] = B.faceY[i] * 0.85 + (troop.dirY ?? (troop.side === 0 ? -1 : 1)) * 0.15;
}

function separate(B) {
  const softness = B.dt > 0.07 ? 0.45 : 0.32;
  B.pushX.fill(0); B.pushY.fill(0);
  for (let i = 0; i < B.count; i += 1) {
    if (!B.alive[i]) continue;
    const ri = B.troops[B.troop[i]].stats.radius;
    const cx = Math.min(NAV - 1, Math.max(0, (B.x[i] * 2) | 0)); const cy = Math.min(NAV - 1, Math.max(0, (B.y[i] * 2) | 0));
    for (let gy = Math.max(0, cy - 1); gy <= Math.min(NAV - 1, cy + 1); gy += 1) for (let gx = Math.max(0, cx - 1); gx <= Math.min(NAV - 1, cx + 1); gx += 1) {
      for (let j = B.head[gy * NAV + gx]; j >= 0; j = B.next[j]) {
        if (j <= i || !B.alive[j]) continue;
        const other = B.troops[B.troop[j]]; const need = ri + other.stats.radius;
        let dx = B.x[i] - B.x[j]; const dy = B.y[i] - B.y[j]; const d2 = dx * dx + dy * dy;
        if (d2 >= need * need) continue;
        if (d2 < 1e-6) dx = 0.01 * (i % 2 ? 1 : -1);
        const d = Math.sqrt(d2) || 0.01; const force = ((need - d) / d) * softness;
        const wi = B.troops[B.troop[i]].stats.weight; const wj = other.stats.weight; const share = wj / (wi + wj);
        B.pushX[i] += dx * force * share; B.pushY[i] += dy * force * share;
        B.pushX[j] -= dx * force * (1 - share); B.pushY[j] -= dy * force * (1 - share);
      }
    }
  }
  for (let i = 0; i < B.count; i += 1) {
    if (!B.alive[i]) continue;
    const troop = B.troops[B.troop[i]];
    if (troop.standard) continue;
    const table = troop.stats.mounted && !troop.dismounted ? B.nav.horse : B.nav.foot;
    const px = Math.max(-0.12, Math.min(0.12, B.pushX[i])); const py = Math.max(-0.12, Math.min(0.12, B.pushY[i]));
    const nx = Math.fround(Math.min(FIELD - 0.1, Math.max(0.1, B.x[i] + px))); const ny = Math.fround(Math.min(FIELD - 0.02, Math.max(0.02, B.y[i] + py)));
    if (table[cellOf(nx, B.y[i])] > 0) B.x[i] = nx;
    if (table[cellOf(B.x[i], ny)] > 0) B.y[i] = ny;
  }
}

function stepShots(B) {
  let kept = 0;
  for (const shot of B.shots) {
    if (shot.end > B.time) { B.shots[kept] = shot; kept += 1; continue; }
    let target = shot.target;
    if (!B.alive[target] || (B.x[target] - shot.x1) ** 2 + (B.y[target] - shot.y1) ** 2 > 0.5) {
      target = around(B, shot.x1, shot.y1, 0.35).find((j) => B.side[j] !== B.side[shot.from]) ?? -1;
    }
    if (target >= 0) hit(B, shot.from, target, shot.power, true);
    else B.events.push({ type: 'miss', x: shot.x1, y: shot.y1, kind: shot.kind, time: B.time });
  }
  B.shots.length = kept;
}

// Weg, den ein Trupp nehmen würde: für die Vorschau beim Aufstellen. targets: [{ x, y }]
export function marchPath(nav, mounted, from, targets) {
  const speed = mounted ? nav.horse : nav.foot; const field = new Float32Array(NAV * NAV);
  distanceField(speed, targets.map((t) => cellOf(t.x, t.y)), field);
  const path = [{ x: from.x, y: from.y }]; let { x, y } = from;
  for (let n = 0; n < 160; n += 1) {
    flowDirection({ nav }, field, x, y);
    if (!flowOut[0] && !flowOut[1]) break;
    x += flowOut[0] * 0.25; y += flowOut[1] * 0.25; path.push({ x, y });
    if (field[cellOf(x, y)] < 3) break;
  }
  return path;
}

export function strength(B, side) {
  let sum = 0;
  for (const troop of B.troops) if (troop.side === side && !troop.standard && troop.state !== 'flight') sum += troopValue(troop) * (troop.alive / troop.size);
  return sum;
}

function finish(B, winner, reason) {
  B.over = true; B.winner = winner; B.reason = reason;
  B.survivors = [strength(B, 0), strength(B, 1)];
  B.events.push({ type: 'end', winner, reason, time: B.time });
}

export function stepBattle(B) {
  if (B.over) return;
  rebuildIndex(B);
  if (B.time - B.flowTime >= 0.8) { refreshFlow(B); B.flowTime = B.time; }
  stepTroops(B);
  for (let i = 0; i < B.count; i += 1) if (B.alive[i]) stepSoldier(B, i);
  rebuildIndex(B);
  stepShots(B);
  separate(B);
  B.tick += 1; B.time = B.tick * B.dt;
  const left = [0, 1].map((side) => B.troops.some((t) => t.side === side && !t.standard && t.alive > 0 && t.state !== 'flight'));
  if (!left[0] || !left[1]) finish(B, left[0] ? 0 : left[1] ? 1 : null, 'rout');
  else if (B.time >= TIME_LIMIT) {
    const a = strength(B, 0) / B.startValue[0]; const b = strength(B, 1) / B.startValue[1];
    finish(B, Math.abs(a - b) < 0.02 ? null : a > b ? 0 : 1, 'time');
  }
}

export function runBattle(B, commander) {
  while (!B.over) {
    if (commander && B.tick % 10 === 0) commander(B);
    stepBattle(B);
  }
  return B;
}
