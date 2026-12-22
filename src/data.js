export const BOARD_SIZE = 8;
export const HAND_SIZE = 6;
export const DEPLOYMENT_ACTIONS = 8;
export const MAX_COMBAT_ROUNDS = 5;
export const MAX_UNITS_PER_SIDE = 8;
export const MAX_LEVEL = 3;

export const SIDES = Object.freeze({
  PLAYER: 'player',
  ENEMY: 'enemy'
});

export const SIDE_NAMES = Object.freeze({
  player: 'Römer',
  enemy: 'Gallier'
});

export const UNIT_TYPES = Object.freeze({
  light: Object.freeze({
    name: 'Leichte Infanterie',
    shortName: 'Leicht',
    icon: 'LI',
    hp: 6,
    damage: 2,
    range: 1,
    movement: 1,
    description: 'Ausgewogene Nahkampftruppe für die Front.'
  }),
  heavy: Object.freeze({
    name: 'Schwere Infanterie',
    shortName: 'Schwer',
    icon: 'SI',
    hp: 10,
    damage: 3,
    range: 1,
    movement: 1,
    description: 'Robuste Fronttruppe mit vielen Lebenspunkten und hohem Schaden.'
  }),
  archer: Object.freeze({
    name: 'Bogenschützen',
    shortName: 'Bogen',
    icon: 'BO',
    hp: 5,
    damage: 2,
    range: 3,
    movement: 1,
    description: 'Greift Ziele bis zu drei Felder entfernt an.'
  }),
  cavalry: Object.freeze({
    name: 'Kavallerie',
    shortName: 'Kavallerie',
    icon: 'KA',
    hp: 8,
    damage: 3,
    range: 1,
    movement: 2,
    description: 'Bewegt sich bis zu zwei Felder pro Runde.'
  })
});

export const CARD_TYPES = Object.freeze({
  light: Object.freeze({ kind: 'unit', unitType: 'light' }),
  heavy: Object.freeze({ kind: 'unit', unitType: 'heavy' }),
  archer: Object.freeze({ kind: 'unit', unitType: 'archer' }),
  cavalry: Object.freeze({ kind: 'unit', unitType: 'cavalry' }),
  flank: Object.freeze({
    kind: 'command',
    name: 'Flankenbefehl',
    icon: '↔',
    description: 'Verschiebt eine eigene Einheit um ein Feld nach links oder rechts.'
  }),
  upgrade: Object.freeze({
    kind: 'command',
    name: 'Training',
    icon: '↑',
    description: 'Verbessert eine eigene Einheit bis zur maximalen Stufe 3.'
  })
});

export const DECK_RECIPE = Object.freeze([
  'light',
  'light',
  'heavy',
  'heavy',
  'archer',
  'archer',
  'cavalry',
  'cavalry',
  'flank',
  'upgrade'
]);

export function getUnitStats(unit) {
  const base = UNIT_TYPES[unit.type];
  return {
    ...base,
    maxHp: unit.maxHp,
    damage: base.damage + unit.level - 1
  };
}

export function getCardDetails(card) {
  const definition = CARD_TYPES[card.type];
  if (definition.kind === 'unit') {
    const unit = UNIT_TYPES[definition.unitType];
    return {
      ...definition,
      name: unit.name,
      icon: unit.icon,
      description: unit.description
    };
  }
  return definition;
}
