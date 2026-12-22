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
    years: '52 v. Chr.',
    theatre: 'Alesia',
    difficulty: 1,
    intro: 'Vercingetorix hat die Stämme Galliens vereint. Zum ersten Mal steht dir ein ganzes Land gegenüber.',
    hint: 'Achte auf die Adelsreiter neben der Mitte. Schwere Infanterie hält sie auf.',
    army: Object.freeze([
      Object.freeze({ unit: 'gaul_archer', row: 0, col: 5 }),
      Object.freeze({ unit: 'gaul_archer', row: 0, col: 6 }),
      Object.freeze({ unit: 'gaul_noble_rider', row: 1, col: 4 }),
      Object.freeze({ unit: 'gaul_noble_rider', row: 1, col: 7 }),
      Object.freeze({ unit: 'gaul_warrior', row: 1, col: 5 }),
      Object.freeze({ unit: 'gaul_warrior', row: 1, col: 6 }),
      Object.freeze({ unit: 'gaul_javelin', row: 2, col: 3 }),
      Object.freeze({ unit: 'gaul_javelin', row: 2, col: 8 })
    ]),
    limits: Object.freeze({ gaul_javelin: 3, gaul_warrior: 3, gaul_nervian: 3, gaul_archer: 3, gaul_noble_rider: 3 })
  })
});

export const FACTION_ORDER = Object.freeze(['gauls']);

export function getFaction(key) {
  return FACTIONS[key] ?? null;
}
