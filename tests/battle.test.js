import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildNavigation,
  createBattle,
  createRandom,
  giveOrder,
  marchPath,
  runBattle,
  stepBattle
} from '../src/battle.js';

const BASE = { soldiers: 10, columns: 5, gapX: 0.38, gapY: 0.42, radius: 0.17, weight: 1, width: 2, speed: 1.15, range: 0.28, interval: 1, cost: 3 };
const FOOT = { ...BASE, key: 'foot', type: 'heavy', hp: 14, damage: 3 };
const SPEAR = { ...BASE, key: 'spear', type: 'heavy', hp: 14, damage: 2.6, range: 0.55, spear: 2.4 };
const ARCHER = { ...BASE, key: 'archer', type: 'archer', soldiers: 8, columns: 4, hp: 6, damage: 3.6, range: 5, interval: 1.9, shots: 'arrow' };
const HORSE = { ...BASE, key: 'horse', type: 'cavalry', soldiers: 5, columns: 3, gapX: 0.6, gapY: 0.52, radius: 0.27, weight: 2.5, mounted: true, speed: 2.5, hp: 28, damage: 5.8, charge: 3, cost: 4 };
const STANDARD = { type: 'standard', soldiers: 1, columns: 1, gapX: 0, gapY: 0, radius: 0.3, weight: 999, width: 1, hp: 10, damage: 0, range: 0, interval: 9, speed: 0, cost: 0 };
const FLAT = Array(16).fill('.'.repeat(16));

function army(stats, count, side) {
  return Array.from({ length: count }, (_, index) => ({
    id: `${side}-${stats.key}-${index}`,
    level: 1,
    col: 8 - count + index * 2,
    row: side === 0 ? 11 : 4,
    stats
  }));
}

function makeBattle(first, firstCount, second, secondCount, options = {}) {
  return createBattle({
    armies: [army(first, firstCount, 0), army(second, secondCount, 1)],
    terrain: options.terrain ?? FLAT,
    standards: options.standards ?? [],
    seed: options.seed ?? 1,
    dt: options.dt
  });
}

function livingOnSymbol(B, side, symbol, terrain) {
  for (let i = 0; i < B.count; i += 1) {
    if (!B.alive[i] || (side !== null && B.side[i] !== side)) continue;
    const row = Math.max(0, Math.min(15, Math.floor(B.y[i])));
    const col = Math.max(0, Math.min(15, Math.floor(B.x[i])));
    assert.notEqual(terrain[row][col], symbol, `Soldat ${i} steht auf ${symbol} bei ${col}/${row}`);
  }
}

function closeBattle(shields) {
  const B = createBattle({
    armies: [
      [{ id: 'rom', level: 1, col: 7, row: 7, stats: FOOT }],
      [{ id: 'gegner', level: 1, col: 9, row: 7, stats: FOOT }]
    ],
    terrain: FLAT,
    seed: 7
  });
  if (shields) assert.equal(giveOrder(B, 0, 'shields'), true);
  return B;
}

test('40.1: createRandom liefert die festgelegte Zufallsfolge', () => {
  const random = createRandom(1);
  const expected = [0.6270739405881613, 0.002735721180215478, 0.5274470399599522];
  for (const value of expected) assert.ok(Math.abs(random() - value) <= 1e-9);
});

test('40.2: Gleicher Startwert erzeugt denselben Kampf, ein anderer verändert ihn', () => {
  const first = makeBattle(FOOT, 4, FOOT, 4, { seed: 5 });
  const second = makeBattle(FOOT, 4, FOOT, 4, { seed: 5 });
  const different = makeBattle(FOOT, 4, FOOT, 4, { seed: 6 });
  runBattle(first);
  runBattle(second);
  runBattle(different);
  assert.equal(first.winner, second.winner);
  assert.equal(first.time, second.time);
  assert.deepEqual(Array.from(first.hp), Array.from(second.hp));
  assert.ok(different.winner !== first.winner || different.time !== first.time || Array.from(different.hp).some((hp, index) => hp !== first.hp[index]));
});

test('40.3: Rom marschiert nach oben und der Gegner nach unten', () => {
  const B = makeBattle(FOOT, 4, FOOT, 4, { seed: 5 });
  const averageY = (side) => {
    const indices = Array.from({ length: B.count }, (_, index) => index).filter((index) => B.alive[index] && B.side[index] === side);
    return indices.reduce((sum, index) => sum + B.y[index], 0) / indices.length;
  };
  const start = [averageY(0), averageY(1)];
  for (let tick = 0; tick < 60; tick += 1) stepBattle(B);
  assert.ok(averageY(0) <= start[0] - 2);
  assert.ok(averageY(1) >= start[1] + 2);
});

test('40.4: Ein durchgehender Fluss sperrt den Kampf und wird nie betreten', () => {
  const terrain = FLAT.slice();
  terrain[7] = '~'.repeat(16);
  terrain[8] = '~'.repeat(16);
  const B = makeBattle(FOOT, 3, FOOT, 3, { terrain, seed: 4 });
  const initialHp = Array.from(B.hp);
  runBattle(B, () => livingOnSymbol(B, null, '~', terrain));
  livingOnSymbol(B, null, '~', terrain);
  assert.equal(B.reason, 'time');
  assert.equal(B.time, 75);
  assert.deepEqual(Array.from(B.hp), initialHp);
});

test('40.5: Eine Brücke führt über den Fluss, ohne Wasser zu betreten', () => {
  const terrain = FLAT.slice();
  terrain[7] = '~~~~~~~==~~~~~~~';
  terrain[8] = '~~~~~~~==~~~~~~~';
  const B = makeBattle(FOOT, 3, FOOT, 3, { terrain, seed: 4 });
  runBattle(B, () => livingOnSymbol(B, null, '~', terrain));
  livingOnSymbol(B, null, '~', terrain);
  assert.equal(B.reason, 'rout');
});

test('40.6: Wald sperrt Reiter, aber der Weg um den Wald führt zum Kampf', () => {
  const terrain = FLAT.slice();
  terrain[7] = 'WWWWWWWWWWWW....';
  terrain[8] = 'WWWWWWWWWWWW....';
  const B = makeBattle(HORSE, 3, FOOT, 3, { terrain, seed: 4 });
  runBattle(B, () => livingOnSymbol(B, 0, 'W', terrain));
  livingOnSymbol(B, 0, 'W', terrain);
  assert.equal(B.events.some((event) => event.type === 'death'), true);
});

test('40.7: marchPath benutzt für den Flussübergang die Brücke', () => {
  const terrain = FLAT.slice();
  terrain[7] = '~~~~~~~==~~~~~~~';
  terrain[8] = '~~~~~~~==~~~~~~~';
  const path = marchPath(buildNavigation(terrain), false, { x: 3, y: 12 }, [{ x: 3, y: 3 }]);
  assert.ok(path.length > 1);
  for (const point of path) {
    if (point.y >= 7 && point.y <= 9) assert.ok(point.x >= 7 && point.x <= 9, `Wegpunkt ${point.x}/${point.y} liegt neben der Brücke`);
  }
});

test('40.8: Gleiche Heere sind über 30 Startwerte ausgeglichen', () => {
  let romanWins = 0;
  for (let seed = 1; seed <= 30; seed += 1) {
    const B = makeBattle(FOOT, 4, FOOT, 4, { seed });
    runBattle(B);
    if (B.winner === 0) romanWins += 1;
  }
  assert.ok(romanWins >= 8 && romanWins <= 22, `Rom gewinnt ${romanWins} von 30 Kämpfen`);
});

test('40.9: Reiter schlagen Fußtruppen', () => {
  let romanWins = 0;
  for (let seed = 1; seed <= 10; seed += 1) {
    const B = makeBattle(HORSE, 3, FOOT, 4, { seed });
    runBattle(B);
    if (B.winner === 0) romanWins += 1;
  }
  assert.ok(romanWins >= 7, `Rom gewinnt nur ${romanWins} von 10 Kämpfen`);
});

test('40.10: Speere schlagen Reiter', () => {
  let romanWins = 0;
  for (let seed = 1; seed <= 10; seed += 1) {
    const B = makeBattle(HORSE, 3, SPEAR, 4, { seed });
    runBattle(B);
    if (B.winner === 0) romanWins += 1;
  }
  assert.ok(romanWins <= 1, `Rom gewinnt ${romanWins} von 10 Kämpfen`);
});

test('40.11: Fernkämpfer treffen bereits vor dem Nahkampf', () => {
  const B = makeBattle(ARCHER, 4, FOOT, 1, { seed: 3 });
  const enemy = B.troops.find((troop) => troop.side === 1);
  const initialHp = Array.from(B.hp.slice(enemy.first, enemy.first + enemy.size));
  let distance = Number.POSITIVE_INFINITY;
  while (!B.over && distance >= 2 && Array.from(B.hp.slice(enemy.first, enemy.first + enemy.size)).every((hp, index) => hp === initialHp[index])) {
    stepBattle(B);
    for (let i = enemy.first; i < enemy.first + enemy.size; i += 1) {
      if (!B.alive[i]) continue;
      for (let j = 0; j < B.count; j += 1) {
        if (B.alive[j] && B.side[j] === 0) distance = Math.min(distance, Math.hypot(B.x[i] - B.x[j], B.y[i] - B.y[j]));
      }
    }
  }
  assert.ok(Array.from(B.hp.slice(enemy.first, enemy.first + enemy.size)).some((hp, index) => hp < initialHp[index]));
  assert.ok(distance >= 2, `Erster Schaden erst bei Abstand ${distance}`);
});

test('40.12: Befehle sind einmalig und Schilde halbieren den erlittenen Schaden', () => {
  const normal = closeBattle(false);
  const shielded = closeBattle(true);
  assert.equal(giveOrder(shielded, 0, 'shields'), false);
  assert.equal(giveOrder(shielded, 0, 'unknown'), false);
  normal.strike.fill(-1);
  shielded.strike.fill(-1);
  let ordinaryHits = 0;
  let shieldedHits = 0;
  for (let tick = 0; tick < 20; tick += 1) {
    const ordinaryStrike = Array.from(normal.strike);
    const shieldedStrike = Array.from(shielded.strike);
    stepBattle(normal);
    stepBattle(shielded);
    for (let index = 0; index < normal.count; index += 1) {
      if (normal.side[index] === 1 && normal.strike[index] !== ordinaryStrike[index]) ordinaryHits += 1;
      if (shielded.side[index] === 1 && shielded.strike[index] !== shieldedStrike[index]) shieldedHits += 1;
    }
  }
  assert.equal(giveOrder(normal, 0, 'storm'), true);
  assert.equal(giveOrder(normal, 0, 'storm'), false);
  assert.ok(ordinaryHits > 0 && shieldedHits > 0);
  const ordinaryDamage = normal.troops.find((troop) => troop.side === 0).taken / ordinaryHits;
  const shieldedDamage = shielded.troops.find((troop) => troop.side === 0).taken / shieldedHits;
  const ratio = shieldedDamage / ordinaryDamage;
  assert.ok(ratio >= 0.4 && ratio <= 0.6, `Schadensverhältnis je Treffer ${ratio}`);
});

test('40.13: Flucht und Sammeln verhindern eine erneute Flucht', () => {
  const B = makeBattle(FOOT, 3, FOOT, 4, { seed: 8 });
  while (!B.over && !B.events.some((event) => event.type === 'flight')) stepBattle(B);
  const event = B.events.find((candidate) => candidate.type === 'flight');
  assert.ok(event, 'Kein Trupp floh');
  const troop = B.troops[event.troop];
  assert.equal(troop.state, 'flight');
  assert.equal(giveOrder(B, troop.side, 'rally'), true);
  assert.equal(troop.state, 'march');
  assert.equal(troop.rallied, true);
  runBattle(B);
  assert.equal(B.events.filter((candidate) => candidate.type === 'flight' && candidate.troop === troop.index).length, 1);
});

test('40.14: Ein gefallnes Feldzeichen erschüttert sein Heer und erzeugt ein Ereignis', () => {
  const standards = [0, 1].flatMap((side) => [4, 11].map((col) => ({
    id: `standard-${side}-${col}`,
    side,
    level: 1,
    col,
    row: side === 0 ? 14.65 : 8,
    stats: STANDARD
  })));
  const B = makeBattle(HORSE, 4, FOOT, 4, { seed: 2, standards });
  while (!B.over && !B.events.some((event) => event.type === 'standard')) stepBattle(B);
  const event = B.events.find((candidate) => candidate.type === 'standard');
  assert.ok(event, 'Kein Feldzeichen fiel');
  assert.ok(B.shaken[event.side] - B.time > 8.5 && B.shaken[event.side] - B.time <= 9);
});

test('40.15: Nach dem Ende bleiben Überlebendenwert und Zustand unverändert', () => {
  const B = makeBattle(FOOT, 4, FOOT, 1, { seed: 2 });
  runBattle(B);
  assert.equal(B.over, true);
  assert.equal(B.reason, 'rout');
  const loser = B.winner === 0 ? 1 : 0;
  assert.equal(B.survivors[loser], 0);
  const snapshot = { time: B.time, tick: B.tick, hp: Array.from(B.hp), events: B.events.length };
  stepBattle(B);
  assert.equal(B.time, snapshot.time);
  assert.equal(B.tick, snapshot.tick);
  assert.deepEqual(Array.from(B.hp), snapshot.hp);
  assert.equal(B.events.length, snapshot.events);
});

test('40.16: Der Kampfkern verwendet kein DOM, Math.random oder Date', () => {
  const source = readFileSync(new URL('../src/battle.js', import.meta.url), 'utf8');
  const code = source.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(code, /\bdocument\b|\bwindow\b|Math\.random\s*\(|\bDate\b/);
});
