// Einheiten, Ausbildungen, Verstärkungen, Startheere, Schlachtfelder. Nur Daten.
const FOOT = { soldiers: 10, columns: 5, gapX: 0.38, gapY: 0.42, radius: 0.17, weight: 1, width: 2 };
const HORSE = { soldiers: 5, columns: 3, gapX: 0.6, gapY: 0.52, radius: 0.27, weight: 2.5, width: 2, mounted: true };
const CHARIOT = { soldiers: 3, columns: 3, gapX: 0.66, gapY: 0.5, radius: 0.4, weight: 5, width: 2, mounted: true, big: true };
const ELEPHANT = { soldiers: 2, columns: 2, gapX: 1, gapY: 0.5, radius: 0.48, weight: 12, width: 2, mounted: true, big: true };

const light = (o) => ({ type: 'light', ...FOOT, soldiers: 8, columns: 4, gapX: 0.46, speed: 1.45, range: 0.28, interval: 1, scatter: 0.75, cost: 2, ...o });
const heavy = (o) => ({ type: 'heavy', ...FOOT, speed: 1.15, range: 0.28, interval: 1, cost: 3, ...o });
const archer = (o) => ({ type: 'archer', ...FOOT, soldiers: 8, columns: 4, gapX: 0.46, speed: 1.15, interval: 1.9, shots: 'arrow', cost: 3, ...o });
const rider = (o) => ({ type: 'cavalry', ...HORSE, speed: 2.5, range: 0.32, interval: 1, cost: 4, ...o });

export const UNITS = {
  rome_javelin: light({ name: 'Speerwerfer', hp: 8, damage: 3.3, shots: 'spear', range: 2.7, interval: 1.7, evade: 1.2 }),
  rome_antesignani: light({ name: 'Vorkämpfer', hp: 11, damage: 3.4, escort: true }),
  rome_legionary: heavy({ name: 'Legionär', hp: 14, damage: 3.2, shield: 0.5, volley: 1.8 }),
  rome_fourth_line: heavy({ name: 'Vierte Linie', hp: 14, damage: 2.9, range: 0.55, spear: 2.4 }),
  rome_cretan_archer: archer({ name: 'Kreter', hp: 6, damage: 3.9, range: 5.6 }),
  rome_balearic_slinger: archer({ name: 'Balearer', hp: 7, damage: 3.4, range: 4.4, interval: 1.6, shots: 'stone', lead: true }),
  rome_gallic_rider: rider({ name: 'Gall. Reiter', hp: 28, damage: 5.8, charge: 3 }),
  rome_german_rider: rider({ name: 'Germ. Reiter', hp: 38, damage: 7.4, speed: 2.3, charge: 2, dismount: true }),

  gaul_javelin: light({ name: 'Speerwerfer', hp: 8, damage: 3.3, shots: 'spear', range: 2.6, interval: 1.7, evade: 1 }),
  gaul_warrior: heavy({ name: 'Krieger', soldiers: 12, columns: 6, gapX: 0.32, hp: 12, damage: 3, shield: 0.55, speed: 1.25 }),
  gaul_nervian: heavy({ name: 'Nervier', hp: 16.5, damage: 3.3, shield: 0.55, frenzyTrait: true, steadfast: true, cost: 4 }),
  gaul_archer: archer({ name: 'Bogenschütze', hp: 7, damage: 3.5, range: 4.9 }),
  gaul_noble_rider: rider({ name: 'Adelsreiter', hp: 34, damage: 7, charge: 3, cost: 5 }),

  german_runner: light({ name: 'Läufer', hp: 9.6, damage: 3.3, speed: 1.8, escort: true }),
  german_spearman: heavy({ name: 'Speerträger', soldiers: 12, columns: 6, gapX: 0.32, hp: 9.6, damage: 2.4, range: 0.5, spear: 2.0 }),
  german_thrower: light({ name: 'Framenwerfer', hp: 9, damage: 5.4, shots: 'spear', range: 2.1, interval: 1.8, cost: 3 }),
  german_rider: rider({ name: 'Suebenreiter', hp: 37, damage: 7, speed: 2.3, charge: 2, dismount: true }),

  briton_warrior: light({ name: 'Waidkrieger', soldiers: 12, columns: 6, gapX: 0.32, hp: 7.5, damage: 2.8, speed: 1.6 }),
  briton_noble: heavy({ name: 'Gefolgsmann', hp: 14.5, damage: 3.4, shield: 0.55 }),
  briton_slinger: archer({ name: 'Schleuderer', hp: 6.5, damage: 2.8, range: 4.2, interval: 1.5, shots: 'stone' }),
  briton_chariot: { type: 'cavalry', ...CHARIOT, name: 'Streitwagen', hp: 40, damage: 6.5, shots: 'spear', range: 2.6, interval: 1.2, speed: 2.6, evade: 2.5, cost: 4 },

  pompey_thracian: light({ name: 'Thraker', hp: 10, damage: 3.4, shots: 'spear', range: 2.4, interval: 1.7, evade: 0.8 }),
  pompey_legionary: heavy({ name: 'Legionär', hp: 14, damage: 3.2, shield: 0.5, volley: 1.8 }),
  pompey_archer: archer({ name: 'Bogenschütze', hp: 6, damage: 3.7, range: 5.2 }),
  pompey_rider: rider({ name: 'Pomp. Reiter', hp: 25, damage: 5.4, charge: 3 }),

  pontus_javelin: light({ name: 'Speerwerfer', hp: 9, damage: 3.6, shots: 'spear', range: 2.6, interval: 1.7, evade: 1 }),
  pontus_phalanx: heavy({ name: 'Phalangit', soldiers: 12, columns: 6, gapX: 0.32, hp: 13, damage: 2.8, range: 0.8, spear: 2.4, speed: 0.9, cost: 4 }),
  pontus_archer: archer({ name: 'Bosporaner', hp: 7, damage: 3.6, range: 5 }),
  pontus_scythed_chariot: { type: 'cavalry', ...CHARIOT, name: 'Sichelwagen', hp: 38, damage: 8, range: 0.4, interval: 0.8, speed: 2.8, splash: 0.7, charge: 1.6, cost: 5 },

  numidia_runner: light({ name: 'Läufer', hp: 11, damage: 4.2, speed: 1.8, escort: true }),
  numidia_legionary: heavy({ name: 'Legionär', hp: 13, damage: 2.9, shield: 0.5, volley: 1.8 }),
  numidia_archer: archer({ name: 'Bogenschütze', hp: 6, damage: 3.6, range: 5 }),
  numidia_rider: rider({ name: 'Num. Reiter', hp: 14, damage: 4.4, shots: 'spear', range: 2.4, interval: 1.5, speed: 2.9, evade: 2.4, cost: 3 }),
  numidia_elephant: { type: 'cavalry', ...ELEPHANT, name: 'Elefant', hp: 95, damage: 8.5, range: 0.35, interval: 1.3, speed: 1.25, splash: 0.75, charge: 1.5, rampageTrait: true, steadfast: true, cost: 6 },

  parthia_horse_archer: rider({ name: 'Bogenreiter', type: 'archer', hp: 16, damage: 4.2, shots: 'arrow', range: 4.2, interval: 1.6, speed: 2.7, evade: 3, needsSupply: true }),
  parthia_cataphract: rider({ name: 'Kataphrakt', hp: 42, damage: 6.8, speed: 1.9, charge: 2.6, shield: 0.6, cost: 6 }),
  parthia_camel: rider({ name: 'Pfeilkamel', type: 'light', soldiers: 3, columns: 3, hp: 26, damage: 5, speed: 1.6, supply: true, cost: 2 }),
  parthia_spearman: heavy({ name: 'Speerträger', hp: 11.5, damage: 2.7, range: 0.5, spear: 2.2, shield: 0.6, cost: 2 })
};
for (const [key, unit] of Object.entries(UNITS)) unit.key = key;

export const STANDARD = { name: 'Feldzeichen', type: 'standard', soldiers: 1, columns: 1, gapX: 0, gapY: 0, radius: 0.3, weight: 999, width: 1, hp: 130, damage: 0, range: 0, interval: 9, speed: 0, cost: 0 };

export const ROSTERS = {
  rome: ['rome_legionary', 'rome_fourth_line', 'rome_antesignani', 'rome_javelin', 'rome_cretan_archer', 'rome_balearic_slinger', 'rome_gallic_rider', 'rome_german_rider'],
  gauls: ['gaul_warrior', 'gaul_nervian', 'gaul_javelin', 'gaul_archer', 'gaul_noble_rider'],
  germans: ['german_spearman', 'german_runner', 'german_thrower', 'german_rider'],
  britons: ['briton_noble', 'briton_warrior', 'briton_slinger', 'briton_chariot'],
  pompeians: ['pompey_legionary', 'pompey_thracian', 'pompey_archer', 'pompey_rider'],
  pontus: ['pontus_phalanx', 'pontus_javelin', 'pontus_archer', 'pontus_scythed_chariot'],
  numidians: ['numidia_legionary', 'numidia_runner', 'numidia_archer', 'numidia_rider', 'numidia_elephant'],
  parthians: ['parthia_horse_archer', 'parthia_cataphract', 'parthia_camel', 'parthia_spearman']
};

// Zeile 0 liegt oben beim Gegner. . frei, W Wald, H Hügel, ~ Wasser, = Brücke, f Furt
export const FIELDS = {
  gauls: { name: 'Ebene von Alesia', rows: [
    '................', '................', '................', '..............WW', '.............WWW',
    '..............WW', '..HHH...........', '.HHHHH..........', '..HHHH.....HH...', '...HH.....HHHH..',
    '...........HHH..', '................', 'W...............', 'WW..............', 'W...............', '................'] },
  germans: { name: 'Waldrand im Elsass', rows: [
    '................', '................', 'WW............WW', 'WWW..........WWW', 'WWWW.........WWW',
    'WWWWW........WWW', 'WWWW..........WW', 'WWW......WW....W', 'WW......WWW.....', 'W........WW...WW',
    'WW...........WWW', 'WWW.........WWWW', 'WW...........WWW', 'W.............WW', '................', '................'] },
  britons: { name: 'Übergang an der Themse', rows: [
    '................', '................', '................', '................', '.WW.............',
    '.WWW.........HH.', '............HHH.', '~~~ff~~==~~~....', '~~~ff~~==~~~ff~~', '...........~ff~~',
    '................', '..............W.', '.............WWW', '................', '................', '................'] },
  pompeians: { name: 'Pharsalos am Enipeus', rows: [
    '~~..............', '~~..............', '~~~.............', '~~~.............', '~~~.............',
    '~~~.........HH..', '~~.........HHHH.', '~~..........HHH.', '~~~.............', '~~~.............',
    '~~~.............', '~~..............', '~~..............', '~~~.............', '~~~.............', '~~..............'] },
  pontus: { name: 'Tal vor Zela', rows: [
    '................', '................', '................', '..HHHH....HHHH..', '.HHHHHHHHHHHHHH.',
    '..HHH......HHH..', '................', 'W..............W', 'WW............WW', '................',
    '...HHHHHHHHHH...', '..HHHHHHHHHHHH..', '...HHH....HHH...', '................', '................', '................'] },
  numidians: { name: 'Landenge von Thapsus', rows: [
    '~..............~', '~..............~', '~..............~', '~~............~~', '~~............~~',
    '~~~..........~~~', '~~~~...WW...~~~~', '~~~~...WW...~~~~', '~~~~........~~~~', '~~~..........~~~',
    '~~~..........~~~', '~~............~~', '~..............~', '~..............~', '~..............~', '~..............~'] },
  parthians: { name: 'Steppe am Euphrat', rows: [
    '................', '...............~', '...............~', '...............~', '..............~~', '...HH.........~~', '..HHHH.........~', '...HH..........~', '...............~', '.......HH......~', '......HHHH....~~', '.......HH.....~~', '...............~', '...............~', '................', '................'] }
};

// Ausbildung: gilt für alle Trupps dieser Einheit im ganzen Feldzug. Zahlen werden multipliziert (x), addiert (+) oder gesetzt (=).
const T = (key, name, text, change) => ({ key, name, text, change });
export const TRAINING = {
  rome_javelin: [
    T('second', 'Zweiter Speer', 'Werfen 30 % schneller', { interval: ['x', 0.77] }),
    T('reach', 'Wurfriemen', '1 Feld mehr Reichweite', { range: ['+', 1] }),
    T('hunters', 'Tierhetze', 'Doppelter Schaden gegen Reiter, Wagen und Elefanten', { versus: ['=', { cavalry: 2 }] })],
  rome_antesignani: [
    T('blade', 'Kurzschwertdrill', '30 % mehr Schaden', { damage: ['x', 1.3] }),
    T('steps', 'Laufschritt', '25 % schneller', { speed: ['x', 1.25] }),
    T('shieldcut', 'Schildbrecher', '60 % mehr Schaden gegen Schwere', { versus: ['=', { heavy: 1.6 }] })],
  rome_legionary: [
    T('pilum', 'Schweres Pilum', 'Doppelte Wucht der Wurfsalve', { volley: ['x', 2] }),
    T('testudo', 'Schildkröte', 'Fernangriffe von vorn machen nur ein Viertel Schaden', { shield: ['x', 0.5] }),
    T('drill', 'Exerzieren', '20 % mehr Leben und Schaden', { hp: ['x', 1.2], damage: ['x', 1.2] })],
  rome_fourth_line: [
    T('long', 'Lange Lanzen', 'Größere Reichweite, 20 % mehr Schaden', { range: ['+', 0.3], damage: ['x', 1.2] }),
    T('wall', 'Dichter Wall', '30 % mehr Leben', { hp: ['x', 1.3] }),
    T('shields', 'Große Schilde', 'Fernangriffe von vorn halbiert', { shield: ['=', 0.5] })],
  rome_cretan_archer: [
    T('composite', 'Hornbogen', '1 Feld mehr Reichweite', { range: ['+', 1] }),
    T('barbed', 'Widerhaken', '30 % mehr Schaden', { damage: ['x', 1.3] }),
    T('rapid', 'Schnellschuss', 'Schießen 25 % schneller', { interval: ['x', 0.8] })],
  rome_balearic_slinger: [
    T('bullets', 'Schwere Bleie', '35 % mehr Schaden', { damage: ['x', 1.35] }),
    T('three', 'Drei Schleudern', '1 Feld mehr Reichweite', { range: ['+', 1] }),
    T('kids', 'Von Kindheit an', 'Schleudern 25 % schneller', { interval: ['x', 0.8] })],
  rome_gallic_rider: [
    T('lance', 'Stoßlanzen', 'Ansturm trifft 60 % härter', { charge: ['x', 1.6] }),
    T('mail', 'Kettenhemden', '30 % mehr Leben', { hp: ['x', 1.3] }),
    T('raid', 'Bogenjagd', 'Doppelter Schaden gegen Fernkämpfer', { versus: ['=', { archer: 2 }] })],
  rome_german_rider: [
    T('runners', 'Zähe Kerle', '35 % mehr Leben', { hp: ['x', 1.35] }),
    T('axes', 'Schwere Klingen', '30 % mehr Schaden', { damage: ['x', 1.3] }),
    T('gallop', 'Bessere Pferde', '25 % schneller, härterer Ansturm', { speed: ['x', 1.25], charge: ['x', 1.3] })],

  gaul_javelin: [T('second', 'Zweiter Speer', 'Werfen 30 % schneller', { interval: ['x', 0.77] })],
  gaul_warrior: [T('swords', 'Langschwerter', '30 % mehr Schaden', { damage: ['x', 1.3] }), T('mail', 'Kettenhemden', '30 % mehr Leben', { hp: ['x', 1.3] })],
  gaul_nervian: [T('oath', 'Schwur der Nervier', '25 % mehr Leben und Schaden', { hp: ['x', 1.25], damage: ['x', 1.25] })],
  gaul_archer: [T('hail', 'Pfeilhagel', 'Schießen 25 % schneller', { interval: ['x', 0.8] })],
  gaul_noble_rider: [T('lance', 'Stoßlanzen', 'Ansturm trifft 60 % härter', { charge: ['x', 1.6] }), T('horses', 'Edle Pferde', '30 % mehr Leben', { hp: ['x', 1.3] })],
  german_runner: [T('fury', 'Kampfrausch', '30 % mehr Schaden', { damage: ['x', 1.3] })],
  german_spearman: [T('dense', 'Dichte Reihe', '30 % mehr Leben', { hp: ['x', 1.3] }), T('frames', 'Lange Speere', 'Größere Reichweite, 20 % mehr Schaden', { range: ['+', 0.3], damage: ['x', 1.2] })],
  german_thrower: [T('throw', 'Weitwurf', '1 Feld mehr Reichweite', { range: ['+', 1] })],
  german_rider: [T('tough', 'Zähe Kerle', '35 % mehr Leben', { hp: ['x', 1.35] })],
  briton_warrior: [T('woad', 'Waidfarbe', '25 % mehr Leben und Schaden', { hp: ['x', 1.25], damage: ['x', 1.25] })],
  briton_noble: [T('swords', 'Langschwerter', '30 % mehr Schaden', { damage: ['x', 1.3] })],
  briton_slinger: [T('pebbles', 'Kieselvorrat', 'Schleudern 25 % schneller', { interval: ['x', 0.8] })],
  briton_chariot: [T('drivers', 'Meisterlenker', '20 % schneller, 25 % mehr Leben', { speed: ['x', 1.2], hp: ['x', 1.25] }), T('darts', 'Speerregen', '35 % mehr Schaden', { damage: ['x', 1.35] })],
  pompey_thracian: [T('romphaia', 'Rhomphaia', '30 % mehr Schaden', { damage: ['x', 1.3] })],
  pompey_legionary: [T('stand', 'Stehende Reihe', '30 % mehr Leben', { hp: ['x', 1.3] }), T('pilum', 'Schweres Pilum', 'Doppelte Wucht der Wurfsalve', { volley: ['x', 2] })],
  pompey_archer: [T('east', 'Hornbogen', '1 Feld mehr Reichweite', { range: ['+', 1] })],
  pompey_rider: [T('wing', 'Labienus führt', 'Ansturm 40 % härter, 20 % mehr Leben', { charge: ['x', 1.4], hp: ['x', 1.2] })],
  pontus_javelin: [T('second', 'Zweiter Speer', 'Werfen 30 % schneller', { interval: ['x', 0.77] })],
  pontus_phalanx: [T('sarissa', 'Lange Sarissen', 'Größere Reichweite, 25 % mehr Schaden', { range: ['+', 0.4], damage: ['x', 1.25] }), T('bronze', 'Bronzeschilde', 'Fernangriffe von vorn halbiert', { shield: ['=', 0.5] })],
  pontus_archer: [T('poison', 'Giftpfeile', '30 % mehr Schaden', { damage: ['x', 1.3] })],
  pontus_scythed_chariot: [T('blades', 'Längere Sicheln', '25 % mehr Schaden', { damage: ['x', 1.25] })],
  numidia_runner: [T('fury', 'Kampfrausch', '30 % mehr Schaden', { damage: ['x', 1.3] })],
  numidia_legionary: [T('drill', 'Römischer Drill', '25 % mehr Leben und Schaden', { hp: ['x', 1.25], damage: ['x', 1.25] })],
  numidia_archer: [T('hail', 'Pfeilhagel', 'Schießen 25 % schneller', { interval: ['x', 0.8] })],
  numidia_rider: [T('swarm', 'Schwarm', '35 % mehr Schaden', { damage: ['x', 1.35] })],
  numidia_elephant: [T('armor', 'Panzerdecken', '20 % mehr Leben', { hp: ['x', 1.2] }), T('tusks', 'Eisenspitzen', '20 % mehr Schaden', { damage: ['x', 1.2] })],
  parthia_horse_archer: [T('shot', 'Parthischer Schuss', 'Schießen 25 % schneller', { interval: ['x', 0.8] }), T('bow', 'Hornbogen', '1 Feld mehr Reichweite', { range: ['+', 1] })],
  parthia_cataphract: [T('kontos', 'Kontos', 'Ansturm 40 % härter, 15 % mehr Schaden', { charge: ['x', 1.4], damage: ['x', 1.15] })],
  parthia_camel: [],
  parthia_spearman: [T('wall', 'Dichter Wall', '30 % mehr Leben', { hp: ['x', 1.3] })]
};
export const TRAINING_COST = [4, 6, 8];

// Verstärkungen: vor jeder Schlacht ab der zweiten eine von dreien, kostenlos.
export const BOONS = {
  gold: { name: 'Kriegskasse', text: '4 Denare extra', gold: 4 },
  heavy_hp: { name: 'Neue Schilde', text: 'Schwere: 12 % mehr Leben im ganzen Feldzug', army: { heavy: { hp: ['x', 1.12] } } },
  heavy_damage: { name: 'Geschliffene Schwerter', text: 'Schwere: 12 % mehr Schaden im ganzen Feldzug', army: { heavy: { damage: ['x', 1.12] } } },
  light_all: { name: 'Leichtes Gepäck', text: 'Leichte: 12 % mehr Tempo und Schaden', army: { light: { speed: ['x', 1.12], damage: ['x', 1.12] } } },
  archer_damage: { name: 'Pfeilmacher', text: 'Fernkämpfer: 15 % mehr Schaden', army: { archer: { damage: ['x', 1.15] } } },
  cavalry_hp: { name: 'Remonten', text: 'Kavallerie: 15 % mehr Leben', army: { cavalry: { hp: ['x', 1.15] } } },
  cavalry_charge: { name: 'Offenes Gelände', text: 'Kavallerie: 25 % härterer Ansturm', army: { cavalry: { charge: ['x', 1.25] } } },
  recruits: { name: 'Werber', text: '2 Trupps mehr anwerben in dieser Schlacht', recruits: 2 },
  moves: { name: 'Lagebesprechung', text: '4 Umstellungen mehr in dieser Schlacht', moves: 4 },
  training: { name: 'Ausbilder', text: 'Die nächste Ausbildung ist kostenlos', training: 1 },
  promotion: { name: 'Beförderung', text: 'Der erfahrenste Trupp steigt kostenlos eine Stufe auf', promotion: 1 },
  standards: { name: 'Adlerwache', text: 'Deine Feldzeichen halten doppelt so viel aus', standards: 2 },
  orders: { name: 'Hornbläser', text: 'Deine Befehle wirken 40 % länger', orders: 0.4 }
};

export const PACKS = {
  legion: { name: 'Zehnte Legion', text: 'Starke Mitte, wenig Bewegung', troops: ['rome_legionary', 'rome_legionary', 'rome_legionary', 'rome_legionary', 'rome_fourth_line', 'rome_javelin', 'rome_javelin', 'rome_cretan_archer', 'rome_cretan_archer'] },
  auxilia: { name: 'Hilfstruppen', text: 'Viele Fernkämpfer, dünne Linie', troops: ['rome_legionary', 'rome_legionary', 'rome_fourth_line', 'rome_cretan_archer', 'rome_cretan_archer', 'rome_balearic_slinger', 'rome_balearic_slinger', 'rome_javelin', 'rome_javelin'] },
  riders: { name: 'Reiterflügel', text: 'Schnelle Flanken, dünne Mitte', troops: ['rome_legionary', 'rome_legionary', 'rome_legionary', 'rome_gallic_rider', 'rome_gallic_rider', 'rome_german_rider', 'rome_antesignani', 'rome_antesignani'] }
};
export const ENEMY_START = {
  gauls: ['gaul_warrior', 'gaul_warrior', 'gaul_warrior', 'gaul_warrior', 'gaul_nervian', 'gaul_javelin', 'gaul_javelin', 'gaul_archer', 'gaul_archer'],
  germans: ['german_spearman', 'german_spearman', 'german_spearman', 'german_spearman', 'german_runner', 'german_runner', 'german_runner', 'german_thrower', 'german_rider'],
  britons: ['briton_noble', 'briton_noble', 'briton_noble', 'briton_warrior', 'briton_warrior', 'briton_warrior', 'briton_slinger', 'briton_slinger', 'briton_chariot'],
  pompeians: ['pompey_legionary', 'pompey_legionary', 'pompey_legionary', 'pompey_legionary', 'pompey_thracian', 'pompey_thracian', 'pompey_thracian', 'pompey_archer', 'pompey_rider'],
  pontus: ['pontus_phalanx', 'pontus_phalanx', 'pontus_phalanx', 'pontus_javelin', 'pontus_javelin', 'pontus_archer', 'pontus_scythed_chariot'],
  numidians: ['numidia_legionary', 'numidia_legionary', 'numidia_legionary', 'numidia_runner', 'numidia_runner', 'numidia_archer', 'numidia_rider', 'numidia_rider', 'numidia_rider'],
  parthians: ['parthia_spearman', 'parthia_spearman', 'parthia_spearman', 'parthia_horse_archer', 'parthia_horse_archer', 'parthia_horse_archer', 'parthia_cataphract', 'parthia_camel']
};

// Ein Satz je Einheit für die Anzeige: [gut gegen, schwach gegen, Besonderheit]
export const NOTES = {
  rome_javelin: ['Wagen, Elefanten, Fernkämpfer', 'Reiter', 'Wirft aus der Distanz und weicht vor Nahkämpfern zurück.'],
  rome_antesignani: ['Fernkämpfer, Elefanten', 'Schwere', 'Kämpft neben Reitern schneller und härter.'],
  rome_legionary: ['Leichte, Bogenschützen', 'Reiter', 'Wirft vor dem Aufprall eine Salve Pila. Der Schild fängt Pfeile ab.'],
  rome_fourth_line: ['Reiter, Wagen, Elefanten', 'Bogenschützen', 'Der Speerwall bricht jeden Ansturm.'],
  rome_cretan_archer: ['Leichte ohne Schild', 'Reiter', 'Größte Reichweite. Von einem Hügel ein Feld weiter.'],
  rome_balearic_slinger: ['Schildträger', 'Reiter', 'Bleikugeln schlagen durch Schilde.'],
  rome_gallic_rider: ['Fernkämpfer, Infanterie ohne Speere', 'Speerträger', 'Harter Ansturm nach kurzem Anlauf.'],
  rome_german_rider: ['Infanterie ohne Speere', 'Speerträger', 'Springt nach dem Ansturm ab und kämpft zu Fuß weiter.'],
  gaul_javelin: ['Wagen, Fernkämpfer', 'Reiter', 'Wirft aus der Distanz und weicht zurück.'],
  gaul_warrior: ['Leichte', 'Reiter', 'Zwölf Mann mit langen Schilden.'],
  gaul_nervian: ['Schwere', 'Fernkämpfer', 'Flieht nie. Halbiert kämpft der Trupp mit 60 % mehr Schaden.'],
  gaul_archer: ['Leichte ohne Schild', 'Reiter', 'Solide Reichweite.'],
  gaul_noble_rider: ['Infanterie ohne Speere', 'Speerträger', 'Der härteste Ansturm Galliens.'],
  german_runner: ['Fernkämpfer', 'Schwere', 'Sehr schnell, neben Reitern noch schneller.'],
  german_spearman: ['Reiter', 'Schwere, Fernkämpfer', 'Der Speerwall bricht jeden Ansturm.'],
  german_thrower: ['Wagen, Fernkämpfer', 'Reiter', 'Kurze, harte Würfe.'],
  german_rider: ['Infanterie ohne Speere', 'Speerträger', 'Springt nach dem Ansturm ab.'],
  briton_warrior: ['Fernkämpfer', 'Schwere', 'Zwölf schnelle Krieger ohne Rüstung.'],
  briton_noble: ['Leichte', 'Reiter', 'Kern des britannischen Heeres.'],
  briton_slinger: ['Leichte ohne Schild', 'Reiter', 'Schnelle Würfe, kurze Reichweite.'],
  briton_chariot: ['Infanterie ohne Speere', 'Speerträger, Leichte', 'Wirft im Vorbeifahren und weicht aus.'],
  pompey_thracian: ['Wagen, Fernkämpfer', 'Reiter', 'Wirft und weicht zurück.'],
  pompey_legionary: ['Leichte, Bogenschützen', 'Reiter', 'Dieselbe Schule wie deine Legionäre, samt Pila.'],
  pompey_archer: ['Leichte ohne Schild', 'Reiter', 'Weite Schüsse.'],
  pompey_rider: ['Infanterie ohne Speere', 'Speerträger', 'Labienus lässt sie an der Flanke angreifen.'],
  pontus_javelin: ['Wagen, Fernkämpfer', 'Reiter', 'Wirft und weicht zurück.'],
  pontus_phalanx: ['Reiter, Schwere von vorn', 'Fernkämpfer, Angriffe von hinten', 'Langsam, aber mit den längsten Lanzen.'],
  pontus_archer: ['Leichte ohne Schild', 'Reiter', 'Solide Reichweite.'],
  pontus_scythed_chariot: ['Dichte Reihen', 'Speerträger, Leichte', 'Trifft mehrere Soldaten zugleich.'],
  numidia_runner: ['Fernkämpfer', 'Schwere', 'Sehr schnell, neben Reitern noch schneller.'],
  numidia_legionary: ['Leichte, Bogenschützen', 'Reiter', 'Nach römischem Vorbild gedrillt.'],
  numidia_archer: ['Leichte ohne Schild', 'Reiter', 'Solide Reichweite.'],
  numidia_rider: ['Langsame Infanterie', 'Fernkämpfer', 'Wirft, weicht aus und kommt zurück.'],
  numidia_elephant: ['Dichte Reihen', 'Speerträger, Leichte', 'Wird schwer verletzt wild und trampelt auch eigene Leute nieder.'],
  parthia_horse_archer: ['Langsame Infanterie', 'Schnelle Reiter', 'Schießt im Zurückweichen. Neben Pfeilkamelen ein Viertel schneller.'],
  parthia_cataphract: ['Infanterie ohne Speere', 'Speerträger', 'Mann und Pferd in Eisen.'],
  parthia_camel: ['Fernkämpfer', 'Fast allem', 'Bringt den Bogenreitern Pfeile.'],
  parthia_spearman: ['Reiter', 'Schwere', 'Billiger Speerwall.']
};
export const TYPE_NAMES = { heavy: 'Schwere', light: 'Leichte', archer: 'Fernkämpfer', cavalry: 'Kavallerie' };

export const ENEMIES = {
  gauls: { people: 'Gallier', commander: 'Vercingetorix', years: '52 v. Chr.', color: '#5f9e50', intro: 'Vercingetorix hat die Stämme Galliens vereint. Zwischen zwei Hügeln bei Alesia fällt die Entscheidung.', hint: 'Besetze die Hügel mit Bogenschützen. Die Vierte Linie hält seine Adelsreiter auf.' },
  germans: { people: 'Germanen', commander: 'Ariovist', years: '58 v. Chr.', color: '#a07a4c', intro: 'Ariovist hat seine Wagen um die Schlachtreihe gestellt. Flucht ist nicht vorgesehen.', hint: 'Seine Speerträger halten Reiter auf. Der Wald schützt vor Pfeilen und sperrt Pferde aus.' },
  britons: { people: 'Britannier', commander: 'Cassivellaunus', years: '54 v. Chr.', color: '#5b8fd0', intro: 'Zwischen dir und Cassivellaunus liegt die Themse. Es gibt eine Brücke und zwei Furten.', hint: 'Wer in der Furt steht, wird leichter getroffen. Lass ihn herüberkommen oder nimm die Brücke schnell.' },
  pompeians: { people: 'Pompeianer', commander: 'Pompeius', years: '48 v. Chr.', color: '#4a72c4', intro: 'Pompeius war dein Verbündeter. Der Fluss schützt eine Flanke, an der anderen steht seine Reiterei.', hint: 'Stelle die Vierte Linie an die offene Flanke, so wie Caesar es tat.' },
  pontus: { people: 'Pontier', commander: 'Pharnakes', years: '47 v. Chr.', color: '#9b62bd', intro: 'Pharnakes greift durch das Tal von Zela an. Auf beiden Seiten liegt ein Höhenzug.', hint: 'Von oben nach unten kämpft es sich besser. Leichte und Speerträger halten die Sichelwagen auf.' },
  numidians: { people: 'Numider', commander: 'Juba', years: '46 v. Chr.', color: '#d79a3a', intro: 'Die Landenge von Thapsus ist schmal. Links und rechts ist Wasser, davor stehen Kriegselefanten.', hint: 'Wurfspeere auf die Elefanten. Verletzt trampeln sie die eigenen Leute nieder.' },
  parthians: { people: 'Parther', commander: 'Orodes', years: 'Was wäre wenn, 44 v. Chr.', color: '#33a39b', intro: 'Was wäre, wenn die Iden des März anders verlaufen wären? Caesar zieht nach Osten, um Crassus zu rächen.', hint: 'Reiter holen die Bogenreiter ein. Kretische Schützen treffen sie aus der Ferne.' }
};
export const GROUNDS = {
  W: ['Wald', 'Fußtruppen langsamer, halber Schaden durch Pfeile. Kein Durchkommen für Reiter.'],
  H: ['Hügel', 'Fernkämpfer reichen ein Feld weiter. Von oben nach unten ein Viertel mehr Schaden.'],
  '~': ['Wasser', 'Niemand kommt hier durch.'],
  f: ['Furt', 'Halbes Tempo. Wer darin steht, nimmt ein Viertel mehr Schaden.'],
  '=': ['Brücke', 'Der schnellste Weg über den Fluss.']
};
