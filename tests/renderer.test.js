import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BoardRenderer, boardCellRect, drawCardImage, drawCardPreview, loadCardSheet } from '../src/renderer.js';
import { makeUnit } from './helpers.js';

function createContext() {
  const target = { texts: [], lines: 0, dashes: [], fills: [], strokes: [], strokeStyles: [], lineWidths: [], images: [] };
  return new Proxy(target, {
    get(object, property) {
      if (property in object) {
        return object[property];
      }
      if (property === 'measureText') {
        return (text) => {
          const match = /([\d.]+)px/.exec(object.font ?? '');
          const fontSize = match ? Number(match[1]) : 10;
          return { width: String(text).length * fontSize * 0.6 };
        };
      }
      if (property === 'fillRect') {
        return (...args) => {
          object.fills.push({ color: object.fillStyle, args });
        };
      }
      if (property === 'strokeRect') {
        return (...args) => {
          object.strokes.push({ color: object.strokeStyle, args });
        };
      }
      if (property === 'fillText' || property === 'strokeText') {
        return (text) => {
          object.texts.push(String(text));
        };
      }
      if (property === 'drawImage') {
        return (...args) => {
          object.images.push(args);
        };
      }
      if (property === 'stroke') {
        return () => {
          object.strokeStyles.push(object.strokeStyle);
          object.lineWidths.push(object.lineWidth);
        };
      }
      if (property === 'setLineDash') {
        return (values) => {
          object.dashes.push([...values]);
        };
      }
      if (property === 'lineTo') {
        return () => {
          object.lines += 1;
        };
      }
      return () => {};
    },
    set(object, property, value) {
      object[property] = value;
      return true;
    }
  });
}

test('Angriffspfeile werden gezeichnet und Schaden pro Ziel wird summiert', () => {
  const context = createContext();
  const canvas = { width: 640, height: 640, getContext: () => context };
  const renderer = new BoardRenderer(canvas);
  const archer = makeUnit('unit-1', 'player', 'archer', 5, 0);
  const light = makeUnit('unit-2', 'player', 'light', 5, 1);
  const target = makeUnit('unit-3', 'enemy', 'heavy', 3, 0);
  const state = {
    phase: 'resolving',
    initiative: null,
    units: [archer, light, target]
  };
  const attacks = [
    { type: 'attack', attackerId: archer.id, targetId: target.id, amount: 2 },
    { type: 'attack', attackerId: light.id, targetId: target.id, amount: 3 }
  ];
  const experience = [
    { type: 'experience', unitId: archer.id, targetId: target.id, amount: 10 },
    { type: 'experience', unitId: light.id, targetId: target.id, amount: 10 }
  ];
  renderer.render(state, { attacks, experience, feedbackProgress: 1 });
  assert.equal(context.lines > 0, true);
  assert.equal(context.texts.includes('-5'), true);
  assert.equal(context.texts.includes('-2'), false);
  assert.equal(context.texts.includes('-3'), false);
  assert.equal(context.texts.includes('+10 EP'), true);
});

test('Der gestrichelte Schusspfeil hängt vom Abstand statt von der Klasse ab', () => {
  const context = createContext();
  const canvas = { width: 640, height: 640, getContext: () => context };
  const renderer = new BoardRenderer(canvas);
  const heavy = makeUnit('unit-heavy', 'player', 'heavy', 5, 0);
  const archer = makeUnit('unit-archer', 'player', 'archer', 5, 1);
  const distantTarget = makeUnit('unit-distant', 'enemy', 'heavy', 3, 0);
  const adjacentTarget = makeUnit('unit-adjacent', 'enemy', 'light', 5, 2);
  const state = {
    phase: 'resolving',
    initiative: null,
    units: [heavy, archer, distantTarget, adjacentTarget]
  };
  const attacks = [
    { type: 'attack', attackerId: heavy.id, targetId: distantTarget.id, amount: 3 },
    { type: 'attack', attackerId: archer.id, targetId: adjacentTarget.id, amount: 2 }
  ];
  renderer.render(state, { attacks, feedbackProgress: 1 });
  assert.deepEqual(context.dashes.slice(-4), [[10, 6], [], [], []]);
});

test('Ein Streitwagen zeigt seinen konkreten Namen statt der Klassenabkürzung', () => {
  const context = createContext();
  const canvas = { width: 640, height: 640, getContext: () => context };
  const renderer = new BoardRenderer(canvas);
  const chariot = makeUnit('unit-chariot', 'enemy', 'cavalry', 5, 0, { unitKey: 'briton_chariot' });
  const state = { phase: 'resolving', initiative: null, enemyFaction: 'britons', units: [chariot] };
  renderer.render(state);
  assert.equal(context.texts.includes('Streitwagen'), true);
  assert.equal(context.texts.some((text) => text.includes('KAV')), false);
});

test('Absitzen und Durchgehen zeigen Zustandslabels zusätzlich zu den Einheitennamen', () => {
  const context = createContext();
  const canvas = { width: 640, height: 640, getContext: () => context };
  const renderer = new BoardRenderer(canvas);
  const dismount = makeUnit('unit-dismount', 'player', 'cavalry', 5, 0, {
    unitKey: 'rome_german_rider',
    ability: { id: 'dismount' },
    hasAttacked: true
  });
  const rampage = makeUnit('unit-rampage', 'enemy', 'cavalry', 5, 2, {
    unitKey: 'numidia_elephant',
    ability: { id: 'rampage' },
    rampageActive: true
  });
  const state = { phase: 'resolving', initiative: null, enemyFaction: 'numidians', units: [dismount, rampage] };
  renderer.render(state);
  assert.equal(context.texts.includes('Germ. Reiter'), true);
  assert.equal(context.texts.includes('Elefant'), true);
  assert.equal(context.texts.includes('ZU FUSS'), true);
  assert.equal(context.texts.includes('PANIK'), true);
});

test('Schlachtreihen, Reiterkeile und Deckung zeigen Bänder und Bonusschilder statt Goldrahmen', () => {
  const context = createContext();
  const canvas = { width: 1024, height: 640, getContext: () => context };
  const renderer = new BoardRenderer(canvas);
  const playerLine = [0, 1, 2].map((index) => makeUnit(`player-heavy-${index}`, 'player', 'heavy', 5, 3 + index, {
    unitKey: 'rome_fourth_line',
    ability: { id: 'brace' }
  }));
  const enemyLine = [0, 1].map((index) => makeUnit(`enemy-heavy-${index}`, 'enemy', 'heavy', 2, 3 + index, {
    unitKey: 'gaul_warrior',
    ability: { id: 'cover' }
  }));
  const riders = [0, 1].map((index) => makeUnit(`rider-${index}`, 'player', 'cavalry', 8, index, {
    unitKey: 'rome_german_rider',
    ability: { id: 'dismount' }
  }));
  const archer = makeUnit('archer', 'player', 'archer', 8, 3, { unitKey: 'rome_cretan_archer' });
  const cover = makeUnit('cover', 'player', 'light', 7, 3, {
    unitKey: 'rome_antesignani',
    ability: { id: 'escort' }
  });
  const state = {
    phase: 'deployment',
    initiative: null,
    enemyFaction: 'gauls',
    units: [...playerLine, ...enemyLine, ...riders, archer, cover]
  };
  renderer.render(state);
  const goldFills = context.fills.filter((fill) => fill.color === '#f3d37a');
  const battleLines = goldFills.filter(({ args }) => args[2] === 3 && args[3] === 64);
  assert.equal(battleLines.length, 5);
  assert.equal(battleLines.some(({ args }) => args[0] === 701 && args[1] === 192), true);
  assert.equal(battleLines.some(({ args }) => args[0] === 832 && args[1] === 192), true);
  const blueFills = context.fills.filter((fill) => fill.color === '#9fd7ff');
  assert.equal(blueFills.some(({ args }) => args[2] === 22 && args[3] === 12), true);
  assert.equal(goldFills.some(({ args }) => args[2] === 22 && args[3] === 12), true);
  assert.equal(context.texts.filter((text) => text === '+2').length >= 3, true);
  assert.equal(context.texts.filter((text) => text === '−2').length >= 3, true);
  assert.equal(context.texts.includes('+1'), true);
  assert.equal(context.texts.includes('−1'), true);
  assert.equal(context.strokes.some((stroke) => stroke.color === '#f3d37a' && stroke.args[2] === 9 && stroke.args[3] === 9), false);
});

test('Bonusschilder zeigen bei einer Dreierreihe +2 und −2, bei Deckung allein −1', () => {
  const context = createContext();
  const renderer = new BoardRenderer({ width: 1024, height: 640, getContext: () => context });
  const heavy = makeUnit('heavy', 'player', 'heavy', 5, 3);
  renderer.drawFormationMarkers(context, 10, 20, 64, 1, heavy, {
    battleLine: [{}, {}, {}],
    cavalryWedge: false,
    coveredArchers: false
  });
  assert.deepEqual(context.texts, ['+2', '−2']);
  context.texts = [];
  const archer = makeUnit('archer', 'player', 'archer', 8, 3);
  renderer.drawFormationMarkers(context, 10, 20, 64, 1, archer, {
    battleLine: [],
    cavalryWedge: false,
    coveredArchers: true
  });
  assert.deepEqual(context.texts, ['−1']);
});

test('Die Formationsanzeige folgt einer Verschiebung schon während der Animation', () => {
  const context = createContext();
  const canvas = { width: 1024, height: 640, getContext: () => context };
  const renderer = new BoardRenderer(canvas);
  const first = makeUnit('first', 'player', 'heavy', 5, 3, { unitKey: 'rome_fourth_line' });
  const second = makeUnit('second', 'player', 'heavy', 5, 5, { unitKey: 'rome_fourth_line' });
  const state = { phase: 'deployment', initiative: null, units: [first, second] };
  const motion = [{
    type: 'deploy',
    unitId: second.id,
    side: 'player',
    from: { row: 5, col: 5 },
    to: { row: 5, col: 4 }
  }];
  const lineCount = () => context.fills.filter((fill) => (
    fill.color === '#f3d37a' && fill.args[2] === 3 && fill.args[3] === 64
  )).length;
  renderer.render(state, { motion, motionProgress: 0 });
  assert.equal(lineCount(), 0);
  renderer.render(state, { motion, motionProgress: 0.6 });
  assert.equal(lineCount(), 2);
});

test('Drag-Vorschau zeigt neue Formationen, erlaubte Ziele, Verbotsrot und den alten Zellumriss', () => {
  const context = createContext();
  const renderer = new BoardRenderer({ width: 1024, height: 640, getContext: () => context });
  const first = makeUnit('first', 'player', 'heavy', 13, 3, { unitKey: 'rome_fourth_line' });
  const second = makeUnit('second', 'player', 'heavy', 13, 5, { unitKey: 'rome_fourth_line' });
  const state = { phase: 'deployment', initiative: null, units: [first, second] };
  const previewUnits = [{ ...first }, { ...second, col: 4 }];
  const drag = {
    dragging: true,
    sourcePosition: { row: 13, col: 5 },
    target: { kind: 'cell', row: 13, col: 4 },
    allowed: true,
    allowedTargets: [{ kind: 'cell', row: 13, col: 4 }, { kind: 'cell', row: 13, col: 0 }],
    previewUnits
  };
  renderer.render(state, { drag });
  const lineCount = context.fills.filter((fill) => fill.color === '#f3d37a' && fill.args[2] === 3 && fill.args[3] === 64).length;
  assert.equal(lineCount, 2);
  assert.equal(context.fills.some((fill) => fill.color === 'rgba(243, 211, 122, 0.10)' && fill.args[2] === 52), true);
  assert.equal(context.strokes.some((stroke) => stroke.color === '#f3d37a' && stroke.args[2] === 56 && stroke.args[3] === 56), true);
  assert.equal(context.strokes.some((stroke) => stroke.color === '#efe0bc' && stroke.args[2] === 50 && stroke.args[3] === 50), true);
  renderer.render(state, {
    drag: {
      ...drag,
      target: { kind: 'cell', row: 2, col: 0 },
      allowed: false,
      previewUnits: state.units
    }
  });
  assert.equal(context.strokes.some((stroke) => stroke.color === '#ff8a78' && stroke.args[2] === 56), true);
});

test('Namensband und Lebensbalken nutzen die neuen Breiten und Höhen', () => {
  const context = createContext();
  const renderer = new BoardRenderer({ width: 1024, height: 640, getContext: () => context });
  const unit = makeUnit('unit', 'player', 'heavy', 5, 3);
  const state = { phase: 'deployment', initiative: null, units: [unit] };
  renderer.render(state);
  const rect = boardCellRect(5, 3);
  assert.equal(context.fills.some((fill) => (
    fill.color === 'rgba(8, 14, 12, 0.78)' && JSON.stringify(fill.args) === JSON.stringify([rect.x, rect.y + 48, 64, 11])
  )), true);
  assert.equal(context.fills.some((fill) => (
    fill.color === '#111a17' && JSON.stringify(fill.args) === JSON.stringify([rect.x + 2, rect.y + 59, 60, 5])
  )), true);
  assert.equal(context.fills.some((fill) => (
    fill.color === '#78a85a' && JSON.stringify(fill.args) === JSON.stringify([rect.x + 3, rect.y + 60, 58, 3])
  )), true);
});

test('Veteranen tragen auch auf Stufe 1 einen goldenen Stern neben der Stufenanzeige', () => {
  const context = createContext();
  const canvas = { width: 1024, height: 640, getContext: () => context };
  const renderer = new BoardRenderer(canvas);
  const veteran = makeUnit('veteran', 'player', 'heavy', 5, 3, {
    unitKey: 'rome_legionary',
    level: 1,
    veteran: { name: 'Titus Pullo' }
  });
  const state = { phase: 'deployment', initiative: null, units: [veteran] };
  renderer.render(state);
  assert.equal(context.texts.includes('★ 1'), true);
});

test('Eine nicht frontale Blickrichtung zeigt eine helle Kerbe am richtigen Zellrand', () => {
  const context = createContext();
  const renderer = new BoardRenderer({ width: 1024, height: 640, getContext: () => context });
  const unit = makeUnit('unit', 'player', 'heavy', 5, 3, { facing: 'rechts' });
  const state = { phase: 'resolving', initiative: null, units: [unit] };
  renderer.render(state);
  const notch = context.fills.find((fill) => fill.color === '#efe0bc');
  assert.deepEqual(notch.args, [668, 253, 8, 3]);
  context.fills = [];
  unit.facing = 'vor';
  renderer.render(state);
  assert.equal(context.fills.some((fill) => fill.color === '#efe0bc'), false);
});

test('Schadenszahlen nennen den größten positiven Zuschlag und sonst nur die Summe', () => {
  const context = createContext();
  const renderer = new BoardRenderer({ width: 1024, height: 640, getContext: () => context });
  const attacker = makeUnit('attacker', 'player', 'heavy', 5, 3);
  const flanked = makeUnit('flanked', 'enemy', 'heavy', 5, 4);
  const covered = makeUnit('covered', 'enemy', 'light', 3, 3);
  const state = { phase: 'resolving', initiative: null, units: [attacker, flanked, covered] };
  const attacks = [
    {
      type: 'attack',
      attackerId: attacker.id,
      targetId: flanked.id,
      amount: 6,
      explanation: [
        { key: 'base', label: 'Grundschaden', value: 3 },
        { key: 'flank', label: 'Angriff in die Flanke', value: 2 },
        { key: 'own-line', label: 'Eigene Schlachtreihe', value: 1 }
      ]
    },
    {
      type: 'attack',
      attackerId: attacker.id,
      targetId: covered.id,
      amount: 1,
      explanation: [
        { key: 'base', label: 'Grundschaden', value: 2 },
        { key: 'loose-order', label: 'Lockere Ordnung', value: -1 }
      ]
    }
  ];
  renderer.render(state, { attacks, feedbackProgress: 1 });
  assert.equal(context.texts.includes('-6 Flanke'), true);
  assert.equal(context.texts.includes('-1'), true);
  assert.equal(context.texts.includes('-1 Ordnung'), false);
});

test('Kartenfeedback zeigt erlaubte Einheiten, Halten-Schild, geplante Wege und Richtungspfeile', () => {
  const context = createContext();
  const renderer = new BoardRenderer({ width: 1024, height: 640, getContext: () => context });
  const unit = makeUnit('unit', 'player', 'heavy', 12, 3, {
    unitKey: 'rome_legionary',
    cardEffects: [{ type: 'halten', direction: null, steps: 0 }]
  });
  const state = {
    phase: 'orders',
    initiative: null,
    units: [unit],
    cards: { player: { hand: [{ id: 'card', key: 'halten' }] } },
    orders: { plays: { player: [{ cardId: 'card', unitId: unit.id, direction: null }], enemy: [] } }
  };
  renderer.render(state, { cardTargeting: { allowedUnitIds: [unit.id] } });
  assert.equal(context.fills.some((fill) => fill.color === 'rgba(243, 211, 122, 0.18)' && JSON.stringify(fill.args) === JSON.stringify([196, 196, 56, 56])), true);
  assert.equal(context.strokes.some((stroke) => stroke.color === '#f3d37a' && JSON.stringify(stroke.args) === JSON.stringify([196, 196, 56, 56])), true);
  assert.equal(context.fills.some((fill) => fill.color === '#9fd7ff' && JSON.stringify(fill.args) === JSON.stringify([196, 196, 7, 2])), true);
  assert.equal(context.texts.includes('Ha'), true);
  state.cards.player.hand[0].key = 'schwenken';
  state.orders.plays.player[0].direction = 'rechts';
  const play = state.orders.plays.player[0];
  state.orders.plays.player = [];
  context.lines = 0;
  renderer.render(state);
  const baselineLines = context.lines;
  state.orders.plays.player = [play];
  context.lines = 0;
  renderer.render(state);
  const pathLines = context.lines;
  assert.equal(pathLines > baselineLines, true);
  assert.equal(context.lineWidths.at(-1), 5);
  context.lines = 0;
  renderer.render(state, { pendingCardPlay: { unitId: unit.id, directions: ['links', 'rechts'] } });
  assert.equal(context.lines > pathLines, true);
  assert.equal(context.lineWidths.at(-1), 6);
});

test('Gegnerische Befehle erscheinen als grüne Pfade und grün umrahmte Kartenbilder', () => {
  const context = createContext();
  const renderer = new BoardRenderer({ width: 1024, height: 640, getContext: () => context });
  const mover = makeUnit('mover', 'enemy', 'archer', 2, 3, { unitKey: 'gaul_archer' });
  const defender = makeUnit('defender', 'enemy', 'heavy', 2, 5, { unitKey: 'gaul_warrior' });
  const state = { phase: 'resolving', initiative: null, units: [mover, defender] };
  renderer.render(state, {
    enemyCommandReveal: [
      { unitId: mover.id, key: 'schwenken', direction: 'links' },
      { unitId: defender.id, key: 'schilde_hoch', direction: null }
    ]
  });
  assert.equal(context.strokeStyles.includes('#a9c46c'), true);
  assert.equal(context.strokes.some((stroke) => stroke.color === '#a9c46c' && stroke.args[2] === 25 && stroke.args[3] === 25), true);
});

test('Wald, Hügel, Fluss und Furt erscheinen als einfache vollflächige Farbflächen', () => {
  const context = createContext();
  const renderer = new BoardRenderer({ width: 1024, height: 640, getContext: () => context });
  const cells = Array.from({ length: 16 }, () => '..........');
  cells[5] = '...WH~f...';
  const state = { phase: 'deployment', initiative: null, units: [], terrain: { kind: 'mixed', cells, seed: 1 } };
  renderer.render(state);
  const expected = new Map([
    ['W', 'rgba(38, 66, 43, 0.58)'],
    ['H', 'rgba(112, 131, 74, 0.48)'],
    ['~', 'rgba(39, 85, 123, 0.68)'],
    ['f', 'rgba(95, 143, 156, 0.58)']
  ]);
  for (const [col, cell] of [...cells[5]].entries()) {
    if (!expected.has(cell)) {
      continue;
    }
    const rect = boardCellRect(5, col);
    assert.equal(context.fills.some((fill) => (
      fill.color === expected.get(cell) && JSON.stringify(fill.args) === JSON.stringify([rect.x, rect.y, 64, 64])
    )), true, cell);
  }
});

test('Der Sichtschleier lässt die bereits bekannte Geländekarte sichtbar', () => {
  const context = createContext();
  const renderer = new BoardRenderer({ width: 1024, height: 640, getContext: () => context });
  const cells = Array.from({ length: 16 }, () => '..........');
  cells[0] = 'W...H...~.';
  const state = { phase: 'deployment', initiative: null, units: [], terrain: { kind: 'mixed', cells, seed: 1 } };
  renderer.render(state, { enemyVeil: 'Vercingetorix wartet deine Aufstellung ab' });
  for (const [col, color] of [[0, 'rgba(38, 66, 43, 0.58)'], [4, 'rgba(112, 131, 74, 0.48)'], [8, 'rgba(39, 85, 123, 0.68)']]) {
    const rect = boardCellRect(0, col);
    assert.equal(context.fills.some((fill) => (
      fill.color === color && JSON.stringify(fill.args) === JSON.stringify([rect.x, rect.y, 64, 64])
    )), true);
  }
});

test('Kartengrafiken nutzen die JSON-Frames und werden mit 78 × 78 Pixeln ausgegeben', async () => {
  const previousImage = globalThis.Image;
  globalThis.Image = class {
    set src(value) {
      this.url = value;
      this.onload();
    }
  };
  try {
    assert.equal(await loadCardSheet(), true);
    const metadata = JSON.parse(readFileSync(new URL('../assets/cards.json', import.meta.url), 'utf8'));
    assert.equal(metadata.frameWidth, 52);
    assert.equal(metadata.frameHeight, 52);
    const context = createContext();
    for (const [key, [column, row]] of Object.entries(metadata.frames)) {
      assert.equal(drawCardImage(context, key, 10, 20, 78), true);
      const args = context.images.at(-1);
      assert.equal(args[0].url, './assets/cards.png');
      assert.deepEqual(args.slice(1), [column * 52, row * 52, 52, 52, 10, 20, 78, 78]);
      assert.equal(context.imageSmoothingEnabled, false);
    }
    const canvas = { width: 78, height: 78, getContext: () => context };
    assert.equal(drawCardPreview(canvas, 'schwenken'), true);
    assert.deepEqual(context.images.at(-1).slice(-4), [0, 0, 78, 78]);
  } finally {
    if (previousImage === undefined) {
      delete globalThis.Image;
    } else {
      globalThis.Image = previousImage;
    }
  }
});
