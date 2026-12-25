import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRandom, runBattle } from '../src/battle.js';
import { ROSTERS } from '../src/catalog.js';
import {
  LEVELS,
  canPlace,
  commandArmy,
  createCampaign,
  nextBattle,
  planNow,
  planSide,
  prepareBattle
} from '../src/campaign.js';
import { createPlanner } from '../src/planner.js';

function campaign(enemy = 'gauls', battle = 1, difficulty = 'normal') {
  const state = createCampaign({ enemy, pack: 'legion', seed: 3, difficulty });
  while (state.battle < battle) nextBattle(state);
  return state;
}

function options(level = LEVELS.easy, seed = 91) {
  return { ...level, random: createRandom(seed) };
}

function assertValidPlan(state, side, plan) {
  assert.ok(plan, 'Kein Plan erhalten');
  assert.ok(plan.gold >= 0, `Negativer Sold: ${plan.gold}`);
  const scene = { ...state, sides: side === 0 ? [plan, state.sides[1]] : [state.sides[0], plan] };
  for (const old of state.sides[side].troops) {
    assert.ok(plan.troops.some((troop) => troop.id === old.id), `Trupp ${old.id} verschwindet`);
  }
  for (const troop of plan.troops) {
    assert.equal(canPlace(scene, side, troop.key, troop.col, troop.row, troop.id), true, `Ungültiger Platz für ${troop.key}: ${troop.col}/${troop.row}`);
  }
}

test('43.1: planNow liefert für beide Seiten, alle Gegner und Schlachten 1 und 4 gültige Pläne', () => {
  for (const enemy of Object.keys(ROSTERS).filter((key) => key !== 'rome')) {
    for (const battle of [1, 4]) {
      const state = campaign(enemy, battle);
      for (const side of [0, 1]) assertValidPlan(state, side, planNow(state, side, options(LEVELS.easy, battle * 20 + side)));
    }
  }
});

test('43.2: planNow verändert den übergebenen Zustand nicht', () => {
  const state = campaign('britons', 4);
  const before = JSON.stringify(state);
  planNow(state, 1, options());
  assert.equal(JSON.stringify(state), before);
});

test('43.3: Gleicher Zustand, Grad und Startwert erzeugen denselben Plan', () => {
  const state = campaign('pontus', 4);
  const first = planNow(state, 1, options(LEVELS.easy, 123));
  const second = planNow(state, 1, options(LEVELS.easy, 123));
  assert.deepEqual(first, second);
});

test('43.4: Der Generator pausiert alle acht Takte und liefert nicht sofort einen Plan', () => {
  const source = readFileSync(new URL('../src/campaign.js', import.meta.url), 'utf8');
  assert.match(source, /B\.tick % 8 === 0\) yield best/);
  const run = planSide(campaign('gauls'), 0, { samples: 2, foresight: 1, random: createRandom(19) });
  let steps = 0;
  let first = null;
  while (steps < 10000) {
    const step = run.next();
    steps += 1;
    if (step.value) { first = step.value; break; }
    if (step.done) break;
  }
  assert.ok(first, 'Kein Plan erhalten');
  assert.ok(steps >= 10, `Erster Plan bereits nach ${steps} Schritten`);
});

test('43.5: createPlanner liefert sofort einen Plan und cancel beendet alle Timer', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const active = new Set();
  const originalSetTimeout = globalThis.setTimeout;
  const originalClearTimeout = globalThis.clearTimeout;
  t.mock.method(globalThis, 'setTimeout', (callback, delay, ...args) => {
    const handle = originalSetTimeout(callback, delay, ...args);
    active.add(handle);
    return handle;
  });
  t.mock.method(globalThis, 'clearTimeout', (handle) => {
    active.delete(handle);
    return originalClearTimeout(handle);
  });
  const state = campaign('germans');
  const planner = createPlanner(state, 1);
  assert.equal(active.size, 1);
  assertValidPlan(state, 1, planner.finish());
  assert.equal(active.size, 0);
  const cancelled = createPlanner(state, 1);
  assert.equal(active.size, 1);
  cancelled.cancel();
  assert.equal(active.size, 0);
  t.mock.timers.runAll();
  assert.equal(active.size, 0);
});

test('43.6: Schwierigkeitsgrade verwenden die vorgeschriebenen Plan Zahlen', () => {
  assert.equal(LEVELS.easy.samples, 1);
  assert.equal(LEVELS.easy.foresight, 1);
  assert.equal(LEVELS.normal.samples, 5);
  assert.equal(LEVELS.normal.foresight, 1);
  assert.equal(LEVELS.hard.samples, 14);
  assert.equal(LEVELS.hard.foresight, 2);
  assert.equal(LEVELS.hard.bonus, 1);
});

test('43.7: commandArmy stürmt frühestens nach 3 Sekunden und nie doppelt', () => {
  const state = createCampaign({ enemy: 'britons', pack: 'riders', seed: 2 });
  const B = prepareBattle(state, 7);
  runBattle(B, (battle) => {
    commandArmy(battle, 0);
    commandArmy(battle, 1);
  });
  const orders = B.events.filter((event) => event.type === 'order');
  const storms = orders.filter((event) => event.key === 'storm');
  assert.ok(storms.length > 0, 'Kein Sturm erfolgt');
  assert.ok(storms.every((event) => event.time > 3));
  const keys = orders.map((event) => `${event.side}/${event.key}`);
  assert.equal(new Set(keys).size, keys.length);
});
