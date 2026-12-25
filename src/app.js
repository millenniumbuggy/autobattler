// Ablauf und Bedienung: Auswahl, Aufstellung, Schlacht, Ergebnis. Regeln stehen in campaign.js und battle.js.
import { UNITS, ROSTERS, ENEMIES, FIELDS, NOTES, TYPE_NAMES, GROUNDS, TRAINING, BOONS, PACKS } from './catalog.js';
import { MAX_BATTLES, STANDARD_COLS, createCampaign, recruit, dismiss, moveTroop, canPlace, canLevel, levelUp, levelCost, xpNeeded, train, trainingCost, chooseBoon, prepareBattle, commandArmy, applyResult, nextBattle, findSpot, unitStats, fieldRows, fieldNavigation, LEVELS } from './campaign.js';
import { TICK, FIELD, ORDERS, LEVEL_FACTOR, HEALTH, stepBattle, giveOrder, strength, createRandom, marchPath } from './battle.js';
import { createPlanner } from './planner.js';
import { loadArt, createView, drawPortrait, SIZE } from './view.js';
import { play, wakeSound, setMuted } from './sound.js';
import { loadStore, saveStore } from './storage.js';
import { foeVeterans, recordCampaign, veteranCandidates, veteranName, veteranSlots } from './progress.js';
import { HINTS, nextHint, reportTroops } from './hints.js';

const database = loadStore();
const $ = (id) => document.getElementById(id);
const panel = $('panel'); const overlay = $('overlay'); const canvas = $('field'); const tip = $('tip'); const hint = $('hint');
const ORDER_INFO = { storm: ['Alle rennen und schlagen 6 Sekunden lang härter zu.', '#d2582a'], shields: ['Halber Schaden für 6 Sekunden, aber langsamer.', '#3b78b8'], rally: ['Fliehende kehren um, alle erholen sich etwas.', '#b0861f'] };

let art; let view; let state = null; let phase = 'menu'; let scene = null; let planner = null;
let picked = null; let shopKey = null; let hold = null; let hover = null; let route = null; let fresh = new Set();
let speed = database.settings.speed; let owed = 0; let last = 0; let clock = 0; let wait = 0; let muted = database.settings.muted; let news = []; let outcome = null;
let recruited = false; let hintKey = null; let hintUntil = 0;
setMuted(muted);
const menu = { enemy: 'gauls', pack: 'legion', difficulty: 'normal' };

const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const setPhase = (name) => { phase = name; document.body.dataset.phase = name; };
const foe = () => ENEMIES[state ? state.enemy : menu.enemy];
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function saveCampaign(value) { database.campaign = value ?? null; saveStore(database); }
function saveSettings() { database.settings.speed = speed; database.settings.muted = muted; saveStore(database); }

// ------------------------------------------------------------ Kopfzeile
function header() {
  const enemy = foe(); document.documentElement.style.setProperty('--foe', enemy.color);
  $('foeName').textContent = enemy.commander;
  const [a, b] = state ? state.sides.map((s) => s.morale) : [100, 100];
  $('moraleRome').style.width = `${a}%`; $('moraleFoe').style.width = `${b}%`; $('moraleRomeText').textContent = a; $('moraleFoeText').textContent = b;
  $('battleTitle').textContent = state ? `Schlacht ${state.battle} von ${MAX_BATTLES}` : 'Caesars Feldzug';
  $('battlePlace').textContent = FIELDS[state ? state.enemy : menu.enemy].name;
}

// ------------------------------------------------------------ Auswahl
async function openMenu() {
  if (phase === 'fight') saveStore(database); state = null; planner?.cancel(); overlay.hidden = true; hideHint(); setPhase('menu'); header(); await startDemo(); renderMenu();
}
async function startDemo() {
  const demo = createCampaign({ enemy: menu.enemy, pack: menu.pack, seed: 2 + Math.floor(Math.random() * 400) * 2 });
  await view.setField(menu.enemy, demo.mirror, ENEMIES[menu.enemy].color, ENEMIES[menu.enemy].commander);
  view.clearTraces(); view.resetEffects(); scene = prepareBattle(demo, Math.floor(Math.random() * 1e6)); owed = 0; wait = 0.8;
}
function renderMenu() {
  const saved = database.campaign; const enemy = foe();
  panel.replaceChildren(el(`<div class="rivals"></div>`), el(`<div class="detail"><p>${enemy.intro}</p><p><b>Tipp:</b> ${enemy.hint}</p></div>`), el(`<h3>Dein Startheer</h3>`), el(`<div class="choice" id="packs"></div>`), el(`<h3>Schwierigkeit</h3>`), el(`<div class="choice" id="levels"></div>`));
  for (const [key, e] of Object.entries(ENEMIES)) {
    const record = database.progress[key];
    const status = record?.won > 0 ? record.best ? `besiegt auf ${LEVELS[record.best.difficulty].name} in ${record.best.battles}` : 'besiegt' : FIELDS[key].name.split(' ').slice(-1);
    const button = el(`<button type="button" class="${key === menu.enemy ? 'on' : ''}"><i style="background:${e.color}"></i><strong>${e.commander}, ${e.people}</strong><span>${status}</span></button>`);
    button.onclick = async () => { menu.enemy = key; play('pick'); header(); await startDemo(); renderMenu(); }; panel.firstChild.append(button);
  }
  for (const [key, p] of Object.entries(PACKS)) { const b = el(`<button type="button" class="${key === menu.pack ? 'on' : ''}">${p.name}<small>${p.text}</small></button>`); b.onclick = async () => { menu.pack = key; play('pick'); await startDemo(); renderMenu(); }; panel.querySelector('#packs').append(b); }
  for (const [key, l] of Object.entries(LEVELS)) { const b = el(`<button type="button" class="${key === menu.difficulty ? 'on' : ''}">${l.name}<small>${l.text}</small></button>`); b.onclick = () => { menu.difficulty = key; play('pick'); renderMenu(); }; panel.querySelector('#levels').append(b); }
  if (saved && !saved.over) { const b = el(`<button type="button" class="plain">Weiterspielen: ${ENEMIES[saved.enemy].commander}, Schlacht ${saved.battle}</button>`); b.onclick = () => resume(saved); panel.append(b); }
  if (database.veterans.length) {
    const summary = el('<div class="detail"><b>Deine Veteranen</b><p></p></div>');
    summary.querySelector('p').textContent = database.veterans.map((veteran) => `${veteran.name} (${UNITS[veteran.key].name})`).join(', ');
    panel.append(summary);
  }
  const go = el('<button type="button" class="main">Feldzug beginnen</button>');
  go.onclick = () => { wakeSound(); play('horn'); const veterans = database.veterans; resume(createCampaign({ ...menu, seed: 1 + Math.floor(Math.random() * 1e6), veterans, foeVeterans: foeVeterans(menu.difficulty, veterans.length) })); }; panel.append(go);
}
async function resume(saved) { wakeSound(); state = saved; await view.setField(state.enemy, state.mirror, foe().color, foe().commander); view.clearTraces(); openPlanning(); }

// ------------------------------------------------------------ Aufstellung
function openPlanning() {
  setPhase('plan'); header(); view.resetEffects(); picked = null; hold = null; shopKey = null; route = null; fresh = new Set(); recruited = false; overlay.hidden = true;
  planner?.cancel(); planner = createPlanner(state, 1); refresh();
  if (state.sides[0].offers.length) offerBoons();
}
function refresh() { scene = prepareBattle(state); saveCampaign(state); updateRoute(); renderPlanning(); }
function offerBoons() {
  const card = el(`<div class="card"><h2>Verstärkung</h2><p>Der Senat schickt Hilfe. Wähle eine.</p><div class="boons"></div></div>`);
  for (const id of state.sides[0].offers) { const b = el(`<button type="button" lang="de"><strong>${BOONS[id].name}</strong><span>${BOONS[id].text}</span></button>`); b.onclick = () => { chooseBoon(state, 0, id); play('coin'); overlay.hidden = true; refresh(); }; card.querySelector('.boons').append(b); }
  overlay.replaceChildren(card); overlay.hidden = false;
}
const troopOf = (side, id) => state.sides[side].troops.find((t) => t.id === id);

function renderPlanning() {
  const army = state.sides[0]; const scroll = panel.scrollTop;
  panel.replaceChildren(el(`<div class="purse"><div><b>${army.gold}</b><span>Denare</span></div><div><b>${army.recruits}</b><span>anwerben</span></div><div><b>${state.battle === 1 ? 'frei' : army.moves}</b><span>umstellen</span></div></div>`), el('<div class="shop"></div>'));
  for (const key of ROSTERS.rome) {
    const u = UNITS[key]; const poor = army.gold < u.cost || army.recruits <= 0;
    const b = el(`<button type="button" class="${shopKey === key ? 'on' : ''} ${poor ? 'poor' : ''}" data-key="${key}"><canvas width="92" height="92"></canvas><span><strong>${u.name}</strong><small><b>${u.cost}</b> ${TYPE_NAMES[u.type]}</small></span></button>`);
    drawPortrait(b.querySelector('canvas'), art, key);
    b.onpointerdown = (event) => { if (event.button) return; wakeSound(); shopKey = key; picked = null; if (!poor) hold = { key, from: 'shop', drag: false, x: event.clientX, y: event.clientY }; else hold = null; if (event.pointerType !== 'mouse') b.releasePointerCapture?.(event.pointerId); play('pick'); updateRoute(); mark(); };
    b.ondblclick = () => quickPlace(key);
    b.onkeydown = (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); quickPlace(key); } };
    panel.querySelector('.shop').append(b);
  }
  panel.append(detail());
  const ready = army.troops.filter((t) => canLevel(state, 0, t));
  if (ready.length) { const b = el(`<button type="button" class="plain">${count(ready.length, 'Trupp ist', 'Trupps sind')} bereit zum Aufstieg: anzeigen</button>`); b.onclick = () => { const at = ready.findIndex((t) => picked?.side === 0 && t.id === picked.id); select(0, ready[(at + 1) % ready.length].id); }; panel.append(b); }
  panel.append(foot());
  const go = el('<button type="button" class="main">Zum Angriff!</button>'); go.onclick = startBattle; panel.append(go); panel.scrollTop = scroll;
}
// Nur Auswahl und Einzelheiten neu zeichnen, damit ein gezogener Knopf nicht verschwindet.
function mark() { for (const b of panel.querySelectorAll('.shop button')) b.classList.toggle('on', b.dataset.key === shopKey); panel.querySelector('.detail')?.replaceWith(detail()); }
function detail() {
  const troop = picked ? troopOf(picked.side, picked.id) : null; const side = picked?.side ?? 0; const key = troop?.key ?? shopKey;
  if (!key) return el(`<div class="detail"><h3>${state.battle === 1 ? 'Dein erstes Heer steht' : 'Dein Heer steht noch'}</h3><p>Zieh Einheiten aufs Feld. Tippe einen Trupp an, um ihn zu verstärken, oder einen Gegner, um ihn einzuschätzen.</p></div>`);
  const stats = unitStats(state, side, key); const level = troop?.level ?? 1; const f = LEVEL_FACTOR[level]; const [good, bad, note] = NOTES[key];
  const box = el(`<div class="detail"><header><h3>${stats.name}</h3>${troop ? `<span class="pips">Stufe ${level}</span>` : ''}</header>${troop?.veteran ? `<p><b>${escapeHtml(troop.veteran)}</b></p>` : ''}<p>${note}</p>
    <dl class="facts"><dt>Stark gegen</dt><dd>${good}</dd><dt>Schwach gegen</dt><dd>${bad}</dd><dt>Trupp</dt><dd>${count(stats.soldiers, 'Mann', 'Mann')}, je ${Math.round(stats.hp * f * HEALTH)} Leben, ${(stats.damage * f).toFixed(1).replace('.', ',')} Schaden</dd>${stats.shots ? `<dt>Reichweite</dt><dd>${stats.range.toFixed(1).replace('.', ',')} Felder</dd>` : ''}</dl></div>`);
  if (troop && side === 0 && level < 4) {
    const share = Math.min(100, (100 * troop.xp) / xpNeeded(troop)); const full = share >= 100; const cost = levelCost(troop);
    box.append(el(`<div><small>${full ? 'Genug Erfahrung für Stufe ' + (level + 1) : 'Erfahrung aus besiegten Gegnern'}</small><div class="xp"><i style="width:${share}%"></i></div></div>`));
    if (full) { const b = el(`<button type="button" class="plain" ${canLevel(state, 0, troop) ? '' : 'disabled'}>Aufsteigen für ${count(cost, 'Denar', 'Denare')}</button>`); b.onclick = () => { if (levelUp(state, 0, troop.id)) { play('coin'); refresh(); } }; box.append(b); }
  }
  const lessons = TRAINING[key]; const known = state.sides[side].training[key] ?? [];
  if (lessons.length && (side === 0 || known.length)) {
    const list = el(`<div class="lessons"><b>Ausbildung für alle: ${stats.name}</b></div>`); const price = side === 0 ? trainingCost(state, 0, key) : 0;
    for (const lesson of lessons) { const has = known.includes(lesson.key); if (side === 1 && !has) continue; const b = el(`<button type="button" class="${has ? 'known' : ''}" ${has || side === 1 || price > state.sides[0].gold ? 'disabled' : ''}><span>${lesson.name}<small>${lesson.text}</small></span><em>${has ? 'gelernt' : price || 'frei'}</em></button>`); b.onclick = () => { if (train(state, 0, key, lesson.key)) { play('coin'); refresh(); } }; list.append(b); }
    box.append(list);
  }
  if (troop && side === 0 && troop.fresh && !troop.starter) { const b = el('<button type="button" class="plain">Zurückgeben, voller Preis</button>'); b.onclick = () => { dismiss(state, 0, troop.id); picked = null; refresh(); }; box.append(b); }
  return box;
}
function select(side, id) { picked = { side, id }; shopKey = null; updateRoute(); renderPlanning(); play('pick'); }
function quickPlace(key) { hold = null; const spot = findSpot(state, 0, key, createRandom(state.battle * 99 + state.sides[0].nextId)); if (spot) put(key, spot.col, spot.row); }
function put(key, col, row) {
  const troop = recruit(state, 0, key, col, row); if (!troop) return false;
  recruited = true; play('drum'); const again = state.sides[0].recruits > 0 && state.sides[0].gold >= UNITS[key].cost; picked = null; shopKey = key;
  hold = again && hold?.from === 'shop' && !hold.drag ? { ...hold } : null; refresh(); return true;
}
// Weg des gewählten Trupps bis zum nächsten bekannten Gegner
function updateRoute() {
  route = null; if (!picked) return; const troop = troopOf(picked.side, picked.id); if (!troop) return;
  const targets = state.sides[1 - picked.side].troops.map((t) => ({ x: t.col + 1, y: t.row + 0.5 }));
  route = marchPath(fieldNavigation(state), Boolean(UNITS[troop.key].mounted), { x: troop.col + 1, y: troop.row + 0.5 }, targets);
}

function hideHint() { hint.hidden = true; hintKey = null; }
function showNextHint() {
  if (!database.settings.hints || !overlay.hidden) { hideHint(); return; }
  if (phase === 'fight' && hintKey && clock >= hintUntil) hideHint();
  if (!hint.hidden) return;
  const key = nextHint({ phase, state, scene, settings: database.settings, recruited });
  if (!key) return;
  database.settings.seen ??= []; database.settings.seen.push(key); if (phase !== 'fight') saveStore(database);
  hintKey = key; hintUntil = clock + 6; hint.querySelector('span').textContent = HINTS[key]; hint.hidden = false;
}
hint.querySelectorAll('button')[0].onclick = hideHint;
hint.querySelectorAll('button')[1].onclick = () => { database.settings.hints = false; if (phase !== 'fight') saveSettings(); hideHint(); };

// ------------------------------------------------------------ Schlacht
function startBattle() {
  wakeSound(); const plan = planner.finish(); const old = new Set(state.sides[1].troops.map((t) => t.id));
  if (plan) state.sides[1] = plan;
  fresh = new Set(state.battle === 1 ? [] : state.sides[1].troops.filter((t) => !old.has(t.id)).map((t) => t.id));
  picked = null; hold = null; hover = null; route = null; overlay.hidden = true; tip.hidden = true;
  scene = prepareBattle(state); view.resetEffects(); owed = 0; wait = fresh.size ? 1.6 : 0.7; news = [fresh.size ? `${foe().commander} hat ${count(fresh.size, 'neuen Trupp', 'neue Trupps')}.` : 'Das Heer rückt vor.'];
  setPhase('fight'); if (!hint.hidden) hintUntil = clock + 6; play('horn'); renderFight();
}
function renderFight() {
  panel.replaceChildren(el(`<div class="power"><b>Kräfteverhältnis</b><span class="bar"><i id="powerRome"></i></span><span class="bar foe"><i id="powerFoe"></i></span></div>`), el('<div class="orders"></div>'), el('<div class="row" id="speeds"></div>'), el('<ul class="log" id="log"></ul>'));
  Object.keys(ORDERS).forEach((key, n) => { const [text, color] = ORDER_INFO[key]; const b = el(`<button type="button" id="order-${key}" style="--c:${color}"><kbd>${n + 1}</kbd><span><strong>${ORDERS[key].name}</strong><small>${text}</small></span></button>`); b.onclick = () => order(key); panel.querySelector('.orders').append(b); });
  for (const value of [1, 2, 4]) { const b = el(`<button type="button" class="plain">${value}×</button>`); b.onclick = () => { speed = value; saveSettings(); for (const x of panel.querySelectorAll('#speeds button')) x.style.background = x === b ? '#fff' : ''; }; if (value === speed) b.style.background = '#fff'; panel.querySelector('#speeds').append(b); }
  const skip = el('<button type="button" class="plain">Ende</button>'); skip.onclick = () => { while (!scene.over) tickBattle(true); }; panel.querySelector('#speeds').append(skip);
  panel.append(foot()); updateFight();
}
function foot() {
  const row = el('<div class="row foot"><button type="button" class="plain">Zum Menü</button><button type="button" class="plain"></button></div>'); const [home, sound] = row.children;
  home.onclick = openMenu; const name = () => { sound.textContent = muted ? 'Ton an' : 'Ton aus'; }; name();
  sound.onclick = () => { muted = !muted; setMuted(muted); saveSettings(); name(); }; return row;
}
function order(key) { if (phase !== 'fight' || scene.over || wait > 0) return; if (giveOrder(scene, 0, key)) { play('horn'); updateFight(); } }
function updateFight() {
  const bars = [$('powerRome'), $('powerFoe')]; const total = Math.max(scene.startValue[0], scene.startValue[1]);
  bars.forEach((bar, side) => { if (bar) bar.style.width = `${(100 * strength(scene, side)) / total}%`; });
  for (const key of Object.keys(ORDERS)) { const b = $(`order-${key}`); if (!b) continue; const used = scene.usedOrders[0].includes(key); const live = scene.orders[0].key === key && scene.time < scene.orders[0].until; b.disabled = used; b.classList.toggle('live', live); }
  const log = $('log'); if (log) log.replaceChildren(...news.slice(0, 6).map((text) => { const li = document.createElement('li'); li.textContent = text; return li; }));
}
function tickBattle(silent = false) {
  const B = scene; if (!silent) view.remember(B);
  if (B.tick % 10 === 0) { commandArmy(B, 1); if (phase === 'menu') commandArmy(B, 0); }
  stepBattle(B); const events = B.events; B.events = []; view.absorb(B, events);
  const loud = phase === 'fight' && !silent;
  for (const event of events) {
    if (phase === 'fight') {
      if (event.type === 'standard') { news.unshift(event.side === 0 ? 'Ein Adler ist gefallen! Dein Heer ist erschüttert.' : `Feldzeichen erobert! Die ${foe().people} sind erschüttert.`); if (loud) play('fall'); }
      if (event.type === 'order' && event.side === 1) { news.unshift(`${foe().commander} befiehlt: ${ORDERS[event.key].name}.`); if (loud) play('answer'); }
      if (event.type === 'order' && event.side === 0) news.unshift(`Dein Befehl: ${ORDERS[event.key].name}.`);
      if (event.type === 'flight') { const t = B.troops[event.troop]; news.unshift(`${t.stats.name}: ${t.side === 0 ? 'eigener Trupp' : 'Trupp des Gegners'} flieht.`); }
      if (event.type === 'rampage') news.unshift('Ein Elefantentrupp wird wild.');
    }
    if (loud) { if (event.type === 'charge') play('charge'); if (event.type === 'death') play('clash'); }
  }
  if (loud) { if (B.shots.length && B.random && B.tick % 4 === 0) play('arrow'); if (B.tick % 3 === 0 && B.troops.some((t) => t.state === 'fight')) play('clash'); if (B.time < 5 && B.tick % 12 === 0) play('drum'); }
}
function finishBattle() {
  hideHint(); outcome = applyResult(state, scene); const over = state.over; const before = state.battle; if (!over) nextBattle(state); if (over) recordCampaign(database.progress, state); saveCampaign(over ? null : state); view.fadeTraces();
  setPhase('result'); header(); $('battleTitle').textContent = `Schlacht ${before} von ${MAX_BATTLES}`;
  const won = outcome.winner === 0; play(won ? 'win' : 'lose'); const enemy = foe();
  const best = outcome.troops.filter((t) => t.side === 0).sort((a, b) => b.dealt - a.dealt)[0];
  const ready = state.sides[0].troops.filter((t) => t.level < 4 && t.xp >= xpNeeded(t)).length;
  const loss = outcome.loss[won ? 1 : 0];
  const card = el(`<div class="card"><h2></h2><div class="result"></div><div class="row"></div></div>`); const lines = card.querySelector('.result'); const row = card.querySelector('.row');
  const say = (text) => { const p = document.createElement('p'); p.textContent = text; lines.append(p); };
  if (over) {
    const allWon = Object.keys(ENEMIES).every((key) => database.progress[key]?.won > 0);
    card.querySelector('h2').textContent = state.winner === 0 ? allWon ? 'Caesar hat alle besiegt!' : 'Feldzug gewonnen!' : 'Feldzug verloren';
    say(state.winner === 0 ? `${enemy.commander} gibt auf. Du hast ${state.history.filter((h) => h.winner === 0).length} von ${state.history.length} Schlachten gewonnen.` : `${enemy.commander} behält das Feld. Du hast ${state.history.filter((h) => h.winner === 0).length} von ${state.history.length} Schlachten gewonnen.`);
    const hero = [...state.sides[0].troops].sort((a, b) => b.kills - a.kills)[0]; say(`Bester Trupp: ${UNITS[hero.key].name}, Stufe ${hero.level}, ${hero.kills} besiegte Gegner.`);
    const again = el('<button type="button" class="main">Neuer Feldzug</button>'); again.onclick = openMenu; row.append(again);
  } else {
    card.querySelector('h2').textContent = outcome.winner === null ? 'Unentschieden' : won ? 'Schlacht gewonnen!' : 'Schlacht verloren';
    if (outcome.winner === null) say('Beide Heere ziehen sich zurück. Niemand verliert Moral.'); else say(won ? `${enemy.commander} verliert ${loss} Moral.` : `Du verlierst ${loss} Moral.`);
    if (best) say(`Bester Trupp: ${UNITS[best.key].name}, ${count(best.kills, 'besiegter Gegner', 'besiegte Gegner')}.`);
    if (ready) say(`${count(ready, 'Trupp kann', 'Trupps können')} aufsteigen.`);
    say('Alle Gefallenen sind zur nächsten Schlacht zurück.');
    const next = el('<button type="button" class="main">Weiter</button>'); next.onclick = openPlanning; row.append(next);
  }
  addReport(card, row, enemy, outcome); if (over && state.winner === 0) veteranSelection(card, row);
  overlay.replaceChildren(card); overlay.hidden = false; row.firstChild.focus({ preventScroll: true });
}
function reportTable(caption, troops) {
  const table = el('<table><caption></caption><thead><tr><th>Trupp</th><th>Schaden</th><th>Besiegt</th><th>Übrig</th></tr></thead><tbody></tbody></table>');
  table.querySelector('caption').textContent = caption;
  for (const troop of troops) {
    const line = document.createElement('tr');
    for (const value of [UNITS[troop.key].name, troop.dealt, troop.kills, `${troop.alive} von ${troop.size}`]) {
      const cell = document.createElement('td'); cell.textContent = value; line.append(cell);
    }
    table.querySelector('tbody').append(line);
  }
  return table;
}
function addReport(card, row, enemy, result) {
  const report = el('<div class="report" hidden></div>'); const [own, opposing] = reportTroops(result);
  report.append(reportTable('Dein Heer', own), reportTable(enemy.commander, opposing));
  const hardest = opposing[0];
  if (result.winner !== 0 && hardest) {
    const advice = document.createElement('p');
    advice.textContent = `Am härtesten traf dich: ${UNITS[hardest.key].name}. Schwach gegen ${NOTES[hardest.key][1]}.`;
    report.append(advice);
  }
  card.insertBefore(report, row);
  const button = el('<button type="button" class="plain">Bericht</button>');
  button.onclick = () => { report.hidden = !report.hidden; }; row.append(button);
}
function veteranSelection(card, row) {
  const slots = veteranSlots(database.progress);
  const candidates = veteranCandidates(state).filter((troop) => !database.veterans.some((veteran) => veteran.key === troop.key));
  if (!slots || !candidates.length) return;
  const question = el('<p>Wer begleitet dich in den nächsten Feldzug?</p>');
  const list = el('<div class="boons veterans"></div>');
  card.insertBefore(question, row); card.insertBefore(list, row);
  const confirm = (text) => { question.textContent = text; list.replaceChildren(); };
  const choose = (troop, index = null) => {
    const veteran = { key: troop.key, name: veteranName(UNITS[troop.key].type, database.veterans) };
    if (index === null) database.veterans.push(veteran); else database.veterans[index] = veteran;
    saveStore(database); confirm(`${veteran.name} begleiten dich ab jetzt.`);
  };
  const replace = (troop) => {
    question.textContent = 'Wen ersetzen sie?'; list.replaceChildren();
    database.veterans.forEach((veteran, index) => {
      const button = el('<button type="button" class="plain"></button>');
      button.textContent = `${veteran.name} – ${UNITS[veteran.key].name}`;
      button.onclick = () => choose(troop, index); list.append(button);
    });
    const keep = el('<button type="button" class="plain">Alles behalten</button>');
    keep.onclick = () => confirm('Deine Veteranen bleiben unverändert.'); list.append(keep);
  };
  for (const troop of candidates) {
    const button = el(`<button type="button"><canvas width="92" height="92"></canvas><strong>${UNITS[troop.key].name}</strong><span>Stufe ${troop.level}, ${troop.kills} besiegte Gegner</span></button>`);
    drawPortrait(button.querySelector('canvas'), art, troop.key);
    button.onclick = () => { if (database.veterans.length < slots) choose(troop); else replace(troop); };
    list.append(button);
  }
}

// ------------------------------------------------------------ Maus, Finger, Tasten
function fieldPoint(event) { const box = canvas.getBoundingClientRect(); const x = ((event.clientX - box.left) / box.width) * FIELD; const y = ((event.clientY - box.top) / box.height) * FIELD; return { x, y, inside: x >= 0 && y >= 0 && x < FIELD && y < FIELD }; }
const spotAt = (p) => ({ col: Math.max(0, Math.min(14, Math.round(p.x - 1))), row: Math.max(0, Math.min(15, Math.floor(p.y))) });
function troopAt(p) { for (const side of [0, 1]) for (const t of state.sides[side].troops) if (p.x >= t.col && p.x < t.col + 2 && p.y >= t.row - 0.25 && p.y < t.row + 0.95) return { side, id: t.id, troop: t }; return null; }
canvas.addEventListener('pointerdown', (event) => {
  if (phase !== 'plan' || !overlay.hidden || event.button) return; event.preventDefault(); wakeSound(); const p = fieldPoint(event); const found = troopAt(p);
  if (hold?.from === 'shop' && !hold.drag) { const spot = spotAt(p); if (canPlace(state, 0, hold.key, spot.col, spot.row)) { put(hold.key, spot.col, spot.row); return; } if (!found) return; }
  if (!found) { picked = null; shopKey = null; hold = null; route = null; renderPlanning(); return; }
  hold = null; select(found.side, found.id);
  const army = state.sides[0]; if (found.side === 0 && (found.troop.fresh || found.troop.moved || army.moves > 0)) hold = { key: found.troop.key, id: found.id, from: 'field', drag: false, x: event.clientX, y: event.clientY };
});
addEventListener('pointermove', (event) => {
  if (phase !== 'plan') { tip.hidden = true; return; } const p = fieldPoint(event);
  if (hold && event.buttons && Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > 7) hold.drag = true;
  hover = hold && p.inside && (hold.drag || hold.from === 'shop') ? spotAt(p) : null; canvas.style.cursor = hold ? 'grabbing' : p.inside && troopAt(p) ? 'pointer' : 'default';
  const ground = p.inside && overlay.hidden ? GROUNDS[fieldRows(state)[Math.floor(p.y)][Math.floor(p.x)]] : null; tip.hidden = !ground; if (ground) tip.innerHTML = `<b>${ground[0]}</b> ${ground[1]}`;
});
addEventListener('pointerup', (event) => {
  if (phase !== 'plan' || !hold) return; const p = fieldPoint(event); const spot = spotAt(p);
  if (hold.drag) { const kept = hold; if (p.inside) { if (kept.from === 'shop') put(kept.key, spot.col, spot.row); else if (moveTroop(state, 0, kept.id, spot.col, spot.row)) { play('drum'); refresh(); } } hold = null; hover = null; if (!p.inside) mark(); }
  else if (hold.from === 'field') { hold = null; hover = null; }
});
addEventListener('pointercancel', () => { hold = null; hover = null; });
addEventListener('keydown', (event) => {
  if (phase === 'fight') { const n = ['1', '2', '3'].indexOf(event.key); if (n >= 0) order(Object.keys(ORDERS)[n]); }
  if (phase === 'plan' && event.key === 'Escape') { hold = null; hover = null; picked = null; shopKey = null; renderPlanning(); }
  if (event.key === 'm') { muted = !muted; setMuted(muted); saveSettings(); }
});

// ------------------------------------------------------------ Bildtakt
function frame(time) {
  const step = Math.min(0.05, (time - last) / 1000 || 0); last = time; clock += step;
  if (scene) {
    const planning = phase === 'plan';
    if (phase === 'fight' || phase === 'menu') {
      if (wait > 0) wait -= step;
      else if (!scene.over) { owed += step * (phase === 'menu' ? 1 : speed); while (owed >= TICK && !scene.over) { tickBattle(); owed -= TICK; } if (phase === 'fight' && Math.floor(clock * 8) !== Math.floor((clock - step) * 8)) updateFight(); if (scene.over) wait = phase === 'fight' ? 1.1 : 2; }
      else if (phase === 'fight') { updateFight(); finishBattle(); } else { wait = 60; startDemo(); }
    }
    const chosen = picked && planning ? troopOf(picked.side, picked.id) : null; const stats = chosen ? unitStats(state, picked.side, chosen.key) : null;
    view.draw(scene, Math.min(1, owed / TICK), planning
      ? { now: clock, step, planning, state, holding: hold && (hold.drag || hold.from === 'shop') ? hold : null, hover, path: route, selected: chosen, reach: stats?.shots ? { x: chosen.col + 1, y: chosen.row + 0.5, range: stats.range } : null, ready: new Set(state.sides[0].troops.filter((t) => canLevel(state, 0, t)).map((t) => t.id)) }
      : { now: clock, step, fresh: wait > 0 && phase === 'fight' && !scene.over ? fresh : null });
  }
  showNextHint(); requestAnimationFrame(frame);
}
(async () => { art = await loadArt(); await document.fonts?.load('32px "Jersey 15"').catch(() => {}); view = createView(canvas, art); await openMenu(); requestAnimationFrame(frame); globalThis.probe = { get state() { return state; }, get scene() { return scene; }, get phase() { return phase; }, get wait() { return wait; } }; })();
