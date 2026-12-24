import test from 'node:test';
import assert from 'node:assert/strict';
import { planAiAdjustment, planAiDeployment } from '../src/ai.js';
import { BOARD_COLS, BOARD_ROWS, DIFFICULTY_ORDER, MAX_BATTLES, SIDES } from '../src/data.js';
import { FACTION_ORDER } from '../src/factions.js';
import {
  assignDeployment,
  createCampaign,
  getSideUnits,
  moveDeploymentUnit,
  prepareNextBattle,
  resolveCombatRound,
  rollInitiative,
  setCadreUnit,
  startBattle
} from '../src/engine.js';
import { BoardRenderer } from '../src/renderer.js';
import { simulateBattle } from '../src/simulation.js';
import { STORAGE_KEY, createProgress, loadSavedGame, saveSavedGame } from '../src/storage.js';
import { confirmOrders } from '../src/cards.js';

function battleValue(result) {
  const bonus = result.winner === SIDES.ENEMY ? 1 : result.winner === SIDES.PLAYER ? -1 : 0;
  return result.enemyShare - result.playerShare + bonus;
}

function createStorage() {
  const values = new Map();
  return {
    values,
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    }
  };
}

function reversePlayerFormation(state) {
  const units = getSideUnits(state, SIDES.PLAYER);
  const positions = units.map((unit) => ({ row: unit.row, col: unit.col }));
  assignDeployment(state, SIDES.PLAYER, units.map((unit, index) => ({
    unitId: unit.id,
    ...positions[positions.length - 1 - index]
  })));
}

function assertValidPositions(state) {
  const living = state.units.filter((unit) => unit.hp > 0);
  const positions = living.map((unit) => `${unit.row}:${unit.col}`);
  assert.equal(new Set(positions).size, positions.length);
  for (const unit of living) {
    assert.ok(Number.isInteger(unit.row) && unit.row >= 0 && unit.row < BOARD_ROWS);
    assert.ok(Number.isInteger(unit.col) && unit.col >= 0 && unit.col < BOARD_COLS);
  }
}

test('deploysFirst folgt dem Parteisieg und bleibt nach einem Unentschieden unverändert', () => {
  const state = createCampaign({ seed: 1500 });
  assert.equal(state.deploysFirst, SIDES.ENEMY);
  state.phase = 'gameover';
  state.winner = SIDES.PLAYER;
  prepareNextBattle(state);
  assert.equal(state.deploysFirst, SIDES.PLAYER);
  assert.equal(state.enemyRevealed, false);
  state.phase = 'gameover';
  state.winner = 'draw';
  prepareNextBattle(state);
  assert.equal(state.deploysFirst, SIDES.PLAYER);
  assert.equal(state.enemyRevealed, false);
  state.phase = 'gameover';
  state.winner = SIDES.ENEMY;
  prepareNextBattle(state);
  assert.equal(state.deploysFirst, SIDES.ENEMY);
  assert.equal(state.enemyRevealed, true);
});

test('Vor dem Aufdecken zeigt der Renderer keine Gegnereinheiten und der Speicherstand weder Koordinaten noch Aktiv-IDs', () => {
  const state = createCampaign({ seed: 1501 });
  state.deploysFirst = SIDES.PLAYER;
  state.enemyRevealed = false;
  const originalPositions = state.units.filter((unit) => unit.side === SIDES.ENEMY).map((unit) => [unit.row, unit.col]);
  const texts = [];
  const context = new Proxy({}, {
    get(target, property) {
      if (property === 'fillText' || property === 'strokeText') {
        return (text) => texts.push(String(text));
      }
      if (!(property in target)) {
        target[property] = () => {};
      }
      return target[property];
    },
    set(target, property, value) {
      target[property] = value;
      return true;
    }
  });
  const renderer = new BoardRenderer({ width: 1024, height: 640, getContext: () => context });
  const drawn = [];
  renderer.drawUnit = (unit) => drawn.push(unit);
  renderer.render(state, { enemyVeil: 'Vercingetorix wartet deine Aufstellung ab' });
  assert.equal(drawn.length, 8);
  assert.equal(drawn.every((unit) => unit.side === SIDES.PLAYER), true);
  assert.equal(texts.includes('Vercingetorix wartet deine Aufstellung ab'), true);

  const storage = createStorage();
  const saved = saveSavedGame({ progress: createProgress(FACTION_ORDER), campaign: state }, storage);
  assert.equal(saved.ok, true);
  const raw = JSON.parse(storage.values.get(STORAGE_KEY));
  const savedEnemies = raw.campaign.units.filter((unit) => unit.side === SIDES.ENEMY);
  assert.equal(savedEnemies.every((unit) => unit.row === null && unit.col === null), true);
  assert.equal(savedEnemies.every((unit) => unit.unitKey === null && /^hidden-enemy-\d+$/.test(unit.id)), true);
  assert.deepEqual(raw.campaign.formationHistory.enemy, []);
  assert.deepEqual(state.units.filter((unit) => unit.side === SIDES.ENEMY).map((unit) => [unit.row, unit.col]), originalPositions);
  assert.equal(loadSavedGame(storage).data.campaign.enemyRevealed, false);
});

test('Während aiPlanning wirft jede weitere Änderung der römischen Aufstellung einen Fehler', () => {
  const state = createCampaign({ seed: 1502 });
  state.phase = 'aiPlanning';
  const player = getSideUnits(state, SIDES.PLAYER)[0];
  assert.throws(() => moveDeploymentUnit(state, SIDES.PLAYER, player.id, { row: 13, col: 0 }), /bereits beendet/);
  assert.throws(() => setCadreUnit(state, player.id, 'rome_antesignani'), /Aufstellungsphase/);
  const playerAssignments = getSideUnits(state, SIDES.PLAYER).map((unit) => ({ unitId: unit.id, row: unit.row, col: unit.col }));
  assert.throws(() => assignDeployment(state, SIDES.PLAYER, playerAssignments), /bereits beendet/);
  assert.throws(() => rollInitiative(state), /Aufstellung/);
  const enemyAssignments = getSideUnits(state, SIDES.ENEMY).map((unit) => ({ unitId: unit.id, row: unit.row, col: unit.col }));
  assert.equal(assignDeployment(state, SIDES.ENEMY, enemyAssignments).length, 8);
});

test('Bei Rom zuerst bewertet die Antwort nur die echte aktuelle Spielerformation', () => {
  const state = createCampaign({ seed: 1503 });
  state.battleNumber = 2;
  state.deploysFirst = SIDES.PLAYER;
  state.enemyRevealed = false;
  state.formationHistory.player.push(getSideUnits(state, SIDES.PLAYER).map((unit) => ({ unitId: unit.id, row: unit.row, col: unit.col })));
  reversePlayerFormation(state);
  const expected = battleValue(simulateBattle(state));
  const result = planAiDeployment(state, { randomTries: 0, improveTries: 0, diceTrials: 1 });
  assert.ok(Math.abs(result.startScore - expected) < 0.0000001);
  assert.equal(state.enemyRevealed, true);
});

test('bonusSamples verschlechtern das simulierte Ergebnis für den Computer nie', () => {
  let state;
  for (let seed = 1; seed <= 30; seed += 1) {
    state = createCampaign({ seed, difficulty: 'hard' });
    planAiDeployment(state, { randomTries: 0, improveTries: 0, diceTrials: 1 });
    const initiative = rollInitiative(state);
    if (initiative.winner === SIDES.ENEMY) {
      break;
    }
  }
  assert.equal(state.initiative.winner, SIDES.ENEMY);
  const before = battleValue(simulateBattle(state));
  const events = planAiAdjustment(state, SIDES.ENEMY);
  const after = battleValue(simulateBattle(state));
  assert.equal(after > before, true);
  assert.equal(events.length > 0, true);
  assert.equal(events.length <= state.initiative.difference, true);
  assert.equal(new Set(events.map((event) => event.unitId)).size, events.length);
});

test('Eine vollständige Serie läuft auf allen drei Schwierigkeitsgraden fehlerfrei', () => {
  for (const difficulty of DIFFICULTY_ORDER) {
    const state = createCampaign({ seed: 1510, enemyFaction: 'gauls', difficulty });
    for (let battle = 1; battle <= MAX_BATTLES; battle += 1) {
      planAiDeployment(state);
      assertValidPositions(state);
      const initiative = rollInitiative(state);
      if (initiative.winner !== 'draw') {
        planAiAdjustment(state, initiative.winner);
      }
      startBattle(state);
      confirmOrders(state);
      while (state.phase !== 'gameover') {
        if (state.phase === 'orders') {
          confirmOrders(state);
        }
        resolveCombatRound(state);
        assertValidPositions(state);
      }
      assert.equal(state.phase, 'gameover');
      if (battle < MAX_BATTLES) {
        prepareNextBattle(state);
      }
    }
    assert.equal(state.difficulty, difficulty);
    assert.equal(state.campaignOver, true);
    assert.equal(state.battleHistory.length, MAX_BATTLES);
  }
});
