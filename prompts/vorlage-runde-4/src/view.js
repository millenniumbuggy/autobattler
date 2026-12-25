// Zeichnet das Schlachtfeld: Boden, Spuren, Soldaten, Geschosse, Zeichen. Ändert nie den Spielzustand.
import { UNITS } from './catalog.js';
import { ORDERS } from './battle.js';
import { STANDARD_COLS, inZone, canPlace } from './campaign.js';

export const TILE = 64; export const SIZE = 1024;
const TAU = Math.PI * 2;
const makeCanvas = (w, h) => { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; return canvas; };
const load = (src) => new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = () => reject(new Error(src)); image.src = src; });

export async function loadArt(base = 'assets/') {
  const [sheet, image] = await Promise.all([fetch(`${base}soldiers.json`).then((r) => r.json()), load(`${base}soldiers.png`)]);
  const tint = (color) => { const canvas = makeCanvas(image.width, image.height); const c = canvas.getContext('2d'); c.drawImage(image, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = color; c.fillRect(0, 0, canvas.width, canvas.height); return canvas; };
  const fields = {};
  return { ...sheet, image, white: tint('#fff6dd'), shade: tint('#1b130d'), field: async (key) => (fields[key] ??= await load(`${base}fields/${key}.png`)) };
}

// Kleines Bild einer Einheit für Knöpfe und Karten.
export function drawPortrait(canvas, art, key, side = 0, zoom = 1) {
  const c = canvas.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, canvas.width, canvas.height);
  const [gx, gy] = art.units[key]; const f = art.frame; const crop = UNITS[key].mounted ? 56 : 46;
  const sx = (gx + (side === 0 ? 0 : 0)) * f + (f - crop) / 2; const sy = gy * f + art.anchorY - crop + 4;
  const size = Math.min(canvas.width, canvas.height) * zoom;
  c.drawImage(art.image, sx, sy, crop, crop, (canvas.width - size) / 2, canvas.height - size, size, size);
}

export function createView(canvas, art) {
  canvas.width = SIZE; canvas.height = SIZE;
  const g = canvas.getContext('2d');
  const traces = makeCanvas(SIZE, SIZE); const tg = traces.getContext('2d'); tg.imageSmoothingEnabled = false;
  let background = null; let mirror = false; let colors = ['#e2503f', '#5f9e50']; let enemyKey = null; let names = ['Caesar', ''];
  let parts = []; let labels = []; let shake = 0; let previous = null; const shown = new WeakSet();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  async function setField(key, mirrored, color, name = '') { names = ['Caesar', name]; background = await art.field(key); mirror = mirrored; colors = ['#e2503f', color]; enemyKey = key; }
  function clearTraces() { tg.clearRect(0, 0, SIZE, SIZE); }
  function fadeTraces() { tg.save(); tg.globalCompositeOperation = 'destination-out'; tg.fillStyle = 'rgba(0,0,0,0.45)'; tg.fillRect(0, 0, SIZE, SIZE); tg.restore(); }
  function resetEffects() { parts = []; labels = []; shake = 0; previous = null; }

  function ground() {
    g.save();
    if (mirror) { g.translate(SIZE, 0); g.scale(-1, 1); }
    if (background) g.drawImage(background, 0, 0); else { g.fillStyle = '#486b3b'; g.fillRect(0, 0, SIZE, SIZE); }
    g.restore();
    g.drawImage(traces, 0, 0);
  }

  // Bild eines Soldaten: von vorn oder von hinten, zwei Schritte und ein Angriff.
  function soldier(key, back, step, x, y, source = art.image) {
    const [gx, gy] = art.units[key]; const f = art.frame;
    g.drawImage(source, (gx + step + (back ? 3 : 0)) * f, gy * f, f, f, Math.round(x - art.anchorX), Math.round(y - art.anchorY), f, f);
  }
  function banner(side, time, x, y, hurt) {
    const [gx, gy] = art.standards[side === 0 ? 'rome' : enemyKey]; const f = art.frame;
    g.drawImage(hurt ? art.white : art.image, (gx + (calm ? 0 : Math.floor(time * 2.4) % 2)) * f, gy * f, f, f, Math.round(x - art.anchorX), Math.round(y - art.anchorY), f, f);
  }

  function dust(x, y, amount, color = '#cbb68a') { if (calm) return; for (let n = 0; n < amount; n += 1) parts.push({ x: x + (Math.random() - 0.5) * 16, y: y + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 34, vy: -10 - Math.random() * 20, life: 0.35 + Math.random() * 0.35, age: 0, size: 3 + Math.random() * 5, color }); }
  function fallen(B, i) {
    const troop = B.troops[B.troop[i]]; const key = troop.stats.key; if (!key) return;
    const back = troop.side === 0; const [gx, gy] = art.units[key]; const f = art.frame; const turn = (i * 7919) % 2 ? 1 : -1;
    const x = Math.round(B.x[i] * TILE); const y = Math.round(B.y[i] * TILE);
    for (const [source, alpha, dy] of [[art.shade, 0.35, 3], [art.image, 0.95, 0], [art.shade, 0.32, 0]]) {
      tg.save(); tg.globalAlpha = alpha; tg.translate(x, y - 4 + dy); tg.rotate((turn * Math.PI) / 2);
      tg.drawImage(source, (gx + (back ? 3 : 0)) * f, gy * f, f, f, -art.anchorX, -art.anchorY + 16, f, f); tg.restore();
    }
  }
  function stuck(event) {
    const x = event.x * TILE; const y = event.y * TILE; tg.save();
    if (event.kind === 'stone') { tg.fillStyle = '#8f9590'; tg.fillRect(x, y, 3, 3); }
    else { tg.strokeStyle = '#3a2a1a'; tg.lineWidth = 3; tg.beginPath(); tg.moveTo(x, y); tg.lineTo(x + (Math.random() - 0.5) * 6, y - (event.kind === 'spear' ? 15 : 9)); tg.stroke(); tg.strokeStyle = event.kind === 'spear' ? '#b98f55' : '#efe6cf'; tg.lineWidth = 1.5; tg.stroke(); }
    tg.restore();
  }

  // Nimmt die Ereignisse des Kampfes entgegen und macht Bilder daraus.
  function absorb(B, events) {
    for (const event of events) {
      if (event.type === 'order') { label(`${event.side === 0 ? 'Caesar' : names[1]}: ${ORDERS[event.key].name}!`, SIZE / 2, event.side === 0 ? SIZE - 150 : 150, colors[event.side] === '#e2503f' ? '#ff8d75' : '#fff1c4', 1.8, 46); continue; }
      if (event.type === 'death') { fallen(B, event.index); dust(event.x * TILE, event.y * TILE, 2, '#8b7350'); }
      else if (event.type === 'miss') stuck(event);
      else if (event.type === 'charge') { dust(event.x * TILE, event.y * TILE, 6); if (!calm) shake = Math.min(5, shake + 0.7); }
      else if (event.type === 'standard') { const troop = B.troops.find((t) => t.standard && t.side === event.side && !shown.has(t)); if (troop) { shown.add(troop); label('Feldzeichen gefallen!', troop.x * TILE, troop.y * TILE - 50, colors[event.side], 2.6); } if (!calm) shake = 7; }
      else if (event.type === 'flight') { const troop = B.troops[event.troop]; const x = troop.x * TILE; const y = troop.y * TILE - 40; if (!labels.some((l) => l.text === 'flieht' && Math.abs(l.x - x) < 90 && Math.abs(l.y - y) < 60)) label('flieht', x, y, troop.side === 0 ? '#ffb3a3' : '#f7ecd0', 1.1, 28); }
      else if (event.type === 'rampage') { const troop = B.troops[event.troop]; label('wird wild!', troop.x * TILE, troop.y * TILE - 60, '#ffcf5a', 2); }
    }
  }
  function label(text, x, y, color, life, size = 32) { labels.push({ text, size, x: Math.max(120, Math.min(SIZE - 120, x)), y, color, life, age: 0 }); }

  function remember(B) { previous ??= { x: new Float32Array(B.count), y: new Float32Array(B.count) }; if (previous.x.length !== B.count) previous = { x: new Float32Array(B.count), y: new Float32Array(B.count) }; previous.x.set(B.x); previous.y.set(B.y); }

  function troopBar(troop, x, y, options) {
    const w = 40; const share = troop.alive / troop.size; const left = Math.round(x - w / 2); const top = Math.round(y);
    g.fillStyle = '#17100c'; g.fillRect(left - 2, top - 2, w + 4, 8);
    g.fillStyle = '#57443a'; g.fillRect(left, top, w, 4);
    g.fillStyle = colors[troop.side]; g.fillRect(left, top, Math.round(w * share), 4);
    for (let n = 1; n < troop.level; n += 1) { const cx = left + (n - 1) * 9; g.fillStyle = '#17100c'; g.fillRect(cx - 1, top - 10, 9, 8); g.fillStyle = '#ffd45e'; g.fillRect(cx, top - 6, 2, 3); g.fillRect(cx + 2, top - 8, 3, 3); g.fillRect(cx + 5, top - 6, 2, 3); }
    if (options?.ready?.has(troop.id) && troop.side === 0) { const hop = calm ? 0 : Math.round(Math.sin(options.now * 6) * 2); g.fillStyle = '#17100c'; g.fillRect(x + 23, top - 14 + hop, 16, 18); g.fillStyle = '#7ee05a'; g.beginPath(); g.moveTo(x + 31, top - 12 + hop); g.lineTo(x + 38, top - 4 + hop); g.lineTo(x + 33.5, top - 4 + hop); g.lineTo(x + 33.5, top + 2 + hop); g.lineTo(x + 28.5, top + 2 + hop); g.lineTo(x + 28.5, top - 4 + hop); g.lineTo(x + 24, top - 4 + hop); g.fill(); }
  }

  // B: Kampfzustand; mix: Anteil bis zum nächsten Takt; options: Aufstellungshilfen
  function draw(B, mix = 1, options = {}) {
    const now = options.now ?? 0; const step = options.step ?? 0;
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    if (shake > 0.2) { g.translate(Math.round((Math.random() - 0.5) * shake), Math.round((Math.random() - 0.5) * shake)); shake *= 0.86; }
    ground();
    if (options.planning) planningGround(options);
    const px = (i) => (previous && !options.planning ? previous.x[i] + (B.x[i] - previous.x[i]) * mix : B.x[i]) * TILE;
    const py = (i) => (previous && !options.planning ? previous.y[i] + (B.y[i] - previous.y[i]) * mix : B.y[i]) * TILE;
    const order = []; for (let i = 0; i < B.count; i += 1) if (B.alive[i]) order.push(i);
    order.sort((a, b) => B.y[a] - B.y[b]);
    // Schatten und Schein der Befehle
    for (const i of order) {
      const troop = B.troops[B.troop[i]]; const x = px(i); const y = py(i); const active = B.orders[troop.side]; const r = troop.stats.radius * TILE;
      const glow = active.key && B.time < Math.max(active.until, B.time - active.until < 0.8 && active.key === 'rally' ? B.time + 1 : 0) && !troop.standard;
      if (glow) { g.fillStyle = active.key === 'storm' ? 'rgba(255,120,60,0.38)' : active.key === 'shields' ? 'rgba(120,190,255,0.42)' : 'rgba(255,240,170,0.45)'; g.beginPath(); g.ellipse(x, y + 1, r + 7, r * 0.6 + 5, 0, 0, TAU); g.fill(); }
      g.fillStyle = 'rgba(20,14,8,0.34)'; g.beginPath(); g.ellipse(x, y + 1, r + 2, r * 0.5 + 1, 0, 0, TAU); g.fill();
    }
    for (const i of order) {
      const troop = B.troops[B.troop[i]]; const x = px(i); const y = py(i); const hurt = B.time - B.hurt[i] < 0.09 && B.hurt[i] > 0;
      if (troop.standard) { banner(troop.side, now, x, y, hurt); continue; }
      const fleeing = troop.state === 'flight'; const back = fleeing ? troop.side === 1 : troop.side === 0 ? B.faceY[i] < 0.45 : B.faceY[i] < -0.45;
      const striking = B.strike[i] > 0 && B.time - B.strike[i] < 0.24; const walking = B.moving[i] && !options.planning;
      const frame = striking ? 2 : walking ? Math.floor(B.time * (troop.stats.mounted ? 9 : 6.5) + i * 0.37) % 2 : 0;
      const rest = !walking && !striking && !calm && Math.sin(now * 2.2 + i * 1.7) > 0.82 ? 1 : 0;
      const alpha = options.dim && options.dim(troop) ? 0.45 : 1; if (alpha < 1) g.globalAlpha = alpha;
      soldier(troop.stats.key, back, frame, x, y - rest); if (hurt) { g.globalAlpha = 0.75; soldier(troop.stats.key, back, frame, x, y, art.white); g.globalAlpha = 1; }
      if (alpha < 1) g.globalAlpha = 1;
      if (!calm && walking && troop.stats.mounted && Math.random() < 0.05 * step * 60) dust(x, y, 1);
    }
    shots(B);
    for (const troop of B.troops) {
      if (!troop.alive || (troop.standard && troop.alive === troop.size && B.hp[troop.first] >= B.maxHp[troop.first])) continue;
      let sx = 0; let top = 1e9; let n = 0;
      for (let i = troop.first; i < troop.first + troop.size; i += 1) if (B.alive[i]) { sx += px(i); top = Math.min(top, py(i)); n += 1; }
      if (troop.standard) { const x = sx; const w = 40; g.fillStyle = '#17100c'; g.fillRect(x - 22, top - 60, w + 4, 8); g.fillStyle = '#ffd45e'; g.fillRect(x - 20, top - 58, (w * B.hp[troop.first]) / B.maxHp[troop.first], 4); continue; }
      troopBar(troop, sx / n, top - (troop.stats.big ? 62 : troop.stats.mounted ? 56 : 45), { ...options, now });
      if (options.fresh?.has(troop.id) && troop.side === 1) { g.strokeStyle = '#fff1c4'; g.lineWidth = 3; g.setLineDash([8, 6]); g.strokeRect(troop.x * TILE - 66, troop.y * TILE - 46, 132, 84); g.setLineDash([]); }
      if (B.time < B.shaken[troop.side] && Math.floor(B.time * 4) % 2) { g.fillStyle = '#17100c'; g.fillRect(sx / n - 28, top - 50, 8, 14); g.fillStyle = '#ffcf5a'; g.fillRect(sx / n - 26, top - 49, 4, 8); g.fillRect(sx / n - 26, top - 39, 4, 3); }
    }
    effects(step);
    if (options.planning) planningTop(options);
  }

  function shots(B) {
    for (const shot of B.shots) {
      const t = Math.min(1, Math.max(0, (B.time - shot.start) / (shot.end - shot.start || 1)));
      const x0 = shot.x0 * TILE; const y0 = shot.y0 * TILE - 18; const x1 = shot.x1 * TILE; const y1 = shot.y1 * TILE - 12;
      const distance = Math.hypot(x1 - x0, y1 - y0); const high = Math.min(70, distance * (shot.kind === 'arrow' ? 0.3 : 0.18));
      const at = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - high * 4 * k * (1 - k)];
      const [x, y] = at(t); const length = shot.kind === 'spear' ? 20 : shot.kind === 'stone' ? 0 : 13;
      g.fillStyle = 'rgba(20,14,8,0.3)'; g.fillRect(x0 + (x1 - x0) * t - 2, y0 + 18 + (y1 + 12 - y0 - 18) * t, 5, 2);
      if (!length) { g.fillStyle = '#17100c'; g.fillRect(x - 3, y - 3, 6, 6); g.fillStyle = '#d7dcd6'; g.fillRect(x - 2, y - 2, 4, 4); continue; }
      const [bx, by] = at(Math.max(0, t - length / distance)); const d = Math.hypot(x - bx, y - by) || 1; const ex = x - ((x - bx) / d) * length; const ey = y - ((y - by) / d) * length;
      g.strokeStyle = '#17100c'; g.lineWidth = 4; g.beginPath(); g.moveTo(ex, ey); g.lineTo(x, y); g.stroke();
      g.strokeStyle = shot.kind === 'spear' ? '#d9ac69' : '#f5eedb'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#eef3f5'; g.fillRect(x - 1.5, y - 1.5, 3, 3);
    }
  }
  function effects(step) {
    let kept = 0;
    for (const p of parts) { p.age += step; if (p.age > p.life) continue; p.x += p.vx * step; p.y += p.vy * step; g.globalAlpha = 0.7 * (1 - p.age / p.life); g.fillStyle = p.color; const s = Math.round(p.size); g.fillRect(Math.round(p.x), Math.round(p.y), s, s); parts[kept] = p; kept += 1; }
    parts.length = kept; g.globalAlpha = 1; kept = 0;
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    for (const l of labels) { l.age += step; if (l.age > l.life) continue; g.globalAlpha = Math.min(1, (l.life - l.age) * 3); g.font = `400 ${l.size}px "Jersey 15", monospace`; const y = l.y - l.age * 14; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#17100c'; g.strokeText(l.text, l.x, y); g.fillStyle = l.color; g.fillText(l.text, l.x, y); labels[kept] = l; kept += 1; }
    labels.length = kept; g.globalAlpha = 1;
  }

  function planningGround({ state, holding, hover, path, selected }) {
    const key = holding?.key;
    for (let row = 0; row < 16; row += 1) for (let col = 0; col < 16; col += 1) {
      const mine = key ? inZone(0, key, Math.min(col, 14), row) : row >= 11;
      if (!mine) { if (key || row > 4) { g.fillStyle = key ? 'rgba(20,12,8,0.36)' : 'rgba(20,12,8,0.1)'; g.fillRect(col * TILE, row * TILE, TILE, TILE); } continue; }
      if (key) { g.strokeStyle = 'rgba(255,240,200,0.28)'; g.lineWidth = 1; g.strokeRect(col * TILE + 0.5, row * TILE + 0.5, TILE, TILE); }
    }
    g.fillStyle = 'rgba(255,240,200,0.75)'; for (let x = 6; x < SIZE; x += 24) g.fillRect(x, 11 * TILE - 2, 12, 3);
    for (const col of STANDARD_COLS) { g.fillStyle = 'rgba(255,212,94,0.2)'; g.fillRect(col * TILE, 15 * TILE, TILE, TILE); }
    if (selected) { g.fillStyle = 'rgba(255,241,196,0.24)'; g.fillRect(selected.col * TILE, selected.row * TILE, TILE * 2, TILE); g.strokeStyle = '#fff1c4'; g.lineWidth = 3; g.strokeRect(selected.col * TILE + 1.5, selected.row * TILE + 1.5, TILE * 2 - 3, TILE - 3); }
    if (hover && key) { const free = canPlace(state, 0, key, hover.col, hover.row, holding.id ?? null); g.fillStyle = free ? 'rgba(126,224,90,0.35)' : 'rgba(230,70,50,0.4)'; g.fillRect(hover.col * TILE, hover.row * TILE, TILE * 2, TILE); g.strokeStyle = free ? '#b9f58f' : '#ff9a86'; g.lineWidth = 3; g.strokeRect(hover.col * TILE + 1.5, hover.row * TILE + 1.5, TILE * 2 - 3, TILE - 3); }
    if (path?.length > 1) { g.fillStyle = '#fff1c4'; for (let n = 2; n < path.length; n += 2) { const s = n % 4 ? 5 : 7; g.fillStyle = '#17100c'; g.fillRect(path[n].x * TILE - s / 2 - 1.5, path[n].y * TILE - s / 2 - 1.5, s + 3, s + 3); g.fillStyle = '#fff1c4'; g.fillRect(path[n].x * TILE - s / 2, path[n].y * TILE - s / 2, s, s); } }
  }
  function planningTop({ holding, hover, reach }) {
    if (reach) { g.strokeStyle = 'rgba(255,241,196,0.8)'; g.lineWidth = 2; g.setLineDash([10, 8]); g.beginPath(); g.arc(reach.x * TILE, reach.y * TILE, reach.range * TILE, 0, TAU); g.stroke(); g.setLineDash([]); }
    if (holding && hover) {
      const stats = UNITS[holding.key]; g.globalAlpha = 0.8; const lines = Math.ceil(stats.soldiers / stats.columns);
      for (let k = 0; k < stats.soldiers; k += 1) { const line = Math.floor(k / stats.columns); const inLine = line === lines - 1 ? stats.soldiers - line * stats.columns : stats.columns; soldier(holding.key, true, 0, (hover.col + 1 + ((k % stats.columns) - (inLine - 1) / 2) * stats.gapX) * TILE, (hover.row + 0.5 + (line - (lines - 1) / 2) * stats.gapY) * TILE); }
      g.globalAlpha = 1;
    }
  }
  return { draw, setField, absorb, remember, clearTraces, fadeTraces, resetEffects, label, canvas };
}
