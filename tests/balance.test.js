import test from 'node:test';
import assert from 'node:assert/strict';
import { planAiDeployment } from '../src/ai.js';
import {
  BOARD_COLS,
  BOARD_ROWS,
  ROMAN_CLASS_MAX,
  ROMAN_CLASS_MIN,
  SIDES,
  getRomanClassCounts,
  getStandardFormation
} from '../src/data.js';
import { createCampaign, getSideUnits, rollInitiative } from '../src/engine.js';
import { simulateBattle } from '../src/simulation.js';
import { UNITS } from '../src/units.js';
import {
  BALANCE_SEED,
  DEFAULT_BALANCE_OPTIONS,
  TARGET_WINS,
  createBalanceVeterans,
  createPlayerCandidates,
  createRandom,
  formatBalanceReport,
  measureHeavyAttacks,
  parseBalanceArgs,
  planPlayerAdjustment,
  runBalance
} from '../scripts/balance.mjs';

function playerValue(result) {
  const bonus = result.winner === SIDES.PLAYER ? 1 : result.winner === SIDES.ENEMY ? -1 : 0;
  return result.playerShare - result.enemyShare + bonus;
}

function assertLegalArmy(candidate, current) {
  const projected = current.map((unit) => ({
    ...unit,
    type: UNITS[candidate.unitKeys[unit.id]].type
  }));
  const counts = getRomanClassCounts(projected);
  for (const count of Object.values(counts)) {
    assert.ok(count >= ROMAN_CLASS_MIN && count <= ROMAN_CLASS_MAX);
  }
}

test('Die Balance-CLI verwendet die vorgegebenen Standardwerte und validiert ihre Argumente', () => {
  const defaults = { series: 40, k: 6, level: 'normal', faction: null, veterans: 0, enemyVeterans: 0 };
  assert.deepEqual(parseBalanceArgs([]), defaults);
  assert.deepEqual(DEFAULT_BALANCE_OPTIONS, defaults);
  assert.deepEqual(TARGET_WINS, {
    gauls: { easy: { '0:0': 8.1 }, normal: { '0:0': 5.1, '2:2': 5.7 }, hard: { '0:1': 3.9 } },
    germans: { easy: { '0:0': 8.9 }, normal: { '0:0': 6.0, '2:2': 5.7 }, hard: { '0:1': 4.2 } },
    britons: { easy: { '0:0': 8.5 }, normal: { '0:0': 5.9, '2:2': 5.6 }, hard: { '0:1': 3.6 } },
    pompeians: { easy: { '0:0': 7.5 }, normal: { '0:0': 4.4, '2:2': 5.4 }, hard: { '0:1': 3.3 } },
    pontus: { easy: { '0:0': 7.5 }, normal: { '0:0': 5.8, '2:2': 5.4 }, hard: { '0:1': 4.2 } },
    numidians: { easy: { '0:0': 6.5 }, normal: { '0:0': 4.7, '2:2': 3.9 }, hard: { '0:1': 2.8 } },
    parthians: { easy: { '0:0': 6.7 }, normal: { '0:0': 5.0, '2:2': 4.5 }, hard: { '0:1': 3.5 } }
  });
  assert.deepEqual(
    parseBalanceArgs([
      '--series=2', '--k', '3', '--level', 'hard', '--faction', 'parthians',
      '--veterans', '2', '--enemy-veterans=1'
    ]),
    { series: 2, k: 3, level: 'hard', faction: 'parthians', veterans: 2, enemyVeterans: 1 }
  );
  assert.throws(() => parseBalanceArgs(['--series', '0']), /positive ganze Zahl/);
  assert.throws(() => parseBalanceArgs(['--level', 'unbekannt']), /Unbekannter Grad/);
  assert.throws(() => parseBalanceArgs(['--faction', 'rome']), /Unbekannte Fraktion/);
  assert.throws(() => parseBalanceArgs(['--veterans', '3']), /veterans muss 0, 1 oder 2 sein/);
  assert.throws(() => parseBalanceArgs(['--enemy-veterans', '-1']), /enemy-veterans muss 0, 1 oder 2 sein/);
  assert.throws(() => parseBalanceArgs(['--unbekannt', '1']), /Unbekannte Option/);
});

test('Der simulierte Spieler erzeugt letzte, Standard-, Muster- und zufällige Formationen mit erlaubten Armeevarianten', () => {
  const state = createCampaign({ seed: 1600 });
  const random = createRandom(BALANCE_SEED);
  const candidates = createPlayerCandidates(state, 6, random);
  assert.equal(candidates.length, 6);
  const current = getSideUnits(state, SIDES.PLAYER);
  assert.deepEqual(candidates[0].assignments, current.map((unit) => ({ unitId: unit.id, row: unit.row, col: unit.col })));
  const standardUnits = current.map((unit) => ({
    ...unit,
    unitKey: candidates[1].unitKeys[unit.id],
    type: UNITS[candidates[1].unitKeys[unit.id]].type
  }));
  const standardPositions = getStandardFormation(standardUnits);
  assert.deepEqual(candidates[1].assignments, standardUnits.map((unit) => ({
    unitId: unit.id,
    ...standardPositions.get(unit.id)
  })));
  for (const [offset, candidate] of candidates.slice(2).entries()) {
    assert.equal(new Set(candidate.assignments.map((entry) => `${entry.row}:${entry.col}`)).size, 8);
    assert.equal(candidate.assignments.every((entry) => entry.row >= BOARD_ROWS - 3 && entry.row < BOARD_ROWS && entry.col >= 0 && entry.col < BOARD_COLS), true);
    if ((offset + 2) % 2 === 0) {
      const heavyIds = new Set(current.filter((unit) => UNITS[candidate.unitKeys[unit.id]].type === 'heavy').map((unit) => unit.id));
      const heavy = candidate.assignments.filter((entry) => heavyIds.has(entry.unitId));
      if (heavy.length >= 2) {
        assert.equal(new Set(heavy.map((entry) => entry.row)).size, 1);
        const columns = heavy.map((entry) => entry.col).sort((a, b) => a - b);
        assert.equal(columns.every((col, index) => col === columns[0] + index), true);
      }
    }
  }
  for (const candidate of candidates.slice(1)) {
    for (const unit of current) {
      const definition = UNITS[candidate.unitKeys[unit.id]];
      assert.equal(definition.faction, 'rome');
    }
    assertLegalArmy(candidate, current);
  }
  state.battleNumber = 2;
  state.battleStartLoadout = Object.fromEntries(current.map((unit) => [unit.id, unit.unitKey]));
  const later = createPlayerCandidates(state, 6, createRandom(BALANCE_SEED));
  assert.deepEqual(later[0].unitKeys, Object.fromEntries(current.map((unit) => [unit.id, unit.unitKey])));
  for (const candidate of later.slice(1)) {
    const changes = current.filter((unit) => candidate.unitKeys[unit.id] !== unit.unitKey);
    assert.ok(changes.length <= 1);
    assertLegalArmy(candidate, current);
  }
});

test('Partie 1 macht acht unabhängige Versuche und lässt ungültige Änderungen ersatzlos entfallen', () => {
  const state = createCampaign({ seed: 1600 });
  const keys = [
    'rome_javelin',
    'rome_legionary', 'rome_legionary', 'rome_legionary',
    'rome_cretan_archer',
    'rome_gallic_rider', 'rome_gallic_rider', 'rome_gallic_rider'
  ];
  const units = getSideUnits(state, SIDES.PLAYER);
  units.forEach((unit, index) => {
    unit.unitKey = keys[index];
    unit.type = UNITS[keys[index]].type;
  });
  const romanKeys = Object.values(UNITS).filter((definition) => definition.faction === 'rome').map((definition) => definition.key);
  const legionaryIndex = romanKeys.indexOf('rome_legionary');
  let calls = 0;
  const random = () => {
    const value = calls % 2 === 0 ? 0.5 / units.length : (legionaryIndex + 0.5) / romanKeys.length;
    calls += 1;
    return value;
  };
  const candidates = createPlayerCandidates(state, 2, random);
  assert.equal(calls, 16);
  assert.deepEqual(candidates[1].unitKeys, Object.fromEntries(units.map((unit) => [unit.id, unit.unitKey])));
  assertLegalArmy(candidates[1], units);
});

test('Die Balance-Veteranenoptionen setzen feste 50-EP-Einheiten und schützen ihre Plätze', () => {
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
  for (let seed = 1; seed <= 5; seed += 1) {
    const candidates = createPlayerCandidates(state, 6, createRandom(seed));
    for (const candidate of candidates.slice(1)) {
      for (const unit of current) {
        if (veteranIds.has(unit.id)) {
          assert.equal(candidate.unitKeys[unit.id], unit.unitKey);
        }
      }
      assertLegalArmy(candidate, current);
    }
  }
  state.battleNumber = 2;
  state.battleStartLoadout = Object.fromEntries(current.map((unit) => [unit.id, unit.unitKey]));
  const later = createPlayerCandidates(state, 6, createRandom(1601));
  for (const candidate of later.slice(1)) {
    assert.ok(current.filter((unit) => candidate.unitKeys[unit.id] !== unit.unitKey).length <= 1);
    for (const unit of current.filter((candidateUnit) => veteranIds.has(candidateUnit.id))) {
      assert.equal(candidate.unitKeys[unit.id], unit.unitKey);
    }
  }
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

test('Die Bonusplanung des simulierten Spielers verschlechtern seinen Probekampf nie', () => {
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
  const events = planPlayerAdjustment(state, createRandom(1601));
  const after = playerValue(simulateBattle(state));
  assert.ok(after >= before);
  assert.ok(events.length <= state.initiative.difference);
  assert.equal(new Set(events.map((event) => event.unitId)).size, events.length);
});

test('Eine vollständige Balance-Serie ist deterministisch und ihre Ausgabe enthält alle Kennzahlen', () => {
  const options = { series: 1, k: 2, level: 'easy', faction: 'gauls', seed: 1602 };
  const first = runBalance(options);
  const second = runBalance(options);
  assert.deepEqual(first, second);
  assert.equal(first.length, 1);
  const row = first[0];
  assert.equal(row.faction, 'gauls');
  assert.equal(row.series, 1);
  assert.ok(row.averageWins >= 0 && row.averageWins <= 10);
  assert.ok(row.averageLosses >= 0 && row.averageLosses <= 10);
  assert.ok(row.earlyWinPercent >= 0 && row.earlyWinPercent <= 100);
  assert.ok(row.lateWinPercent >= 0 && row.lateWinPercent <= 100);
  assert.ok(row.averagePlayerLevel >= 1 && row.averagePlayerLevel <= 5);
  assert.ok(row.averageEnemyLevel >= 1 && row.averageEnemyLevel <= 5);
  assert.ok(Number.isInteger(row.playerSwaps) && row.playerSwaps >= 0);
  assert.ok(Number.isInteger(row.enemySwaps) && row.enemySwaps >= 0);
  assert.equal(row.heavyCounts.length, 4);
  assert.equal(row.heavyCounts.reduce((total, count) => total + count, 0), 1);
  assert.equal(row.heavyPercentages.reduce((total, percent) => total + percent, 0), 100);
  assert.ok(Number.isInteger(row.heavyAttacks) && row.heavyAttacks >= 0);
  assert.ok(Number.isInteger(row.frontalHeavyAttacks) && row.frontalHeavyAttacks >= 0);
  assert.ok(row.frontalHeavyAttacks <= row.heavyAttacks);
  assert.equal(row.targetWins, 8.1);
  assert.equal(row.marked, Math.abs(row.deviation) > 1.0);
  const report = formatBalanceReport(first, options);
  for (const label of [
    'Serien %', 'Siege Ø', 'Nied. Ø', 'P1–3 %', 'P8–10 %', 'Stufe R Ø', 'Stufe G Ø',
    'Tausche R', 'Tausche G', 'Soll Ø', 'Δ', 'Mark', '1 Schwer %', '2 Schwere %',
    '3 Schwere %', '4 Schwere %', 'Frontal %', 'Frontal / schwere Angriffe'
  ]) {
    assert.ok(report.includes(label), label);
  }
  assert.ok(report.includes('Grad=Leicht'));
  assert.ok(report.includes('fester Startwert=1602'));
  assert.ok(report.includes('Veteranen: Rom=0, Gegner=0.'));
});

test('Andere Veteranenkombinationen haben keinen Richtwert und die Ausgabe nennt beide Optionen', () => {
  const options = { series: 1, k: 1, level: 'easy', faction: 'gauls', veterans: 1, enemyVeterans: 0, seed: 1603 };
  const row = runBalance(options)[0];
  assert.equal(row.targetWins, null);
  assert.equal(row.deviation, null);
  assert.equal(row.marked, false);
  const report = formatBalanceReport([row], options);
  assert.ok(report.includes('Veteranen: Rom=1, Gegner=0.'));
  assert.ok(report.includes('–'));
});
