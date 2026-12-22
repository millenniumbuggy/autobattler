import { BOARD_SIZE, CARD_TYPES, SIDES, UNIT_TYPES, getUnitStats } from './data.js';

const SPRITES = {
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

const PALETTES = {
  player: {
    P: '#c94f45',
    M: '#d7d9d4',
    W: '#d7a06b',
    B: '#7b4b2a'
  },
  enemy: {
    P: '#4f7d4a',
    M: '#c8ced0',
    W: '#d7a06b',
    B: '#69452d'
  }
};

const TYPE_ACCENTS = {
  light: '#79c7d4',
  heavy: '#f0a35e',
  archer: '#a9d36e',
  cavalry: '#c69be8'
};

const TYPE_BADGES = {
  light: 'LEICHT',
  heavy: 'SCHWER',
  archer: 'BOGEN',
  cavalry: 'KAV'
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
    const motion = ui.motion ?? [];
    const motionProgress = ui.motionProgress ?? 1;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.drawBoard(state, ui);
    if (motion.length > 0) {
      this.drawMotionArrows(motion, motionProgress);
    }
    for (const unit of [...state.units].sort((left, right) => left.row - right.row)) {
      const movement = motion.find((event) => event.unitId === unit.id);
      const renderedUnit = movement ? this.interpolateUnit(unit, movement, motionProgress) : unit;
      this.drawUnit(renderedUnit, ui.selectedUnitId === unit.id);
    }
    if (ui.attacks?.length > 0) {
      this.drawAttackFeedback(state, ui.attacks, ui.feedbackProgress ?? 1);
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
        if (state.phase === 'deployment' && ((row <= 1) || (row >= 6))) {
          ctx.fillStyle = row <= 1 ? 'rgba(112, 158, 91, 0.10)' : 'rgba(201, 79, 69, 0.10)';
          ctx.fillRect(x, y, size, size);
        }
      }
    }
    const selectedCard = ui.selectedCardId
      ? [...state.hands.player].find((card) => card.id === ui.selectedCardId)
      : null;
    if (selectedCard && state.phase === 'deployment') {
      this.drawTargets(state, selectedCard, ui);
    }
    if (state.phase === 'adjustment' && state.initiative?.winner === SIDES.PLAYER && state.initiative.remaining > 0) {
      ctx.save();
      ctx.strokeStyle = '#f3d37a';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      const eligibleUnits = state.units.filter((candidate) => candidate.side === SIDES.PLAYER && !state.initiative.movedUnitIds.includes(candidate.id));
      for (const unit of eligibleUnits) {
        ctx.strokeRect(unit.col * size + 4, unit.row * size + 4, size - 8, size - 8);
      }
      if (eligibleUnits.some((unit) => unit.id === ui.selectedUnitId)) {
        this.drawAdjustmentTargets(state, ui.selectedUnitId);
      }
      ctx.restore();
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

  center(row, col) {
    return { x: (col + 0.5) * this.cellSize, y: (row + 0.5) * this.cellSize };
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
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(event.from.col * size + 9, event.from.row * size + 9, size - 18, size - 18);
      ctx.restore();
      this.drawArrow(start, end, color, progress, [8, 6], 3);
    }
  }

  drawAdjustmentTargets(state, unitId) {
    const ctx = this.context;
    const size = this.cellSize;
    const unit = state.units.find((candidate) => candidate.id === unitId);
    if (!unit) {
      return;
    }
    for (const [rowOffset, colOffset] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const row = unit.row + rowOffset;
      const col = unit.col + colOffset;
      if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE || state.units.some((candidate) => candidate.row === row && candidate.col === col)) {
        continue;
      }
      ctx.fillStyle = 'rgba(243, 211, 122, 0.22)';
      ctx.fillRect(col * size + 7, row * size + 7, size - 14, size - 14);
      ctx.strokeStyle = '#f3d37a';
      ctx.lineWidth = 3;
      ctx.strokeRect(col * size + 7, row * size + 7, size - 14, size - 14);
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
      damage.set(target.id, (damage.get(target.id) ?? 0) + attack.amount);
      const start = this.center(attacker.row, attacker.col);
      const end = this.center(target.row, target.col);
      const ranged = attacker.type === 'archer';
      this.drawArrow(start, end, ranged ? '#f3d37a' : '#ff8a78', progress, ranged ? [10, 6] : [], ranged ? 3 : 4);
    }
    if (progress <= 0.15) {
      return;
    }
    const damageProgress = (progress - 0.15) / 0.85;
    for (const [unitId, amount] of damage) {
      const target = state.units.find((unit) => unit.id === unitId);
      if (!target) {
        continue;
      }
      const position = this.center(target.row, target.col);
      const y = position.y - 12 - damageProgress * 16;
      ctx.save();
      ctx.globalAlpha = Math.max(0.25, 1 - damageProgress * 0.45);
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#101915';
      ctx.fillStyle = '#ffdf70';
      ctx.strokeText(`-${amount}`, position.x, y);
      ctx.fillText(`-${amount}`, position.x, y);
      ctx.restore();
    }
  }

  drawUnit(unit, selected) {
    const ctx = this.context;
    const size = this.cellSize;
    const x = unit.col * size;
    const y = unit.row * size;
    const accent = TYPE_ACCENTS[unit.type];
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
    ctx.fillStyle = accent;
    ctx.fillRect(x + 12, y + size - 18, barWidth, 2);
    ctx.fillStyle = '#111a17';
    ctx.fillRect(x + 12, y + size - 13, barWidth, 7);
    ctx.fillStyle = hpRatio > 0.5 ? '#78a85a' : hpRatio > 0.25 ? '#e7b54d' : '#c94f45';
    ctx.fillRect(x + 13, y + size - 12, (barWidth - 2) * hpRatio, 5);
    ctx.fillStyle = '#111a17';
    ctx.fillRect(x + 5, y + 5, 18, 16);
    ctx.strokeStyle = unit.side === SIDES.PLAYER ? '#f0836f' : '#a9c46c';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 5, y + 5, 18, 16);
    ctx.fillStyle = '#f3d37a';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(unit.level), x + 14, y + 17);
    ctx.fillStyle = '#111a17';
    ctx.fillRect(x + size - 51, y + 5, 46, 16);
    ctx.fillStyle = accent;
    ctx.fillRect(x + size - 51, y + 19, 46, 3);
    ctx.font = 'bold 7px monospace';
    ctx.fillText(TYPE_BADGES[unit.type], x + size - 28, y + 16);
  }

  drawSprite(unit, x, y) {
    const ctx = this.context;
    const sprite = SPRITES[unit.type];
    const palette = { ...PALETTES[unit.side], A: TYPE_ACCENTS[unit.type] };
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
