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
    name: 'Schildwall',
    text: 'Reduziert Schaden durch Angriffe aus Abstand 2 oder mehr um 1.'
  }),
  brace: Object.freeze({
    name: 'Speerwall',
    text: 'Hebt den Ansturm-Bonus des Angreifers auf und verursacht 1 zusätzlichen Schaden gegen Kavallerie.'
  }),
  lead: Object.freeze({
    name: 'Bleigeschosse',
    text: 'Verursacht 1 zusätzlichen Schaden gegen schwere Infanterie.'
  }),
  frenzy: Object.freeze({
    name: 'Kampfrausch',
    text: 'Verursacht zusätzlichen Schaden, wenn die eigenen LP bei höchstens der Hälfte des Maximums liegen.'
  })
});
