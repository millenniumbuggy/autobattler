export const BOARD_ROWS = 16;
export const BOARD_COLS = 10;
export const RULES_VERSION = 4;
export const DEPLOYMENT_ROWS = 3;
export const MAX_COMBAT_ROUNDS = 20;
export const MAX_UNITS_PER_SIDE = 8;
export const KADER_SIZE = 12;
export const MAX_BATTLES = 10;
export const MAX_LEVEL = 5;
export const XP_PER_KILL = 10;
export const LEVEL_THRESHOLDS = Object.freeze([0, 20, 50, 90, 140]);
export const LEVEL_DAMAGE_BONUS = Object.freeze([0, 0, 1, 1, 2]);
export const CHARGE_DISTANCE = 4;
export const ROMAN_CLASS_MIN = 1;
export const ROMAN_CLASS_MAX = 5;
export const VETERAN_XP_CAP = 50;
export const VETERAN_NAMES = Object.freeze({
  heavy: Object.freeze(['Titus Pullo', 'Lucius Vorenus', 'Publius Sextius Baculus', 'Cassius Scaeva', 'Gaius Crastinus']),
  light: Object.freeze(['Lucius Fabius', 'Marcus Petronius', 'Quintus Lucanius', 'Titus Balventius']),
  cavalry: Object.freeze(['Gaius Volusenus', 'Quintus Atius Varus', 'Lucius Aemilius', 'Piso der Aquitanier']),
  archer: Object.freeze(['Kydon', 'Nikandros', 'Aristion', 'Dexion'])
});

export const SIDES = Object.freeze({
  PLAYER: 'player',
  ENEMY: 'enemy'
});

export const DEFAULT_DIFFICULTY = 'normal';
export const DIFFICULTY_ORDER = Object.freeze(['easy', 'normal', 'hard']);
export const DIFFICULTIES = Object.freeze({
  easy: Object.freeze({ label: 'Leicht', randomTries: 8, improveTries: 12, diceTrials: 1, bonusSamples: 0 }),
  normal: Object.freeze({ label: 'Normal', randomTries: 24, improveTries: 72, diceTrials: 1, bonusSamples: 4 }),
  hard: Object.freeze({ label: 'Schwer', randomTries: 60, improveTries: 180, diceTrials: 1, bonusSamples: 32 })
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
  return row >= BOARD_ROWS - DEPLOYMENT_ROWS && row < BOARD_ROWS;
}

export function getRomanClassCounts(units) {
  const counts = Object.fromEntries(Object.keys(UNIT_TYPES).map((type) => [type, 0]));
  for (const unit of units) {
    counts[unit.type] += 1;
  }
  return counts;
}

export function getRomanClassChangeError(units, unit, definition) {
  if (unit.type === definition.type) {
    return null;
  }
  const counts = getRomanClassCounts(units);
  counts[unit.type] -= 1;
  counts[definition.type] += 1;
  if (counts[unit.type] < ROMAN_CLASS_MIN) {
    return 'Jede Klasse braucht mindestens eine Einheit.';
  }
  if (counts[definition.type] > ROMAN_CLASS_MAX) {
    return 'Höchstens fünf Einheiten je Klasse.';
  }
  return null;
}

export function getStandardFormation(units) {
  const byType = Object.fromEntries(Object.keys(UNIT_TYPES).map((type) => [
    type,
    units.filter((unit) => unit.type === type)
  ]));
  const formation = new Map();
  const place = (unit, row, preferredCol) => {
    const used = new Set([...formation.values()]
      .filter((position) => position.row === row)
      .map((position) => position.col));
    const valid = Number.isInteger(preferredCol) && preferredCol >= 0 && preferredCol < BOARD_COLS && !used.has(preferredCol);
    const col = valid ? preferredCol : Array.from({ length: BOARD_COLS }, (_, index) => index).find((index) => !used.has(index));
    formation.set(unit.id, { row, col });
  };
  const heavyStart = Math.floor((BOARD_COLS - byType.heavy.length) / 2);
  const archerStart = Math.floor((BOARD_COLS - byType.archer.length) / 2);
  byType.heavy.forEach((unit, index) => {
    place(unit, 14, heavyStart + index);
  });
  byType.archer.forEach((unit, index) => {
    place(unit, 15, archerStart + index);
  });
  byType.cavalry.forEach((unit, index) => {
    const offset = Math.floor(index / 2);
    const col = index % 2 === 0
      ? heavyStart - 1 - offset
      : heavyStart + byType.heavy.length + offset;
    place(unit, 14, col);
  });
  const lightColumns = [3, 6, 2, 7];
  byType.light.forEach((unit, index) => {
    place(unit, 13, lightColumns[index]);
  });
  return formation;
}
