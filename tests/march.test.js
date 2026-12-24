import test from 'node:test';
import assert from 'node:assert/strict';
import { planAiAdjustment, planAiDeployment } from '../src/ai.js';
import { CHARGE_DISTANCE, MAX_BATTLES, SIDES } from '../src/data.js';
import {
  createCampaign,
  prepareNextBattle,
  resolveCombatRound,
  rollInitiative,
  startBattle
} from '../src/engine.js';
import { getUnitDef, getUnitStats } from '../src/units.js';
import { makeClassRosterUnit, setManualInitiative } from './helpers.js';

const STANDARD_SUPPORT = Object.freeze({
  player: Object.freeze([
    ['rome_javelin', 15, 0],
    ['rome_javelin', 15, 1],
    ['rome_javelin', 14, 0]
  ]),
  enemy: Object.freeze([
    ['gaul_javelin', 0, 9],
    ['gaul_javelin', 0, 8],
    ['gaul_javelin', 1, 9]
  ])
});

const BREAKTHROUGH_SUPPORT = Object.freeze({
  player: Object.freeze([
    ['rome_javelin', 2, 8],
    ['rome_javelin', 2, 9],
    ['rome_javelin', 1, 9]
  ]),
  enemy: Object.freeze([
    ['gaul_javelin', 13, 8],
    ['gaul_javelin', 13, 9],
    ['gaul_javelin', 12, 9]
  ])
});

function scenarioUnit(state, side, entry, index) {
  const [unitKey, row, col] = entry;
  const rosterUnit = state.roster[side][index];
  assert.ok(rosterUnit, `Fehlender Rosterplatz ${side}[${index}]`);
  const definition = getUnitDef({ unitKey });
  return {
    ...rosterUnit,
    type: definition.type,
    unitKey,
    row,
    col,
    facing: 'vor',
    level: 1,
    xp: 0,
    kills: 0,
    hp: definition.hp,
    maxHp: definition.hp,
    ability: definition.ability ? { ...definition.ability } : null,
    hasAttacked: false,
    movedThisRound: false,
    escortActive: false,
    rampageActive: false,
    destroyedByScythe: false,
    battleKills: 0,
    swappedIn: false
  };
}

function createScenario(playerEntries, enemyEntries, { round = 1, support = 'standard' } = {}) {
  const state = createCampaign({ seed: 2800 + round, enemyFaction: 'gauls' });
  state.round = round;
  const supportEntries = support === 'standard'
    ? STANDARD_SUPPORT
    : support === 'breakthrough' ? BREAKTHROUGH_SUPPORT : { player: [], enemy: [] };
  const player = playerEntries.map((entry, index) => scenarioUnit(state, SIDES.PLAYER, entry, index));
  const enemy = enemyEntries.map((entry, index) => scenarioUnit(state, SIDES.ENEMY, entry, index));
  const playerSupport = supportEntries.player.map((entry, index) => (
    scenarioUnit(state, SIDES.PLAYER, entry, playerEntries.length + index)
  ));
  const enemySupport = supportEntries.enemy.map((entry, index) => (
    scenarioUnit(state, SIDES.ENEMY, entry, enemyEntries.length + index)
  ));
  state.units = [...player, ...playerSupport, ...enemy, ...enemySupport];
  state.phase = 'adjustment';
  state.initiative = {
    playerRoll: 3,
    enemyRoll: 3,
    winner: 'draw',
    difference: 0,
    remaining: 0,
    movedUnitIds: []
  };
  startBattle(state);
  return { state, player, enemy };
}

function positions(units) {
  return units.map((unit) => [unit.row, unit.col]);
}

test('Auftrag 28, Fall 1: Zwei Nahkämpfer marschieren vier und dann fünf Runden geradeaus', () => {
  const { state, player, enemy } = createScenario(
    [['rome_legionary', 13, 4]],
    [['gaul_warrior', 2, 4]]
  );
  for (let round = 0; round < 4; round += 1) {
    resolveCombatRound(state);
  }
  assert.deepEqual(positions([...player, ...enemy]), [[9, 4], [6, 4]]);
  resolveCombatRound(state);
  assert.deepEqual(positions([...player, ...enemy]), [[8, 4], [7, 4]]);
});

test('Auftrag 28, Fall 2: Bogenschütze und Legionär bleiben in ihrer Spalte', () => {
  const { state, player, enemy } = createScenario(
    [['rome_cretan_archer', 14, 4], ['rome_legionary', 13, 4]],
    [['gaul_warrior', 2, 8]]
  );
  for (let round = 0; round < 3; round += 1) {
    resolveCombatRound(state);
  }
  assert.deepEqual(positions([...player, ...enemy]), [[11, 4], [10, 4], [5, 8]]);
});

test('Auftrag 28, Fall 3: CHARGE_DISTANCE begrenzt weit entfernt stehende Reiter auf ein Feld', () => {
  assert.equal(CHARGE_DISTANCE, 4);
  const { state, player } = createScenario(
    [['rome_gallic_rider', 13, 5], ['rome_legionary', 13, 4]],
    [['gaul_archer', 2, 5]]
  );
  for (let round = 0; round < 3; round += 1) {
    resolveCombatRound(state);
  }
  assert.deepEqual(positions(player), [[10, 5], [10, 4]]);
});

test('Auftrag 28, Fall 4: Bei genau vier Feldern Abstand zieht der Reiter zwei Felder', () => {
  const { state, player, enemy } = createScenario(
    [['rome_gallic_rider', 9, 5]],
    [['gaul_warrior', 5, 5]]
  );
  resolveCombatRound(state);
  assert.deepEqual(positions([...player, ...enemy]), [[7, 5], [6, 5]]);
});

test('Auftrag 28, Fall 5: Zusätzliche Speerwerfer lassen beide aneinander vorbei marschieren', () => {
  const { state, player, enemy } = createScenario(
    [['rome_fourth_line', 8, 3]],
    [['gaul_warrior', 6, 6]]
  );
  for (let round = 0; round < 3; round += 1) {
    resolveCombatRound(state);
  }
  assert.deepEqual(positions([...player, ...enemy]), [[5, 3], [9, 6]]);
});

test('Auftrag 28, Fall 6: Nur die Seite mit Vorrang führt den Zugriff aus', () => {
  for (const round of [1, 2]) {
    const { state, player, enemy } = createScenario(
      [['rome_fourth_line', 8, 3]],
      [['gaul_warrior', 7, 4]],
      { round }
    );
    resolveCombatRound(state);
    const expected = round === 1 ? [[7, 3], [7, 4]] : [[8, 3], [8, 4]];
    assert.deepEqual(positions([...player, ...enemy]), expected);
  }
});

test('Auftrag 28, Fall 7: Nur das mittlere Reihenmitglied darf unter den Bedingungen vorrücken', () => {
  const { state, player } = createScenario(
    [['rome_fourth_line', 8, 3], ['rome_fourth_line', 8, 4], ['rome_fourth_line', 8, 5]],
    [['gaul_nervian', 7, 3]]
  );
  resolveCombatRound(state);
  assert.deepEqual(positions(player), [[8, 3], [7, 4], [8, 5]]);
});

test('Auftrag 28, Fall 8: Beim Durchbruch drehen beide Einheiten zum nächsten Gegner', () => {
  const { state, player, enemy } = createScenario(
    [['rome_fourth_line', 4, 2]],
    [['gaul_archer', 9, 2]],
    { support: 'breakthrough' }
  );
  resolveCombatRound(state);
  assert.deepEqual(positions([...player, ...enemy]), [[5, 2], [8, 2]]);
});

test('Der Durchbruch bevorzugt die größere Achse und bei Gleichstand die Richtungsreihenfolge', () => {
  const sideways = createScenario(
    [['rome_fourth_line', 4, 2]],
    [['gaul_warrior', 6, 7]],
    { support: null }
  );
  resolveCombatRound(sideways.state);
  assert.deepEqual(positions(sideways.player), [[4, 3]]);

  const tied = createScenario(
    [['rome_fourth_line', 4, 2]],
    [['gaul_warrior', 8, 6]],
    { support: null }
  );
  resolveCombatRound(tied.state);
  assert.deepEqual(positions(tied.player), [[5, 2]]);
});

test('Der Durchbruch nimmt bei Blockierung die andere näherführende Richtung', () => {
  const { state, player } = createScenario(
    [['rome_fourth_line', 4, 2], ['rome_javelin', 4, 3]],
    [['gaul_warrior', 6, 7]],
    { support: null }
  );
  resolveCombatRound(state);
  assert.deepEqual(positions([player[0]]), [[5, 2]]);
});

test('Facing folgt dem Schritt und danach einem eigenen Nahangriff', () => {
  const { state, player, enemy } = createScenario(
    [['rome_fourth_line', 8, 3]],
    [['gaul_warrior', 7, 4]]
  );
  resolveCombatRound(state);
  assert.equal(player[0].facing, 'rechts');
  assert.equal(enemy[0].facing, 'rechts');
});

test('Auftrag 28, Fall 9: Überzahl lässt die kleinere Armee fliehen, 2 gegen 3 weiterhin nicht', () => {
  const routed = createScenario(
    [['rome_javelin', 15, 0], ['rome_javelin', 15, 1]],
    [['gaul_javelin', 0, 9], ['gaul_javelin', 0, 8], ['gaul_javelin', 1, 9], ['gaul_javelin', 0, 7]],
    { support: null }
  );
  const events = resolveCombatRound(routed.state);
  assert.equal(routed.state.winner, SIDES.ENEMY);
  assert.equal(routed.state.winReason, 'rout');
  assert.match(routed.state.lastBattleMessage, /Die Römer fliehen\./);
  assert.equal(events.some((event) => event.type === 'experience'), false);

  const gallicRout = createScenario(
    [['rome_javelin', 15, 0], ['rome_javelin', 15, 1], ['rome_javelin', 14, 0], ['rome_javelin', 14, 1]],
    [['gaul_javelin', 0, 9], ['gaul_javelin', 0, 8]],
    { support: null }
  );
  resolveCombatRound(gallicRout.state);
  assert.equal(gallicRout.state.winner, SIDES.PLAYER);
  assert.equal(gallicRout.state.winReason, 'rout');
  assert.match(gallicRout.state.lastBattleMessage, /Die Gallier fliehen\./);

  const continuing = createScenario(
    [['rome_javelin', 15, 0], ['rome_javelin', 15, 1]],
    [['gaul_javelin', 0, 9], ['gaul_javelin', 0, 8], ['gaul_javelin', 1, 9]],
    { support: null }
  );
  resolveCombatRound(continuing.state);
  assert.equal(continuing.state.phase, 'resolving');
  assert.equal(continuing.state.winner, null);
});

test('Auftrag 28, Fall 10: Zehn Serien haben vor dem ersten Schaden nur Zugriffs-Seitenschritte und keine Doppelbelegung', () => {
  for (let series = 0; series < 10; series += 1) {
    const state = createCampaign({ seed: 2810 + series, enemyFaction: 'gauls' });
    for (let battle = 1; battle <= MAX_BATTLES; battle += 1) {
      planAiDeployment(state);
      const initiative = rollInitiative(state);
      if (initiative.winner !== 'draw') {
        planAiAdjustment(state, initiative.winner);
      }
      startBattle(state);
      let firstDamage = false;
      while (state.phase === 'resolving') {
        const before = new Map(state.units.filter((unit) => unit.hp > 0).map((unit) => {
          const stats = getUnitStats(unit);
          const range = unit.ability?.id === 'salvo' && !unit.hasAttacked ? Math.max(2, stats.range) : stats.range;
          return [unit.id, { side: unit.side, row: unit.row, col: unit.col, range }];
        }));
        const events = resolveCombatRound(state);
        const hasDamage = events.some((event) => event.type === 'attack' && event.amount > 0);
        if (!firstDamage && !hasDamage) {
          for (const event of events.filter((candidate) => candidate.type === 'move' && candidate.from.col !== candidate.to.col)) {
            const unit = before.get(event.unitId);
            const access = [...before.values()].some((opponent) => (
              opponent.side !== unit.side &&
              Math.abs(event.to.row - opponent.row) + Math.abs(event.to.col - opponent.col) <= unit.range
            ));
            assert.equal(access, true, `Unerlaubter Seitenschritt in Serie ${series}, Partie ${battle}: ${event.unitId}`);
          }
        }
        if (hasDamage) {
          firstDamage = true;
        }
        const livingPositions = state.units.filter((unit) => unit.hp > 0).map((unit) => `${unit.row}:${unit.col}`);
        assert.equal(new Set(livingPositions).size, livingPositions.length);
      }
      assert.equal(state.phase, 'gameover');
      if (battle < MAX_BATTLES) {
        prepareNextBattle(state);
      }
    }
    assert.equal(state.campaignOver, true);
  }
});

test('Grad Leicht lässt heuristische Fernkämpfer nur noch nach vorn verschieben', () => {
  const forwardState = createCampaign({ seed: 1820, difficulty: 'easy' });
  const forwardArcher = makeClassRosterUnit(forwardState, SIDES.ENEMY, 'archer', 5, 0);
  const forwardPlayer = makeClassRosterUnit(forwardState, SIDES.PLAYER, 'heavy', 11, 0);
  forwardState.units = [forwardArcher, forwardPlayer];
  setManualInitiative(forwardState, SIDES.ENEMY, 4);
  const forwardEvents = planAiAdjustment(forwardState, SIDES.ENEMY);
  assert.equal(forwardEvents.length, 1);
  assert.deepEqual(forwardEvents[0].from, { row: 5, col: 0 });
  assert.deepEqual(forwardEvents[0].to, { row: 6, col: 0 });

  const sideState = createCampaign({ seed: 1821, difficulty: 'easy' });
  const sideArcher = makeClassRosterUnit(sideState, SIDES.ENEMY, 'archer', 5, 3);
  const sidePlayer = makeClassRosterUnit(sideState, SIDES.PLAYER, 'heavy', 3, 4);
  sideState.units = [sideArcher, sidePlayer];
  setManualInitiative(sideState, SIDES.ENEMY, 4);
  const sideEvents = planAiAdjustment(sideState, SIDES.ENEMY);
  assert.equal(sideEvents.length, 0);
  assert.deepEqual([sideArcher.row, sideArcher.col], [5, 3]);
});
