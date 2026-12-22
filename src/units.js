import { LEVEL_DAMAGE_BONUS, UNIT_TYPES } from './data.js';

function defineUnit(key, faction, type) {
  const base = UNIT_TYPES[type];
  return Object.freeze({
    key,
    faction,
    type,
    name: base.name,
    shortName: base.shortName,
    hp: base.hp,
    damage: base.damage,
    range: base.range,
    movement: base.movement,
    ability: null,
    description: base.description
  });
}

export const UNITS = Object.freeze({
  rome_javelin: defineUnit('rome_javelin', 'rome', 'light'),
  rome_legionary: defineUnit('rome_legionary', 'rome', 'heavy'),
  rome_cretan_archer: defineUnit('rome_cretan_archer', 'rome', 'archer'),
  rome_gallic_rider: defineUnit('rome_gallic_rider', 'rome', 'cavalry'),
  gaul_javelin: defineUnit('gaul_javelin', 'gauls', 'light'),
  gaul_warrior: defineUnit('gaul_warrior', 'gauls', 'heavy'),
  gaul_archer: defineUnit('gaul_archer', 'gauls', 'archer'),
  gaul_noble_rider: defineUnit('gaul_noble_rider', 'gauls', 'cavalry')
});

export function getUnitDef(unit) {
  return unit.unitKey ? UNITS[unit.unitKey] : UNIT_TYPES[unit.type];
}

export function getMaxHp(unit) {
  return getUnitDef(unit).hp + (unit.level - 1) * 2;
}

export function getUnitStats(unit) {
  const base = getUnitDef(unit);
  return {
    ...base,
    maxHp: unit.maxHp ?? getMaxHp(unit),
    damage: (unit.damage ?? base.damage) + LEVEL_DAMAGE_BONUS[unit.level - 1],
    range: unit.range ?? base.range,
    movement: unit.movement ?? base.movement
  };
}
