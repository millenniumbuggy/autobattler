const cadre = (...unitKeys) => Object.freeze(unitKeys);

export const FACTIONS = Object.freeze({
  rome: Object.freeze({
    key: 'rome',
    name: 'Römer',
    adjective: 'römische',
    land: 'Rom',
    palette: Object.freeze({ P: '#c94f45', M: '#d7d9d4', W: '#d7a06b', B: '#7b4b2a' }),
    cadre: cadre(
      'rome_javelin', 'rome_javelin', 'rome_antesignani',
      'rome_legionary', 'rome_legionary', 'rome_fourth_line',
      'rome_cretan_archer', 'rome_cretan_archer', 'rome_balearic_slinger',
      'rome_gallic_rider', 'rome_gallic_rider', 'rome_german_rider'
    )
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
    difficulty: 2,
    intro: 'Vercingetorix hat die Stämme Galliens vereint. Zum ersten Mal steht dir ein ganzes Land gegenüber.',
    hint: 'Die Adelsreiter überrennen Fußtruppen. Die Vierte Linie hält sie mit ihrem Speerwall auf.',
    cadre: cadre(
      'gaul_javelin', 'gaul_javelin',
      'gaul_warrior', 'gaul_warrior', 'gaul_warrior',
      'gaul_nervian', 'gaul_nervian',
      'gaul_archer', 'gaul_archer',
      'gaul_noble_rider', 'gaul_noble_rider', 'gaul_noble_rider'
    )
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
    difficulty: 1,
    intro: 'Ariovist hat seine Wagen um die Schlachtreihe gestellt. Flucht ist nicht vorgesehen.',
    hint: 'Die Speerträger halten deine Reiter auf. Greif sie mit Infanterie oder von der Seite an.',
    cadre: cadre(
      'german_runner', 'german_runner', 'german_runner',
      'german_spearman', 'german_spearman', 'german_spearman', 'german_spearman',
      'german_thrower', 'german_thrower',
      'german_rider', 'german_rider', 'german_rider'
    )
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
    cadre: cadre(
      'briton_warrior', 'briton_warrior', 'briton_warrior',
      'briton_noble', 'briton_noble', 'briton_noble',
      'briton_slinger', 'briton_slinger',
      'briton_chariot', 'briton_chariot', 'briton_chariot', 'briton_chariot'
    )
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
    difficulty: 4,
    intro: 'Pompeius war dein Verbündeter. Jetzt setzt er alles auf die Reiterei an deiner rechten Flanke.',
    hint: 'Stelle die vierte Linie gegen die Reiter. Speerwall nimmt ihnen den Ansturm.',
    cadre: cadre(
      'pompey_thracian', 'pompey_thracian',
      'pompey_legionary', 'pompey_legionary', 'pompey_legionary', 'pompey_legionary',
      'pompey_archer', 'pompey_archer', 'pompey_archer',
      'pompey_rider', 'pompey_rider', 'pompey_rider'
    )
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
    difficulty: 5,
    intro: 'Pharnakes greift an, während deine Männer noch schanzen. Vor seiner Linie rollen Sichelwagen.',
    hint: 'Sichelwagen treffen auch die Nachbarn ihres Ziels. Stelle deine Einheiten mit Lücken auf.',
    cadre: cadre(
      'pontus_javelin', 'pontus_javelin', 'pontus_javelin',
      'pontus_phalanx', 'pontus_phalanx', 'pontus_phalanx', 'pontus_phalanx',
      'pontus_archer', 'pontus_archer', 'pontus_archer',
      'pontus_scythed_chariot', 'pontus_scythed_chariot'
    )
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
    cadre: cadre(
      'numidia_runner', 'numidia_runner',
      'numidia_legionary', 'numidia_legionary', 'numidia_legionary',
      'numidia_archer', 'numidia_archer',
      'numidia_rider', 'numidia_rider', 'numidia_rider',
      'numidia_elephant', 'numidia_elephant'
    )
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
    cadre: cadre(
      'parthia_horse_archer', 'parthia_horse_archer', 'parthia_horse_archer',
      'parthia_horse_archer', 'parthia_horse_archer', 'parthia_horse_archer',
      'parthia_cataphract', 'parthia_cataphract', 'parthia_cataphract',
      'parthia_cataphract', 'parthia_cataphract', 'parthia_cataphract'
    )
  })
});

export const FACTION_ORDER = Object.freeze(['gauls', 'germans', 'britons', 'pompeians', 'pontus', 'numidians', 'parthians']);

export function getFaction(key) {
  return FACTIONS[key] ?? null;
}
