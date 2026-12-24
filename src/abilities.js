export const ABILITIES = Object.freeze({
  salvo: Object.freeze({
    name: 'Wurfsalve',
    text: 'Der erste Angriff der Partie hat mindestens Reichweite 2 und verursacht zusätzlichen Schaden.'
  }),
  charge: Object.freeze({
    name: 'Ansturm',
    text: 'Verursacht zusätzlichen Schaden, wenn die Einheit in dieser Runde gezogen ist.'
  }),
  cover: Object.freeze({
    name: 'Lockere Ordnung',
    text: 'Leichte und Einheiten mit dieser Fähigkeit erleiden aus Abstand 2 oder mehr 1 Schaden weniger.'
  }),
  brace: Object.freeze({
    name: 'Speerwall',
    text: 'Verursacht 2 zusätzlichen Schaden gegen Kavallerie und hebt Reiterbonus, Ansturm und Reiterkeil des Angreifers auf.'
  }),
  lead: Object.freeze({
    name: 'Bleigeschosse',
    text: 'Verursacht 1 zusätzlichen Schaden gegen schwere Infanterie.'
  }),
  frenzy: Object.freeze({
    name: 'Kampfrausch',
    text: 'Verursacht zusätzlichen Schaden, wenn die eigenen LP bei höchstens der Hälfte des Maximums liegen.'
  }),
  skirmish: Object.freeze({
    name: 'Plänkeln',
    text: 'Zieht bei einem Gegner auf Abstand 1 nach hinten, links oder rechts auf das freie Feld mit dem größten Gegnerabstand.'
  }),
  escort: Object.freeze({
    name: 'Begleitläufer',
    text: 'Erhält +1 Bewegung und +1 Schaden, wenn zu Rundenbeginn eine eigene Kavallerie auf einem Nachbarfeld steht.'
  }),
  dismount: Object.freeze({
    name: 'Absitzen',
    text: 'Zählt nach dem ersten Angriff als schwere Infanterie, hat Bewegung 1 und erleidet 1 Schaden weniger.'
  }),
  scythe: Object.freeze({
    name: 'Sichelräder',
    text: 'Der erste Angriff trifft auch orthogonale Gegnernachbarn des Ziels; danach wird die Einheit zerstört.'
  }),
  rampage: Object.freeze({
    name: 'Durchgehen',
    text: 'Greift bei höchstens halben LP alle orthogonalen Nachbarfelder mit nur Grundschaden plus Stufenbonus an.'
  })
});
