import test from 'node:test';
import assert from 'node:assert/strict';
import { planAiDeployment, planAiDeploymentAsync } from '../src/ai.js';
import {
  assignDeployment,
  createCampaign,
  getSideUnits,
  prepareNextBattle,
  resolveCombatRound,
  rollInitiative,
  startBattle
} from '../src/engine.js';
import { confirmOrders } from '../src/cards.js';

const SMALL_SETTINGS = Object.freeze({ randomTries: 3, improveTries: 4, diceTrials: 1 });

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
  const settings = { randomTries: 2, improveTries: 3, diceTrials: 2 };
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
    confirmOrders(state);
    while (state.phase !== 'gameover') {
      if (state.phase === 'orders') {
        confirmOrders(state);
      }
      resolveCombatRound(state);
    }
    if (battle < 4) {
      prepareNextBattle(state);
    }
  }
  assert.deepEqual(state.formationHistory.player, playerFormations.slice(1));
  assert.deepEqual(state.formationHistory.enemy, enemyFormations.slice(1));
});

test('Der Computer wählt in Partie 1 und 2 acht Kader-IDs und verändert weder Kader noch Erfahrungswerte', () => {
  for (const seed of [1, 4]) {
    const state = createCampaign({ seed, enemyFaction: 'gauls' });
    if (seed === 4) {
      state.phase = 'gameover';
      prepareNextBattle(state);
    }
    const rosterBefore = state.roster.enemy.map((unit) => ({ ...unit }));
    const result = planAiDeployment(state, { randomTries: 4, improveTries: 12, diceTrials: 1 });
    const active = getSideUnits(state, 'enemy');
    assert.deepEqual(state.roster.enemy, rosterBefore);
    assert.equal(active.length, 8);
    assert.equal(new Set(active.map((unit) => unit.id)).size, 8);
    assert.equal(active.every((unit) => state.roster.enemy.some((rosterUnit) => rosterUnit.id === unit.id)), true);
    assert.deepEqual(new Set(result.unitIds), new Set(active.map((unit) => unit.id)));
    assert.equal('swap' in result, false);
    assert.equal(new Set(active.map((unit) => `${unit.row}:${unit.col}`)).size, 8);
  }
});

test('Die Ordnungssuche darf Reserve wählen und erhält EP, Stufen und Kills aller zwölf Kaderplätze', () => {
  const state = createCampaign({ seed: 1415, enemyFaction: 'gauls' });
  state.phase = 'gameover';
  prepareNextBattle(state);
  const reserve = state.roster.enemy.find((unit) => unit.unitKey === 'gaul_nervian');
  Object.assign(reserve, { xp: 50, level: 3, kills: 2 });
  const activeUnit = getSideUnits(state, 'enemy')[0];
  Object.assign(activeUnit, { xp: 20, level: 2, kills: 1 });
  const rosterBefore = state.roster.enemy.map((unit) => ({ ...unit }));
  planAiDeployment(state, { randomTries: 4, improveTries: 12, diceTrials: 1 });
  assert.deepEqual(state.roster.enemy, rosterBefore);
  const activeUnits = getSideUnits(state, 'enemy');
  assert.equal(activeUnits.length, 8);
  assert.equal(new Set(activeUnits.map((unit) => unit.id)).size, 8);
  assert.equal(activeUnits.every((unit) => state.roster.enemy.some((rosterUnit) => rosterUnit.id === unit.id)), true);
  assert.deepEqual(
    (({ xp, level, kills }) => ({ xp, level, kills }))(state.roster.enemy.find((unit) => unit.id === reserve.id)),
    { xp: 50, level: 3, kills: 2 }
  );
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
