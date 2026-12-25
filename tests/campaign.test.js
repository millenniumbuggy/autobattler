import test from 'node:test';
import assert from 'node:assert/strict';
import { runBattle } from '../src/battle.js';
import { UNITS } from '../src/catalog.js';
import {
  MAX_LEVEL,
  applyResult,
  armyOf,
  canPlace,
  chooseBoon,
  commandArmy,
  createCampaign,
  dismiss,
  inZone,
  income,
  levelCost,
  levelUp,
  moveTroop,
  nextBattle,
  prepareBattle,
  recruit,
  train,
  trainingCost,
  unitStats,
  xpNeeded
} from '../src/campaign.js';

function campaign(options = {}) {
  return createCampaign({ enemy: 'gauls', pack: 'legion', seed: 1, ...options });
}

function freeSpot(state, side, key, ignoreId = null) {
  for (let row = 0; row < 16; row += 1) {
    for (let col = 0; col < 15; col += 1) {
      if (canPlace(state, side, key, col, row, ignoreId)) return { col, row };
    }
  }
  return null;
}

function commandBoth(B) {
  commandArmy(B, 0);
  commandArmy(B, 1);
}

function fakeBattle(winner, survivors) {
  return { winner, survivors, reason: 'rout', time: 20, troops: [] };
}

test('42.1: Ein neuer Feldzug beginnt mit Moral, Schlacht, Trupps und Sold', () => {
  const state = campaign();
  assert.equal(state.battle, 1);
  assert.equal(state.over, false);
  assert.deepEqual(state.sides.map((side) => side.morale), [100, 100]);
  assert.equal(state.sides[0].troops.length, 9);
  assert.equal(state.sides[0].gold, 7);
  assert.equal(state.sides[1].gold, 6);
});

test('42.2: Anwerben kostet Geld und eine Anwerbung, ungültige Versuche ändern nichts', () => {
  const state = campaign();
  const key = 'rome_javelin';
  const spot = freeSpot(state, 0, key);
  assert.ok(spot);
  const gold = state.sides[0].gold;
  const troop = recruit(state, 0, key, spot.col, spot.row);
  assert.ok(troop);
  assert.equal(state.sides[0].gold, gold - UNITS[key].cost);
  assert.equal(state.sides[0].recruits, 2);

  const poor = campaign();
  poor.sides[0].gold = 0;
  const poorSpot = freeSpot(poor, 0, key);
  let snapshot = JSON.stringify(poor);
  assert.equal(recruit(poor, 0, key, poorSpot.col, poorSpot.row), null);
  assert.equal(JSON.stringify(poor), snapshot);

  const full = campaign();
  full.sides[0].recruits = 0;
  const fullSpot = freeSpot(full, 0, key);
  snapshot = JSON.stringify(full);
  assert.equal(recruit(full, 0, key, fullSpot.col, fullSpot.row), null);
  assert.equal(JSON.stringify(full), snapshot);

  const occupied = campaign();
  const other = occupied.sides[0].troops[0];
  snapshot = JSON.stringify(occupied);
  assert.equal(recruit(occupied, 0, key, other.col, other.row), null);
  assert.equal(JSON.stringify(occupied), snapshot);
});

test('42.3: Nur in dieser Schlacht Angeworbene geben den vollen Preis zurück', () => {
  const state = campaign();
  const key = 'rome_javelin';
  const spot = freeSpot(state, 0, key);
  const troop = recruit(state, 0, key, spot.col, spot.row);
  const gold = state.sides[0].gold;
  const recruits = state.sides[0].recruits;
  assert.equal(dismiss(state, 0, troop.id), true);
  assert.equal(state.sides[0].gold, gold + UNITS[key].cost);
  assert.equal(state.sides[0].recruits, recruits + 1);
  assert.equal(state.sides[0].troops.some((entry) => entry.id === troop.id), false);
  assert.equal(dismiss(state, 0, state.sides[0].troops[0].id), false);

  const oldSpot = freeSpot(state, 0, key);
  const old = recruit(state, 0, key, oldSpot.col, oldSpot.row);
  nextBattle(state);
  assert.equal(old.fresh, false);
  assert.equal(dismiss(state, 0, old.id), false);
});

test('42.4: Aufstellungszonen, Gelände und Überschneidungen werden geprüft', () => {
  const state = campaign();
  assert.equal(inZone(0, 'rome_legionary', 5, 11), true);
  assert.equal(inZone(0, 'rome_legionary', 5, 10), false);
  assert.equal(inZone(0, 'rome_gallic_rider', 0, 8), true);
  assert.equal(inZone(0, 'rome_gallic_rider', 12, 10), true);
  assert.equal(inZone(0, 'rome_gallic_rider', 5, 8), false);
  assert.equal(inZone(1, 'gaul_noble_rider', 2, 7), true);
  assert.equal(inZone(1, 'gaul_noble_rider', 5, 7), false);

  const scratch = { ...campaign({ seed: 2 }), sides: [{ troops: [] }, { troops: [] }] };
  assert.equal(canPlace(scratch, 0, 'rome_gallic_rider', 0, 12), false, 'Wald für Reiter');
  assert.equal(canPlace(scratch, 0, 'rome_legionary', 0, 12), true);
  const water = campaign({ enemy: 'numidians', seed: 2 });
  const waterScratch = { ...water, sides: [{ troops: [] }, { troops: [] }] };
  assert.equal(canPlace(waterScratch, 1, 'numidia_legionary', 0, 0), false, 'Wasser');
  scratch.sides[0].troops.push({ id: 99, col: 5, row: 12, key: 'rome_legionary' });
  assert.equal(canPlace(scratch, 0, 'rome_legionary', 6, 12, null), false);
  assert.equal(canPlace(scratch, 0, 'rome_legionary', 7, 12, null), true);
});

test('42.5: Umstellen ist in Schlacht 1 frei und ab Schlacht 2 auf zwei alte Trupps begrenzt', () => {
  const first = campaign();
  first.sides[0].moves = 0;
  const troop = first.sides[0].troops[0];
  for (let index = 0; index < 3; index += 1) {
    const spot = freeSpot(first, 0, troop.key, troop.id);
    assert.equal(moveTroop(first, 0, troop.id, spot.col, spot.row), true);
  }
  assert.equal(first.sides[0].moves, 0);

  const state = campaign();
  nextBattle(state);
  const [firstOld, secondOld, thirdOld] = state.sides[0].troops;
  let spot = freeSpot(state, 0, firstOld.key, firstOld.id);
  assert.equal(moveTroop(state, 0, firstOld.id, spot.col, spot.row), true);
  assert.equal(state.sides[0].moves, 1);
  spot = freeSpot(state, 0, firstOld.key, firstOld.id);
  assert.equal(moveTroop(state, 0, firstOld.id, spot.col, spot.row), true);
  assert.equal(state.sides[0].moves, 1);
  spot = freeSpot(state, 0, secondOld.key, secondOld.id);
  assert.equal(moveTroop(state, 0, secondOld.id, spot.col, spot.row), true);
  assert.equal(state.sides[0].moves, 0);
  const before = { col: thirdOld.col, row: thirdOld.row };
  spot = freeSpot(state, 0, thirdOld.key, thirdOld.id);
  assert.equal(moveTroop(state, 0, thirdOld.id, spot.col, spot.row), false);
  assert.deepEqual({ col: thirdOld.col, row: thirdOld.row }, before);
});

test('42.6: nextBattle zahlt Sold, setzt Limits und legt drei verschiedene Verstärkungen vor', () => {
  const state = campaign();
  state.sides[0].gold = 11;
  state.sides[0].recruits = 0;
  state.sides[0].moves = 0;
  nextBattle(state);
  assert.equal(state.battle, 2);
  assert.equal(state.sides[0].gold, 11 + income(2));
  assert.equal(state.sides[0].recruits, 3);
  assert.equal(state.sides[0].moves, 2);
  assert.equal(state.sides[0].offers.length, 3);
  assert.equal(new Set(state.sides[0].offers).size, 3);

  const hard = campaign({ difficulty: 'hard' });
  const enemyGold = hard.sides[1].gold;
  nextBattle(hard);
  assert.equal(hard.sides[1].gold, enemyGold + income(2) + 1);
});

test('42.7: Aufstieg kostet EP und Denare und endet auf Stufe 4', () => {
  const state = campaign();
  const troop = state.sides[0].troops.find((entry) => entry.key === 'rome_legionary');
  troop.xp = xpNeeded(troop);
  state.sides[0].gold = 20;
  assert.ok(Math.abs(xpNeeded(troop) - 3.6) < 1e-9);
  assert.equal(levelCost(troop), 2);
  assert.equal(levelUp(state, 0, troop.id), true);
  assert.equal(troop.level, 2);
  assert.equal(troop.xp, 0);
  assert.equal(state.sides[0].gold, 18);
  troop.level = MAX_LEVEL;
  troop.xp = 999;
  assert.equal(levelUp(state, 0, troop.id), false);
  assert.equal(troop.level, MAX_LEVEL);
});

test('42.8: Ausbildungen kosten 4, 6 und 8 Denare und wirken auf alle Trupps der Einheit', () => {
  const state = campaign();
  state.sides[0].gold = 100;
  assert.equal(trainingCost(state, 0, 'rome_legionary'), 4);
  assert.equal(train(state, 0, 'rome_legionary', 'pilum'), true);
  assert.equal(trainingCost(state, 0, 'rome_legionary'), 6);
  assert.equal(train(state, 0, 'rome_legionary', 'testudo'), true);
  assert.equal(trainingCost(state, 0, 'rome_legionary'), 8);
  assert.equal(train(state, 0, 'rome_legionary', 'drill'), true);
  assert.equal(state.sides[0].gold, 82);
  const gold = state.sides[0].gold;
  assert.equal(train(state, 0, 'rome_legionary', 'drill'), false);
  assert.equal(state.sides[0].gold, gold);
  const stats = unitStats(state, 0, 'rome_legionary');
  assert.equal(stats.volley, 3.6);
  assert.equal(stats.shield, 0.25);
  assert.ok(Math.abs(stats.hp - 16.8) < 1e-9);
  assert.ok(Math.abs(stats.damage - 3.84) < 1e-9);
  for (const troop of armyOf(state, 0).filter((entry) => entry.stats.key === 'rome_legionary')) {
    assert.deepEqual(troop.stats, stats);
  }
});

test('42.9: Verstärkungen wirken sofort und leeren das Angebot', () => {
  const offer = (state, id) => {
    state.sides[0].offers = [id];
    assert.equal(chooseBoon(state, 0, id), true);
    assert.deepEqual(state.sides[0].offers, []);
  };
  const gold = campaign();
  const oldGold = gold.sides[0].gold;
  offer(gold, 'gold');
  assert.equal(gold.sides[0].gold, oldGold + 4);
  const recruits = campaign();
  offer(recruits, 'recruits');
  assert.equal(recruits.sides[0].recruits, 5);
  const moves = campaign();
  offer(moves, 'moves');
  assert.equal(moves.sides[0].moves, 6);
  const training = campaign();
  offer(training, 'training');
  assert.equal(trainingCost(training, 0, 'rome_legionary'), 0);
  assert.equal(train(training, 0, 'rome_legionary', 'pilum'), true);
  assert.equal(training.sides[0].freeTraining, 0);
  const promotion = campaign();
  const troop = promotion.sides[0].troops[0];
  troop.kills = 99;
  offer(promotion, 'promotion');
  assert.equal(troop.level, 2);
  const heavy = campaign();
  offer(heavy, 'heavy_hp');
  assert.ok(Math.abs(unitStats(heavy, 0, 'rome_legionary').hp - 14 * 1.12) < 1e-9);
  assert.equal(unitStats(heavy, 0, 'rome_javelin').hp, UNITS.rome_javelin.hp);
});

test('42.10: applyResult berechnet Moralverlust und Feldzugende', () => {
  const state = campaign();
  const result = applyResult(state, fakeBattle(0, [10, 4]));
  assert.equal(result.loss[1], 13);
  assert.deepEqual(state.sides.map((side) => side.morale), [100, 87]);
  applyResult(state, fakeBattle(null, [4, 4]));
  assert.deepEqual(state.sides.map((side) => side.morale), [100, 87]);

  const zero = campaign();
  zero.sides[1].morale = 5;
  applyResult(zero, fakeBattle(0, [10, 0]));
  assert.equal(zero.sides[1].morale, 0);
  assert.equal(zero.over, true);
  assert.equal(zero.winner, 0);

  const tenth = campaign();
  tenth.battle = 10;
  tenth.sides[0].morale = 80;
  tenth.sides[1].morale = 60;
  applyResult(tenth, fakeBattle(null, [4, 4]));
  assert.equal(tenth.over, true);
  assert.equal(tenth.winner, 0);

  const tied = campaign();
  tied.battle = 10;
  tied.sides[0].morale = 79;
  tied.sides[1].morale = 70;
  applyResult(tied, fakeBattle(1, [0, 5]));
  assert.deepEqual(tied.sides.map((side) => side.morale), [70, 70]);
  assert.equal(tied.winner, 1);
});

test('42.11: Gefallene stehen nach nextBattle wieder voll auf ihrem Platz', () => {
  const state = campaign();
  const source = state.sides[0].troops[0];
  const B = prepareBattle(state, 7);
  const fallen = B.troops.find((troop) => troop.side === 0 && troop.id === source.id);
  for (let index = fallen.first; index < fallen.first + fallen.size; index += 1) {
    B.alive[index] = 0;
    B.hp[index] = 0;
  }
  fallen.alive = 0;
  fallen.state = 'dead';
  B.winner = null;
  B.survivors = [0, 0];
  applyResult(state, B);
  nextBattle(state);
  const revived = prepareBattle(state, 8).troops.find((troop) => troop.side === 0 && troop.id === source.id);
  assert.equal(revived.alive, revived.size);
  assert.equal(revived.state, 'march');
  assert.equal(source.col, revived.x - UNITS[source.key].width / 2);
  assert.equal(source.row, revived.y - 0.5);
  const B2 = prepareBattle(state, 8);
  for (let index = revived.first; index < revived.first + revived.size; index += 1) {
    assert.ok(B2.hp[index] > 0);
    assert.equal(B2.hp[index], B2.maxHp[index]);
  }
});

test('42.12: Ein Veteran ersetzt notfalls den ersten Trupp und beginnt auf Stufe 2', () => {
  const state = campaign({ veterans: [{ key: 'rome_german_rider', name: 'Testname' }] });
  assert.equal(state.sides[0].troops.length, 9);
  const veteran = state.sides[0].troops.find((troop) => troop.veteran === 'Testname');
  assert.ok(veteran);
  assert.equal(veteran.key, 'rome_german_rider');
  assert.equal(veteran.level, 2);
  assert.equal(state.sides[0].troops.filter((entry) => entry.key === 'rome_legionary').length, 3);
});

test('42.13: JSON-Rundreise erhält den deterministischen Kampf', () => {
  const state = campaign();
  const restored = JSON.parse(JSON.stringify(state));
  const first = prepareBattle(state, 7);
  const second = prepareBattle(restored, 7);
  runBattle(first, commandBoth);
  runBattle(second, commandBoth);
  assert.equal(first.winner, second.winner);
  assert.equal(first.time, second.time);
  assert.deepEqual(Array.from(first.hp), Array.from(second.hp));
});

test('42.14: Der Kontrollkampf mit Britanniern und Reiterflügel trifft den Richtwert', () => {
  const state = campaign({ enemy: 'britons', pack: 'riders', seed: 2 });
  const B = prepareBattle(state, 7);
  runBattle(B, commandBoth);
  assert.equal(B.winner, 0);
  assert.ok(Math.abs(B.time - 23) <= 1.5, `Kampfzeit ${B.time}`);
});
