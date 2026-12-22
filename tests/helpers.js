import { UNIT_TYPES } from '../src/data.js';

export function makeUnit(id, side, type, row, col, overrides = {}) {
  const base = UNIT_TYPES[type];
  return {
    id,
    side,
    type,
    row,
    col,
    level: 1,
    hp: base.hp,
    maxHp: base.hp,
    ...overrides
  };
}

export function takeCard(state, side, type) {
  const collections = [state.hands[side], state.decks[side], state.discard[side]];
  for (const collection of collections) {
    const index = collection.findIndex((card) => card.type === type);
    if (index !== -1) {
      if (collection === state.hands[side]) {
        return collection[index];
      }
      const [card] = collection.splice(index, 1);
      state.hands[side].push(card);
      return card;
    }
  }
  throw new Error(`Keine Testkarte vom Typ ${type} gefunden.`);
}

export function totalCards(state, side) {
  return state.hands[side].length + state.decks[side].length + state.discard[side].length;
}
