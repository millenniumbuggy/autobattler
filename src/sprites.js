export const SPRITE_WIDTH = 56;
export const SPRITE_HEIGHT = 48;

const frame = (column, row) => Object.freeze([column, row]);

export const SPRITE_FRAMES = Object.freeze({
  rome_javelin: frame(0, 0),
  rome_antesignani: frame(1, 0),
  rome_legionary: frame(2, 0),
  rome_fourth_line: frame(3, 0),
  rome_cretan_archer: frame(4, 0),
  rome_balearic_slinger: frame(5, 0),
  rome_gallic_rider: frame(6, 0),
  rome_german_rider: frame(7, 0),
  gaul_javelin: frame(0, 1),
  gaul_warrior: frame(1, 1),
  gaul_nervian: frame(2, 1),
  gaul_archer: frame(3, 1),
  gaul_noble_rider: frame(4, 1),
  german_runner: frame(5, 1),
  german_spearman: frame(6, 1),
  german_thrower: frame(7, 1),
  german_rider: frame(0, 2),
  briton_warrior: frame(1, 2),
  briton_noble: frame(2, 2),
  briton_slinger: frame(3, 2),
  briton_chariot: frame(4, 2),
  pompey_thracian: frame(5, 2),
  pompey_legionary: frame(6, 2),
  pompey_archer: frame(7, 2),
  pompey_rider: frame(0, 3),
  pontus_javelin: frame(1, 3),
  pontus_phalanx: frame(2, 3),
  pontus_archer: frame(3, 3),
  pontus_scythed_chariot: frame(4, 3),
  numidia_runner: frame(5, 3),
  numidia_legionary: frame(6, 3),
  numidia_archer: frame(7, 3),
  numidia_rider: frame(0, 4),
  numidia_elephant: frame(1, 4),
  parthia_horse_archer: frame(2, 4),
  parthia_cataphract: frame(3, 4),
  rome_german_rider_dismounted: frame(4, 4),
  german_rider_dismounted: frame(5, 4),
  briton_chariot_dismounted: frame(6, 4)
});

let spriteSheet = null;
let spriteSheetPromise = null;

export function loadSpriteSheet() {
  if (spriteSheetPromise) {
    return spriteSheetPromise;
  }
  if (typeof globalThis.Image !== 'function') {
    spriteSheetPromise = Promise.resolve(false);
    return spriteSheetPromise;
  }
  spriteSheetPromise = new Promise((resolve) => {
    try {
      const image = new globalThis.Image();
      image.onload = () => {
        spriteSheet = image;
        resolve(true);
      };
      image.onerror = () => {
        resolve(false);
      };
      image.src = './assets/units.png';
    } catch {
      resolve(false);
    }
  });
  return spriteSheetPromise;
}

export function isSpriteSheetReady() {
  return Boolean(spriteSheet);
}

export function drawSprite(context, key, x, y, scale, mirrored) {
  context.imageSmoothingEnabled = false;
  const frame = SPRITE_FRAMES[key];
  if (!spriteSheet || !frame) {
    return false;
  }
  const [column, row] = frame;
  const width = SPRITE_WIDTH * scale;
  const height = SPRITE_HEIGHT * scale;
  const sourceX = column * SPRITE_WIDTH;
  const sourceY = row * SPRITE_HEIGHT;
  if (mirrored) {
    context.save();
    context.translate(x + width, y);
    context.scale(-1, 1);
    context.drawImage(spriteSheet, sourceX, sourceY, SPRITE_WIDTH, SPRITE_HEIGHT, 0, 0, width, height);
    context.restore();
    return true;
  }
  context.drawImage(spriteSheet, sourceX, sourceY, SPRITE_WIDTH, SPRITE_HEIGHT, x, y, width, height);
  return true;
}
