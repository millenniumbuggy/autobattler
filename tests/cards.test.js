import test from 'node:test';
import assert from 'node:assert/strict';
import { CARD_PLAYS, HAND_SIZE, SIDES } from '../src/data.js';
import {
  CARD_DEFINITIONS,
  beginOrders,
  canPlay,
  confirmOrders,
  hasCardEffect,
  playCard,
  releaseHold,
  resetCardDecks,
  swingDirections,
  undoCard
} from '../src/cards.js';
import {
  computeDamage,
  createCampaign,
  explainDamage,
  resolveCombatRound,
  rollInitiative,
  startBattle
} from '../src/engine.js';
import { FACTION_ORDER } from '../src/factions.js';
import { createProgress, loadSavedGame, saveSavedGame, STORAGE_KEY } from '../src/storage.js';
import { makeConcreteUnit, setManualInitiative } from './helpers.js';

function prepareCombat(state, units, round = 1) {
  state.units = units;
  state.round = round;
  state.phase = 'resolving';
  state.orders = { number: 1, plays: { player: [], enemy: [] } };
  return state;
}

function setOrder(unit, type, direction = null, steps = 0) {
  unit.order = { type, direction, steps };
  unit.cardEffects = [unit.order];
}

function clearOrder(unit) {
  unit.order = null;
  unit.cardEffects = [];
}

function resolveRounds(state, count) {
  const positions = [];
  for (let index = 0; index < count; index += 1) {
    if (state.phase === 'orders') {
      confirmOrders(state);
    }
    assert.equal(state.phase, 'resolving');
    resolveCombatRound(state);
    positions.push(state.units.map((unit) => ({ id: unit.id, row: unit.row, col: unit.col, hp: unit.hp })));
  }
  return positions;
}

function forceHand(state, side, keys) {
  state.phase = 'orders';
  state.cards[side].hand = keys.map((key, index) => ({ id: `test-${side}-${key}-${index}`, key }));
  state.orders.plays[side] = [];
}

function position(entry) {
  return [entry.row, entry.col];
}

test('Die acht Kartentexte entsprechen Auftrag 38', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(CARD_DEFINITIONS).map(([key, definition]) => [key, definition.text])), {
    schwenken: '3 Felder nach links oder rechts, dann geradeaus',
    halten: 'Bleibt stehen, 1 Schaden weniger von vorn',
    eilmarsch: '1 Feld je Runde mehr',
    zurueckfallen: '2 Felder zurück, dann warten',
    sturmangriff: 'Nächster Nahkampf: 2 Schaden mehr',
    ansporn: 'Einheit und direkte Nachbarn: 1 Schaden mehr',
    schilde_hoch: '2 Schaden weniger aus der Ferne, 1 im Nahkampf',
    versorgen: 'Heilt 3 LP, wenn kein Gegner daneben steht'
  });
});

test('Auftrag 33, Fall 1: Schwenken nach rechts und danach geradeaus', () => {
  const state = createCampaign({ seed: 3301 });
  const player = makeConcreteUnit(state, SIDES.PLAYER, 'rome_fourth_line', 12, 3);
  const enemy = makeConcreteUnit(state, SIDES.ENEMY, 'gaul_warrior', 0, 0);
  setOrder(player, 'schwenken', 'rechts', 3);
  prepareCombat(state, [player, enemy]);
  const rounds = resolveRounds(state, 6);
  assert.deepEqual(rounds.map((round) => position(round.find((unit) => unit.id === player.id))), [
    [12, 4], [12, 5], [12, 6], [11, 6], [10, 6], [9, 6]
  ]);
});

test('Auftrag 33, Fall 2: Schwenken am Rand endet mit einem Vorrückschritt', () => {
  const state = createCampaign({ seed: 3302 });
  const player = makeConcreteUnit(state, SIDES.PLAYER, 'rome_fourth_line', 12, 1);
  const enemy = makeConcreteUnit(state, SIDES.ENEMY, 'gaul_warrior', 0, 9);
  setOrder(player, 'schwenken', 'links', 3);
  prepareCombat(state, [player, enemy]);
  const rounds = resolveRounds(state, 3);
  assert.deepEqual(rounds.map((round) => position(round.find((unit) => unit.id === player.id))), [
    [12, 0], [11, 0], [10, 0]
  ]);
});

test('Auftrag 33, Fall 3: Links gilt aus Sicht der gegnerischen Einheit', () => {
  const state = createCampaign({ seed: 3303 });
  const player = makeConcreteUnit(state, SIDES.PLAYER, 'rome_fourth_line', 12, 9);
  const enemy = makeConcreteUnit(state, SIDES.ENEMY, 'gaul_warrior', 3, 3);
  setOrder(enemy, 'schwenken', 'links', 3);
  prepareCombat(state, [player, enemy]);
  const rounds = resolveRounds(state, 2);
  assert.deepEqual(rounds.map((round) => position(round.find((unit) => unit.id === enemy.id))), [
    [3, 4], [3, 5]
  ]);
});

test('Auftrag 33, Fall 4: Halten bleibt auch über die Pause nach Runde 5 stehen', () => {
  const state = createCampaign({ seed: 3304 });
  const player = makeConcreteUnit(state, SIDES.PLAYER, 'rome_fourth_line', 12, 3);
  const enemy = makeConcreteUnit(state, SIDES.ENEMY, 'gaul_warrior', 0, 0);
  setOrder(player, 'halten');
  prepareCombat(state, [player, enemy]);
  const rounds = resolveRounds(state, 6);
  assert.equal(rounds.every((round) => {
    const unit = round.find((candidate) => candidate.id === player.id);
    return unit.row === 12 && unit.col === 3;
  }), true);
  assert.equal(hasCardEffect(player, 'halten'), true);
});

test('Auftrag 33, Fall 5: Eilmarsch addiert ein Feld nach dem Marschtempo', () => {
  const state = createCampaign({ seed: 3305 });
  const player = makeConcreteUnit(state, SIDES.PLAYER, 'rome_fourth_line', 14, 3);
  const enemy = makeConcreteUnit(state, SIDES.ENEMY, 'gaul_warrior', 0, 0);
  setOrder(player, 'eilmarsch');
  prepareCombat(state, [player, enemy]);
  const rounds = resolveRounds(state, 3);
  assert.deepEqual(rounds.map((round) => position(round.find((unit) => unit.id === player.id))), [
    [12, 3], [10, 3], [8, 3]
  ]);
});

test('Auftrag 33, Fall 6: Zurückfallen wartet nach zwei Schritten bis zur nächsten Pause', () => {
  const state = createCampaign({ seed: 3306 });
  const player = makeConcreteUnit(state, SIDES.PLAYER, 'rome_fourth_line', 10, 3);
  const enemy = makeConcreteUnit(state, SIDES.ENEMY, 'gaul_warrior', 0, 0);
  setOrder(player, 'zurueckfallen', null, 2);
  prepareCombat(state, [player, enemy]);
  const rounds = resolveRounds(state, 6);
  assert.deepEqual(rounds.map((round) => position(round.find((unit) => unit.id === player.id))), [
    [11, 3], [12, 3], [12, 3], [12, 3], [12, 3], [11, 3]
  ]);
  assert.equal(player.facing, 'vor');
});

test('Auftrag 33, Fall 7: Zurückfallen aus dem Nahkampf verursacht keinen Schaden', () => {
  const state = createCampaign({ seed: 3307 });
  const player = makeConcreteUnit(state, SIDES.PLAYER, 'rome_fourth_line', 5, 3);
  const enemy = makeConcreteUnit(state, SIDES.ENEMY, 'gaul_nervian', 4, 3);
  setOrder(player, 'zurueckfallen', null, 2);
  prepareCombat(state, [player, enemy]);
  const [round] = resolveRounds(state, 1);
  assert.deepEqual(position(round.find((unit) => unit.id === player.id)), [6, 3]);
  assert.deepEqual(position(round.find((unit) => unit.id === enemy.id)), [4, 3]);
  assert.equal(round.find((unit) => unit.id === player.id).hp, player.maxHp);
  assert.equal(round.find((unit) => unit.id === enemy.id).hp, enemy.maxHp);
});

test('Auftrag 33, Fall 8: Sturmangriff, Schilde hoch und frontale Halte-Wirkung', () => {
  const state = createCampaign({ seed: 3308 });
  const attacker = makeConcreteUnit(state, SIDES.PLAYER, 'rome_legionary', 5, 3, { hasAttacked: true });
  const target = makeConcreteUnit(state, SIDES.ENEMY, 'gaul_nervian', 4, 3);
  state.units = [attacker, target];
  assert.equal(computeDamage(attacker, target, state.units), 3);
  setOrder(attacker, 'sturmangriff', null, 1);
  assert.equal(computeDamage(attacker, target, state.units), 5);
  assert.equal(explainDamage(attacker, target, state.units).some((entry) => entry.key === 'sturmangriff'), true);
  clearOrder(attacker);
  setOrder(target, 'schilde_hoch');
  assert.equal(computeDamage(attacker, target, state.units), 2);
  assert.equal(explainDamage(attacker, target, state.units).some((entry) => entry.key === 'schilde_hoch'), true);
  setOrder(target, 'halten');
  assert.equal(computeDamage(attacker, target, state.units), 2);
  assert.equal(explainDamage(attacker, target, state.units).some((entry) => entry.key === 'hold' && entry.label === 'Steht fest'), true);
  attacker.row = 4;
  attacker.col = 2;
  assert.equal(computeDamage(attacker, target, state.units), 5);
  const explanation = explainDamage(attacker, target, state.units);
  assert.equal(explanation.some((entry) => entry.key === 'flank'), true);
  assert.equal(explanation.some((entry) => entry.key === 'hold'), false);
});

test('Auftrag 33, Fall 9: Ansporn und Schilde hoch bei Fernangriff', () => {
  const state = createCampaign({ seed: 3309 });
  const attacker = makeConcreteUnit(state, SIDES.PLAYER, 'rome_cretan_archer', 7, 3);
  const target = makeConcreteUnit(state, SIDES.ENEMY, 'gaul_nervian', 4, 3);
  state.units = [attacker, target];
  assert.equal(computeDamage(attacker, target, state.units), 2);
  setOrder(attacker, 'ansporn');
  assert.equal(computeDamage(attacker, target, state.units), 3);
  assert.equal(explainDamage(attacker, target, state.units).some((entry) => entry.key === 'ansporn'), true);
  clearOrder(attacker);
  setOrder(target, 'schilde_hoch');
  assert.equal(computeDamage(attacker, target, state.units), 1);
  assert.equal(explainDamage(attacker, target, state.units).some((entry) => entry.key === 'schilde_hoch'), true);
});

test('Auftrag 33, Fall 10: Stapel, Hand, drei Züge, Einheit-Limit und vollständige Rücknahme', () => {
  const state = createCampaign({ seed: 3310 });
  assert.equal(state.cards.player.deck.length, 26);
  assert.equal(state.cards.enemy.deck.length, 26);
  setManualInitiative(state);
  startBattle(state);
  assert.equal(state.phase, 'orders');
  assert.equal(state.cards.player.hand.length, HAND_SIZE);
  assert.equal(state.cards.enemy.hand.length, HAND_SIZE);
  forceHand(state, SIDES.PLAYER, ['halten', 'eilmarsch', 'sturmangriff', 'ansporn', 'schilde_hoch']);
  const units = state.units.filter((unit) => unit.side === SIDES.PLAYER);
  const before = JSON.stringify({ hand: state.cards.player.hand, units: state.units, plays: state.orders.plays });
  const first = state.cards.player.hand[0];
  const second = state.cards.player.hand[1];
  const third = state.cards.player.hand[2];
  assert.equal(canPlay(state, SIDES.PLAYER, { cardId: first.id, unitId: units[0].id, direction: null }), true);
  playCard(state, SIDES.PLAYER, { cardId: first.id, unitId: units[0].id, direction: null });
  undoCard(state, SIDES.PLAYER, first.id);
  assert.equal(JSON.stringify({ hand: state.cards.player.hand, units: state.units, plays: state.orders.plays }), before);
  playCard(state, SIDES.PLAYER, { cardId: first.id, unitId: units[0].id, direction: null });
  assert.equal(canPlay(state, SIDES.PLAYER, { cardId: second.id, unitId: units[0].id, direction: null }), false);
  playCard(state, SIDES.PLAYER, { cardId: second.id, unitId: units[1].id, direction: null });
  playCard(state, SIDES.PLAYER, { cardId: third.id, unitId: units[2].id, direction: null });
  assert.equal(state.orders.plays.player.length, CARD_PLAYS);
  assert.equal(canPlay(state, SIDES.PLAYER, { cardId: state.cards.player.hand[3].id, unitId: units[3].id, direction: null }), false);
  assert.equal(JSON.stringify(state.units), JSON.stringify(JSON.parse(before).units));
  undoCard(state, SIDES.PLAYER, second.id);
  assert.equal(state.orders.plays.player.length, 2);
  assert.equal(JSON.stringify(state.cards.player.hand), JSON.stringify(JSON.parse(before).hand));
  assert.equal(JSON.stringify(state.units), JSON.stringify(JSON.parse(before).units));
  playCard(state, SIDES.PLAYER, { cardId: second.id, unitId: units[1].id, direction: null });
  confirmOrders(state);
  assert.equal(state.phase, 'resolving');
  assert.equal(state.cards.player.hand.length, 2);
  assert.equal(state.orders.plays.player.length, 0);
  assert.equal(units[0].order.type, 'halten');
  assert.equal(units[1].order.type, 'eilmarsch');
  assert.equal(units[2].order.type, 'sturmangriff');
  beginOrders(state);
  assert.equal(state.cards.player.hand.length, HAND_SIZE);
  assert.equal(state.cards.player.hand.some((card) => card.key === 'ansporn'), true);
  assert.equal(state.cards.player.hand.some((card) => card.key === 'schilde_hoch'), true);
});

test('Versorgen heilt nur verwundete Einheiten ohne direkten Gegner und durchgehende Elefanten nehmen keine Karten an', () => {
  const state = createCampaign({ seed: 3311, enemyFaction: 'numidians' });
  setManualInitiative(state);
  startBattle(state);
  const player = state.units.find((unit) => unit.side === SIDES.PLAYER);
  const enemy = state.units.find((unit) => unit.side === SIDES.ENEMY);
  const elephant = makeConcreteUnit(state, SIDES.ENEMY, 'numidia_elephant', 2, 9);
  state.units.push(elephant);
  forceHand(state, SIDES.PLAYER, ['versorgen']);
  const card = state.cards.player.hand[0];
  player.hp = player.maxHp - 5;
  enemy.row = 0;
  enemy.col = 0;
  player.row = 12;
  player.col = 3;
  assert.equal(canPlay(state, SIDES.PLAYER, { cardId: card.id, unitId: player.id, direction: null }), true);
  playCard(state, SIDES.PLAYER, { cardId: card.id, unitId: player.id, direction: null });
  confirmOrders(state);
  assert.equal(player.hp, player.maxHp - 2);
  beginOrders(state);
  forceHand(state, SIDES.PLAYER, ['versorgen']);
  const second = state.cards.player.hand[0];
  enemy.row = player.row - 1;
  enemy.col = player.col;
  assert.equal(canPlay(state, SIDES.PLAYER, { cardId: second.id, unitId: player.id, direction: null }), false);
  forceHand(state, SIDES.ENEMY, ['eilmarsch']);
  elephant.rampageActive = true;
  assert.equal(canPlay(state, SIDES.ENEMY, { cardId: state.cards.enemy.hand[0].id, unitId: elephant.id, direction: null }), false);
});

test('Ein gesunder Elefant nimmt Eilmarsch an, ein durchgehender nicht', () => {
  const state = createCampaign({ seed: 3316, enemyFaction: 'numidians' });
  setManualInitiative(state);
  startBattle(state);
  const elephant = makeConcreteUnit(state, SIDES.ENEMY, 'numidia_elephant', 2, 9);
  state.units.push(elephant);
  forceHand(state, SIDES.ENEMY, ['eilmarsch']);
  const card = state.cards.enemy.hand[0];
  assert.equal(elephant.rampageActive, false);
  assert.equal(canPlay(state, SIDES.ENEMY, { cardId: card.id, unitId: elephant.id, direction: null }), true);
  elephant.rampageActive = true;
  assert.equal(canPlay(state, SIDES.ENEMY, { cardId: card.id, unitId: elephant.id, direction: null }), false);
});

test('Halten bleibt beim Pausenbeginn erhalten, andere Wirkungen enden und Weitermarschieren ist kostenlos', () => {
  const state = createCampaign({ seed: 3312 });
  const player = state.units.find((unit) => unit.side === SIDES.PLAYER);
  setOrder(player, 'halten');
  player.cardEffects.push({ type: 'eilmarsch', direction: null, steps: 0 });
  state.round = 6;
  beginOrders(state);
  assert.equal(hasCardEffect(player, 'halten'), true);
  assert.equal(hasCardEffect(player, 'eilmarsch'), false);
  const plays = state.orders.plays.player.length;
  assert.equal(releaseHold(state, player.id), true);
  assert.equal(hasCardEffect(player, 'halten'), false);
  assert.equal(state.orders.plays.player.length, plays);
});

test('Speichern und Laden mitten in einer Pause erhält Stapel, Hände, RNG und offenen Spielzug', () => {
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
  const state = createCampaign({ seed: 3313 });
  setManualInitiative(state);
  startBattle(state);
  const unit = state.units.find((candidate) => candidate.side === SIDES.PLAYER);
  const card = state.cards.player.hand.find((candidate) => candidate.key !== 'versorgen');
  const direction = card.key === 'schwenken' ? swingDirections(unit)[0] : null;
  playCard(state, SIDES.PLAYER, { cardId: card.id, unitId: unit.id, direction });
  const saved = saveSavedGame({ progress: createProgress(FACTION_ORDER), campaign: state }, storage);
  assert.equal(saved.ok, true);
  const raw = JSON.parse(values.get(STORAGE_KEY));
  assert.equal(raw.campaign.phase, 'orders');
  assert.equal(raw.campaign.orders.plays.player.length, 1);
  const loaded = loadSavedGame(storage).data.campaign;
  assert.equal(loaded.phase, 'orders');
  assert.equal(loaded.cardRngState, state.cardRngState);
  assert.deepEqual(loaded.cards, state.cards);
  assert.deepEqual(loaded.orders, state.orders);
  confirmOrders(loaded);
  assert.equal(loaded.phase, 'resolving');
  assert.equal(loaded.units.find((candidate) => candidate.id === unit.id).order.type, card.key);
});

test('Simulationspausen enden Wirkungen vor Runde 6, ohne neue Karten zu ziehen', () => {
  const state = createCampaign({ seed: 3314 });
  const player = state.units.find((unit) => unit.side === SIDES.PLAYER);
  setOrder(player, 'eilmarsch');
  state.round = 5;
  state.phase = 'resolving';
  state.skipOrderPauses = true;
  const deck = state.cards.player.deck.length;
  const hand = state.cards.player.hand.length;
  resolveCombatRound(state);
  assert.equal(state.round, 6);
  assert.equal(state.phase, 'resolving');
  assert.equal(hasCardEffect(player, 'eilmarsch'), false);
  assert.equal(state.cards.player.deck.length, deck);
  assert.equal(state.cards.player.hand.length, hand);
});

test('Jede Partie mischt beide vollen Stapel mit eigenem gespeichertem RNG neu', () => {
  const state = createCampaign({ seed: 3315 });
  const firstPlayer = state.cards.player.deck.map((card) => card.key).join('|');
  const firstEnemy = state.cards.enemy.deck.map((card) => card.key).join('|');
  const cardRngState = state.cardRngState;
  resetCardDecks(state);
  assert.equal(state.cards.player.deck.length, 26);
  assert.equal(state.cards.enemy.deck.length, 26);
  assert.notEqual(state.cardRngState, cardRngState);
  assert.equal(typeof firstPlayer, 'string');
  assert.equal(typeof firstEnemy, 'string');
  assert.equal(state.cards.player.deck.map((card) => card.key).sort().join('|'), state.cards.enemy.deck.map((card) => card.key).sort().join('|'));
});
