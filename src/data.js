export const BOARD_SIZE = 12;
export const DEPLOYMENT_ROWS = 3;
export const MAX_COMBAT_ROUNDS = 12;
export const MAX_UNITS_PER_SIDE = 8;
export const MAX_BATTLES = 10;
export const MAX_LEVEL = 5;
export const XP_PER_KILL = 10;
export const LEVEL_THRESHOLDS = Object.freeze([0, 20, 50, 90, 140]);
export const LEVEL_DAMAGE_BONUS = Object.freeze([0, 0, 1, 1, 2]);
export const CLASS_ADVANTAGE = Object.freeze({
  heavy: 'cavalry',
  cavalry: 'archer',
  archer: 'light',
  light: 'heavy'
});
export const CLASS_ADVANTAGE_DAMAGE = 1;
export const MARCH_MARGIN = 2;
export const ROSTER_RECIPE = Object.freeze(['light', 'light', 'heavy', 'heavy', 'archer', 'archer', 'cavalry', 'cavalry']);

export const SIDES = Object.freeze({
  PLAYER: 'player',
  ENEMY: 'enemy'
});

export const DEFAULT_DIFFICULTY = 'normal';
export const DIFFICULTY_ORDER = Object.freeze(['easy', 'normal', 'hard']);
export const DIFFICULTIES = Object.freeze({
  easy: Object.freeze({ label: 'Leicht', randomTries: 8, improveTries: 12, diceTrials: 1, swap: false, exactBonus: false }),
  normal: Object.freeze({ label: 'Normal', randomTries: 15, improveTries: 45, diceTrials: 1, swap: true, exactBonus: false }),
  hard: Object.freeze({ label: 'Schwer', randomTries: 60, improveTries: 180, diceTrials: 2, swap: true, exactBonus: true })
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
    description: 'Schnelle Plänkler für die vorderste Linie und die Flanken.'
  }),
  heavy: Object.freeze({
    name: 'Schwere Infanterie',
    shortName: 'Schwer',
    icon: 'SI',
    hp: 10,
    damage: 3,
    range: 1,
    movement: 1,
    description: 'Robuste Fronttruppe für das Zentrum.'
  }),
  archer: Object.freeze({
    name: 'Fernkämpfer',
    shortName: 'Fern',
    icon: 'FE',
    hp: 5,
    damage: 2,
    range: 3,
    movement: 1,
    description: 'Fernkämpfer hinter der eigenen Frontlinie.'
  }),
  cavalry: Object.freeze({
    name: 'Kavallerie',
    shortName: 'Kavallerie',
    icon: 'KA',
    hp: 8,
    damage: 3,
    range: 1,
    movement: 2,
    description: 'Mobile Reserve für Durchbrüche und Flanken.'
  })
});

export function levelForXp(xp) {
  let level = 1;
  for (let index = 1; index < LEVEL_THRESHOLDS.length; index += 1) {
    if (xp >= LEVEL_THRESHOLDS[index]) {
      level = index + 1;
    }
  }
  return Math.min(level, MAX_LEVEL);
}

export function getNextLevelXp(xp) {
  const level = levelForXp(xp);
  return level >= MAX_LEVEL ? null : LEVEL_THRESHOLDS[level];
}

export function isDeploymentRow(side, row) {
  if (side === SIDES.ENEMY) {
    return row >= 0 && row < DEPLOYMENT_ROWS;
  }
  return row >= BOARD_SIZE - DEPLOYMENT_ROWS && row < BOARD_SIZE;
}

export function getFormationPosition(side, type, variant) {
  const formation = {
    light: [{ row: 2, col: 3 }, { row: 2, col: 8 }],
    heavy: [{ row: 1, col: 5 }, { row: 1, col: 6 }],
    archer: [{ row: 0, col: 5 }, { row: 0, col: 6 }],
    cavalry: [{ row: 1, col: 4 }, { row: 1, col: 7 }]
  };
  const position = formation[type][variant];
  return {
    row: side === SIDES.ENEMY ? position.row : BOARD_SIZE - 1 - position.row,
    col: position.col
  };
}
