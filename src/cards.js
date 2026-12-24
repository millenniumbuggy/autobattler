import { BOARD_COLS, BOARD_ROWS, CARD_PLAYS, HAND_SIZE, PHASE_ROUNDS, SIDES } from './data.js';
import { directionOffset } from './formations.js';
import { getUnitDef, getUnitStats } from './units.js';

export const CARD_DEFINITIONS = Object.freeze({
  schwenken: Object.freeze({ name: 'Schwenken', count: 8, frame: Object.freeze([0, 0]), text: 'Bis zu 3 Felder nach links oder rechts, danach geradeaus.' }),
  halten: Object.freeze({ name: 'Halten', count: 3, frame: Object.freeze([1, 0]), text: 'Stehen bleiben; frontal aus Abstand 1 gibt es 1 weniger Schaden.' }),
  eilmarsch: Object.freeze({ name: 'Eilmarsch', count: 3, frame: Object.freeze([2, 0]), text: 'Bis zur nächsten Pause 1 Bewegung mehr.' }),
  zurueckfallen: Object.freeze({ name: 'Zurückfallen', count: 2, frame: Object.freeze([3, 0]), text: 'Bis zu 2 Felder zurück, danach bis zur Pause warten.' }),
  sturmangriff: Object.freeze({ name: 'Sturmangriff', count: 3, frame: Object.freeze([4, 0]), text: 'Der nächste Nahangriff macht 2 Schaden mehr.' }),
  ansporn: Object.freeze({ name: 'Ansporn', count: 3, frame: Object.freeze([5, 0]), text: 'Die Einheit und ihre vier Nachbarn machen 1 Schaden mehr.' }),
  schilde_hoch: Object.freeze({ name: 'Schilde hoch', count: 2, frame: Object.freeze([6, 0]), text: '2 weniger Fern- und 1 weniger Nahkampfschaden.' }),
  versorgen: Object.freeze({ name: 'Versorgen', count: 2, frame: Object.freeze([7, 0]), text: 'Heilt 3 LP, wenn kein Gegner direkt danebensteht.' })
});

export const CARD_KEYS = Object.freeze(Object.keys(CARD_DEFINITIONS));

function addLog(state, message, tone = 'info') {
  if (state.logEnabled === false) {
    return;
  }
  state.log.push({ battle: state.battleNumber, round: state.round, message, tone });
  if (state.log.length > 100) {
    state.log.splice(0, state.log.length - 100);
  }
}

function cardRandom(state) {
  state.cardRngState = (Math.imul(state.cardRngState, 1664525) + 1013904223) >>> 0;
  return state.cardRngState / 4294967296;
}

function shuffledDeck(state, side) {
  let index = 0;
  const deck = CARD_KEYS.flatMap((key) => Array.from({ length: CARD_DEFINITIONS[key].count }, () => ({
    id: `card-${side}-${index++}`,
    key
  })));
  for (let right = deck.length - 1; right > 0; right -= 1) {
    const left = Math.floor(cardRandom(state) * (right + 1));
    [deck[left], deck[right]] = [deck[right], deck[left]];
  }
  return deck;
}

export function resetCardDecks(state) {
  if (!Number.isFinite(state.cardRngState)) {
    state.cardRngState = (state.rngState ?? 1) >>> 0;
  }
  state.cards = Object.fromEntries([SIDES.PLAYER, SIDES.ENEMY].map((side) => [side, {
    deck: shuffledDeck(state, side),
    hand: []
  }]));
  state.orders = { number: 0, plays: { player: [], enemy: [] } };
}

function ensureCardState(state) {
  if (!state.cards || !state.orders) {
    resetCardDecks(state);
  }
  if (!Number.isFinite(state.cardRngState)) {
    state.cardRngState = (state.rngState ?? 1) >>> 0;
  }
  state.orders.plays ??= { player: [], enemy: [] };
  for (const side of [SIDES.PLAYER, SIDES.ENEMY]) {
    state.orders.plays[side] ??= [];
    state.cards[side] ??= { deck: shuffledDeck(state, side), hand: [] };
    state.cards[side].deck ??= [];
    state.cards[side].hand ??= [];
  }
}

export function hasCardEffect(unit, type) {
  return unit?.order?.type === type || (unit?.cardEffects ?? []).some((effect) => effect.type === type);
}

export function clearCardEffect(unit, type) {
  if (unit.order?.type === type) {
    unit.order = null;
  }
  if (unit.cardEffects) {
    unit.cardEffects = unit.cardEffects.filter((effect) => effect.type !== type);
  }
}

export function endOrderEffects(state) {
  for (const unit of state.units) {
    const effects = (unit.cardEffects ?? []).filter((effect) => effect.type === 'halten');
    if (unit.order?.type === 'halten' && !effects.some((effect) => effect.type === 'halten')) {
      effects.push({ ...unit.order });
    }
    unit.cardEffects = effects;
    unit.order = unit.order?.type === 'halten' ? unit.order : effects[0] ?? null;
  }
}

export function beginOrders(state) {
  ensureCardState(state);
  endOrderEffects(state);
  state.orders.number += 1;
  state.orders.plays = { player: [], enemy: [] };
  for (const side of [SIDES.PLAYER, SIDES.ENEMY]) {
    const cards = state.cards[side];
    while (cards.hand.length < HAND_SIZE && cards.deck.length > 0) {
      cards.hand.push(cards.deck.shift());
    }
  }
  state.phase = 'orders';
  addLog(state, `Befehlspause ${state.orders.number} vor Runde ${state.round}.`);
  return state.orders;
}

function livingUnit(state, side, unitId) {
  return state.units.find((unit) => unit.id === unitId && unit.side === side && unit.hp > 0) ?? null;
}

function isElephant(unit) {
  return unit.ability?.id === 'rampage' || getUnitDef(unit).ability?.id === 'rampage';
}

function adjacentOpponent(state, unit) {
  return state.units.some((candidate) => candidate.hp > 0 && candidate.side !== unit.side &&
    Math.abs(candidate.row - unit.row) + Math.abs(candidate.col - unit.col) === 1);
}

function canSupply(unit) {
  return unit.hp < getUnitStats(unit).maxHp;
}

export function swingDirections(unit) {
  return ['links', 'rechts'].filter((direction) => {
    const offset = directionOffset(unit.side, direction);
    const row = unit.row + offset.row;
    const col = unit.col + offset.col;
    return row >= 0 && row < BOARD_ROWS && col >= 0 && col < BOARD_COLS;
  });
}

export function canTargetCard(state, side, cardId, unitId) {
  if (!state || state.phase !== 'orders' || ![SIDES.PLAYER, SIDES.ENEMY].includes(side)) {
    return false;
  }
  ensureCardState(state);
  const card = state.cards[side].hand.find((candidate) => candidate.id === cardId);
  const unit = livingUnit(state, side, unitId);
  const plays = state.orders.plays[side];
  if (!card || !unit || !CARD_DEFINITIONS[card.key] || plays.length >= CARD_PLAYS ||
    plays.some((play) => play.cardId === cardId || play.unitId === unitId) || isElephant(unit)) {
    return false;
  }
  if (card.key === 'versorgen' && (!canSupply(unit) || adjacentOpponent(state, unit))) {
    return false;
  }
  return card.key !== 'schwenken' || swingDirections(unit).length > 0;
}

export function canPlay(state, side, play) {
  if (!canTargetCard(state, side, play?.cardId, play?.unitId)) {
    return false;
  }
  const card = state.cards[side].hand.find((candidate) => candidate.id === play.cardId);
  if (card.key !== 'schwenken') {
    return true;
  }
  const unit = livingUnit(state, side, play.unitId);
  return ['links', 'rechts'].includes(play.direction) && swingDirections(unit).includes(play.direction);
}

export function playCard(state, side, play) {
  if (!canPlay(state, side, play)) {
    throw new Error('Dieser Befehl ist für die Einheit jetzt nicht möglich.');
  }
  const card = state.cards[side].hand.find((candidate) => candidate.id === play.cardId);
  const unit = livingUnit(state, side, play.unitId);
  const normalized = {
    cardId: card.id,
    unitId: unit.id,
    direction: card.key === 'schwenken' ? play.direction : null
  };
  state.orders.plays[side].push(normalized);
  return {
    play: normalized,
    card,
    unit,
    message: `${CARD_DEFINITIONS[card.key].name} für ${getUnitDef(unit).shortName} vorgemerkt.`
  };
}

export function undoCard(state, side, cardId) {
  if (!state || state.phase !== 'orders' || ![SIDES.PLAYER, SIDES.ENEMY].includes(side)) {
    throw new Error('Befehle können nur in der Befehlspause zurückgenommen werden.');
  }
  const plays = state.orders.plays[side];
  const index = plays.findIndex((play) => play.cardId === cardId);
  if (index < 0) {
    throw new Error('Diese Karte wurde nicht gespielt.');
  }
  const [play] = plays.splice(index, 1);
  const card = state.cards[side].hand.find((candidate) => candidate.id === cardId);
  return { play, card, message: `${CARD_DEFINITIONS[card.key].name} zurückgenommen.` };
}

export function releaseHold(state, unitId) {
  if (!state || state.phase !== 'orders') {
    return false;
  }
  const unit = state.units.find((candidate) => candidate.id === unitId && candidate.hp > 0);
  if (!unit || !hasCardEffect(unit, 'halten')) {
    return false;
  }
  clearCardEffect(unit, 'halten');
  const side = unit.side === SIDES.PLAYER ? 'Rom' : 'Gegner';
  addLog(state, `${side}: ${getUnitDef(unit).shortName} marschiert weiter.`, unit.side);
  return true;
}

function effectFor(play, card) {
  const steps = {
    schwenken: 3,
    zurueckfallen: 2,
    sturmangriff: 1
  };
  return {
    type: card.key,
    direction: card.key === 'schwenken' ? play.direction : null,
    steps: steps[card.key] ?? 0
  };
}

function applyDirectEffect(unit, card, effect) {
  if (['schwenken', 'eilmarsch', 'zurueckfallen'].includes(card.key)) {
    clearCardEffect(unit, 'halten');
    unit.order = effect;
  } else if (unit.order?.type !== 'halten') {
    unit.order = effect;
  }
  unit.cardEffects ??= [];
  unit.cardEffects.push(effect);
}

function applyPlay(state, side, play) {
  const card = state.cards[side].hand.find((candidate) => candidate.id === play.cardId);
  const unit = livingUnit(state, side, play.unitId);
  if (!card || !unit || !CARD_DEFINITIONS[card.key]) {
    throw new Error('Ein bestätigter Befehl ist nicht mehr gültig.');
  }
  if (card.key === 'schwenken' && !swingDirections(unit).includes(play.direction)) {
    throw new Error('Die Schwenkrichtung ist nicht mehr gültig.');
  }
  if (card.key === 'versorgen' && (!canSupply(unit) || adjacentOpponent(state, unit))) {
    throw new Error('Versorgen ist für diese Einheit nicht mehr gültig.');
  }
  const effect = effectFor(play, card);
  applyDirectEffect(unit, card, effect);
  if (card.key === 'versorgen') {
    unit.hp = Math.min(getUnitStats(unit).maxHp, unit.hp + 3);
  }
  if (card.key === 'ansporn') {
    for (const [rowOffset, colOffset] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const neighbor = state.units.find((candidate) => candidate.hp > 0 && candidate.side === side &&
        candidate.row === unit.row + rowOffset && candidate.col === unit.col + colOffset);
      if (neighbor) {
        neighbor.cardEffects ??= [];
        neighbor.cardEffects.push({ type: 'ansporn', direction: null, steps: 0 });
      }
    }
  }
}

export function confirmOrders(state) {
  if (!state || state.phase !== 'orders') {
    throw new Error('Befehle können nur in der Befehlspause bestätigt werden.');
  }
  ensureCardState(state);
  const confirmed = {
    player: state.orders.plays.player.map((play) => ({ ...play })),
    enemy: state.orders.plays.enemy.map((play) => ({ ...play }))
  };
  for (const side of [SIDES.PLAYER, SIDES.ENEMY]) {
    for (const play of state.orders.plays[side]) {
      const card = state.cards[side].hand.find((candidate) => candidate.id === play.cardId);
      const unit = livingUnit(state, side, play.unitId);
      applyPlay(state, side, play);
      const direction = play.direction ? ` (${play.direction})` : '';
      const sideName = side === SIDES.PLAYER ? 'Rom' : 'Gegner';
      addLog(state, `${sideName}: ${CARD_DEFINITIONS[card.key].name} für ${getUnitDef(unit).shortName}${direction}.`, side);
    }
    const playedIds = new Set(state.orders.plays[side].map((play) => play.cardId));
    state.cards[side].hand = state.cards[side].hand.filter((card) => !playedIds.has(card.id));
  }
  state.orders.plays = { player: [], enemy: [] };
  state.phase = 'resolving';
  addLog(state, `Befehle bestätigt: Rom ${confirmed.player.length}, Gegner ${confirmed.enemy.length}.`);
  return confirmed;
}

export function isOrderRound(round) {
  return Number.isInteger(round) && round >= 1 && (round - 1) % PHASE_ROUNDS === 0;
}
