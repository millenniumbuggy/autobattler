import { BOARD_ROWS, BOARD_COLS, DEPLOYMENT_ROWS, SIDES, isDeploymentRow } from './data.js';
import { CARD_DEFINITIONS, hasCardEffect, swingDirections } from './cards.js';
import { getFaction } from './factions.js';
import { battleLineBonus, createFormationSnapshot, directionOffset } from './formations.js';
import { getEffectiveClass, getUnitDef, getUnitStats } from './units.js';
import { SPRITE_HEIGHT, SPRITE_WIDTH, drawSprite as drawSpriteFrame } from './sprites.js';
import { terrainAt } from './terrain.js';
import { paintTerrain, toScreenCells } from './terrain-art.js';

export const SPRITES = {
  rome_javelin: [
    '................',
    '.......M........',
    '......MWW.......',
    '......WWW.......',
    '.....PPPPP......',
    '....PPPPPPP.....',
    '...M.PPPPP..M...',
    '..MM.PPPPP.M....',
    '..M..PPPP..AAA..',
    '.....PPP..AAA...',
    '.....P.P..AAA...',
    '....PP.PP.......',
    '....P...P.......',
    '...MM...MM......',
    '................',
    '................'
  ],
  rome_antesignani: [
    '................',
    '......MM........',
    '......WW........',
    '.....PPPP.......',
    '.....PPPP..M....',
    '....PPPPPP.M....',
    '...M.PPPP..M....',
    '..MM.PPPP.AAA...',
    '..M..PPP..AAA...',
    '.....PPP..AAA...',
    '.....PP.P.......',
    '....PP...PP.....',
    '...PP.....P.....',
    '..MM......MM....',
    '................',
    '................'
  ],
  rome_legionary: [
    '............M...',
    '......AAAA..M...',
    '.....MMMMMM..M..',
    '....MMWWWWMM.M..',
    '....M.WWWW.M.M..',
    '.....PPPPPP..M..',
    '....PPPPPPPP.M..',
    '...M.PPPPPP..M..',
    '..MM.AAAAAA..M..',
    '..M..AAAAAA..M..',
    '..M..AAAAAA..M..',
    '..M..AAAAAA..M..',
    '.....PP..PP..M..',
    '....PPP..PPP.M..',
    '....MM....MM....',
    '................'
  ],
  rome_fourth_line: [
    '.............M..',
    '......AAAA...M..',
    '.....MMMMMM..M..',
    '....MMWWWWMM.M..',
    '....M.WWWW.MM...',
    '.....PPPPPPM....',
    '....PPPPPPPPM...',
    '...M.PPPPPP.M...',
    '..MM.AAAAAA.M...',
    '..M..AAAAAA..M..',
    '..M..AAAAAA..M..',
    '..M..AAAAAA..M..',
    '.....PP..PP.....',
    '....PPP..PPP....',
    '....MM....MM....',
    '................'
  ],
  rome_cretan_archer: [
    '......AAAA......',
    '.....AWWWWA.....',
    '.....A.WW..A....',
    '......PPPP......',
    '.....PPPPPP..BB.',
    '....PPPPPPPP.B..',
    '...M.PPPPPP.MB..',
    '..MM.AAAA..MB...',
    '..M..AAAA...B...',
    '..M..AAAA...B...',
    '......P.P....B..',
    '.....PP.PP...B..',
    '.....P...P..BB..',
    '....MM...MM.B...',
    '................',
    '................'
  ],
  rome_balearic_slinger: [
    '............B...',
    '...........B.B..',
    '......WW....B...',
    '.....WWWW...M...',
    '.....PPPP...M...',
    '....PPPPPP..M...',
    '...M.PPPPPP.M...',
    '..MM.PPPPPP.....',
    '..M..PPPP..BB...',
    '.....PPP..BBB...',
    '.....P.P..BB....',
    '....PP.PP.......',
    '....P...P.......',
    '...MM...MM......',
    '................',
    '................'
  ],
  rome_gallic_rider: [
    '............M...',
    '.......M....M...',
    '......MMM...M...',
    '......WWW...M...',
    '.....PPPPP..M...',
    '....PPPPPPP.M...',
    '...M.PPPPP..M...',
    '..MM.AAAAA..M...',
    '..M..AAAAA..M...',
    '.....BBAAABBBB..',
    '....BBBBBBBBBBBB',
    '...BB.BB..BB.B..',
    '...B..B....B.B..',
    '..BB..BB...BB...',
    '................',
    '................'
  ],
  rome_german_rider: [
    '................',
    '.......W........',
    '......WWW.......',
    '......WWW...M...',
    '.....PPPPP..M...',
    '....PPPPPPP.M...',
    '...M.PPPPP......',
    '..MM.PPPPP......',
    '..M..BBAAABBBB..',
    '.....BBBBBBBBBB.',
    '....BBBBBBBBBBBB',
    '...BB.BB..BB.B..',
    '..BBB.B....B.B..',
    '.BB..BB...BB....',
    '................',
    '................'
  ],
  gaul_javelin: [
    '.M..........M...',
    '.M..........M...',
    '.....WWW....M...',
    '.....WBW....M...',
    '....WWWWW...M...',
    '....WWWWW...M...',
    '..M.WWWWW...M...',
    '.M..WWWWW...M...',
    '.M...PPPPP..M...',
    '.....PPPPP......',
    '.....P.P........',
    '....PP.PP.......',
    '....P...P.......',
    '...MM...MM......',
    '................',
    '................'
  ],
  gaul_warrior: [
    '......AAAA......',
    '.....MMMMMM.....',
    '....MMWWWWMM....',
    '.....WWWW.......',
    '......PPPP......',
    '.....PPPPPP..A..',
    '....PPPPPP..AAA.',
    '...M.PPPP..AAAA.',
    '..MM.PPPP..AAAA.',
    '..M..PPPP..AAAA.',
    '.....PPPP..AAA..',
    '....PP.PP..A....',
    '....P.B.P.......',
    '...MM.B.MM......',
    '......B.........',
    '................'
  ],
  gaul_nervian: [
    '....M......M....',
    '...MMM....MM....',
    '..MMWWW...M.....',
    '..M.WWW...M.....',
    '.....PPP..M.....',
    '....PPPPP.M.....',
    '...PPPPPPM......',
    '..M.PPPP..BBBB..',
    '.MM.PPPP.BBBBBB.',
    '.M..PPPP.BBBBBB.',
    '....PPPP.BBBBBB.',
    '....PP.P..BBBB..',
    '...PP...P.......',
    '..MM.....MM.....',
    '................',
    '................'
  ],
  gaul_archer: [
    '................',
    '......WWW.......',
    '.....WWWWW......',
    '....PPPPPPP.....',
    '...PPPPPPPPP.B..',
    '..PPPAAPPPPP.B..',
    '..PPPPPPPPP..B..',
    '..PPPPPPPPP..B..',
    '...PPPPPPP...B..',
    '....PPPPP....B..',
    '....P.P.P....B..',
    '...PP...PP...B..',
    '...P.....P...B..',
    '..MM.....MM..B..',
    '................',
    '................'
  ],
  gaul_noble_rider: [
    '............M...',
    '......A.....M...',
    '.....AMA....M...',
    '.....MMM....M...',
    '....MWWW....M...',
    '....PPPP....M...',
    '...PPPPP....M...',
    '..M.PPPP....M...',
    '..M..AAW....M...',
    '.....BBAAABBBB..',
    '....BBBBBBBBBBBB',
    '...BB.BB..BB.B..',
    '...B..B....B.B..',
    '..BB..BB...BB...',
    '................',
    '................'
  ],
  german_runner: [
    '............M...',
    '......MM....M...',
    '.....MWWW...M...',
    '.....WWW....M...',
    '....WWWWW...M...',
    '....PPPPP...M...',
    '...PPPPPP.......',
    '..M.PPPP........',
    '.M..PPP.........',
    '....PP.P........',
    '...PP...PP......',
    '..PP.....PP.....',
    '.PP.......P.....',
    'WW........WW....',
    '................',
    '................'
  ],
  german_spearman: [
    '......MM........',
    '.....MWWW.......',
    '.....WWWW.......',
    '......PPPP......',
    '.....PPPPPP.....',
    'MMMMMMMMMMMMMMMM',
    '....PPPPPP......',
    '..AAA.PPPP......',
    '.AAAAA.PPP......',
    '.AAAAA.PPP......',
    '..AAA.PPPP......',
    '.....PP.PP......',
    '....PP...PP.....',
    '...MM.....MM....',
    '................',
    '................'
  ],
  german_thrower: [
    '................',
    '......WWW.......',
    '.....WWWWW......',
    '....BBBBBBB.....',
    '...BBBBBBBBB.M..',
    '..BBBBBBBBBB.M..',
    '..BBBBBBBBB.M...',
    '..BBBBBBBB.M....',
    '...BBBBBB.M.....',
    '....BBBB..M.....',
    '....PPPP..M.....',
    '...PP..PP.......',
    '...P....P.......',
    '..MM....MM......',
    '................',
    '................'
  ],
  german_rider: [
    '............M...',
    '.......W....M...',
    '......WWW...M...',
    '......WWW...M...',
    '.....PPPPP..M...',
    '....PPPPPPP.M...',
    '...M.PPPPP......',
    '..MM.PPPPP......',
    '.....BBBBBBB....',
    '....BBBBBBBBB...',
    '...BB.BB..BB....',
    '...B..B....B....',
    '..BB..BB...BB...',
    '................',
    '................',
    '................'
  ],
  briton_warrior: [
    '.....M..M..M....',
    '.....MMMMM......',
    '.....MWWWWM.....',
    '.....WWWWWW.....',
    '....WWPPPPWW....',
    '....WPPPPPPW....',
    '..M.WPPPPPPW.M..',
    '.MM..WPPPPW..MM.',
    '..M...PPPP...M..',
    '......PPPP......',
    '.....PP..PP.....',
    '....PP....PP....',
    '....P......P....',
    '...MM......MM...',
    '................',
    '................'
  ],
  briton_noble: [
    '......MMMM......',
    '.....MMMMMM.....',
    '.....MWWWWM.....',
    '......WWWW......',
    '....BBPPPPBB....',
    '...BBPPPPPPBB...',
    '..M.BPPPPPPB.M..',
    '.MM..PPPPPP..MM.',
    '..M..AAAAAA..M..',
    '.....AAAAAA.....',
    '.....AAAAAA.....',
    '.....AAAAAA.....',
    '.....PP..PP.....',
    '....MM....MM....',
    '...MM......MM...',
    '................'
  ],
  briton_slinger: [
    '............BB..',
    '...........B..B.',
    '......WW...B..B.',
    '.....WWWW..B.B..',
    '.....WWWW...B...',
    '....PPPPPP..M...',
    '...PPPPPPPP.M...',
    '..M.PPPPPP..M...',
    '.MM..PPPP..BBB..',
    '..M..PPP..BBB...',
    '.....PP.P..BB...',
    '....PP..PP......',
    '....P....P......',
    '...MM....MM.....',
    '................',
    '................'
  ],
  briton_chariot: [
    '..............M.',
    '.....W.......M..',
    '....WWW......M..',
    '....WWW..P...M..',
    '...BBBBB.PPP.M..',
    '..BBBBBBBBPPP...',
    '.BB.BB.BB.PPP...',
    '.B..B..B..PPP...',
    '..BBBBBBBBAAAA..',
    '.BBBBBBBBAAAAAA.',
    '..B..B..AA..AA..',
    '.......AAAAAA...',
    '......AA....AA..',
    '.....AA......AA.',
    '....AA........AA',
    '................'
  ],
  briton_chariot_dismounted: [
    '..............M.',
    '......WW.....M..',
    '.....WWWW....M..',
    '.....WPPW....M..',
    '......PPPP...M..',
    '.....PPPPPP..M..',
    '..M..PPPPPP..M..',
    '.MM..PPPPPP.M...',
    '..M...PPPP......',
    '......PPPP..BB..',
    '.....PP..PP.BB..',
    '....PP....PP....',
    '....P......P....',
    '...MM......MM...',
    '................',
    '................'
  ],
  pompey_thracian: [
    '......MM........',
    '.....MMMM.......',
    '....MMMMMM......',
    '.....WWWW.......',
    '....PPPPPP..M...',
    '...PPPPPPPP.M...',
    '..M.PPPPPP..M...',
    '.MM..PPPP..AAA..',
    '..M..PPP..AAAA..',
    '.....PPP..AAAA..',
    '.....PP.P...AA..',
    '....PP..PP......',
    '....P....P......',
    '...MM....MM.....',
    '................',
    '................'
  ],
  pompey_legionary: [
    '............M...',
    '......MMMM..M...',
    '.....MMMMMM..M..',
    '....MMWWWWMM.M..',
    '....M.WWWW.M.M..',
    '.....PPPPPP..M..',
    '....PPPPPPPP.M..',
    '...M.PPPPPP..M..',
    '..MM.PPPPPP..M..',
    '..M..PBBBBP..M..',
    '.....PBBBBP.....',
    '.....PBBBBP.....',
    '.....PP..PP..M..',
    '....PPP..PPP.M..',
    '....MM....MM....',
    '................'
  ],
  pompey_archer: [
    '......MM........',
    '.....MMMM.......',
    '.....MWWWWM.....',
    '......WWWW......',
    '....PPPPPPP..B..',
    '...PPPPPPPPP.B..',
    '..PPPPPPPPP..B..',
    '..PPPPPPPPP.B.B.',
    '...PPPPPPP...B..',
    '...PPPPPPP...B..',
    '..PPPPPPPPP..B..',
    '..PPPPPPPPP..B..',
    '..PPPPPPPPP.....',
    '..PPPPPPPPP.....',
    '...MM.....MM....',
    '................'
  ],
  pompey_rider: [
    '..............M.',
    '......A......M..',
    '.....AMA.....M..',
    '.....MMM.....M..',
    '....MWWWW....M..',
    '....PPPPP....M..',
    '...BPPPPP....M..',
    '..BB.PPPP....M..',
    '..B..BBAAABBBB..',
    '.....BBBBBBBBBB.',
    '....BBBBBBBBBBBB',
    '...BB.BB..BB.B..',
    '...B..B....B.B..',
    '..BB..BB...BB...',
    '................',
    '................'
  ],
  pontus_javelin: [
    '.M..........M...',
    '.M...MM.....M...',
    '.M..MMMM....M...',
    '.M..MWWW....M...',
    '....WWWW....M...',
    '...PPPPPP...M...',
    '..PPPPPPPP..M...',
    '.M.PPPPPP...M...',
    '.M..PPPP..AAA...',
    '....PPP..AAA....',
    '....PP.P..AA....',
    '...PP..PP.......',
    '...P....P.......',
    '..MM....MM......',
    '................',
    '................'
  ],
  pontus_phalanx: [
    '..............M.',
    '..............M.',
    '......WW.....M..',
    '.....WWWW....M..',
    '....PPPPPP...M..',
    '...PPPPPPPP..M..',
    '..M.PPPPPP...M..',
    '.MM..PPPP.MMMM..',
    '..M..PPP.MMMMM..',
    '.....PPP.MMMMM..',
    '.....PP.P.MMM...',
    '....PP..PP......',
    '....P....P......',
    '...MM....MM.....',
    '................',
    '................'
  ],
  pontus_archer: [
    '......MM........',
    '.....MMMM.......',
    '.....MWWWWM.....',
    '......WWWW......',
    '....PPPPPPP..B..',
    '...PPPPPPPPP.B..',
    '..PPPPPPPPP.B.B.',
    '..PPPPPPPPP..B..',
    '...PPPPPPP...B..',
    '....PPPPPPP.....',
    '....PP...PP.....',
    '....PP...PP.....',
    '....PP...PP.....',
    '...MM.....MM....',
    '................',
    '................'
  ],
  pontus_scythed_chariot: [
    '................',
    '.....W.....W....',
    '....WWW...WWW...',
    '....WWW...WWW...',
    '...BBBBB.BBBBB..',
    '..BBBBPPPPBBBB..',
    '.BB.BBPPPPBB....',
    '.B..B..B..B.....',
    '..BBBBBBBBBBB...',
    '.BBBBBBBBBBBBB..',
    'MMMMMMMMMMMMMMMM',
    '...BB.BB..BB....',
    '...B..B....B....',
    '..BB..BB...BB...',
    '................',
    '................'
  ],
  numidia_runner: [
    '............M...',
    '......WW....M...',
    '.....WWWW...M...',
    '....WBBWW...M...',
    '....PPPPPP..M...',
    '...PBBPPPP..M...',
    '..M.PPPPPP..M...',
    '.MM..PPPP.......',
    '..M..PPP..BB....',
    '....PP.P..BB....',
    '...PP...PP......',
    '..PP.....PP.....',
    '.PP.......P.....',
    'WW........WW....',
    '................',
    '................'
  ],
  numidia_legionary: [
    '............M...',
    '......MMMM..M...',
    '.....MMMMMM..M..',
    '....MMWWWWMM.M..',
    '....M.WWWW.M.M..',
    '.....PPPPPP..M..',
    '....PPPPPPPP.M..',
    '...M.PPPPPP..M..',
    '..MM..MMMM...M..',
    '..M..MMMMMM..M..',
    '.....MMMMMM.....',
    '.....MMMMMM.....',
    '.....PP..PP..M..',
    '....PPP..PPP.M..',
    '....MM....MM....',
    '................'
  ],
  numidia_archer: [
    '................',
    '.....MMMMMM.....',
    '.....WWWWWW.....',
    '......WWWW......',
    '....PPPPPPP..B..',
    '...PPPPPPPPP.B..',
    '..PPPPPPPPP.B.B.',
    '..PPPPPPPPP..B..',
    '...PPPPPPP...B..',
    '....PPPPP....B..',
    '....PP.PP....B..',
    '...PP...PP......',
    '...P.....P......',
    '..MM.....MM.....',
    '................',
    '................'
  ],
  numidia_rider: [
    '.M..........M...',
    '.M.....W....M...',
    '.M....WWW...M...',
    '.M....WWW...M...',
    '......WWWW..M...',
    '.....WWWWW..M...',
    '....BBBBBBB.....',
    '...BBBBBBBBB....',
    '..BB.BB..BB.....',
    '..B..B....B.....',
    '.BB..BB...BB....',
    '................',
    '................',
    '................',
    '................',
    '................'
  ],
  numidia_elephant: [
    '......W.........',
    '.....WWW........',
    '....PPPPP.......',
    '...BBBBBBB......',
    '..BBBBBBBBBB....',
    '.BBBBBBBBBBBB...',
    '.BBBBBBBBBBBBBB.',
    'BBBBBBBBBBBBBBBB',
    'BBBBBBBBBBBBBBBB',
    '.BBBBBBBBBBBBBMM',
    '.BB.BB..BB..BMM.',
    '.B..B....B..BMM.',
    '...BB....BB..B..',
    '...BB....BB.....',
    '................',
    '................'
  ],
  parthia_horse_archer: [
    '..............B.',
    '.....W.......B.B',
    '....WWW.....B..B',
    '...PPPPP....B...',
    '..PPPPPPP...B...',
    '.BBBBBBBBBB.....',
    'BBBBBBBBBBBB....',
    'BB.BB..BB.BB....',
    'B..B....B..B....',
    'BB..BB...BB.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................'
  ],
  parthia_cataphract: [
    '......MMMM......',
    '.....MMMMMM.....',
    '.....MMMMMM.....',
    '....MMMMMMMM....',
    '...MMMMMMMMMM...',
    'MMMMMMMMMMMMMMMM',
    '...MMMMMMMMMM...',
    '..MMMMMMMMMMMM..',
    '.MMMMMMMMMMMMMM.',
    'MMMMMMMMMMMMMMMM',
    'MMM.MMMM.MMMM...',
    'MM..MM...MM.....',
    'MM..MM...MM.....',
    '.MM..MM..MM.....',
    '................',
    '................'
  ],
  light: [
    '................',
    '.......M........',
    '......MMM.......',
    '......WWW.......',
    '.....PPPPP......',
    '....PPPPPPP.....',
    '...M.PPPPP..A...',
    '..MM.PPPPP.AAA..',
    '..M..PPPPP.AAA..',
    '..M...PPP..AA...',
    '......P.P.......',
    '.....PP.PP......',
    '.....P...P......',
    '....MM...MM.....',
    '................',
    '................'
  ],
  heavy: [
    '................',
    '......AAAA......',
    '.....MMMMMM.....',
    '....MMWWWWMM....',
    '....M.WWWW.M....',
    '.....PPPPPP.....',
    '....PPPPPPPP....',
    '...M.PPPPPP.M...',
    '..MM.AAAAAA.MM..',
    '..M..AAAAAA..M..',
    '..M..AAAAAA..M..',
    '.....PPPPPP.....',
    '.....PP..PP.....',
    '....PPP..PPP....',
    '....MM....MM....',
    '................'
  ],
  archer: [
    '................',
    '......AAAA......',
    '.....AWWWWA.....',
    '.....A.WW..A....',
    '......PPPP......',
    '.....PPPPPP..BB.',
    '....PPPPPPPP.B..',
    '...M.PPPPPP.MB..',
    '..MM..PPPP..MB..',
    '..M...PPPP...B..',
    '......P.P....B..',
    '.....PP.PP...B..',
    '.....P...P..BB..',
    '....MM...MM.B...',
    '................',
    '................'
  ],
  cavalry: [
    '................',
    '.......M........',
    '......MMM.......',
    '......WWW.......',
    '.....PPPPP......',
    '....PPPPPPP.....',
    '...M.PPPPP......',
    '..MM..PPPP......',
    '..M..BBAAABBBB..',
    '.....BBBBBBBBBB.',
    '....BBBBBBBBBBBB',
    '...BB.BB..BB.B..',
    '...B..B....B.B..',
    '..BB..BB...BB...',
    '................',
    '................'
  ]
};

const TYPE_ACCENTS = {
  light: '#79c7d4',
  heavy: '#f0a35e',
  archer: '#a9d36e',
  cavalry: '#c69be8'
};

const TERRAIN_FILLS = Object.freeze({
  W: 'rgba(38, 66, 43, 0.58)',
  H: 'rgba(112, 131, 74, 0.48)',
  '~': 'rgba(39, 85, 123, 0.68)',
  f: 'rgba(95, 143, 156, 0.58)'
});

export function drawSpritePreview(canvas, unitKey, factionKey) {
  const definition = getUnitDef({ unitKey });
  const faction = getFaction(factionKey);
  if (!definition || !faction) {
    throw new Error(`Sprite nicht verfügbar: ${unitKey}.`);
  }
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const scale = Math.min(canvas.width / SPRITE_WIDTH, canvas.height / SPRITE_HEIGHT);
  const x = (canvas.width - SPRITE_WIDTH * scale) / 2;
  const y = (canvas.height - SPRITE_HEIGHT * scale) / 2;
  if (drawSpriteFrame(ctx, unitKey, x, y, scale, false)) {
    return;
  }
  const sprite = SPRITES[unitKey] ?? SPRITES[definition.type];
  const palette = { ...faction.palette, A: TYPE_ACCENTS[definition.type] };
  const pixel = Math.max(1, Math.floor(Math.min(canvas.width, canvas.height) / 16));
  const offsetX = (canvas.width - 16 * pixel) / 2;
  const offsetY = (canvas.height - 16 * pixel) / 2;
  sprite.forEach((line, row) => {
    [...line].forEach((symbol, col) => {
      const color = palette[symbol];
      if (!color) {
        return;
      }
      ctx.fillStyle = color;
      ctx.fillRect(offsetX + col * pixel, offsetY + row * pixel, pixel, pixel);
    });
  });
}

const CARD_FRAME_SIZE = 52;
let cardSheet = null;
let cardSheetPromise = null;

export function loadCardSheet() {
  if (cardSheetPromise) {
    return cardSheetPromise;
  }
  if (typeof globalThis.Image !== 'function') {
    cardSheetPromise = Promise.resolve(false);
    return cardSheetPromise;
  }
  cardSheetPromise = new Promise((resolve) => {
    try {
      const image = new globalThis.Image();
      image.onload = () => {
        cardSheet = image;
        resolve(true);
      };
      image.onerror = () => resolve(false);
      image.src = './assets/cards.png';
    } catch {
      resolve(false);
    }
  });
  return cardSheetPromise;
}

export function drawCardImage(context, key, x, y, size) {
  const definition = CARD_DEFINITIONS[key];
  context.imageSmoothingEnabled = false;
  if (cardSheet && definition) {
    const [column, row] = definition.frame;
    context.drawImage(cardSheet, column * CARD_FRAME_SIZE, row * CARD_FRAME_SIZE, CARD_FRAME_SIZE, CARD_FRAME_SIZE, x, y, size, size);
    return true;
  }
  context.fillStyle = '#15221c';
  context.fillRect(x, y, size, size);
  context.strokeStyle = '#f3d37a';
  context.lineWidth = Math.max(1, size / 26);
  context.strokeRect(x + 1, y + 1, size - 2, size - 2);
  context.fillStyle = '#f0e4c5';
  context.font = `bold ${Math.max(8, size / 3)}px monospace`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(definition?.name.slice(0, 2) ?? '?', x + size / 2, y + size / 2);
  return false;
}

export function drawCardPreview(canvas, key) {
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, canvas.width, canvas.height);
  const size = Math.min(canvas.width, canvas.height);
  return drawCardImage(context, key, (canvas.width - size) / 2, (canvas.height - size) / 2, size);
}

export function boardCellRect(row, col, cellSize = 64) {
  return {
    x: (BOARD_ROWS - 1 - row) * cellSize,
    y: col * cellSize,
    width: cellSize,
    height: cellSize
  };
}

export class BoardRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.width = BOARD_ROWS * 64;
    this.height = BOARD_COLS * 64;
    this.cellSize = 64;
    canvas.width = this.width * 2;
    canvas.height = this.height * 2;
    this.context = canvas.getContext('2d');
    this.context.setTransform?.(2, 0, 0, 2, 0, 0);
    this.context.imageSmoothingEnabled = false;
    this.terrainPreparation = null;
  }

  prepareTerrain(terrain) {
    const current = this.terrainPreparation;
    if (current && current.terrain === terrain && current.seed === terrain?.seed) {
      return current.promise;
    }
    const preparation = { terrain, seed: terrain?.seed, canvas: null, promise: null };
    this.terrainPreparation = preparation;
    if (typeof globalThis.document?.createElement !== 'function' || typeof globalThis.ImageData !== 'function') {
      preparation.promise = Promise.resolve(false);
      return preparation.promise;
    }
    let canvas;
    let context;
    try {
      canvas = globalThis.document.createElement('canvas');
      canvas.width = this.width;
      canvas.height = this.height;
      context = canvas.getContext('2d');
      if (!context || typeof context.putImageData !== 'function') {
        throw new Error('Keine Terrain-Zeichenfläche verfügbar.');
      }
    } catch {
      preparation.promise = Promise.resolve(false);
      return preparation.promise;
    }
    preparation.promise = new Promise((resolve) => {
      setTimeout(() => {
        if (this.terrainPreparation !== preparation) {
          resolve(false);
          return;
        }
        try {
          const image = paintTerrain(toScreenCells(terrain.cells), preparation.seed);
          context.putImageData(new globalThis.ImageData(image.data, image.width, image.height), 0, 0);
          preparation.canvas = canvas;
          resolve(true);
        } catch {
          resolve(false);
        }
      }, 0);
    });
    return preparation.promise;
  }

  terrainCanvas(terrain) {
    const preparation = this.terrainPreparation;
    if (!preparation || preparation.terrain !== terrain || preparation.seed !== terrain?.seed) {
      return null;
    }
    return preparation.canvas;
  }

  cellRect(row, col) {
    return boardCellRect(row, col, this.cellSize);
  }

  render(state, ui = {}) {
    const ctx = this.context;
    const concealed = Boolean(ui.enemyVeil);
    const motion = (ui.motion ?? []).filter((event) => !concealed || event.side !== SIDES.ENEMY);
    const motionProgress = ui.motionProgress ?? 1;
    ctx.clearRect(0, 0, this.width, this.height);
    this.drawBoard(state, ui);
    this.drawCardMarkings(state, ui);
    if (ui.drag?.dragging) {
      this.drawDragSource(ui.drag);
    }
    const visibleUnits = (ui.drag?.previewUnits ?? state.units).filter((candidate) => (
      candidate.hp > 0 && Number.isInteger(candidate.row) && Number.isInteger(candidate.col) &&
      (!concealed || candidate.side !== SIDES.ENEMY)
    ));
    const frames = visibleUnits.sort((left, right) => left.row - right.row).map((unit) => {
      const movement = motion.find((event) => event.unitId === unit.id);
      const renderedUnit = movement ? this.interpolateUnit(unit, movement, motionProgress) : unit;
      const attackProgress = ui.attacks?.some((attack) => attack.attackerId === unit.id) ? ui.feedbackProgress ?? 1 : 0;
      return { unit, renderedUnit, movement, attackProgress };
    });
    const formationUnits = frames.map(({ renderedUnit }) => ({
      ...renderedUnit,
      row: Math.round(renderedUnit.row),
      col: Math.round(renderedUnit.col)
    }));
    const formations = createFormationSnapshot(formationUnits, state.terrain);
    for (const { unit, renderedUnit, movement, attackProgress } of frames) {
      this.drawUnit(
        renderedUnit,
        ui.selectedUnitId === unit.id,
        state,
        attackProgress,
        movement ? motionProgress : null,
        formations.get(unit.id)
      );
    }
    if (motion.length > 0) {
      this.drawMotionArrows(motion, motionProgress);
    }
    this.drawCardFeedback(state, ui);
    if (!concealed && ui.attacks?.length > 0) {
      this.drawAttackFeedback(state, ui.attacks, ui.feedbackProgress ?? 1);
    }
    if (!concealed && ui.experience?.length > 0) {
      this.drawExperienceFeedback(state, ui.experience, ui.feedbackProgress ?? 1);
    }
    if (!concealed && ui.debris?.length > 0) {
      this.drawDebris(state, ui.debris, ui.feedbackProgress ?? 1);
    }
    if (concealed) {
      this.drawEnemyVeil(ui.enemyVeil, state);
    }
  }

  drawCardMarkings(state, ui) {
    const ctx = this.context;
    for (const unit of state.units) {
      if (unit.hp <= 0 || !hasCardEffect(unit, 'halten')) {
        continue;
      }
      const rect = this.cellRect(unit.row, unit.col);
      this.drawPixelShield(ctx, rect.x + 4, rect.y + 4, 1, 1);
    }
    const allowedUnitIds = new Set(ui.cardTargeting?.allowedUnitIds ?? []);
    for (const unit of state.units) {
      if (!allowedUnitIds.has(unit.id)) {
        continue;
      }
      const rect = this.cellRect(unit.row, unit.col);
      ctx.save();
      ctx.fillStyle = 'rgba(243, 211, 122, 0.18)';
      ctx.strokeStyle = '#f3d37a';
      ctx.lineWidth = 3;
      ctx.fillRect(rect.x + 4, rect.y + 4, rect.width - 8, rect.height - 8);
      ctx.strokeRect(rect.x + 4, rect.y + 4, rect.width - 8, rect.height - 8);
      ctx.restore();
    }
  }

  drawCardFeedback(state, ui) {
    if (state.phase === 'orders') {
      this.drawPlannedOrders(state);
    } else {
      this.drawActiveOrderIcons(state, ui.enemyCommandReveal?.length > 0 ? SIDES.ENEMY : null);
    }
    if (ui.enemyCommandReveal?.length > 0) {
      this.drawEnemyCommandReveal(state, ui.enemyCommandReveal);
    }
    if (ui.pendingCardPlay) {
      this.drawDirectionChoices(ui.pendingCardPlay, state);
    }
  }

  drawActiveOrderIcons(state, hiddenSide = null) {
    const ctx = this.context;
    for (const unit of state.units) {
      if (unit.hp <= 0 || unit.side === hiddenSide) {
        continue;
      }
      const types = [...new Set([
        ...(unit.order ? [unit.order.type] : []),
        ...(unit.cardEffects ?? []).map((effect) => effect.type)
      ])].filter((type) => type !== 'halten' && CARD_DEFINITIONS[type === 'warten' ? 'zurueckfallen' : type]);
      const rect = this.cellRect(unit.row, unit.col);
      types.slice(0, 2).forEach((type, index) => {
        const key = type === 'warten' ? 'zurueckfallen' : type;
        drawCardImage(ctx, key, rect.x + 3 + index * 20, rect.y + 3, 18);
      });
    }
  }

  drawPlannedOrders(state) {
    const ctx = this.context;
    for (const play of state.orders?.plays?.player ?? []) {
      const card = state.cards.player.hand.find((candidate) => candidate.id === play.cardId);
      const unit = state.units.find((candidate) => candidate.id === play.unitId && candidate.hp > 0);
      if (!card || !unit) {
        continue;
      }
      if (card.key === 'schwenken' || card.key === 'zurueckfallen') {
        this.drawPlannedPath(unit, card.key, play.direction);
      } else {
        const rect = this.cellRect(unit.row, unit.col);
        drawCardImage(ctx, card.key, rect.x + rect.width - 24, rect.y + 3, 21);
      }
    }
  }

  drawEnemyCommandReveal(state, plays) {
    const ctx = this.context;
    for (const play of plays) {
      const unit = state.units.find((candidate) => candidate.id === play.unitId && candidate.hp > 0);
      if (!unit) {
        continue;
      }
      if (play.key === 'schwenken' || play.key === 'zurueckfallen') {
        this.drawPlannedPath(unit, play.key, play.direction, '#a9c46c');
      } else {
        const rect = this.cellRect(unit.row, unit.col);
        ctx.save();
        ctx.strokeStyle = '#a9c46c';
        ctx.lineWidth = 2;
        ctx.strokeRect(rect.x + rect.width - 26, rect.y + 1, 25, 25);
        ctx.restore();
        drawCardImage(ctx, play.key, rect.x + rect.width - 24, rect.y + 3, 21);
      }
    }
  }

  drawPlannedPath(unit, key, direction, color = '#f3d37a') {
    const ctx = this.context;
    let current = { row: unit.row, col: unit.col };
    const steps = key === 'schwenken' ? 3 : 2;
    const moveDirection = key === 'schwenken' ? direction : 'zurueck';
    for (let index = 0; index < steps; index += 1) {
      const offset = directionOffset(unit.side, moveDirection);
      let next = { row: current.row + offset.row, col: current.col + offset.col };
      if (next.row < 0 || next.row >= BOARD_ROWS || next.col < 0 || next.col >= BOARD_COLS) {
        if (key !== 'schwenken') {
          break;
        }
        const forward = directionOffset(unit.side, 'vor');
        next = { row: current.row + forward.row, col: current.col + forward.col };
        if (next.row < 0 || next.row >= BOARD_ROWS || next.col < 0 || next.col >= BOARD_COLS) {
          break;
        }
        this.drawArrow(this.center(current.row, current.col), this.center(next.row, next.col), color, 1, [], 5);
        return;
      }
      this.drawArrow(this.center(current.row, current.col), this.center(next.row, next.col), color, 1, [], 5);
      current = next;
    }
    if (key === 'schwenken') {
      const forward = directionOffset(unit.side, 'vor');
      const next = { row: current.row + forward.row, col: current.col + forward.col };
      if (next.row >= 0 && next.row < BOARD_ROWS && next.col >= 0 && next.col < BOARD_COLS) {
        this.drawArrow(this.center(current.row, current.col), this.center(next.row, next.col), color, 1, [], 5);
      }
    }
  }

  drawDirectionChoices(pending, state) {
    const unit = state.units.find((candidate) => candidate.id === pending.unitId && candidate.hp > 0);
    if (!unit) {
      return;
    }
    const ctx = this.context;
    const start = this.center(unit.row, unit.col);
    for (const direction of pending.directions ?? swingDirections(unit)) {
      const offset = directionOffset(unit.side, direction);
      const rect = this.cellRect(unit.row + offset.row, unit.col + offset.col);
      const end = { x: start.x - offset.row * this.cellSize, y: start.y + offset.col * this.cellSize };
      ctx.save();
      ctx.fillStyle = 'rgba(243, 211, 122, 0.55)';
      ctx.fillRect(rect.x + 6, rect.y + 6, rect.width - 12, rect.height - 12);
      ctx.restore();
      this.drawArrow(start, end, '#fff3cf', 1, [], 6);
    }
  }

  drawEnemyVeil(text, state) {
    const ctx = this.context;
    const x = this.cellRect(DEPLOYMENT_ROWS - 1, 0).x;
    const width = this.cellSize * DEPLOYMENT_ROWS;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, 0, width, this.height);
    ctx.clip();
    ctx.fillStyle = 'rgba(16, 25, 21, 0.96)';
    ctx.fillRect(x, 0, width, this.height);
    const terrainCanvas = this.terrainCanvas(state.terrain);
    if (terrainCanvas) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(terrainCanvas, 0, 0, this.width, this.height);
    } else {
      for (let row = 0; row < DEPLOYMENT_ROWS; row += 1) {
        for (let col = 0; col < BOARD_COLS; col += 1) {
          const terrainFill = TERRAIN_FILLS[terrainAt(state, row, col)];
          if (terrainFill) {
            const rect = this.cellRect(row, col);
            ctx.fillStyle = terrainFill;
            ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
          }
        }
      }
    }
    this.drawGrid();
    this.drawDeploymentZones(state, [SIDES.ENEMY]);
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = '#e7b54d';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 2, 2, width - 4, this.height - 4);
    ctx.fillStyle = '#f3d37a';
    ctx.font = 'bold 17px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(text, x + width / 2, this.height / 2, width - 16);
    ctx.restore();
  }

  drawGrid() {
    const ctx = this.context;
    const size = this.cellSize;
    ctx.save();
    ctx.strokeStyle = 'rgba(10, 20, 12, 0.22)';
    ctx.lineWidth = 1;
    for (let row = 0; row < BOARD_ROWS; row += 1) {
      const rect = this.cellRect(row, 0);
      ctx.beginPath();
      ctx.moveTo(rect.x, 0);
      ctx.lineTo(rect.x, this.height);
      ctx.stroke();
    }
    const rightEdge = this.cellRect(0, 0);
    ctx.beginPath();
    ctx.moveTo(rightEdge.x + size, 0);
    ctx.lineTo(rightEdge.x + size, this.height);
    ctx.stroke();
    for (let col = 0; col < BOARD_COLS; col += 1) {
      const rect = this.cellRect(BOARD_ROWS - 1, col);
      ctx.beginPath();
      ctx.moveTo(0, rect.y);
      ctx.lineTo(this.width, rect.y);
      ctx.stroke();
    }
    const bottomEdge = this.cellRect(BOARD_ROWS - 1, BOARD_COLS - 1);
    ctx.beginPath();
    ctx.moveTo(0, bottomEdge.y + size);
    ctx.lineTo(this.width, bottomEdge.y + size);
    ctx.stroke();
    ctx.restore();
  }

  drawDeploymentZones(state, sides = [SIDES.ENEMY, SIDES.PLAYER]) {
    if (!['deployment', 'aiPlanning', 'adjustment'].includes(state.phase)) {
      return;
    }
    const ctx = this.context;
    const size = this.cellSize;
    for (let row = 0; row < BOARD_ROWS; row += 1) {
      for (let col = 0; col < BOARD_COLS; col += 1) {
        const side = isDeploymentRow(SIDES.ENEMY, row)
          ? SIDES.ENEMY
          : isDeploymentRow(SIDES.PLAYER, row) ? SIDES.PLAYER : null;
        if (!side || !sides.includes(side)) {
          continue;
        }
        const rect = this.cellRect(row, col);
        ctx.fillStyle = side === SIDES.ENEMY ? 'rgba(112, 158, 91, 0.10)' : 'rgba(201, 79, 69, 0.10)';
        ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
      }
    }
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    for (const side of sides) {
      const firstRow = side === SIDES.ENEMY ? 0 : BOARD_ROWS - DEPLOYMENT_ROWS;
      const lastRow = side === SIDES.ENEMY ? DEPLOYMENT_ROWS - 1 : BOARD_ROWS - 1;
      const first = this.cellRect(firstRow, 0);
      const last = this.cellRect(lastRow, BOARD_COLS - 1);
      const x = Math.min(first.x, last.x);
      ctx.strokeStyle = side === SIDES.ENEMY ? '#70985b' : '#c94f45';
      ctx.strokeRect(x + 2, 2, size * DEPLOYMENT_ROWS - 4, this.height - 4);
    }
    ctx.restore();
  }

  drawBoard(state, ui) {
    const ctx = this.context;
    const terrainCanvas = this.terrainCanvas(state.terrain);
    ctx.imageSmoothingEnabled = false;
    if (terrainCanvas) {
      ctx.drawImage(terrainCanvas, 0, 0, this.width, this.height);
    } else {
      ctx.fillStyle = '#3d5a39';
      ctx.fillRect(0, 0, this.width, this.height);
      for (let row = 0; row < BOARD_ROWS; row += 1) {
        for (let col = 0; col < BOARD_COLS; col += 1) {
          const terrainFill = TERRAIN_FILLS[terrainAt(state, row, col)];
          if (terrainFill) {
            const rect = this.cellRect(row, col);
            ctx.fillStyle = terrainFill;
            ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
          }
        }
      }
    }
    this.drawGrid();
    this.drawDeploymentZones(state);
    if (state.phase === 'adjustment' && state.initiative?.winner === SIDES.PLAYER && state.initiative.remaining > 0) {
      ctx.save();
      ctx.strokeStyle = '#f3d37a';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      const eligibleUnits = state.units.filter((candidate) => candidate.hp > 0 && candidate.side === SIDES.PLAYER && !state.initiative.movedUnitIds.includes(candidate.id));
      for (const unit of eligibleUnits) {
        const rect = this.cellRect(unit.row, unit.col);
        ctx.strokeRect(rect.x + 4, rect.y + 4, rect.width - 8, rect.height - 8);
      }
      if (eligibleUnits.some((unit) => unit.id === ui.selectedUnitId)) {
        this.drawAdjustmentTargets(state, ui.selectedUnitId);
      }
      ctx.restore();
    }
    ctx.save();
    ctx.fillStyle = 'rgba(239, 224, 188, 0.48)';
    ctx.font = '10px monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    for (let row = 0; row < BOARD_ROWS; row += 1) {
      const rect = this.cellRect(row, 0);
      ctx.fillText(String(BOARD_ROWS - row), rect.x + this.cellSize / 2, 10);
    }
    ctx.textAlign = 'left';
    for (let col = 0; col < BOARD_COLS; col += 1) {
      const rect = this.cellRect(BOARD_ROWS - 1, col);
      ctx.fillText(String.fromCharCode(65 + col), 5, rect.y + this.cellSize / 2);
    }
    ctx.restore();
    this.drawDragTargets(ui.drag, false);
    this.drawDragTargets(ui.drag, true);
  }

  drawDragTargets(drag, currentOnly) {
    if (!drag?.dragging) {
      return;
    }
    const ctx = this.context;
    ctx.save();
    if (!currentOnly) {
      ctx.fillStyle = 'rgba(243, 211, 122, 0.10)';
      for (const target of drag.allowedTargets ?? []) {
        if (target.kind !== 'cell' && target.kind !== 'unit') {
          continue;
        }
        const rect = this.cellRect(target.row, target.col);
        ctx.fillRect(rect.x + 6, rect.y + 6, rect.width - 12, rect.height - 12);
      }
    } else if (drag.target?.kind === 'cell' || drag.target?.kind === 'unit') {
      const rect = this.cellRect(drag.target.row, drag.target.col);
      ctx.fillStyle = drag.allowed ? 'rgba(243, 211, 122, 0.24)' : 'rgba(201, 79, 69, 0.28)';
      ctx.strokeStyle = drag.allowed ? '#f3d37a' : '#ff8a78';
      ctx.lineWidth = 4;
      ctx.fillRect(rect.x + 4, rect.y + 4, rect.width - 8, rect.height - 8);
      ctx.strokeRect(rect.x + 4, rect.y + 4, rect.width - 8, rect.height - 8);
    }
    ctx.restore();
  }

  drawDragSource(drag) {
    if (!drag.sourcePosition) {
      return;
    }
    const ctx = this.context;
    const rect = this.cellRect(drag.sourcePosition.row, drag.sourcePosition.col);
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = 'rgba(239, 224, 188, 0.10)';
    ctx.strokeStyle = '#efe0bc';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.fillRect(rect.x + 7, rect.y + 7, rect.width - 14, rect.height - 14);
    ctx.strokeRect(rect.x + 7, rect.y + 7, rect.width - 14, rect.height - 14);
    ctx.restore();
  }

  center(row, col) {
    const rect = this.cellRect(row, col);
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  }

  interpolateUnit(unit, movement, progress) {
    const clamped = Math.max(0, Math.min(1, progress));
    return {
      ...unit,
      row: movement.from.row + (movement.to.row - movement.from.row) * clamped,
      col: movement.from.col + (movement.to.col - movement.from.col) * clamped
    };
  }

  drawArrow(start, end, color, progress, lineDash = [], width = 3) {
    const clamped = Math.max(0, Math.min(1, progress));
    if (clamped <= 0) {
      return;
    }
    const ctx = this.context;
    const x = start.x + (end.x - start.x) * clamped;
    const y = start.y + (end.y - start.y) * clamped;
    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    const head = 11;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(lineDash);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - head * Math.cos(angle - Math.PI / 6), y - head * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x - head * Math.cos(angle + Math.PI / 6), y - head * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawMotionArrows(motion, progress) {
    const ctx = this.context;
    const size = this.cellSize;
    for (const event of motion) {
      const color = event.side === SIDES.PLAYER ? '#f0836f' : '#a9c46c';
      const start = this.center(event.from.row, event.from.col);
      const end = this.center(event.to.row, event.to.col);
      const rect = this.cellRect(event.from.row, event.from.col);
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(rect.x + 9, rect.y + 9, size - 18, size - 18);
      ctx.restore();
      this.drawArrow(start, end, color, progress, [8, 6], 3);
    }
  }

  drawAdjustmentTargets(state, unitId) {
    const ctx = this.context;
    const size = this.cellSize;
    const unit = state.units.find((candidate) => candidate.id === unitId && candidate.hp > 0);
    if (!unit) {
      return;
    }
    for (const [rowOffset, colOffset] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const row = unit.row + rowOffset;
      const col = unit.col + colOffset;
      if (row < 0 || row >= BOARD_ROWS || col < 0 || col >= BOARD_COLS ||
        terrainAt(state, row, col) === '~' || state.units.some((candidate) => candidate.hp > 0 && candidate.row === row && candidate.col === col)) {
        continue;
      }
      const rect = this.cellRect(row, col);
      ctx.fillStyle = 'rgba(243, 211, 122, 0.22)';
      ctx.fillRect(rect.x + 7, rect.y + 7, size - 14, size - 14);
      ctx.strokeStyle = '#f3d37a';
      ctx.lineWidth = 3;
      ctx.strokeRect(rect.x + 7, rect.y + 7, size - 14, size - 14);
    }
  }

  drawAttackFeedback(state, attacks, progress) {
    const ctx = this.context;
    const damage = new Map();
    for (const attack of attacks) {
      const attacker = state.units.find((unit) => unit.id === attack.attackerId);
      const target = state.units.find((unit) => unit.id === attack.targetId);
      if (!attacker || !target) {
        continue;
      }
      const current = damage.get(target.id) ?? { amount: 0, explanations: [] };
      current.amount += attack.amount;
      current.explanations.push(...(attack.explanation ?? []));
      damage.set(target.id, current);
      const start = this.center(attacker.row, attacker.col);
      const end = this.center(target.row, target.col);
      const ranged = Math.abs(attacker.row - target.row) + Math.abs(attacker.col - target.col) >= 2;
      this.drawArrow(start, end, ranged ? '#f3d37a' : '#ff8a78', progress, ranged ? [10, 6] : [], ranged ? 3 : 4);
    }
    if (progress <= 0.15) {
      return;
    }
    const damageProgress = (progress - 0.15) / 0.85;
    const shortLabels = {
      flank: 'Flanke',
      back: 'Rücken',
      'cavalry-foot': 'Reiter',
      'brace-cavalry': 'Speere',
      'light-heavy': 'Leichte',
      'own-line': 'Reihe',
      'target-line': 'Reihe',
      'dense-target': 'dicht',
      'cavalry-wedge': 'Keil',
      'covered-archers': 'Deckung',
      'loose-order': 'Ordnung'
    };
    for (const [unitId, feedback] of damage) {
      const target = state.units.find((unit) => unit.id === unitId);
      if (!target) {
        continue;
      }
      const largest = feedback.explanations
        .filter((entry) => !['base', 'level'].includes(entry.key) && entry.value > 0)
        .sort((left, right) => right.value - left.value)[0];
      const label = largest ? ` ${shortLabels[largest.key] ?? largest.label}` : '';
      const text = `-${feedback.amount}${label}`;
      const position = this.center(target.row, target.col);
      const y = position.y - 12 - damageProgress * 16;
      ctx.save();
      ctx.globalAlpha = Math.max(0.25, 1 - damageProgress * 0.45);
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#101915';
      ctx.fillStyle = '#ffdf70';
      ctx.strokeText(text, position.x, y);
      ctx.fillText(text, position.x, y);
      ctx.restore();
    }
  }

  drawExperienceFeedback(state, experience, progress) {
    if (progress <= 0.15) {
      return;
    }
    const ctx = this.context;
    const totals = new Map();
    for (const event of experience) {
      totals.set(event.unitId, (totals.get(event.unitId) ?? 0) + event.amount);
    }
    const experienceProgress = (progress - 0.15) / 0.85;
    for (const [unitId, amount] of totals) {
      const unit = state.units.find((candidate) => candidate.id === unitId);
      if (!unit) {
        continue;
      }
      const position = this.center(unit.row, unit.col);
      const y = position.y - 30 - experienceProgress * 12;
      ctx.save();
      ctx.globalAlpha = Math.max(0.25, 1 - experienceProgress * 0.45);
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#101915';
      ctx.fillStyle = '#9fd7ff';
      ctx.strokeText(`+${amount} EP`, position.x, y);
      ctx.fillText(`+${amount} EP`, position.x, y);
      ctx.restore();
    }
  }

  drawDebris(state, debris, progress) {
    if (progress < 0.65) {
      return;
    }
    const ctx = this.context;
    const size = this.cellSize;
    for (const event of debris) {
      const unit = state.units.find((candidate) => candidate.id === event.unitId);
      if (!unit) {
        continue;
      }
      const factionKey = unit.side === SIDES.PLAYER ? 'rome' : (state.enemyFaction ?? 'gauls');
      const faction = getFaction(factionKey);
      const rect = this.cellRect(unit.row, unit.col);
      const x = rect.x;
      const y = rect.y;
      ctx.fillStyle = faction.palette.M;
      ctx.fillRect(x + size * 0.2, y + size * 0.55, size * 0.2, size * 0.12);
      ctx.fillRect(x + size * 0.62, y + size * 0.3, size * 0.14, size * 0.2);
      ctx.fillStyle = faction.palette.B;
      ctx.fillRect(x + size * 0.42, y + size * 0.68, size * 0.28, size * 0.12);
    }
  }

  drawPixelSword(ctx, x, y, scale, value) {
    const unit = Math.max(1, scale);
    ctx.fillStyle = '#f3d37a';
    ctx.fillRect(x + 2 * unit, y, 2 * unit, 7 * unit);
    ctx.fillRect(x, y + 5 * unit, 6 * unit, 2 * unit);
    ctx.fillRect(x + 2 * unit, y + 7 * unit, 2 * unit, 3 * unit);
    ctx.fillRect(x + 8 * unit, y + 4 * unit, 5 * unit, unit);
    ctx.fillRect(x + 10 * unit, y + 2 * unit, unit, 5 * unit);
    for (let index = 0; index < value; index += 1) {
      ctx.fillRect(x + (8 + index * 3) * unit, y + 8 * unit, 2 * unit, 2 * unit);
    }
  }

  drawPixelShield(ctx, x, y, scale, value) {
    const unit = Math.max(1, scale);
    ctx.fillStyle = '#9fd7ff';
    ctx.fillRect(x, y, 7 * unit, 2 * unit);
    ctx.fillRect(x, y + 2 * unit, 2 * unit, 4 * unit);
    ctx.fillRect(x + 5 * unit, y + 2 * unit, 2 * unit, 4 * unit);
    ctx.fillRect(x + 2 * unit, y + 6 * unit, 3 * unit, 2 * unit);
    for (let index = 0; index < value; index += 1) {
      ctx.fillRect(x + (2 + index * 2) * unit, y + 3 * unit, unit, 2 * unit);
    }
  }

  drawBonusPlate(ctx, x, y, scale, icon, value) {
    const width = 22 * scale;
    const height = 12 * scale;
    ctx.fillStyle = '#101915';
    ctx.fillRect(x - scale, y - scale, width + 2 * scale, height + 2 * scale);
    ctx.fillStyle = icon === 'sword' ? '#f3d37a' : '#9fd7ff';
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = '#101915';
    if (icon === 'sword') {
      ctx.fillRect(x + 4 * scale, y + 2 * scale, 2 * scale, 5 * scale);
      ctx.fillRect(x + 2 * scale, y + 7 * scale, 6 * scale, scale);
      ctx.fillRect(x + 4 * scale, y + 8 * scale, 2 * scale, 2 * scale);
    } else {
      ctx.fillRect(x + 2 * scale, y + 2 * scale, 6 * scale, 5 * scale);
      ctx.fillRect(x + 3 * scale, y + 7 * scale, 4 * scale, scale);
      ctx.fillRect(x + 4 * scale, y + 8 * scale, 2 * scale, 2 * scale);
    }
    ctx.font = `bold ${10 * scale}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${icon === 'sword' ? '+' : '−'}${value}`, x + 15 * scale, y + height / 2 + 0.5 * scale);
  }

  drawFormationMarkers(ctx, x, y, size, scale, unit, formation) {
    const lineLength = formation?.battleLine.length ?? 0;
    const lineBonus = battleLineBonus(lineLength);
    const markerX = unit.side === SIDES.PLAYER ? x + size - 27 * scale : x + 5 * scale;
    let markerY = y + 15 * scale;
    const gap = 14 * scale;
    if (lineBonus > 0) {
      this.drawBonusPlate(ctx, markerX, markerY, scale, 'sword', lineBonus);
      this.drawBonusPlate(ctx, markerX, markerY + gap, scale, 'shield', lineBonus);
      markerY += 2 * gap;
    }
    if (formation?.cavalryWedge) {
      this.drawBonusPlate(ctx, markerX, markerY, scale, 'sword', 1);
      markerY += gap;
    }
    if (formation?.coveredArchers) {
      this.drawBonusPlate(ctx, markerX, markerY, scale, 'shield', 1);
    }
  }

  drawFacingNotch(ctx, x, y, size, scale, unit) {
    const facing = unit.facing ?? 'vor';
    if (facing === 'vor') {
      return;
    }
    const offset = directionOffset(unit.side, facing);
    const screenX = -offset.row;
    const screenY = offset.col;
    const thickness = Math.max(2, 3 * scale);
    const length = 8 * scale;
    ctx.fillStyle = '#efe0bc';
    if (screenX !== 0) {
      ctx.fillRect(screenX > 0 ? x + size - thickness : x, y + (size - length) / 2, thickness, length);
    } else {
      ctx.fillRect(x + (size - length) / 2, screenY > 0 ? y + size - thickness : y, length, thickness);
    }
  }

  drawUnit(unit, selected, state, attackProgress = 0, motionProgress = null, formation = null) {
    const ctx = this.context;
    const size = this.cellSize;
    const scale = size / 64;
    const stats = getUnitStats(unit);
    const rampageActive = unit.rampageActive || (attackProgress > 0 && unit.ability?.id === 'rampage' && unit.hp * 2 <= stats.maxHp);
    const wiggle = rampageActive && attackProgress > 0 ? Math.sin(attackProgress * Math.PI * 6) * size * 0.04 : 0;
    const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
    const clampedMotion = Math.max(0, Math.min(1, motionProgress ?? 0));
    const movementOffset = motionProgress !== null && !reducedMotion && Math.floor(clampedMotion * 6) % 2 === 1 ? -2 * scale : 0;
    const attackOffset = reducedMotion ? 0 : Math.sin(attackProgress * Math.PI) * 5 * scale * (unit.side === SIDES.PLAYER ? 1 : -1);
    const rect = this.cellRect(unit.row, unit.col);
    const x = rect.x + wiggle + attackOffset;
    const y = rect.y + movementOffset;
    const accent = TYPE_ACCENTS[unit.type];
    const levelSize = Math.max(8, Math.round(size * 0.14));
    const classSize = Math.max(7, Math.round(size * 7 / 64));
    ctx.save();
    ctx.fillStyle = unit.side === SIDES.PLAYER ? 'rgba(201, 79, 69, 0.20)' : 'rgba(140, 180, 90, 0.18)';
    ctx.fillRect(x, y, size, size);
    if (selected) {
      ctx.fillStyle = 'rgba(243, 211, 122, 0.18)';
      ctx.fillRect(x + 3, y + 3, size - 6, size - 6);
      ctx.strokeStyle = '#f3d37a';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 4, y + 4, size - 8, size - 8);
    }
    ctx.fillStyle = 'rgba(8, 14, 12, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x + size / 2, y + 47 * scale, 21 * scale, 4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    this.drawSprite(unit, x, y, state);
    const barWidth = size - 4;
    const hpRatio = Math.max(0, unit.hp / stats.maxHp);
    const name = getUnitDef(unit).shortName;
    let nameSize = Math.max(7, size * 10 / 64);
    ctx.font = `bold ${nameSize}px sans-serif`;
    while (nameSize > 7 && ctx.measureText(name).width > size - 8) {
      nameSize = Math.max(7, nameSize - 0.5);
      ctx.font = `bold ${nameSize}px sans-serif`;
    }
    ctx.fillStyle = 'rgba(8, 14, 12, 0.78)';
    ctx.fillRect(x, y + size - 16, size, 11);
    ctx.fillStyle = '#f0e4c5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, x + size / 2, y + size - 10.5);
    ctx.fillStyle = '#111a17';
    ctx.fillRect(x + 2, y + size - 5, barWidth, 5);
    ctx.fillStyle = hpRatio > 0.5 ? '#78a85a' : hpRatio > 0.25 ? '#e7b54d' : '#c94f45';
    ctx.fillRect(x + 3, y + size - 4, (barWidth - 2) * hpRatio, 3);
    const labels = [];
    if (getEffectiveClass(unit) !== unit.type) {
      labels.push('ZU FUSS');
    }
    if (rampageActive) {
      labels.push('PANIK');
    }
    if (labels.length > 0) {
      ctx.fillStyle = 'rgba(8, 14, 12, 0.78)';
      ctx.fillRect(x, y, size, 10);
      ctx.fillStyle = '#f0e4c5';
      ctx.font = `bold ${Math.max(7, size * 7 / 64)}px sans-serif`;
      ctx.fillText(labels.join(' · '), x + size / 2, y + 5);
    }
    const lineLength = formation?.battleLine.length ?? 0;
    if (lineLength >= 2) {
      const lineWidth = 3 * scale;
      const lineX = unit.side === SIDES.PLAYER ? x + size - lineWidth : x;
      ctx.fillStyle = '#f3d37a';
      ctx.fillRect(lineX, y, lineWidth, size);
    }
    ctx.fillStyle = '#111a17';
    ctx.fillRect(x + 2, y + 2, classSize + 2, classSize + 2);
    ctx.fillStyle = accent;
    ctx.fillRect(x + 3, y + 3, classSize, classSize);
    this.drawFormationMarkers(ctx, x, y, size, scale, unit, formation);
    this.drawFacingNotch(ctx, x, y, size, scale, unit);
    if (unit.level >= 2 || unit.veteran) {
      const levelWidth = unit.veteran ? 26 : 16;
      ctx.fillStyle = '#111a17';
      ctx.fillRect(x + size - levelWidth, y, levelWidth, 10);
      ctx.fillStyle = '#f3d37a';
      ctx.font = `bold ${levelSize}px sans-serif`;
      ctx.fillText(unit.veteran ? `★ ${unit.level}` : String(unit.level), x + size - levelWidth / 2, y + 5);
    }
    ctx.restore();
  }

  drawSprite(unit, x, y, state) {
    const ctx = this.context;
    const scale = this.cellSize / 64;
    const dismounted = unit.ability?.id === 'dismount' && unit.hasAttacked;
    const key = dismounted ? `${unit.unitKey}_dismounted` : unit.unitKey;
    if (drawSpriteFrame(ctx, key, x + 4 * scale, y + scale, scale, unit.side !== SIDES.PLAYER)) {
      return;
    }
    const dismountedSprite = dismounted ? SPRITES[`${unit.unitKey}_dismounted`] : null;
    const sprite = dismountedSprite ?? SPRITES[unit.unitKey] ?? SPRITES[unit.type];
    const factionKey = unit.side === SIDES.PLAYER ? 'rome' : (state.enemyFaction ?? 'gauls');
    const faction = getFaction(factionKey);
    const palette = { ...faction.palette, A: TYPE_ACCENTS[unit.type] };
    const pixel = Math.max(1, Math.floor(3 * scale));
    const offsetX = x + (this.cellSize - 16 * pixel) / 2;
    const offsetY = y + scale + (48 * scale - 16 * pixel) / 2;
    sprite.forEach((line, row) => {
      [...line].forEach((symbol, col) => {
        const color = palette[symbol];
        if (!color) {
          return;
        }
        ctx.fillStyle = color;
        ctx.fillRect(offsetX + col * pixel, offsetY + row * pixel, pixel, pixel);
      });
    });
  }
}

export function getBoardPointFromEvent(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * BOARD_ROWS * 64,
    y: (event.clientY - rect.top) / rect.height * BOARD_COLS * 64
  };
}

export function getCellFromEvent(canvas, event) {
  const { x, y } = getBoardPointFromEvent(canvas, event);
  const col = Math.floor(y / 64);
  const row = BOARD_ROWS - 1 - Math.floor(x / 64);
  if (row < 0 || row >= BOARD_ROWS || col < 0 || col >= BOARD_COLS) {
    return null;
  }
  return { row, col };
}
