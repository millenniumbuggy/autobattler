import { LEVEL_DAMAGE_BONUS, UNIT_TYPES } from './data.js';

function defineUnit(key, faction, type, overrides = {}) {
  const base = UNIT_TYPES[type];
  return Object.freeze({
    key,
    faction,
    type,
    name: overrides.name ?? base.name,
    shortName: overrides.shortName ?? base.shortName,
    hp: overrides.hp ?? base.hp,
    damage: overrides.damage ?? base.damage,
    range: overrides.range ?? base.range,
    movement: overrides.movement ?? base.movement,
    ability: overrides.ability ? Object.freeze({ ...overrides.ability }) : null,
    abilityName: overrides.abilityName ?? null,
    description: overrides.description ?? base.description,
    largeShield: overrides.largeShield ?? false
  });
}

export const UNITS = Object.freeze({
  rome_javelin: defineUnit('rome_javelin', 'rome', 'light', {
    name: 'Hilfstruppen-Speerwerfer',
    shortName: 'Speerwerfer',
    hp: 7,
    damage: 2,
    range: 2,
    movement: 1,
    ability: { id: 'skirmish' },
    description: 'Werfen aus der Distanz und weichen aus. Gut gegen schwere Infanterie.'
  }),
  rome_antesignani: defineUnit('rome_antesignani', 'rome', 'light', {
    name: 'Antesignani',
    shortName: 'Vorkämpfer',
    hp: 8,
    damage: 3,
    range: 1,
    movement: 1,
    ability: { id: 'escort' },
    description: 'Junge, leicht gerüstete Kämpfer. Stark direkt neben eigener Kavallerie.'
  }),
  rome_legionary: defineUnit('rome_legionary', 'rome', 'heavy', {
    name: 'Legionäre',
    shortName: 'Legionär',
    hp: 10,
    damage: 3,
    range: 1,
    movement: 1,
    ability: { id: 'salvo', bonus: 1 },
    description: 'Werfen das Pilum und greifen dann mit dem Schwert an.',
    largeShield: true
  }),
  rome_fourth_line: defineUnit('rome_fourth_line', 'rome', 'heavy', {
    name: 'Kohorte der vierten Linie',
    shortName: 'Vierte Linie',
    hp: 11,
    damage: 3,
    range: 1,
    movement: 1,
    ability: { id: 'brace' },
    description: 'Caesars Reserve von Pharsalos. Stoppt Reiter und Anstürme.'
  }),
  rome_cretan_archer: defineUnit('rome_cretan_archer', 'rome', 'archer', {
    name: 'Kretische Bogenschützen',
    shortName: 'Kreter',
    hp: 4,
    damage: 2,
    range: 4,
    movement: 1,
    description: 'Größte Reichweite im Spiel, aber zerbrechlich.'
  }),
  rome_balearic_slinger: defineUnit('rome_balearic_slinger', 'rome', 'archer', {
    name: 'Balearische Schleuderer',
    shortName: 'Balearer',
    hp: 5,
    damage: 2,
    range: 3,
    movement: 1,
    ability: { id: 'lead' },
    description: 'Bleigeschosse durchschlagen schwere Rüstung.'
  }),
  rome_gallic_rider: defineUnit('rome_gallic_rider', 'rome', 'cavalry', {
    name: 'Gallische Hilfsreiter',
    shortName: 'Gall. Reiter',
    hp: 7,
    damage: 3,
    range: 1,
    movement: 2,
    ability: { id: 'charge', bonus: 1 },
    description: 'Harter erster Stoß aus der Bewegung.'
  }),
  rome_german_rider: defineUnit('rome_german_rider', 'rome', 'cavalry', {
    name: 'Germanische Söldnerreiter',
    shortName: 'Germ. Reiter',
    hp: 7,
    damage: 3,
    range: 1,
    movement: 2,
    ability: { id: 'dismount' },
    description: 'Steigen nach dem ersten Angriff ab und halten lange stand.'
  }),
  gaul_javelin: defineUnit('gaul_javelin', 'gauls', 'light', {
    name: 'Gallische Speerwerfer',
    shortName: 'Speerwerfer',
    hp: 6,
    damage: 2,
    range: 2,
    movement: 1,
    ability: { id: 'skirmish' }
  }),
  gaul_warrior: defineUnit('gaul_warrior', 'gauls', 'heavy', {
    name: 'Stammeskrieger',
    shortName: 'Krieger',
    hp: 10,
    damage: 3,
    range: 1,
    movement: 1,
    ability: { id: 'cover' },
    largeShield: true
  }),
  gaul_nervian: defineUnit('gaul_nervian', 'gauls', 'heavy', {
    name: 'Nervische Krieger',
    shortName: 'Nervier',
    hp: 11,
    damage: 3,
    range: 1,
    movement: 1,
    ability: { id: 'frenzy', bonus: 2 },
    largeShield: true
  }),
  gaul_archer: defineUnit('gaul_archer', 'gauls', 'archer', {
    name: 'Gallische Bogenschützen',
    shortName: 'Bogenschütze',
    hp: 5,
    damage: 2,
    range: 3,
    movement: 1
  }),
  gaul_noble_rider: defineUnit('gaul_noble_rider', 'gauls', 'cavalry', {
    name: 'Adelsreiter',
    shortName: 'Adelsreiter',
    hp: 8,
    damage: 3,
    range: 1,
    movement: 2,
    ability: { id: 'charge', bonus: 1 }
  }),
  german_runner: defineUnit('german_runner', 'germans', 'light', {
    name: 'Begleitläufer',
    shortName: 'Läufer',
    hp: 8,
    damage: 3,
    range: 1,
    movement: 1,
    ability: { id: 'escort' }
  }),
  german_spearman: defineUnit('german_spearman', 'germans', 'heavy', {
    name: 'Suebische Speerträger',
    shortName: 'Speerträger',
    hp: 12,
    damage: 3,
    range: 1,
    movement: 1,
    ability: { id: 'brace' }
  }),
  german_thrower: defineUnit('german_thrower', 'germans', 'archer', {
    name: 'Framenwerfer',
    shortName: 'Framenwerfer',
    hp: 8,
    damage: 3,
    range: 2,
    movement: 1
  }),
  german_rider: defineUnit('german_rider', 'germans', 'cavalry', {
    name: 'Suebische Reiter',
    shortName: 'Suebenreiter',
    hp: 11,
    damage: 3,
    range: 1,
    movement: 2,
    ability: { id: 'dismount' }
  }),
  briton_warrior: defineUnit('briton_warrior', 'britons', 'light', {
    name: 'Waidkrieger',
    shortName: 'Waidkrieger',
    hp: 7,
    damage: 3,
    range: 1,
    movement: 1,
    ability: { id: 'cover' },
    abilityName: 'Lockere Ordnung'
  }),
  briton_noble: defineUnit('briton_noble', 'britons', 'heavy', {
    name: 'Adelsgefolge',
    shortName: 'Gefolgsmann',
    hp: 10,
    damage: 3,
    range: 1,
    movement: 1,
    largeShield: true
  }),
  briton_slinger: defineUnit('briton_slinger', 'britons', 'archer', {
    name: 'Hügelfort-Schleuderer',
    shortName: 'Schleuderer',
    hp: 5,
    damage: 2,
    range: 3,
    movement: 1
  }),
  briton_chariot: defineUnit('briton_chariot', 'britons', 'cavalry', {
    name: 'Streitwagen',
    shortName: 'Streitwagen',
    hp: 6,
    damage: 3,
    range: 2,
    movement: 2,
    ability: { id: 'dismount' }
  }),
  pompey_thracian: defineUnit('pompey_thracian', 'pompeians', 'light', {
    name: 'Thrakische Söldner',
    shortName: 'Thraker',
    hp: 7,
    damage: 2,
    range: 2,
    movement: 1,
    ability: { id: 'skirmish' }
  }),
  pompey_legionary: defineUnit('pompey_legionary', 'pompeians', 'heavy', {
    name: 'Pompeianische Legionäre',
    shortName: 'Legionär',
    hp: 10,
    damage: 3,
    range: 1,
    movement: 1,
    ability: { id: 'salvo', bonus: 1 },
    largeShield: true
  }),
  pompey_archer: defineUnit('pompey_archer', 'pompeians', 'archer', {
    name: 'Östliche Bogenschützen',
    shortName: 'Bogenschütze',
    hp: 5,
    damage: 2,
    range: 3,
    movement: 1
  }),
  pompey_rider: defineUnit('pompey_rider', 'pompeians', 'cavalry', {
    name: 'Reiter des Labienus',
    shortName: 'Pomp. Reiter',
    hp: 7,
    damage: 3,
    range: 1,
    movement: 2,
    ability: { id: 'charge', bonus: 2 }
  }),
  pontus_javelin: defineUnit('pontus_javelin', 'pontus', 'light', {
    name: 'Pontische Speerwerfer',
    shortName: 'Speerwerfer',
    hp: 7,
    damage: 2,
    range: 2,
    movement: 1,
    ability: { id: 'skirmish' }
  }),
  pontus_phalanx: defineUnit('pontus_phalanx', 'pontus', 'heavy', {
    name: 'Pontische Phalanx',
    shortName: 'Phalangit',
    hp: 11,
    damage: 3,
    range: 1,
    movement: 1,
    ability: { id: 'brace' }
  }),
  pontus_archer: defineUnit('pontus_archer', 'pontus', 'archer', {
    name: 'Bosporanische Bogenschützen',
    shortName: 'Bosporaner',
    hp: 6,
    damage: 2,
    range: 3,
    movement: 1
  }),
  pontus_scythed_chariot: defineUnit('pontus_scythed_chariot', 'pontus', 'cavalry', {
    name: 'Sichelwagen',
    shortName: 'Sichelwagen',
    hp: 5,
    damage: 5,
    range: 1,
    movement: 2,
    ability: { id: 'scythe' }
  }),
  numidia_runner: defineUnit('numidia_runner', 'numidians', 'light', {
    name: 'Numidische Läufer',
    shortName: 'Läufer',
    hp: 7,
    damage: 3,
    range: 1,
    movement: 1,
    ability: { id: 'escort' }
  }),
  numidia_legionary: defineUnit('numidia_legionary', 'numidians', 'heavy', {
    name: 'Jubas Legionäre',
    shortName: 'Legionär',
    hp: 10,
    damage: 3,
    range: 1,
    movement: 1,
    ability: { id: 'salvo', bonus: 1 },
    largeShield: true
  }),
  numidia_archer: defineUnit('numidia_archer', 'numidians', 'archer', {
    name: 'Numidische Bogenschützen',
    shortName: 'Bogenschütze',
    hp: 4,
    damage: 2,
    range: 3,
    movement: 1
  }),
  numidia_rider: defineUnit('numidia_rider', 'numidians', 'cavalry', {
    name: 'Numidische Reiter',
    shortName: 'Num. Reiter',
    hp: 4,
    damage: 2,
    range: 2,
    movement: 2,
    ability: { id: 'skirmish' }
  }),
  numidia_elephant: defineUnit('numidia_elephant', 'numidians', 'cavalry', {
    name: 'Kriegselefant',
    shortName: 'Elefant',
    hp: 11,
    damage: 3,
    range: 1,
    movement: 1,
    ability: { id: 'rampage' }
  }),
  parthia_horse_archer: defineUnit('parthia_horse_archer', 'parthians', 'archer', {
    name: 'Berittene Bogenschützen',
    shortName: 'Bogenreiter',
    hp: 4,
    damage: 1,
    range: 3,
    movement: 2,
    ability: { id: 'skirmish' },
    abilityName: 'Parthischer Schuss'
  }),
  parthia_cataphract: defineUnit('parthia_cataphract', 'parthians', 'cavalry', {
    name: 'Kataphrakten',
    shortName: 'Kataphrakt',
    hp: 10,
    damage: 3,
    range: 1,
    movement: 2,
    ability: { id: 'charge', bonus: 1 }
  })
});

export function getUnitDef(unit) {
  return unit.unitKey ? UNITS[unit.unitKey] : UNIT_TYPES[unit.type];
}

export function getEffectiveClass(unit) {
  return unit.ability?.id === 'dismount' && unit.hasAttacked ? 'heavy' : unit.type;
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
