import test from 'node:test';
import assert from 'node:assert/strict';
import { planAiDeployment, planAiDeploymentAsync } from '../src/ai.js';
import { getFaction } from '../src/factions.js';
import {
  assignDeployment,
  createCampaign,
  getSideUnits,
  prepareNextBattle,
  resolveCombatRound,
  rollInitiative,
  setEnemyUnitLoadout,
  startBattle
} from '../src/engine.js';

const SMALL_SETTINGS = Object.freeze({ randomTries: 3, improveTries: 4, diceTrials: 1, swap: true });

function enemySnapshot(state) {
  return getSideUnits(state, 'enemy').map((unit) => ({
    id: unit.id,
    unitKey: unit.unitKey,
    type: unit.type,
    row: unit.row,
    col: unit.col,
    level: unit.level,
    xp: unit.xp,
    kills: unit.kills
  }));
}

function formationSnapshot(state, side) {
  return getSideUnits(state, side).map((unit) => ({ unitId: unit.id, row: unit.row, col: unit.col }));
}

function reversePlayerFormation(state) {
  const units = getSideUnits(state, 'player');
  const positions = units.map((unit) => ({ row: unit.row, col: unit.col }));
  assignDeployment(state, 'player', units.map((unit, index) => ({
    unitId: unit.id,
    ...positions[positions.length - 1 - index]
  })));
}

test('Gleicher KI-Startwert liefert synchron und asynchron dieselbe Aufstellung auch mit zwei Würfelproben', async () => {
  const settings = { randomTries: 2, improveTries: 3, diceTrials: 2, swap: true };
  const synchronous = createCampaign({ seed: 1410, enemyFaction: 'gauls' });
  const asynchronous = createCampaign({ seed: 1410, enemyFaction: 'gauls' });
  const expected = planAiDeployment(synchronous, settings);
  const actual = await planAiDeploymentAsync(asynchronous, settings);
  assert.deepEqual(actual, expected);
  assert.deepEqual(enemySnapshot(asynchronous), enemySnapshot(synchronous));
  assert.equal(asynchronous.aiRngState, synchronous.aiRngState);
  assert.equal(asynchronous.rngState, synchronous.rngState);
});

test('Die gefundene Aufstellung ist nach der KI-Bewertung nie schlechter als die Startaufstellung', () => {
  const state = createCampaign({ seed: 1411, enemyFaction: 'gauls' });
  const result = planAiDeployment(state, SMALL_SETTINGS);
  assert.equal(result.score >= result.startScore, true);
  const positions = getSideUnits(state, 'enemy').map((unit) => `${unit.row}:${unit.col}`);
  assert.equal(new Set(positions).size, 8);
  assert.equal(getSideUnits(state, 'enemy').every((unit) => unit.row >= 0 && unit.row <= 2), true);
});

test('Eine noch nicht gezeigte Spieleraufstellung verändert die KI-Entscheidung nicht', () => {
  const first = createCampaign({ seed: 1412, enemyFaction: 'gauls' });
  const second = createCampaign({ seed: 1412, enemyFaction: 'gauls' });
  reversePlayerFormation(second);
  const expected = planAiDeployment(first, SMALL_SETTINGS);
  const actual = planAiDeployment(second, SMALL_SETTINGS);
  assert.deepEqual(actual, expected);
  assert.deepEqual(enemySnapshot(second), enemySnapshot(first));
  assert.equal(second.aiRngState, first.aiRngState);
});

test('formationHistory speichert die Initiative-Formationen und höchstens drei Partien je Seite', () => {
  const state = createCampaign({ seed: 1413, enemyFaction: 'gauls' });
  const playerFormations = [];
  const enemyFormations = [];
  for (let battle = 1; battle <= 4; battle += 1) {
    reversePlayerFormation(state);
    playerFormations.push(formationSnapshot(state, 'player'));
    enemyFormations.push(formationSnapshot(state, 'enemy'));
    rollInitiative(state);
    assert.deepEqual(state.formationHistory.player[state.formationHistory.player.length - 1], playerFormations[playerFormations.length - 1]);
    assert.deepEqual(state.formationHistory.enemy[state.formationHistory.enemy.length - 1], enemyFormations[enemyFormations.length - 1]);
    assert.equal(state.formationHistory.player.length <= 3, true);
    assert.equal(state.formationHistory.enemy.length <= 3, true);
    startBattle(state);
    while (state.phase === 'resolving') {
      resolveCombatRound(state);
    }
    if (battle < 4) {
      prepareNextBattle(state);
    }
  }
  assert.deepEqual(state.formationHistory.player, playerFormations.slice(1));
  assert.deepEqual(state.formationHistory.enemy, enemyFormations.slice(1));
});

test('Der Computer tauscht nie in Partie 1 und höchstens eine Einheit mit Limits ab Partie 2', () => {
  const firstBattle = createCampaign({ seed: 1, enemyFaction: 'gauls' });
  const firstResult = planAiDeployment(firstBattle, { randomTries: 4, improveTries: 12, diceTrials: 1, swap: true });
  assert.equal(firstResult.swap, null);
  assert.throws(() => setEnemyUnitLoadout(firstBattle, 'enemy-archer-1', 'gaul_nervian'), /Partie 2/);

  const secondBattle = createCampaign({ seed: 1, enemyFaction: 'gauls' });
  secondBattle.phase = 'gameover';
  prepareNextBattle(secondBattle);
  const baseline = { ...secondBattle.battleStartEnemyLoadout };
  const result = planAiDeployment(secondBattle, { randomTries: 4, improveTries: 12, diceTrials: 1, swap: true });
  const changes = secondBattle.roster.enemy.filter((unit) => unit.unitKey !== baseline[unit.id]);
  assert.equal(result.swap !== null, true);
  assert.equal(changes.length, 1);
  assert.equal(changes[0].id, result.swap.unitId);
  assert.equal(changes[0].swappedIn, true);
  assert.equal(secondBattle.roster.enemy.filter((unit) => unit.swappedIn).length, 1);
  const counts = {};
  for (const unit of secondBattle.roster.enemy) {
    counts[unit.unitKey] = (counts[unit.unitKey] ?? 0) + 1;
  }
  for (const [unitKey, count] of Object.entries(counts)) {
    assert.equal(count <= getFaction('gauls').limits[unitKey], true);
  }
  assert.throws(() => setEnemyUnitLoadout(secondBattle, 'enemy-archer-1', 'gaul_nervian'), /nur ein gegnerischer Truppentausch/);

  const limited = createCampaign({ seed: 1414, enemyFaction: 'parthians' });
  limited.phase = 'gameover';
  prepareNextBattle(limited);
  const cataphract = limited.roster.enemy.find((unit) => unit.unitKey === 'parthia_cataphract');
  assert.throws(() => setEnemyUnitLoadout(limited, cataphract.id, 'parthia_horse_archer'), /Höchstzahl/);
});

test('Ein gegnerischer Tausch erhält ID, EP, Stufe und Kills auch bei einem Klassenwechsel', () => {
  const state = createCampaign({ seed: 1415, enemyFaction: 'gauls' });
  state.phase = 'gameover';
  prepareNextBattle(state);
  const rosterUnit = state.roster.enemy.find((unit) => unit.unitKey === 'gaul_archer');
  const active = state.units.find((unit) => unit.id === rosterUnit.id);
  Object.assign(rosterUnit, { xp: 50, level: 3, kills: 2 });
  Object.assign(active, { xp: 50, level: 3, kills: 2 });
  const id = rosterUnit.id;
  const result = setEnemyUnitLoadout(state, id, 'gaul_nervian');
  assert.equal(result.message, 'Vercingetorix ersetzt Gallische Bogenschützen durch Nervische Krieger.');
  assert.equal(rosterUnit.id, id);
  assert.equal(active.id, id);
  assert.equal(rosterUnit.type, 'heavy');
  assert.equal(active.type, 'heavy');
  assert.equal(rosterUnit.unitKey, 'gaul_nervian');
  assert.equal(active.unitKey, 'gaul_nervian');
  assert.deepEqual([active.xp, active.level, active.kills], [50, 3, 2]);
  assert.deepEqual([rosterUnit.xp, rosterUnit.level, rosterUnit.kills], [50, 3, 2]);
  assert.equal(active.maxHp, 14);
  assert.equal(active.hp, 14);
  assert.equal(active.swappedIn, true);
  assert.equal(state.log.some((entry) => entry.message === result.message), true);
});

test('Die KI-Suche verändert nicht den späteren echten Initiative-Wurf', () => {
  const searched = createCampaign({ seed: 1416, enemyFaction: 'gauls' });
  const unsearched = createCampaign({ seed: 1416, enemyFaction: 'gauls' });
  planAiDeployment(searched, SMALL_SETTINGS);
  const expected = rollInitiative(unsearched);
  const actual = rollInitiative(searched);
  assert.deepEqual(actual, expected);
  assert.equal(searched.rngState, unsearched.rngState);
  assert.notEqual(searched.aiRngState, unsearched.aiRngState);
});
