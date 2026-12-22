import { BOARD_SIZE, CARD_TYPES, SIDES, UNIT_TYPES, getUnitStats } from './data.js';

const SPRITES = {
  light: [
    '................',
    '.......M........',
    '......MMM.......',
    '......WWW.......',
    '.....PPPPP......',
    '....PPPPPPP.....',
    '...M.PPPPP..S...',
    '..MM.PPPPP.SSS..',
    '..M..PPPPP.SSS..',
    '..M...PPP..SS...',
    '......P.P.......',
    '.....PP.PP......',
    '.....P...P......',
    '....MM...MM.....',
    '................',
    '................'
  ],
  heavy: [
    '................',
    '.....MMMMMM.....',
    '....MMWWWWMM....',
    '....M.WWWW.M....',
    '.....PPPPPP.....',
    '....PPPPPPPP....',
    '...M.PPPPPP.M...',
    '..MM.SSSSSS.MM..',
    '..M..SSSSSS..M..',
    '..M..SSSSSS..M..',
    '.....PPPPPP.....',
    '.....PP..PP.....',
    '....PPP..PPP....',
    '....MM....MM....',
    '................',
    '................'
  ],
  archer: [
    '................',
    '......MMMM......',
    '.....MWWWW M....',
    '.....M.WW..M....',
    '......PPPP......',
    '.....PPPPPP..B..',
    '....PPPPPPPP.B..',
    '...M.PPPPPP.MB..',
    '..MM..PPPP..MB..',
    '..M...PPPP...B..',
    '......P.P....B..',
    '.....PP.PP...B..',
    '.....P...P..B...',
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
    '..M..BBBBBBBB...',
    '.....BBBBBBBBB..',
    '....BBBBBBBBBB..',
    '...BB.BB..BB.B..',
    '...B..B....B.B..',
    '..BB..BB...BB...',
    '................',
    '................'
  ]
};

const PALETTES = {
  player: {
    P: '#c94f45',
    S: '#e7b54d',
    M: '#d7d9d4',
    W: '#d7a06b',
    B: '#7b4b2a'
  },
  enemy: {
    P: '#4f7d4a',
    S: '#a9c46c',
    M: '#c8ced0',
    W: '#d7a06b',
    B: '#69452d'
  }
};

export class BoardRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.cellSize = canvas.width / BOARD_SIZE;
    this.context.imageSmoothingEnabled = false;
  }

  render(state, ui = {}) {
    const ctx = this.context;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.drawBoard(state, ui);
    for (const unit of [...state.units].sort((left, right) => left.row - right.row)) {
      this.drawUnit(unit, ui.selectedUnitId === unit.id);
    }
  }

  drawBoard(state, ui) {
    const ctx = this.context;
    const size = this.cellSize;
    for (let row = 0; row < BOARD_SIZE; row += 1) {
      for (let col = 0; col < BOARD_SIZE; col += 1) {
        const x = col * size;
        const y = row * size;
        ctx.fillStyle = (row + col) % 2 === 0 ? '#263d35' : '#2d473b';
        ctx.fillRect(x, y, size, size);
        if (state.phase === 'planning' && ((row <= 1) || (row >= 6))) {
          ctx.fillStyle = row <= 1 ? 'rgba(112, 158, 91, 0.10)' : 'rgba(201, 79, 69, 0.10)';
          ctx.fillRect(x, y, size, size);
        }
      }
    }
    const selectedCard = ui.selectedCardId
      ? [...state.hands.player].find((card) => card.id === ui.selectedCardId)
      : null;
    if (selectedCard && state.phase === 'planning') {
      this.drawTargets(state, selectedCard, ui);
    }
    ctx.strokeStyle = '#172720';
    ctx.lineWidth = 2;
    for (let index = 0; index <= BOARD_SIZE; index += 1) {
      ctx.beginPath();
      ctx.moveTo(index * size, 0);
      ctx.lineTo(index * size, this.canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, index * size);
      ctx.lineTo(this.canvas.width, index * size);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(239, 224, 188, 0.48)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      ctx.fillText(String.fromCharCode(65 + col), col * size + 5, 12);
    }
    for (let row = 0; row < BOARD_SIZE; row += 1) {
      ctx.fillText(String(row + 1), 5, row * size + 25);
    }
  }

  drawTargets(state, card, ui) {
    const ctx = this.context;
    const size = this.cellSize;
    const definition = CARD_TYPES[card.type];
    ctx.save();
    if (definition.kind === 'unit') {
      ctx.fillStyle = 'rgba(231, 181, 77, 0.18)';
      ctx.strokeStyle = 'rgba(231, 181, 77, 0.65)';
      ctx.lineWidth = 2;
      for (const row of [6, 7]) {
        for (let col = 0; col < BOARD_SIZE; col += 1) {
          const occupied = state.units.some((unit) => unit.row === row && unit.col === col);
          if (!occupied) {
            ctx.fillRect(col * size + 4, row * size + 4, size - 8, size - 8);
            ctx.strokeRect(col * size + 5, row * size + 5, size - 10, size - 10);
          }
        }
      }
    } else {
      ctx.strokeStyle = '#f3d37a';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 5]);
      for (const unit of state.units.filter((candidate) => candidate.side === SIDES.PLAYER)) {
        ctx.strokeRect(unit.col * size + 5, unit.row * size + 5, size - 10, size - 10);
        if (card.type === 'flank' && ui.selectedUnitId === unit.id) {
          const targetCol = unit.col + (ui.flankDirection ?? 1);
          if (targetCol >= 0 && targetCol < BOARD_SIZE) {
            ctx.fillStyle = 'rgba(243, 211, 122, 0.22)';
            ctx.fillRect(targetCol * size + 7, unit.row * size + 7, size - 14, size - 14);
          }
        }
      }
    }
    ctx.restore();
  }

  drawUnit(unit, selected) {
    const ctx = this.context;
    const size = this.cellSize;
    const x = unit.col * size;
    const y = unit.row * size;
    if (selected) {
      ctx.fillStyle = 'rgba(243, 211, 122, 0.18)';
      ctx.fillRect(x + 3, y + 3, size - 6, size - 6);
      ctx.strokeStyle = '#f3d37a';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 4, y + 4, size - 8, size - 8);
    }
    ctx.fillStyle = 'rgba(8, 14, 12, 0.35)';
    ctx.fillRect(x + 15, y + size - 18, size - 30, 7);
    this.drawSprite(unit, x, y);
    const stats = getUnitStats(unit);
    const barWidth = size - 24;
    const hpRatio = Math.max(0, unit.hp / stats.maxHp);
    ctx.fillStyle = '#111a17';
    ctx.fillRect(x + 12, y + size - 13, barWidth, 7);
    ctx.fillStyle = hpRatio > 0.5 ? '#78a85a' : hpRatio > 0.25 ? '#e7b54d' : '#c94f45';
    ctx.fillRect(x + 13, y + size - 12, (barWidth - 2) * hpRatio, 5);
    ctx.fillStyle = '#111a17';
    ctx.fillRect(x + 5, y + 5, 18, 16);
    ctx.fillStyle = '#f3d37a';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(unit.level), x + 14, y + 17);
    ctx.fillStyle = unit.side === SIDES.PLAYER ? '#f0836f' : '#a9c46c';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(UNIT_TYPES[unit.type].icon, x + size - 6, y + 16);
  }

  drawSprite(unit, x, y) {
    const ctx = this.context;
    const sprite = SPRITES[unit.type];
    const palette = PALETTES[unit.side];
    const pixel = 4;
    const offset = (this.cellSize - 16 * pixel) / 2;
    sprite.forEach((line, row) => {
      [...line].forEach((symbol, col) => {
        const color = palette[symbol];
        if (!color) {
          return;
        }
        ctx.fillStyle = color;
        ctx.fillRect(x + offset + col * pixel, y + offset + row * pixel, pixel, pixel);
      });
    });
  }
}

export function getCellFromEvent(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const col = Math.floor((event.clientX - rect.left) / rect.width * BOARD_SIZE);
  const row = Math.floor((event.clientY - rect.top) / rect.height * BOARD_SIZE);
  if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) {
    return null;
  }
  return { row, col };
}
