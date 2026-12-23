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
  }),
  pontus: Object.freeze({
    key: 'pontus',
    name: 'Pontier',
    adjective: 'pontische',
    land: 'Pontos',
    palette: Object.freeze({ P: '#7d3f86', M: '#d0b45c', W: '#c9956a', B: '#5a3b2a' }),
    commander: 'Pharnakes II.',
    years: '47 v. Chr.',
    theatre: 'Zela',
    difficulty: 2,
    intro: 'Pharnakes greift an, während deine Männer noch schanzen. Vor seiner Linie rollen Sichelwagen.',
    hint: 'Sichelwagen treffen auch die Nachbarn ihres Ziels. Stelle deine Einheiten mit Lücken auf.',
    army: Object.freeze([
      Object.freeze({ unit: 'pontus_archer', row: 0, col: 5 }),
      Object.freeze({ unit: 'pontus_archer', row: 0, col: 6 }),
      Object.freeze({ unit: 'pontus_scythed_chariot', row: 2, col: 3 }),
      Object.freeze({ unit: 'pontus_scythed_chariot', row: 2, col: 8 }),
      Object.freeze({ unit: 'pontus_phalanx', row: 1, col: 4 }),
      Object.freeze({ unit: 'pontus_phalanx', row: 1, col: 5 }),
      Object.freeze({ unit: 'pontus_phalanx', row: 1, col: 6 }),
      Object.freeze({ unit: 'pontus_javelin', row: 2, col: 5 })
    ]),
    limits: Object.freeze({ pontus_javelin: 3, pontus_phalanx: 4, pontus_archer: 3, pontus_scythed_chariot: 2 })
  }),
  numidians: Object.freeze({
    key: 'numidians',
    name: 'Numider',
    adjective: 'numidische',
    land: 'Numidien',
    palette: Object.freeze({ P: '#cfa35a', M: '#b8b8ae', W: '#8a5a3a', B: '#6f6a66' }),
    commander: 'Juba I.',
    years: '46 v. Chr.',
    theatre: 'Thapsus',
    difficulty: 4,
    intro: 'König Juba kämpft an der Seite deiner letzten Gegner. An beiden Flügeln warten Kriegselefanten.',
    hint: 'Bring die Elefanten schnell auf halbe Lebenspunkte. Dann trampeln sie die eigenen Leute nieder.',
    army: Object.freeze([
      Object.freeze({ unit: 'numidia_archer', row: 0, col: 5 }),
      Object.freeze({ unit: 'numidia_elephant', row: 2, col: 1 }),
      Object.freeze({ unit: 'numidia_elephant', row: 2, col: 10 }),
      Object.freeze({ unit: 'numidia_rider', row: 1, col: 2 }),
      Object.freeze({ unit: 'numidia_rider', row: 1, col: 9 }),
      Object.freeze({ unit: 'numidia_legionary', row: 1, col: 5 }),
      Object.freeze({ unit: 'numidia_legionary', row: 1, col: 6 }),
      Object.freeze({ unit: 'numidia_runner', row: 2, col: 3 })
    ]),
    limits: Object.freeze({ numidia_runner: 3, numidia_legionary: 3, numidia_archer: 3, numidia_rider: 3, numidia_elephant: 2 })
  }),
  parthians: Object.freeze({
    key: 'parthians',
    name: 'Parther',
    adjective: 'parthische',
    land: 'Parthien',
    palette: Object.freeze({ P: '#2f8f86', M: '#d9c27a', W: '#c99a6c', B: '#6b4a35' }),
    commander: 'Orodes II.',
    years: '44 v. Chr.',
    theatre: 'Was wäre wenn',
    difficulty: 5,
    intro: 'Was wäre, wenn die Iden des März anders verlaufen wären? Caesar zieht nach Osten, um Crassus zu rächen.',
    hint: 'Reiter holen die Bogenschützen ein. Speerwall hält die Kataphrakten auf.',
    army: Object.freeze([
      Object.freeze({ unit: 'parthia_horse_archer', row: 2, col: 1 }),
      Object.freeze({ unit: 'parthia_horse_archer', row: 2, col: 4 }),
      Object.freeze({ unit: 'parthia_horse_archer', row: 2, col: 7 }),
      Object.freeze({ unit: 'parthia_horse_archer', row: 2, col: 10 }),
      Object.freeze({ unit: 'parthia_cataphract', row: 1, col: 6 }),
      Object.freeze({ unit: 'parthia_cataphract', row: 1, col: 3 }),
      Object.freeze({ unit: 'parthia_cataphract', row: 1, col: 5 }),
      Object.freeze({ unit: 'parthia_cataphract', row: 1, col: 8 })
    ]),
    limits: Object.freeze({ parthia_horse_archer: 4, parthia_cataphract: 5 })
  })
});

export const FACTION_ORDER = Object.freeze(['gauls', 'germans', 'britons', 'pompeians', 'pontus', 'numidians', 'parthians']);

export function getFaction(key) {
  return FACTIONS[key] ?? null;
}
