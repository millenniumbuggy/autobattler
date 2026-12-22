import { planAiAdjustment, planAiDeployment } from './ai.js';
import { ABILITIES } from './abilities.js';
import {
  MAX_BATTLES,
  MAX_COMBAT_ROUNDS,
  MAX_LEVEL,
  MAX_UNITS_PER_SIDE,
  SIDES,
  UNIT_TYPES,
  getFormationPosition,
  getNextLevelXp
} from './data.js';
import { getFaction } from './factions.js';
import { UNITS, getUnitDef, getUnitStats } from './units.js';
import {
  assignDeployment,
  createCampaign,
  getRosterXp,
  getSideUnits,
  getUnitAt,
  moveAdjustedUnit,
  moveDeploymentUnit,
  prepareNextBattle,
  resolveCombatRound,
  rollInitiative,
  setUnitLoadout,
  startBattle
} from './engine.js';
import { BoardRenderer, getCellFromEvent } from './renderer.js';

const byId = (id) => document.getElementById(id);
const elements = {
  canvas: byId('gameCanvas'),
  round: byId('roundValue'),
  phase: byId('phaseValue'),
  battleNumber: byId('battleNumberValue'),
  actionsLabel: byId('actionsLabel'),
  actions: byId('actionsValue'),
  score: byId('scoreValue'),
  draws: byId('drawValue'),
  xp: byId('xpValue'),
  playerUnits: byId('playerUnitValue'),
  enemyUnits: byId('enemyUnitValue'),
  instruction: byId('boardInstruction'),
  endTurn: byId('endTurnButton'),
  newGame: byId('newGameButton'),
  standardFormation: byId('standardFormationButton'),
  playerRoster: byId('playerRoster'),
  enemyRoster: byId('enemyRoster'),
  rosterKicker: byId('rosterKicker'),
  unitDetails: byId('unitDetails'),
  loadoutControls: byId('loadoutControls'),
  log: byId('battleLog'),
  status: byId('statusMessage'),
  initiativeOverlay: byId('initiativeOverlay'),
  playerDieValue: byId('playerDieValue'),
  enemyDieValue: byId('enemyDieValue'),
  initiativeText: byId('initiativeText'),
  outcomeOverlay: byId('outcomeOverlay'),
  outcomeTitle: byId('outcomeTitle'),
  outcomeText: byId('outcomeText'),
  outcomeRestart: byId('outcomeRestartButton'),
  factionKicker: byId('factionKicker'),
  enemyLand: byId('enemyLandValue'),
  enemyDieLabel: byId('enemyDieLabel'),
  scoreLabel: byId('scoreLabel'),
  xpLabel: byId('xpLabel'),
  enemyRosterHeading: byId('enemyRosterHeading')
};

const renderer = new BoardRenderer(elements.canvas);
const DICE_DELAY = 1100;
const COMBAT_ROUND_DELAY = 650;
const MOVEMENT_STEP_DELAY = 70;
const MOVEMENT_STEPS = 6;
const ATTACK_STEP_DELAY = 80;
const ATTACK_STEPS = 5;
let state;
let selectedUnitId = null;
let isResolving = false;
let gameVersion = 0;

function factionForSide(side) {
  return getFaction(side === SIDES.PLAYER ? 'rome' : state.enemyFaction);
}

function sideName(side) {
  return factionForSide(side).name;
}

function renderFaction() {
  const enemy = factionForSide(SIDES.ENEMY);
  elements.factionKicker.textContent = `${enemy.commander} · ${enemy.theatre} · ${enemy.years}`;
  elements.enemyLand.textContent = enemy.land;
  elements.enemyDieLabel.textContent = enemy.name;
  elements.scoreLabel.textContent = `Siege (Du : ${enemy.name})`;
  elements.xpLabel.textContent = `Gesamte EP (Du : ${enemy.name})`;
  elements.enemyRosterHeading.textContent = `${enemy.name}: 8 Einheiten`;
}

function createSeed() {
  if (globalThis.crypto?.getRandomValues) {
    const values = new Uint32Array(1);
    globalThis.crypto.getRandomValues(values);
    return values[0];
  }
  return Date.now() >>> 0;
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function setStatus(message, tone = 'info') {
  elements.status.textContent = message;
  elements.status.dataset.tone = tone;
}

function coordinate(unit) {
  return `${String.fromCharCode(65 + unit.col)}${unit.row + 1}`;
}

function initiativeDescription() {
  const initiative = state.initiative;
  if (!initiative) {
    return '';
  }
  if (initiative.winner === 'draw') {
    return `Gleichstand ${initiative.playerRoll} : ${initiative.enemyRoll} – keine Bonusverschiebung.`;
  }
  const allowance = initiative.winner === SIDES.PLAYER ? 'du darfst' : `die ${sideName(SIDES.ENEMY)} dürfen`;
  return `Wurf ${initiative.playerRoll} : ${initiative.enemyRoll} – ${allowance} noch ${initiative.remaining} von ${initiative.difference} Einheiten verschieben.`;
}

function instructionText() {
  if (state.phase === 'resolving') {
    return 'Der Kampf läuft automatisch. Bis zur Entscheidung sind keine weiteren Befehle möglich.';
  }
  if (state.phase === 'gameover') {
    return state.campaignOver ? 'Die Serie ist beendet. Starte bei Bedarf eine neue Serie.' : 'Die Partie ist beendet. Bereite dich auf die nächste Partie vor.';
  }
  if (state.phase === 'adjustment') {
    const initiative = state.initiative;
    if (initiative.winner === 'draw') {
      return 'Würfelgleichstand: Es gibt keine Bonusverschiebung. Der Kampf startet automatisch.';
    }
    if (initiative.winner === SIDES.ENEMY) {
      return `Die ${sideName(SIDES.ENEMY)} haben den Würfelvorteil und verschieben bis zu ${initiative.difference} Einheiten.`;
    }
    if (initiative.remaining > 0) {
      return `Du hast den Würfelvorteil: Wähle eine eigene Einheit und dann ein Nachbarfeld. Noch ${initiative.remaining} Verschiebungen.`;
    }
    return 'Deine Bonusverschiebungen sind verbraucht. Du kannst jetzt den Kampf starten.';
  }
  const selected = state.units.find((unit) => unit.id === selectedUnitId && unit.side === SIDES.PLAYER);
  if (selected) {
    return `${getUnitDef(selected).name} ausgewählt: Klicke ein freies Feld in deinen drei unteren Aufstellungsreihen.`;
  }
  return `Die ${sideName(SIDES.ENEMY)} sind sichtbar. Wähle eine eigene Einheit und verlege sie innerhalb deiner drei unteren Reihen.`;
}

function renderHeader() {
  const phaseNames = {
    deployment: 'Aufstellung',
    adjustment: 'Initiative',
    resolving: 'Automatischer Kampf',
    gameover: state.campaignOver ? 'Serie beendet' : 'Partie beendet'
  };
  elements.round.textContent = String(state.round);
  elements.phase.textContent = phaseNames[state.phase];
  elements.battleNumber.textContent = `${state.battleNumber} / ${MAX_BATTLES}`;
  if (state.phase === 'deployment') {
    elements.actionsLabel.textContent = 'Einheiten';
    elements.actions.textContent = `${getSideUnits(state, SIDES.PLAYER).length} / ${MAX_UNITS_PER_SIDE}`;
  } else if (state.phase === 'adjustment') {
    elements.actionsLabel.textContent = 'Bonuszüge';
    elements.actions.textContent = String(state.initiative.remaining);
  } else if (state.phase === 'resolving') {
    elements.actionsLabel.textContent = 'Kampfrunde';
    elements.actions.textContent = `${state.round} / ${MAX_COMBAT_ROUNDS}`;
  } else {
    elements.actionsLabel.textContent = 'Partie';
    elements.actions.textContent = `${state.battleNumber} / ${MAX_BATTLES}`;
  }
  elements.playerUnits.textContent = String(getSideUnits(state, SIDES.PLAYER).length);
  elements.enemyUnits.textContent = String(getSideUnits(state, SIDES.ENEMY).length);
  elements.score.textContent = `${state.score.player} : ${state.score.enemy}`;
  elements.draws.textContent = String(state.score.draw);
  elements.xp.textContent = `${getRosterXp(state, SIDES.PLAYER)} : ${getRosterXp(state, SIDES.ENEMY)}`;
}

function renderInitiative() {
  const visible = state.phase === 'adjustment' && Boolean(state.initiative);
  elements.initiativeOverlay.hidden = !visible;
  if (!visible) {
    return;
  }
  elements.playerDieValue.textContent = String(state.initiative.playerRoll);
  elements.enemyDieValue.textContent = String(state.initiative.enemyRoll);
  elements.initiativeText.textContent = initiativeDescription();
}

function renderRoster(side) {
  const container = side === SIDES.PLAYER ? elements.playerRoster : elements.enemyRoster;
  container.replaceChildren();
  const typeOrder = Object.keys(UNIT_TYPES);
  const units = state.units
    .filter((unit) => unit.side === side)
    .sort((left, right) => typeOrder.indexOf(left.type) - typeOrder.indexOf(right.type) || left.variant - right.variant);
  for (const unit of units) {
    const nextLevelXp = getNextLevelXp(unit.xp);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `roster-card${selectedUnitId === unit.id ? ' selected' : ''}${unit.hp <= 0 ? ' fallen' : ''}`;
    button.disabled = isResolving;
    const icon = document.createElement('span');
    icon.className = 'roster-icon';
    icon.textContent = UNIT_TYPES[unit.type].icon;
    const name = document.createElement('strong');
    name.textContent = getUnitDef(unit).shortName;
    const level = document.createElement('span');
    level.textContent = `Stufe ${unit.level}`;
    const xp = document.createElement('span');
    xp.textContent = nextLevelXp === null ? `${unit.xp} EP · Max` : `${unit.xp} / ${nextLevelXp} EP`;
    const kills = document.createElement('span');
    kills.textContent = `${unit.kills + (unit.battleKills ?? 0)} Kills`;
    const hp = document.createElement('span');
    hp.textContent = `${Math.max(0, unit.hp)} / ${unit.maxHp} LP`;
    button.append(icon, name, level, xp, kills, hp);
    button.addEventListener('click', () => {
      selectedUnitId = unit.id;
      setStatus(`${sideName(side)}: ${getUnitDef(unit).name}, Stufe ${unit.level}, ${unit.xp} EP.`);
      render();
    });
    container.append(button);
  }
}

function renderRosters() {
  elements.rosterKicker.textContent = `Partie ${state.battleNumber} · EP und Stufen bleiben über alle ${MAX_BATTLES} Partien erhalten`;
  renderRoster(SIDES.PLAYER);
  renderRoster(SIDES.ENEMY);
}

function renderUnitDetails() {
  const unit = state.units.find((candidate) => candidate.id === selectedUnitId);
  if (!unit) {
    elements.unitDetails.innerHTML = '<p class="muted">Wähle eine Einheit auf dem Feld oder im Roster aus.</p>';
    return;
  }
  const stats = getUnitStats(unit);
  const nextLevelXp = getNextLevelXp(unit.xp);
  const ability = unit.ability ? ABILITIES[unit.ability.id] : null;
  const abilityName = ability ? (getUnitDef(unit).abilityName ?? ability.name) : null;
  const abilityDetails = ability
    ? `<div><dt>Fähigkeit</dt><dd><strong>${abilityName}</strong> – ${ability.text}</dd></div>`
    : '';
  elements.unitDetails.innerHTML = `
    <div class="unit-title"><strong>${getUnitDef(unit).name}</strong><span>${sideName(unit.side)}</span></div>
    <dl class="unit-stats">
      <div><dt>Feld</dt><dd>${coordinate(unit)}</dd></div>
      <div><dt>Stufe</dt><dd>${unit.level} / ${MAX_LEVEL}</dd></div>
      <div><dt>Erfahrung</dt><dd>${unit.xp}${nextLevelXp === null ? ' EP · Max' : ` / ${nextLevelXp} EP`}</dd></div>
      <div><dt>Leben</dt><dd>${Math.max(0, unit.hp)} / ${stats.maxHp}</dd></div>
      <div><dt>Schaden</dt><dd>${stats.damage}</dd></div>
      <div><dt>Reichweite</dt><dd>${stats.range}</dd></div>
      <div><dt>Bewegung</dt><dd>${stats.movement}</dd></div>
      ${abilityDetails}
      <div><dt>Kills</dt><dd>${unit.kills + (unit.battleKills ?? 0)}</dd></div>
    </dl>
    <p class="unit-description">${getUnitDef(unit).description}</p>
  `;
}

function loadoutStatusText() {
  if (state.battleNumber === 1) {
    return 'Stelle deine Armee für die ganze Serie zusammen';
  }
  const change = state.loadoutChange;
  if (!change) {
    return 'Tausch verfügbar';
  }
  const previous = getUnitDef({ unitKey: change.from });
  const current = getUnitDef({ unitKey: change.to });
  return `Tausch verbraucht: ${previous.shortName} gegen ${current.shortName}`;
}

function abilityShortText(definition) {
  if (!definition.ability) {
    return 'Keine Fähigkeit';
  }
  const ability = ABILITIES[definition.ability.id];
  return `${ability.name}${definition.ability.bonus ? ` +${definition.ability.bonus}` : ''}`;
}

function handleLoadoutSelection(unitId, unitKey) {
  if (isResolving) {
    return;
  }
  try {
    const result = setUnitLoadout(state, unitId, unitKey);
    setStatus(result.message, result.changed ? 'success' : 'info');
    render();
  } catch (error) {
    setStatus(error.message, 'error');
  }
}

function handleLoadoutUndo() {
  const change = state.loadoutChange;
  if (!change || isResolving) {
    return;
  }
  try {
    setUnitLoadout(state, change.unitId, change.from);
    setStatus('Tausch zurückgenommen. Der Platztausch ist wieder verfügbar.', 'success');
    render();
  } catch (error) {
    setStatus(error.message, 'error');
  }
}

function renderLoadout() {
  const container = elements.loadoutControls;
  container.replaceChildren();
  const unit = state.units.find((candidate) => candidate.id === selectedUnitId && candidate.side === SIDES.PLAYER && candidate.hp > 0);
  if (!unit || state.phase !== 'deployment') {
    return;
  }
  const status = document.createElement('p');
  status.className = 'loadout-status';
  status.textContent = loadoutStatusText();
  status.setAttribute('aria-live', 'polite');
  const options = document.createElement('div');
  options.className = 'loadout-options';
  const definitions = Object.values(UNITS).filter((definition) => definition.faction === 'rome' && definition.type === unit.type);
  const swapUsed = state.battleNumber > 1 && Boolean(state.loadoutChange);
  for (const definition of definitions) {
    const button = document.createElement('button');
    const active = definition.key === unit.unitKey;
    button.type = 'button';
    button.className = `pixel-button small loadout-option${active ? ' active' : ''}`;
    button.disabled = isResolving || swapUsed;
    button.setAttribute('aria-pressed', String(active));
    const name = document.createElement('strong');
    name.textContent = definition.shortName;
    const stats = document.createElement('span');
    stats.textContent = `${definition.hp} LP · ${definition.damage} SCH · RW ${definition.range} · BW ${definition.movement}`;
    const ability = document.createElement('span');
    ability.textContent = abilityShortText(definition);
    button.append(name, stats, ability);
    button.addEventListener('click', () => handleLoadoutSelection(unit.id, definition.key));
    options.append(button);
  }
  container.append(status, options);
  if (state.battleNumber > 1 && state.loadoutChange) {
    const undo = document.createElement('button');
    undo.type = 'button';
    undo.className = 'pixel-button small loadout-undo';
    undo.disabled = isResolving;
    undo.textContent = 'Tausch zurücknehmen';
    undo.addEventListener('click', handleLoadoutUndo);
    container.append(undo);
  }
}

function renderLog() {
  elements.log.replaceChildren();
  for (const entry of state.log.slice(-8).reverse()) {
    const item = document.createElement('li');
    item.className = `log-${entry.tone}`;
    const round = document.createElement('span');
    round.className = 'log-round';
    round.textContent = `P${entry.battle}R${entry.round}`;
    const message = document.createElement('span');
    message.textContent = entry.message;
    item.append(round, message);
    elements.log.append(item);
  }
}

function handleStandardFormation() {
  if (state.phase !== 'deployment' || isResolving) {
    return;
  }
  const assignments = getSideUnits(state, SIDES.PLAYER).map((unit) => ({
    unitId: unit.id,
    ...getFormationPosition(SIDES.PLAYER, unit.type, unit.variant)
  }));
  assignDeployment(state, SIDES.PLAYER, assignments);
  setStatus('Die eigenen Einheiten stehen wieder auf den Standardplätzen.', 'success');
  render();
}

function renderControls() {
  elements.instruction.textContent = instructionText();
  if (state.phase === 'deployment') {
    elements.endTurn.disabled = isResolving || getSideUnits(state, SIDES.PLAYER).length === 0;
    elements.endTurn.textContent = 'Aufstellung beenden & würfeln';
  } else if (state.phase === 'adjustment') {
    const playerBonus = state.initiative.winner === SIDES.PLAYER;
    let buttonText = 'Kampf startet …';
    if (playerBonus) {
      buttonText = state.initiative.remaining > 0 ? 'Kampf ohne restliche Züge starten' : 'Kampf starten';
    } else if (state.initiative.winner === SIDES.ENEMY) {
      buttonText = `${sideName(SIDES.ENEMY)} verschieben …`;
    }
    elements.endTurn.disabled = isResolving || !playerBonus;
    elements.endTurn.textContent = buttonText;
  } else {
    elements.endTurn.disabled = true;
    elements.endTurn.textContent = isResolving ? 'Kampf läuft …' : 'Partie beendet';
  }
  elements.newGame.disabled = isResolving;
  elements.standardFormation.disabled = isResolving || state.phase !== 'deployment';
  elements.canvas.classList.toggle('is-fighting', isResolving);
}

function render() {
  renderFaction();
  renderer.render(state, { selectedUnitId });
  renderHeader();
  renderInitiative();
  renderRosters();
  renderUnitDetails();
  renderLoadout();
  renderLog();
  renderControls();
}

function createGame() {
  gameVersion += 1;
  state = createCampaign({ seed: createSeed() });
  planAiDeployment(state);
  selectedUnitId = null;
  isResolving = false;
  elements.outcomeOverlay.hidden = true;
  setStatus(`Partie 1 von ${MAX_BATTLES}: Die ${factionForSide(SIDES.ENEMY).adjective} Formation ist sichtbar. Stelle deine acht ${sideName(SIDES.PLAYER)} auf.`, 'player');
  render();
}

function startNextBattle() {
  if (state.campaignOver) {
    createGame();
    return;
  }
  gameVersion += 1;
  prepareNextBattle(state);
  planAiDeployment(state);
  selectedUnitId = null;
  isResolving = false;
  elements.outcomeOverlay.hidden = true;
  setStatus(`Partie ${state.battleNumber} von ${MAX_BATTLES}: Alle Einheiten sind mit vollen LP zurück und behalten ihre EP.`, 'player');
  render();
}

function snapshotState() {
  return { ...state, units: state.units.map((unit) => ({ ...unit })) };
}

function createMovementFrame(before, events) {
  const units = before.units.map((unit) => ({ ...unit }));
  for (const event of events.filter((candidate) => candidate.type === 'move')) {
    const unit = units.find((candidate) => candidate.id === event.unitId);
    if (unit) {
      unit.row = event.to.row;
      unit.col = event.to.col;
    }
  }
  return { ...before, units };
}

async function animateMovement(before, events, version) {
  const motion = events.filter((event) => event.type === 'move' || event.type === 'adjust' || event.type === 'deploy');
  if (motion.length === 0) {
    return true;
  }
  for (let step = 0; step <= MOVEMENT_STEPS; step += 1) {
    renderer.render(before, { motion, motionProgress: step / MOVEMENT_STEPS, selectedUnitId });
    await wait(MOVEMENT_STEP_DELAY);
    if (version !== gameVersion) {
      return false;
    }
  }
  return true;
}

async function animateAttack(before, events, version) {
  const attacks = events.filter((event) => event.type === 'attack');
  const experience = events.filter((event) => event.type === 'experience');
  if (attacks.length === 0) {
    return true;
  }
  const frame = createMovementFrame(before, events);
  for (let step = 0; step <= ATTACK_STEPS; step += 1) {
    renderer.render(frame, { attacks, experience, feedbackProgress: step / ATTACK_STEPS, selectedUnitId });
    await wait(ATTACK_STEP_DELAY);
    if (version !== gameVersion) {
      return false;
    }
  }
  return true;
}

async function handleDeploymentClick(event) {
  const cell = getCellFromEvent(elements.canvas, event);
  if (!cell) {
    return;
  }
  const clickedUnit = getUnitAt(state, cell.row, cell.col);
  if (clickedUnit?.side === SIDES.PLAYER) {
    selectedUnitId = clickedUnit.id;
    setStatus(`${getUnitDef(clickedUnit).name} ausgewählt. Klicke ein freies Feld in deinen drei unteren Reihen.`, 'player');
    render();
    return;
  }
  const selected = state.units.find((unit) => unit.id === selectedUnitId && unit.side === SIDES.PLAYER && unit.hp > 0);
  if (!selected) {
    if (clickedUnit) {
      selectedUnitId = clickedUnit.id;
      setStatus(`${sideName(clickedUnit.side)}: ${getUnitDef(clickedUnit).name} auf ${coordinate(clickedUnit)}.`, clickedUnit.side);
    } else {
      setStatus('Wähle zuerst eine deiner Einheiten aus.', 'error');
    }
    render();
    return;
  }
  const before = snapshotState();
  const version = gameVersion;
  try {
    isResolving = true;
    const result = moveDeploymentUnit(state, SIDES.PLAYER, selected.id, cell);
    selectedUnitId = result.unit.id;
    setStatus(result.message, 'success');
    renderHeader();
    renderRosters();
    renderUnitDetails();
    renderLog();
    renderControls();
    await animateMovement(before, [result.event], version);
  } catch (error) {
    setStatus(error.message, 'error');
  } finally {
    if (version === gameVersion) {
      isResolving = false;
      render();
    }
  }
}

async function handleAdjustmentClick(event) {
  const initiative = state.initiative;
  if (initiative.winner !== SIDES.PLAYER || initiative.remaining <= 0 || isResolving) {
    return;
  }
  const cell = getCellFromEvent(elements.canvas, event);
  if (!cell) {
    return;
  }
  const clickedUnit = getUnitAt(state, cell.row, cell.col);
  if (clickedUnit?.side === SIDES.PLAYER) {
    if (initiative.movedUnitIds.includes(clickedUnit.id)) {
      selectedUnitId = null;
      setStatus('Diese Einheit wurde bereits verschoben. Wähle eine andere Einheit.', 'error');
      render();
      return;
    }
    selectedUnitId = clickedUnit.id;
    setStatus(`${getUnitDef(clickedUnit).name} ausgewählt. Klicke ein freies orthogonales Nachbarfeld.`, 'player');
    render();
    return;
  }
  const selected = state.units.find((unit) => unit.id === selectedUnitId);
  if (!selected) {
    setStatus('Wähle zuerst eine deiner Einheiten aus.', 'error');
    render();
    return;
  }
  const before = snapshotState();
  const version = gameVersion;
  try {
    isResolving = true;
    const result = moveAdjustedUnit(state, SIDES.PLAYER, selected.id, cell);
    selectedUnitId = null;
    setStatus(result.message, 'success');
    renderHeader();
    renderInitiative();
    renderRosters();
    renderUnitDetails();
    renderLog();
    renderControls();
    await animateMovement(before, [result.event], version);
  } catch (error) {
    setStatus(error.message, 'error');
  } finally {
    if (version === gameVersion) {
      isResolving = false;
      render();
    }
  }
}

async function handleCanvasClick(event) {
  if (isResolving) {
    return;
  }
  if (state.phase === 'deployment') {
    await handleDeploymentClick(event);
  } else if (state.phase === 'adjustment') {
    await handleAdjustmentClick(event);
  }
}

function showOutcome() {
  if (state.campaignOver) {
    const titles = {
      player: 'Serie gewonnen!',
      enemy: 'Serie verloren',
      draw: 'Serie unentschieden'
    };
    elements.outcomeTitle.textContent = titles[state.campaignWinner];
    elements.outcomeText.textContent = state.campaignMessage;
    elements.outcomeRestart.textContent = 'Neue Serie';
  } else {
    const titles = {
      player: `Sieg für ${factionForSide(SIDES.PLAYER).land}!`,
      enemy: `Sieg für ${factionForSide(SIDES.ENEMY).land}`,
      draw: 'Unentschieden'
    };
    elements.outcomeTitle.textContent = titles[state.winner];
    elements.outcomeText.textContent = state.lastBattleMessage;
    elements.outcomeRestart.textContent = 'Nächste Partie';
  }
  elements.outcomeOverlay.hidden = false;
}

async function runAutomaticBattle(version) {
  isResolving = true;
  try {
    startBattle(state);
    setStatus('Beide Armeen sind bereit. Die Kampfrunden werden jetzt nacheinander automatisch ausgewertet …');
    render();
    while (state.phase === 'resolving' && version === gameVersion) {
      await wait(COMBAT_ROUND_DELAY);
      if (version !== gameVersion) {
        return;
      }
      const before = snapshotState();
      const completedRound = state.round;
      const events = resolveCombatRound(state);
      setStatus(`Kampfrunde ${completedRound}: Die Einheiten bewegen sich …`);
      if (!await animateMovement(before, events, version)) {
        return;
      }
      const attackEvents = events.filter((event) => event.type === 'attack');
      setStatus(attackEvents.length > 0
        ? `Kampfrunde ${completedRound}: ${attackEvents.length} Angriffe – Pfeile, Schaden und EP zeigen die Aktionen.`
        : `Kampfrunde ${completedRound}: Keine Ziele in Reichweite.`);
      if (!await animateAttack(before, events, version)) {
        return;
      }
      const deaths = events.filter((event) => event.type === 'death').length;
      elements.canvas.classList.add('battle-flash');
      setTimeout(() => elements.canvas.classList.remove('battle-flash'), 250);
      if (state.phase === 'gameover') {
        setStatus(state.lastBattleMessage, state.winner);
      } else {
        setStatus(`Kampfrunde ${completedRound}: ${attackEvents.length} Angriffe, ${deaths} Verluste. Kampfrunde ${state.round} läuft automatisch …`);
      }
      render();
    }
    if (state.phase === 'gameover' && version === gameVersion) {
      showOutcome();
    }
  } catch (error) {
    setStatus(error.message, 'error');
  } finally {
    if (version === gameVersion) {
      isResolving = false;
      render();
    }
  }
}

async function handleRollInitiative() {
  if (state.phase !== 'deployment' || isResolving || getSideUnits(state, SIDES.PLAYER).length === 0) {
    return;
  }
  const version = gameVersion;
  isResolving = true;
  selectedUnitId = null;
  try {
    const initiative = rollInitiative(state);
    setStatus(`Initiative-Wurf: Du ${initiative.playerRoll}, ${sideName(SIDES.ENEMY)} ${initiative.enemyRoll}.`, initiative.winner);
    render();
    await wait(DICE_DELAY);
    if (version !== gameVersion) {
      return;
    }
    if (initiative.winner === SIDES.PLAYER) {
      isResolving = false;
      setStatus(`Du hast ${initiative.playerRoll} : ${initiative.enemyRoll} gewürfelt und darfst ${initiative.remaining} Einheiten verschieben.`, 'player');
      render();
      return;
    }
    if (initiative.winner === SIDES.ENEMY) {
      setStatus(`Die ${sideName(SIDES.ENEMY)} haben ${initiative.enemyRoll} : ${initiative.playerRoll} gewürfelt und nutzen ihren Bonus …`, 'enemy');
      const before = snapshotState();
      const events = planAiAdjustment(state, SIDES.ENEMY);
      if (!await animateMovement(before, events, version)) {
        return;
      }
    }
    await runAutomaticBattle(version);
  } catch (error) {
    if (version === gameVersion) {
      isResolving = false;
      setStatus(error.message, 'error');
      render();
    }
  }
}

async function handleStartButton() {
  if (state.phase === 'deployment') {
    await handleRollInitiative();
    return;
  }
  if (state.phase === 'adjustment' && state.initiative.winner === SIDES.PLAYER && !isResolving) {
    selectedUnitId = null;
    await runAutomaticBattle(gameVersion);
  }
}

elements.canvas.addEventListener('click', handleCanvasClick);
elements.endTurn.addEventListener('click', handleStartButton);
elements.newGame.addEventListener('click', createGame);
elements.standardFormation.addEventListener('click', handleStandardFormation);
elements.outcomeRestart.addEventListener('click', startNextBattle);
document.addEventListener('keydown', (event) => {
  if (isResolving || (state.phase !== 'deployment' && state.phase !== 'adjustment')) {
    return;
  }
  if (event.key === 'Escape') {
    selectedUnitId = null;
    setStatus('Auswahl aufgehoben.');
    render();
  }
});

createGame();
