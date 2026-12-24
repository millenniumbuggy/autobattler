import test from 'node:test';
import assert from 'node:assert/strict';
import { planAiAdjustment, planAiDeployment, planAiOrders, planAiOrdersAsync } from '../src/ai.js';
import { canPlay, confirmOrders, playCard, swingDirections } from '../src/cards.js';
import { CARD_PLAYS, DIFFICULTIES, DIFFICULTY_ORDER, MAX_BATTLES, SIDES } from '../src/data.js';
import { createCampaign, getSideUnits, prepareNextBattle, resolveCombatRound, rollInitiative, startBattle } from '../src/engine.js';
import { FACTION_ORDER } from '../src/factions.js';
import { cloneBattleState, cloneState, simulateBattle, simulateClonedBattle } from '../src/simulation.js';
import { createProgress, loadSavedGame, saveSavedGame } from '../src/storage.js';
import { setManualInitiative } from './helpers.js';

function ordersState(seed = 682, difficulty = 'normal', enemyFaction = 'gauls') {
  const state = createCampaign({ seed, difficulty, enemyFaction });
  setManualInitiative(state);
  startBattle(state);
  return state;
}

function battleValue(result) {
  const bonus = result.winner === SIDES.ENEMY ? 1 : result.winner === SIDES.PLAYER ? -1 : 0;
  return result.enemyShare - result.playerShare + bonus;
}

function hitPoints(state) {
  return Object.fromEntries(state.units.map((unit) => [unit.id, unit.hp]));
}

function nextRandom(state) {
  state.value = (Math.imul(state.value, 1664525) + 1013904223) >>> 0;
  return state.value / 4294967296;
}

function playRandomPlayerCards(state, random) {
  let played = 0;
  while (played < CARD_PLAYS) {
    const legal = [];
    for (const card of state.cards.player.hand) {
      for (const unit of getSideUnits(state, SIDES.PLAYER)) {
        const directions = card.key === 'schwenken' ? swingDirections(unit) : [null];
        for (const direction of directions) {
          const play = { cardId: card.id, unitId: unit.id, direction };
          if (canPlay(state, SIDES.PLAYER, play)) {
            legal.push(play);
          }
        }
      }
    }
    if (legal.length === 0) {
      break;
    }
    const play = legal[Math.floor(random() * legal.length)];
    playCard(state, SIDES.PLAYER, play);
    played += 1;
  }
  return played;
}

test('Auftrag 34, Fall 1: Kartenplanung ist synchron und asynchron deterministisch', async () => {
  const synchronous = ordersState();
  const asynchronous = ordersState();
  const expected = planAiOrders(synchronous);
  const actual = await planAiOrdersAsync(asynchronous);
  assert.deepEqual(actual, expected);
  assert.equal(asynchronous.aiRngState, synchronous.aiRngState);
  assert.equal(asynchronous.aiOrdersPause, synchronous.aiOrdersPause);
  const rngState = synchronous.aiRngState;
  assert.deepEqual(planAiOrders(synchronous), expected);
  assert.equal(synchronous.aiRngState, rngState);
});

test('Die Pause-Marke und gegnerischen Spielzüge überleben Save/Load ohne Neuplanung', () => {
  const state = ordersState();
  const expected = planAiOrders(state);
  const values = new Map();
  const storage = {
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
  assert.equal(saveSavedGame({ progress: createProgress(FACTION_ORDER), campaign: state }, storage).ok, true);
  const loaded = loadSavedGame(storage).data.campaign;
  assert.equal(loaded.aiOrdersPause, state.aiOrdersPause);
  const rngState = loaded.aiRngState;
  assert.deepEqual(planAiOrders(loaded), expected);
  assert.equal(loaded.aiRngState, rngState);
});

test('Auftrag 34, Fall 2: Die Planung liest weder Spielerhand noch Spieler-Spielzüge', () => {
  const first = ordersState();
  const second = ordersState();
  const card = second.cards.player.hand.find((candidate) => candidate.key === 'halten');
  const unit = getSideUnits(second, SIDES.PLAYER)[0];
  playCard(second, SIDES.PLAYER, { cardId: card.id, unitId: unit.id, direction: null });
  Object.defineProperty(second.cards.player, 'hand', {
    get() {
      throw new Error('Die Spielerhand wurde gelesen.');
    }
  });
  Object.defineProperty(second.orders.plays, 'player', {
    get() {
      throw new Error('Die Spieler-Spielzüge wurden gelesen.');
    }
  });
  const expected = planAiOrders(first);
  const actual = planAiOrders(second);
  assert.deepEqual(actual, expected);
  assert.equal(second.aiRngState, first.aiRngState);
});

test('Auftrag 34, Fall 3: Jeder gewählte Spielzug ist erlaubt und verbessert seinen Präfix', () => {
  const state = ordersState();
  const before = cloneState(state);
  const plays = planAiOrders(state);
  assert.equal(plays.length > 0, true);
  const legality = cloneState(before);
  let current = battleValue(simulateBattle(before));
  for (const play of plays) {
    assert.equal(canPlay(legality, SIDES.ENEMY, play), true);
    playCard(legality, SIDES.ENEMY, play);
    const evaluation = cloneState(legality);
    confirmOrders(evaluation);
    const next = battleValue(simulateBattle(evaluation));
    assert.equal(next > current, true);
    current = next;
  }
  assert.equal(new Set(plays.map((play) => play.unitId)).size, plays.length);
  assert.equal(new Set(plays.map((play) => play.cardId)).size, plays.length);
});

test('Auftrag 34, Fall 4: Die Grade verwenden genau ihre Kartenlimits', () => {
  assert.deepEqual(DIFFICULTY_ORDER.map((key) => [DIFFICULTIES[key].cardSamples, DIFFICULTIES[key].cardPlays]), [
    [2, 2],
    [3, 3],
    [4, 3]
  ]);
  for (const difficulty of DIFFICULTY_ORDER) {
    const state = ordersState(682, difficulty);
    const plays = planAiOrders(state);
    assert.equal(plays.length <= DIFFICULTIES[difficulty].cardPlays, true);
  }
});

test('Auftrag 34, Fall 5: 100 variierte Zustände haben identischen Sieger und identische LP', () => {
  const random = { value: 34034 };
  for (let index = 0; index < 100; index += 1) {
    let state = createCampaign({
      seed: 12000 + index,
      enemyFaction: FACTION_ORDER[index % FACTION_ORDER.length],
      difficulty: DIFFICULTY_ORDER[index % DIFFICULTY_ORDER.length]
    });
    setManualInitiative(state);
    startBattle(state);
    confirmOrders(state);
    const rounds = Math.floor(nextRandom(random) * 6);
    for (let round = 0; round < rounds && state.phase === 'resolving'; round += 1) {
      resolveCombatRound(state);
      if (state.phase === 'orders') {
        confirmOrders(state);
      }
    }
    if (state.phase === 'gameover') {
      state = createCampaign({
        seed: 12000 + index,
        enemyFaction: FACTION_ORDER[index % FACTION_ORDER.length],
        difficulty: DIFFICULTY_ORDER[index % DIFFICULTY_ORDER.length]
      });
      setManualInitiative(state);
      startBattle(state);
      confirmOrders(state);
    }
    const reference = cloneState(state);
    reference.phase = 'resolving';
    reference.skipOrderPauses = true;
    reference.logEnabled = false;
    while (reference.phase === 'resolving') {
      resolveCombatRound(reference);
    }
    const copy = cloneBattleState(state);
    const simulated = simulateClonedBattle(copy);
    assert.equal(simulated.winner, reference.winner, `Sieger in Zustand ${index}`);
    assert.deepEqual(hitPoints(copy), hitPoints(reference), `LP in Zustand ${index}`);
  }
});

test('Auftrag 34, Fall 6: Zehn volle Serien mit Karten auf beiden Seiten laufen fehlerfrei', () => {
  let playerCards = 0;
  let enemyCards = 0;
  for (let series = 0; series < 10; series += 1) {
    const state = createCampaign({
      seed: 13000 + series,
      enemyFaction: FACTION_ORDER[series % FACTION_ORDER.length],
      difficulty: DIFFICULTY_ORDER[series % DIFFICULTY_ORDER.length]
    });
    const random = { value: 14000 + series };
    for (let battle = 1; battle <= MAX_BATTLES; battle += 1) {
      planAiDeployment(state, { randomTries: 1, improveTries: 1, bonusSamples: 0 });
      const initiative = rollInitiative(state);
      if (initiative.winner === SIDES.ENEMY) {
        planAiAdjustment(state, SIDES.ENEMY, { bonusSamples: 0 });
      }
      startBattle(state);
      let guard = 0;
      while (state.phase !== 'gameover') {
        assert.equal(guard < 200, true);
        guard += 1;
        if (state.phase === 'orders') {
          planAiOrders(state);
          enemyCards += state.orders.plays.enemy.length;
          playerCards += playRandomPlayerCards(state, () => nextRandom(random));
          confirmOrders(state);
        }
        resolveCombatRound(state);
        const positions = state.units.filter((unit) => unit.hp > 0).map((unit) => `${unit.row}:${unit.col}`);
        assert.equal(new Set(positions).size, positions.length);
      }
      assert.equal(state.battleHistory.length, battle);
      if (battle < MAX_BATTLES) {
        prepareNextBattle(state);
      }
    }
    assert.equal(state.campaignOver, true);
  }
  assert.equal(playerCards > 0, true);
  assert.equal(enemyCards > 0, true);
});
