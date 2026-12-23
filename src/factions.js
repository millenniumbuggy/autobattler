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
  }),
  germans: Object.freeze({
    key: 'germans',
    name: 'Germanen',
    adjective: 'germanische',
    land: 'Germanien',
    palette: Object.freeze({ P: '#8a6a44', M: '#b9b3a6', W: '#e0b088', B: '#4e3b2a' }),
    commander: 'Ariovist',
    years: '58 v. Chr.',
    theatre: 'Elsass',
    difficulty: 2,
    intro: 'Ariovist hat seine Wagen um die Schlachtreihe gestellt. Flucht ist nicht vorgesehen.',
    hint: 'Neben den Reitern laufen schnelle Fußkämpfer. Fernkämpfer treffen sie besonders hart.',
    army: Object.freeze([
      Object.freeze({ unit: 'german_thrower', row: 1, col: 5 }),
      Object.freeze({ unit: 'german_thrower', row: 1, col: 6 }),
      Object.freeze({ unit: 'german_rider', row: 2, col: 2 }),
      Object.freeze({ unit: 'german_rider', row: 2, col: 9 }),
      Object.freeze({ unit: 'german_spearman', row: 2, col: 5 }),
      Object.freeze({ unit: 'german_spearman', row: 2, col: 6 }),
      Object.freeze({ unit: 'german_runner', row: 2, col: 3 }),
      Object.freeze({ unit: 'german_runner', row: 2, col: 8 })
    ]),
    limits: Object.freeze({ german_runner: 3, german_spearman: 3, german_thrower: 3, german_rider: 3 })
  }),
  britons: Object.freeze({
    key: 'britons',
    name: 'Britannier',
    adjective: 'britannische',
    land: 'Britannien',
    palette: Object.freeze({ P: '#3f74a8', M: '#c3ccd2', W: '#e3bd98', B: '#6d4a2f' }),
    commander: 'Cassivellaunus',
    years: '54 v. Chr.',
    theatre: 'An der Themse',
    difficulty: 3,
    intro: 'Cassivellaunus hat den Großteil seines Heeres entlassen. Geblieben sind seine Streitwagen.',
    hint: 'Die Wagen kämpfen nach dem ersten Angriff zu Fuß weiter. Dann hilft leichte Infanterie.',
    army: Object.freeze([
      Object.freeze({ unit: 'briton_slinger', row: 0, col: 6 }),
      Object.freeze({ unit: 'briton_chariot', row: 2, col: 1 }),
      Object.freeze({ unit: 'briton_chariot', row: 2, col: 3 }),
      Object.freeze({ unit: 'briton_chariot', row: 2, col: 8 }),
      Object.freeze({ unit: 'briton_chariot', row: 2, col: 10 }),
      Object.freeze({ unit: 'briton_noble', row: 1, col: 5 }),
      Object.freeze({ unit: 'briton_warrior', row: 2, col: 5 }),
      Object.freeze({ unit: 'briton_warrior', row: 2, col: 6 })
    ]),
    limits: Object.freeze({ briton_warrior: 3, briton_noble: 3, briton_slinger: 3, briton_chariot: 4 })
  }),
  pompeians: Object.freeze({
    key: 'pompeians',
    name: 'Pompeianer',
    adjective: 'pompeianische',
    land: 'Pompeius',
    palette: Object.freeze({ P: '#d8d0bd', M: '#9aa3a8', W: '#d7a06b', B: '#5f4630' }),
    commander: 'Gnaeus Pompeius Magnus',
    years: '48 v. Chr.',
    theatre: 'Pharsalos',
    difficulty: 3,
    intro: 'Pompeius war dein Verbündeter. Jetzt setzt er alles auf die Reiterei an deiner rechten Flanke.',
    hint: 'Stelle die vierte Linie gegen die Reiter. Speerwall nimmt ihnen den Ansturm.',
    army: Object.freeze([
      Object.freeze({ unit: 'pompey_archer', row: 1, col: 10 }),
      Object.freeze({ unit: 'pompey_rider', row: 2, col: 9 }),
      Object.freeze({ unit: 'pompey_rider', row: 2, col: 10 }),
      Object.freeze({ unit: 'pompey_rider', row: 1, col: 9 }),
      Object.freeze({ unit: 'pompey_legionary', row: 1, col: 4 }),
      Object.freeze({ unit: 'pompey_legionary', row: 1, col: 5 }),
      Object.freeze({ unit: 'pompey_legionary', row: 1, col: 6 }),
      Object.freeze({ unit: 'pompey_thracian', row: 2, col: 2 })
    ]),
    limits: Object.freeze({ pompey_thracian: 3, pompey_legionary: 4, pompey_archer: 3, pompey_rider: 3 })
  })
});

export const FACTION_ORDER = Object.freeze(['gauls', 'germans', 'britons', 'pompeians']);

export function getFaction(key) {
  return FACTIONS[key] ?? null;
}
