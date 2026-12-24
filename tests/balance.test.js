import test from 'node:test';
import assert from 'node:assert/strict';
import { planAiDeployment } from '../src/ai.js';
import { canPlay, playCard } from '../src/cards.js';
import { BOARD_COLS, BOARD_ROWS, SIDES } from '../src/data.js';
import { createCampaign, getSideUnits, moveAdjustedUnit, rollInitiative, startBattle } from '../src/engine.js';
import { ORDER_KEYS, areOrderAssignmentsConnected } from '../src/orders-of-battle.js';
import { cloneState, simulateBattle } from '../src/simulation.js';
import { getMaxHp, getUnitDef } from '../src/units.js';
import {
  BALANCE_SEED,
  DEFAULT_BALANCE_OPTIONS,
  TARGET_WINS,
  createBalanceVeterans,
  createPlayerCandidates,
  createRandom,
  formatBalanceAnalytics,
  formatBalanceReport,
  isBalanceDeviationMarked,
  legalAdjustments,
  measureHeavyAttacks,
  orderForCandidate,
  parseBalanceArgs,
  planPlayerAdjustment,
  planSearchOrders,
  planThumbOrders,
  runBalance,
  runBalanceDetailed,
  scoreThumbPlay
} from '../scripts/balance.mjs';

function playerValue(result) {
  const bonus = result.winner === SIDES.PLAYER ? 1 : result.winner === SIDES.ENEMY ? -1 : 0;
  return result.playerShare - result.enemyShare + bonus;
}

function makeOrderState(seed = 1700) {
  const state = createCampaign({ seed });
  rollInitiative(state);
  startBattle(state);
  return state;
}

function setHand(state, keys) {
  state.cards[SIDES.PLAYER].hand = keys.map((key, index) => ({ id: `test-card-${index}`, key }));
  state.cards[SIDES.PLAYER].deck = [];
  state.orders.plays[SIDES.PLAYER] = [];
}

function resetUnits(state) {
  for (const unit of state.units) {
    unit.hp = 0;
  }
}

function fixtureUnit(state, side, unitKey, row, col, hp = null, occurrence = 0) {
  const rosterUnit = state.roster[side].filter((unit) => unit.unitKey === unitKey)[occurrence];
  assert.ok(rosterUnit, `${side} ${unitKey} ${occurrence}`);
  const definition = getUnitDef({ unitKey });
  let unit = state.units.find((candidate) => candidate.id === rosterUnit.id);
  if (!unit) {
    unit = {
      ...rosterUnit,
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
    state.units.push(unit);
  }
  unit.row = row;
  unit.col = col;
  unit.maxHp = getMaxHp(rosterUnit);
  unit.hp = hp ?? unit.maxHp;
  unit.hasAttacked = false;
  unit.movedThisRound = false;
  unit.facing = 'vor';
  unit.order = null;
  unit.cardEffects = [];
  return unit;
}

function duel(state, playerKey, enemyKey, playerPosition, enemyPosition, playerHp = null) {
  resetUnits(state);
  const player = fixtureUnit(state, SIDES.PLAYER, playerKey, ...playerPosition, playerHp);
  const enemy = fixtureUnit(state, SIDES.ENEMY, enemyKey, ...enemyPosition);
  return { player, enemy };
}

function scoreFor(state, unit, direction = null) {
  return scoreThumbPlay(state, {
    cardId: state.cards[SIDES.PLAYER].hand[0].id,
    unitId: unit.id,
    direction
  });
}

function assertNeighborRule(state, side) {
  for (const unit of getSideUnits(state, side)) {
    assert.equal(getSideUnits(state, side).some((other) => (
      other.id !== unit.id && Math.abs(other.row - unit.row) <= 1 && Math.abs(other.col - unit.col) <= 1
    )), true, unit.id);
  }
}

test('Die Balance-CLI verwendet die vorgegebenen Standardwerte und validiert ihre Argumente', () => {
  assert.equal(isBalanceDeviationMarked(1.2), false);
  assert.equal(isBalanceDeviationMarked(-1.2), false);
  assert.equal(isBalanceDeviationMarked(1.2001), true);
  assert.equal(isBalanceDeviationMarked(-1.2001), true);
  const defaults = { series: 40, k: 3, level: 'normal', faction: null, veterans: 0, enemyVeterans: 0, player: 'thumb' };
  assert.deepEqual(parseBalanceArgs([]), defaults);
  assert.deepEqual(DEFAULT_BALANCE_OPTIONS, defaults);
  assert.deepEqual(TARGET_WINS, {
    gauls: { easy: { '0:0': 6.6 }, normal: { '0:0': 5.1, '2:2': 4.6 }, hard: { '0:1': 4.1 } },
    germans: { easy: { '0:0': 6.4 }, normal: { '0:0': 5.4, '2:2': 4.4 }, hard: { '0:1': 3.0 } },
    britons: { easy: { '0:0': 5.7 }, normal: { '0:0': 4.7, '2:2': 3.8 }, hard: { '0:1': 3.0 } },
    pompeians: { easy: { '0:0': 5.9 }, normal: { '0:0': 4.0, '2:2': 4.2 }, hard: { '0:1': 2.4 } },
    pontus: { easy: { '0:0': 6.3 }, normal: { '0:0': 4.1, '2:2': 4.4 }, hard: { '0:1': 3.2 } },
    numidians: { easy: { '0:0': 5.0 }, normal: { '0:0': 4.2, '2:2': 3.4 }, hard: { '0:1': 2.4 } },
    parthians: { easy: { '0:0': 5.3 }, normal: { '0:0': 3.7, '2:2': 3.7 }, hard: { '0:1': 2.5 } }
  });
  assert.deepEqual(
    parseBalanceArgs([
      '--series=2', '--k', '3', '--level', 'hard', '--faction', 'parthians',
      '--veterans', '2', '--enemy-veterans=1'
    ]),
    { series: 2, k: 3, level: 'hard', faction: 'parthians', veterans: 2, enemyVeterans: 1, player: 'thumb' }
  );
  assert.deepEqual(parseBalanceArgs(['--player', 'search']), { ...defaults, k: 6, player: 'search' });
  assert.equal(parseBalanceArgs(['--player', 'search', '--k', '2']).k, 2);
  assert.throws(() => parseBalanceArgs(['--series', '0']), /positive ganze Zahl/);
  assert.throws(() => parseBalanceArgs(['--level', 'unbekannt']), /Unbekannter Grad/);
  assert.throws(() => parseBalanceArgs(['--faction', 'rome']), /Unbekannte Fraktion/);
  assert.throws(() => parseBalanceArgs(['--player', 'unbekannt']), /Unbekannter Spieler/);
  assert.throws(() => parseBalanceArgs(['--veterans', '3']), /veterans muss 0, 1 oder 2 sein/);
  assert.throws(() => parseBalanceArgs(['--enemy-veterans', '-1']), /enemy-veterans muss 0, 1 oder 2 sein/);
  assert.throws(() => parseBalanceArgs(['--unbekannt', '1']), /Unbekannte Option/);
});

test('Der simulierte Spieler erzeugt die letzte Formation und k Zufallskandidaten aus dem ganzen Kader', () => {
  const state = createCampaign({ seed: 1600 });
  const rosterBefore = state.roster.player.map((unit) => ({ ...unit }));
  const current = getSideUnits(state, SIDES.PLAYER);
  const currentIds = new Set(current.map((unit) => unit.id));
  const rosterIds = new Set(state.roster.player.map((unit) => unit.id));
  let reserveUsed = false;
  for (let seed = 1; seed <= 5; seed += 1) {
    const candidates = createPlayerCandidates(state, 6, createRandom(seed));
    assert.equal(candidates.length, 7);
    assert.deepEqual(candidates[0].assignments, current.map((unit) => ({ unitId: unit.id, row: unit.row, col: unit.col })));
    for (const candidate of candidates.slice(1)) {
      assert.equal(ORDER_KEYS.includes(candidate.order), true);
      assert.equal(candidate.assignments.length, 8);
      assert.equal(new Set(candidate.assignments.map((entry) => entry.unitId)).size, 8);
      assert.equal(candidate.assignments.every((entry) => rosterIds.has(entry.unitId)), true);
      assert.equal(candidate.assignments.every((entry) => entry.row >= BOARD_ROWS - 3 && entry.row < BOARD_ROWS && entry.col >= 0 && entry.col < BOARD_COLS), true);
      assert.equal(areOrderAssignmentsConnected(candidate.assignments), true);
      reserveUsed ||= candidate.assignments.some((entry) => !currentIds.has(entry.unitId));
    }
  }
  assert.equal(reserveUsed, true);
  assert.deepEqual(state.roster.player, rosterBefore);
  state.battleNumber = 2;
  const later = createPlayerCandidates(state, 6, createRandom(BALANCE_SEED));
  assert.equal(later.length, 7);
  assert.equal(later.every((candidate) => candidate.assignments.length === 8), true);
  assert.deepEqual(state.roster.player, rosterBefore);
});

test('Die Ordnungsauswertung behält den gewählten Kandidaten statt nur seine Geometrie zu lesen', () => {
  assert.equal(orderForCandidate({ order: 'pincer' }, 'line'), 'pincer');
  assert.equal(orderForCandidate({}, 'pincer'), 'pincer');
  assert.equal(orderForCandidate(null, 'wedge'), 'wedge');
  assert.equal(orderForCandidate(null), 'line');
});

test('Die letzte Formation allein benötigt keinen Zufall und keine feste Zusatzlinie', () => {
  const state = createCampaign({ seed: 1600 });
  const rosterBefore = state.roster.player.map((unit) => ({ ...unit }));
  const candidates = createPlayerCandidates(state, 0, () => {
    throw new Error('Unerwarteter Zufallszug.');
  });
  assert.equal(candidates.length, 1);
  assert.deepEqual(state.roster.player, rosterBefore);
  const current = getSideUnits(state, SIDES.PLAYER);
  assert.deepEqual(candidates[0].assignments, current.map((unit) => ({ unitId: unit.id, row: unit.row, col: unit.col })));
});

test('Die Balance-Veteranenoptionen setzen feste 50-EP-Einheiten und erhalten ihre Kaderplätze', () => {
  assert.deepEqual(createBalanceVeterans(0), []);
  assert.deepEqual(createBalanceVeterans(1).map((veteran) => veteran.unitKey), ['rome_gallic_rider']);
  const veterans = createBalanceVeterans(2);
  assert.deepEqual(veterans.map((veteran) => veteran.unitKey), ['rome_gallic_rider', 'rome_legionary']);
  assert.ok(veterans.every((veteran) => veteran.xp === 50 && veteran.kills === 0 && veteran.series === 1));
  const state = createCampaign({ seed: 1600, veterans, enemyVeterans: 2 });
  const current = getSideUnits(state, SIDES.PLAYER);
  const veteranIds = new Set(current.filter((unit) => unit.veteran).map((unit) => unit.id));
  assert.equal(veteranIds.size, 2);
  assert.equal(getSideUnits(state, SIDES.ENEMY).filter((unit) => unit.veteran).length, 2);
  const rosterBefore = state.roster.player.map((unit) => ({ ...unit }));
  const rosterIds = new Set(state.roster.player.map((unit) => unit.id));
  for (let seed = 1; seed <= 5; seed += 1) {
    const candidates = createPlayerCandidates(state, 6, createRandom(seed));
    for (const candidate of candidates) {
      assert.equal(candidate.assignments.length, 8);
      assert.equal(candidate.assignments.every((entry) => rosterIds.has(entry.unitId)), true);
      assert.equal('unitKeys' in candidate, false);
    }
    assert.deepEqual(state.roster.player, rosterBefore);
  }
  state.battleNumber = 2;
  const later = createPlayerCandidates(state, 6, createRandom(1601));
  assert.equal(later.every((candidate) => candidate.assignments.length === 8), true);
  assert.deepEqual(state.roster.player, rosterBefore);
});

test('Die Zusatzmessung zählt nur frontale Angriffe aus Schlachtreihen ab Länge 2', () => {
  const state = {
    units: [
      { id: 'h1', side: SIDES.PLAYER, type: 'heavy', row: 5, col: 5, hp: 4 },
      { id: 'h2', side: SIDES.PLAYER, type: 'heavy', row: 5, col: 6, hp: 0 },
      { id: 'h3', side: SIDES.PLAYER, type: 'heavy', row: 8, col: 8, hp: 4 },
      { id: 'front', side: SIDES.ENEMY, type: 'light', row: 4, col: 5, hp: 0 },
      { id: 'side', side: SIDES.ENEMY, type: 'light', row: 5, col: 4, hp: 3 },
      { id: 'single', side: SIDES.ENEMY, type: 'light', row: 7, col: 8, hp: 3 },
      { id: 'old', side: SIDES.ENEMY, type: 'heavy', row: 4, col: 6, hp: 0 }
    ]
  };
  const events = [
    { type: 'attack', attackerId: 'h1', targetId: 'front' },
    { type: 'attack', attackerId: 'h1', targetId: 'side' },
    { type: 'attack', attackerId: 'h3', targetId: 'single' },
    { type: 'attack', attackerId: 'old', targetId: 'h1' },
    { type: 'death', unitId: 'h2' },
    { type: 'death', unitId: 'front' }
  ];
  assert.deepEqual(measureHeavyAttacks(state, events), { heavyAttacks: 3, frontalHeavyAttacks: 1 });
});

test('Die Bonusplanung verschlechtert den Probekampf nie und lässt keine eigene Einheit allein', () => {
  let state;
  for (let seed = 1; seed <= 30; seed += 1) {
    state = createCampaign({ seed });
    planAiDeployment(state);
    const initiative = rollInitiative(state);
    if (initiative.winner === SIDES.PLAYER) {
      break;
    }
  }
  assert.equal(state.initiative.winner, SIDES.PLAYER);
  const before = playerValue(simulateBattle(state));
  const legal = legalAdjustments(state, SIDES.PLAYER);
  assert.ok(legal.length > 0);
  for (const move of legal) {
    const copy = cloneState(state);
    moveAdjustedUnit(copy, SIDES.PLAYER, move.unitId, { row: move.row, col: move.col });
    assertNeighborRule(copy, SIDES.PLAYER);
  }
  const events = planPlayerAdjustment(state, createRandom(1601));
  const after = playerValue(simulateBattle(state));
  assert.ok(after >= before);
  assert.ok(events.length <= state.initiative.difference);
  assert.equal(new Set(events.map((event) => event.unitId)).size, events.length);
  assertNeighborRule(state, SIDES.PLAYER);

  const isolated = createCampaign({ seed: 99 });
  rollInitiative(isolated);
  isolated.initiative.winner = SIDES.PLAYER;
  isolated.initiative.remaining = 1;
  isolated.initiative.movedUnitIds = [];
  resetUnits(isolated);
  fixtureUnit(isolated, SIDES.PLAYER, 'rome_legionary', 13, 0, null, 0);
  fixtureUnit(isolated, SIDES.PLAYER, 'rome_legionary', 13, 9, null, 1);
  assert.deepEqual(legalAdjustments(isolated, SIDES.PLAYER), []);
});

test('Schwenken bewertet die verkleinerte Lücke nach drei Feldern', () => {
  const state = makeOrderState();
  setHand(state, ['schwenken']);
  const { player } = duel(state, 'rome_javelin', 'gaul_warrior', [10, 4], [5, 7]);
  assert.ok(Math.abs(scoreFor(state, player, 'rechts') - 3.6) < 1e-9);
  assert.equal(scoreFor(state, player, 'links'), null);
});

test('Halten verlangt Speerwall und einen Reiter in Abstand höchstens 5', () => {
  const state = makeOrderState();
  setHand(state, ['halten']);
  const { player } = duel(state, 'rome_fourth_line', 'gaul_noble_rider', [10, 4], [7, 4]);
  assert.equal(scoreFor(state, player), 1);
  const { player: withoutBrace } = duel(state, 'rome_legionary', 'gaul_noble_rider', [10, 4], [7, 4]);
  assert.equal(scoreFor(state, withoutBrace), null);
});

test('Eilmarsch verlangt einen Reiter und einen Fernkämpfer in Abstand höchstens 9', () => {
  const state = makeOrderState();
  setHand(state, ['eilmarsch']);
  const { player } = duel(state, 'rome_gallic_rider', 'gaul_archer', [10, 4], [5, 4]);
  assert.equal(scoreFor(state, player), 1);
  const { player: infantry } = duel(state, 'rome_legionary', 'gaul_archer', [10, 4], [5, 4]);
  assert.equal(scoreFor(state, infantry), null);
});

test('Zurückfallen gibt für einen Fernkämpfer bei d = 1 zwei Punkte', () => {
  const state = makeOrderState();
  setHand(state, ['zurueckfallen']);
  const { player } = duel(state, 'rome_cretan_archer', 'gaul_warrior', [10, 4], [9, 4]);
  assert.equal(scoreFor(state, player), 2);
});

test('Sturmangriff staffelt Reiter und andere Einheiten nach Entfernung', () => {
  const state = makeOrderState();
  setHand(state, ['sturmangriff']);
  const { player: rider } = duel(state, 'rome_gallic_rider', 'gaul_warrior', [10, 4], [5, 4]);
  assert.equal(scoreFor(state, rider), 2.5);
  const { player: heavy } = duel(state, 'rome_legionary', 'gaul_warrior', [10, 4], [3, 4]);
  heavy.hasAttacked = true;
  assert.equal(scoreFor(state, heavy), 0.5);
});

test('Ansporn zählt nur gestärkte Einheiten mit Gegner in Abstand höchstens 8', () => {
  const state = makeOrderState();
  setHand(state, ['ansporn']);
  resetUnits(state);
  const player = fixtureUnit(state, SIDES.PLAYER, 'rome_legionary', 10, 4);
  fixtureUnit(state, SIDES.PLAYER, 'rome_javelin', 10, 5);
  fixtureUnit(state, SIDES.ENEMY, 'gaul_warrior', 6, 4);
  fixtureUnit(state, SIDES.ENEMY, 'gaul_warrior', 6, 5, null, 1);
  assert.equal(scoreFor(state, player), 2.2);
});

test('Schilde hoch berücksichtigt Entfernung und schwere Infanterie', () => {
  const state = makeOrderState();
  setHand(state, ['schilde_hoch']);
  const { player: heavy } = duel(state, 'rome_legionary', 'gaul_warrior', [10, 4], [6, 4]);
  assert.equal(scoreFor(state, heavy), 2.7);
  const { player: light } = duel(state, 'rome_javelin', 'gaul_warrior', [10, 4], [6, 4]);
  assert.equal(scoreFor(state, light), 1.7);
});

test('Versorgen bewertet die tatsächlich geheilten LP', () => {
  const state = makeOrderState();
  setHand(state, ['versorgen']);
  const { player } = duel(state, 'rome_legionary', 'gaul_warrior', [10, 4], [2, 4], 5);
  assert.ok(Math.abs(scoreFor(state, player) - 2.4) < 1e-9);
  const { player: nearlyFull } = duel(state, 'rome_legionary', 'gaul_warrior', [10, 4], [2, 4], 9);
  assert.equal(scoreFor(state, nearlyFull), 0.8);
});

test('Thumb wiederholt bestelegal Züge, bricht bei 0,5 ab und nutzt den Kader-Tiebreak', () => {
  const state = makeOrderState();
  setHand(state, ['sturmangriff', 'sturmangriff', 'sturmangriff', 'sturmangriff']);
  resetUnits(state);
  const first = fixtureUnit(state, SIDES.PLAYER, 'rome_legionary', 10, 3, null, 0);
  const second = fixtureUnit(state, SIDES.PLAYER, 'rome_legionary', 10, 5, null, 1);
  const third = fixtureUnit(state, SIDES.PLAYER, 'rome_gallic_rider', 10, 7);
  first.hasAttacked = true;
  second.hasAttacked = true;
  fixtureUnit(state, SIDES.ENEMY, 'gaul_warrior', 6, 4);
  const plays = planThumbOrders(state);
  assert.equal(plays.length, 3);
  assert.deepEqual(plays.map((play) => play.unitId), [first.id, second.id, third.id]);
  assert.equal(new Set(plays.map((play) => play.unitId)).size, 3);

  const threshold = makeOrderState(1701);
  setHand(threshold, ['sturmangriff']);
  const { player } = duel(threshold, 'rome_legionary', 'gaul_warrior', [10, 4], [3, 4]);
  player.hasAttacked = true;
  assert.equal(scoreFor(threshold, player), 0.5);
  assert.deepEqual(planThumbOrders(threshold), []);
});

test('Search verwendet deterministische legale Spielerzüge und verändert die Gegnerhand nicht', () => {
  const first = makeOrderState(1702);
  const second = makeOrderState(1702);
  const validation = cloneState(first);
  const enemyHandBefore = first.cards[SIDES.ENEMY].hand.map((card) => ({ ...card }));
  const aiRngBefore = first.aiRngState;
  const firstPlays = planSearchOrders(first, createRandom(1703));
  const secondPlays = planSearchOrders(second, createRandom(1703));
  assert.deepEqual(firstPlays, secondPlays);
  assert.ok(firstPlays.length <= 3);
  assert.deepEqual(first.cards[SIDES.ENEMY].hand, enemyHandBefore);
  assert.equal(first.aiRngState, aiRngBefore);
  for (const play of firstPlays) {
    assert.equal(canPlay(validation, SIDES.PLAYER, play), true);
    playCard(validation, SIDES.PLAYER, play);
  }
});

test('Eine vollständige Balance-Serie ist deterministisch und ihre Ausgabe enthält alle Kennzahlen', () => {
  const options = { series: 1, k: 2, level: 'easy', faction: 'gauls', seed: 1602 };
  const first = runBalance(options);
  const second = runBalance(options);
  assert.deepEqual(first, second);
  assert.equal(first.length, 1);
  const row = first[0];
  assert.equal(row.faction, 'gauls');
  assert.equal(row.player, 'thumb');
  assert.equal(row.series, 1);
  assert.ok(row.averageWins >= 0 && row.averageWins <= 10);
  assert.ok(row.averageLosses >= 0 && row.averageLosses <= 10);
  assert.ok(row.earlyWinPercent >= 0 && row.earlyWinPercent <= 100);
  assert.ok(row.lateWinPercent >= 0 && row.lateWinPercent <= 100);
  assert.ok(row.averagePlayerLevel >= 1 && row.averagePlayerLevel <= 5);
  assert.ok(row.averageEnemyLevel >= 1 && row.averageEnemyLevel <= 5);
  assert.equal(row.heavyCounts.length, 5);
  assert.equal(row.heavyCounts.reduce((total, count) => total + count, 0), 1);
  assert.equal(row.heavyPercentages.reduce((total, percent) => total + percent, 0), 100);
  assert.ok(Number.isInteger(row.heavyAttacks) && row.heavyAttacks >= 0);
  assert.ok(Number.isInteger(row.frontalHeavyAttacks) && row.frontalHeavyAttacks >= 0);
  assert.ok(row.frontalHeavyAttacks <= row.heavyAttacks);
  assert.equal(row.targetWins, 6.6);
  assert.equal(row.marked, isBalanceDeviationMarked(row.deviation));
  const report = formatBalanceReport(first, options);
  for (const label of [
    'Serien %', 'Siege Ø', 'Nied. Ø', 'P1–3 %', 'P8–10 %', 'Stufe R Ø', 'Stufe G Ø',
    'Soll Ø', 'Δ', 'Mark', '1 Schwer %', '2 Schwere %',
    '3 Schwere %', '4 Schwere %', '5 Schwere %', 'Frontal %', 'Frontal / schwere Angriffe'
  ]) {
    assert.ok(report.includes(label), label);
  }
  assert.ok(report.includes('Grad=Leicht'));
  assert.ok(report.includes('Spieler=thumb'));
  assert.ok(report.includes('fester Startwert=1602'));
  assert.ok(report.includes('Veteranen: Rom=0, Gegner=0.'));
  assert.ok(report.includes('Karten: Rom nach Faustregeln ohne Probekampf; der Gegner plant nach Grad.'));
});

test('Die Detailmessung liefert echte Zusatzstatistiken und Zeiten', () => {
  const options = { series: 1, k: 1, level: 'easy', faction: 'gauls', seed: 1604 };
  const { rows, metrics } = runBalanceDetailed(options);
  assert.equal(metrics.battles, 10);
  assert.ok(metrics.roundsTotal > 0);
  assert.ok(metrics.firstDamageBattles > 0);
  assert.equal(Object.values(metrics.endings).reduce((total, count) => total + count, 0), 10);
  for (const side of [SIDES.PLAYER, SIDES.ENEMY]) {
    assert.equal(Object.values(metrics.orders[side]).reduce((total, stat) => total + stat.battles, 0), 10);
    assert.ok(Object.values(metrics.cards[side]).reduce((total, stat) => total + stat.hand, 0) > 0);
  }
  assert.equal(Object.values(metrics.romanClasses).reduce((total, count) => total + count, 0), 80);
  assert.equal(Object.values(metrics.romanUnits).reduce((total, stat) => total + stat.fields, 0), 80);
  assert.ok(metrics.timings.probe.count > 0);
  assert.ok(metrics.timings.playerDeployment.count > 0);
  assert.ok(metrics.timings.enemyDeployment.count > 0);
  assert.ok(metrics.timings.playerOrders.count > 0);
  assert.ok(metrics.timings.enemyOrders.count > 0);
  const analytics = formatBalanceAnalytics(metrics);
  for (const label of ['Schlachtordnungen:', 'Römische Einheiten:', 'Karten:', 'Gelände:', 'Zeiten in ms:', 'Rundenlimit']) {
    assert.ok(analytics.includes(label), label);
  }
  const report = formatBalanceReport(rows, options, metrics);
  assert.ok(report.includes('Auswertung: 10 Partien'));
});

test('Andere Veteranenkombinationen und search haben keinen thumb-Richtwert', () => {
  const options = { series: 1, k: 1, level: 'easy', faction: 'gauls', veterans: 1, enemyVeterans: 0, seed: 1603 };
  const row = runBalance(options)[0];
  assert.equal(row.targetWins, null);
  assert.equal(row.deviation, null);
  assert.equal(row.marked, false);
  const report = formatBalanceReport([row], options);
  assert.ok(report.includes('Veteranen: Rom=1, Gegner=0.'));
  assert.ok(report.includes('–'));
  const searchOptions = { ...options, player: 'search', veterans: 0 };
  const searchRow = runBalance(searchOptions)[0];
  assert.equal(searchRow.targetWins, null);
  assert.equal(searchRow.marked, false);
  assert.ok(formatBalanceReport([searchRow], searchOptions).includes('Search-Referenz Normal 0:0: 7,8 Siege'));
});
