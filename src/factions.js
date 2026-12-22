export const FACTIONS = Object.freeze({
  rome: Object.freeze({
    key: 'rome',
    name: 'Römer',
    adjective: 'römische',
    land: 'Rom',
    palette: Object.freeze({ P: '#c94f45', M: '#d7d9d4', W: '#d7a06b', B: '#7b4b2a' })
  }),
  gauls: Object.freeze({
    key: 'gauls',
    name: 'Gallier',
    adjective: 'gallische',
    land: 'Gallien',
    palette: Object.freeze({ P: '#4f7d4a', M: '#c8ced0', W: '#d7a06b', B: '#69452d' }),
    commander: 'Vercingetorix',
    years: '58–50 v. Chr.',
    theatre: 'Gallien',
    difficulty: 1,
    intro: 'Die gallischen Stämme verteidigen ihre Siedlungen und Weidegründe gegen die römischen Legionen.',
    hint: 'Nutze die bewegliche Kavallerie gegen Fernkämpfer und decke deine eigene Front.',
    army: Object.freeze([
      Object.freeze({ unit: 'gaul_javelin', row: 2, col: 3 }),
      Object.freeze({ unit: 'gaul_javelin', row: 2, col: 8 }),
      Object.freeze({ unit: 'gaul_warrior', row: 1, col: 5 }),
      Object.freeze({ unit: 'gaul_warrior', row: 1, col: 6 }),
      Object.freeze({ unit: 'gaul_archer', row: 0, col: 5 }),
      Object.freeze({ unit: 'gaul_archer', row: 0, col: 6 }),
      Object.freeze({ unit: 'gaul_noble_rider', row: 1, col: 4 }),
      Object.freeze({ unit: 'gaul_noble_rider', row: 1, col: 7 })
    ]),
    limits: Object.freeze({ gaul_javelin: 2, gaul_warrior: 2, gaul_archer: 2, gaul_noble_rider: 2 })
  })
});

export const FACTION_ORDER = Object.freeze(['gauls']);

export function getFaction(key) {
  return FACTIONS[key] ?? null;
}
