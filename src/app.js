import { planAiAdjustment, planAiDeploymentAsync, planAiOrdersAsync } from './ai.js';
import { ABILITIES } from './abilities.js';
import {
  BOARD_ROWS,
  CARD_PLAYS,
  DEFAULT_DIFFICULTY,
  DIFFICULTIES,
  MAX_BATTLES,
  MAX_COMBAT_ROUNDS,
  KADER_SIZE,
  MAX_LEVEL,
  MAX_UNITS_PER_SIDE,
  PHASE_ROUNDS,
  ROMAN_CLASS_MAX,
  SIDES,
  UNIT_TYPES,
  getNextLevelXp,
  getRomanClassChangeError,
  getRomanClassCounts,
  levelForXp
} from './data.js';
import { CARD_DEFINITIONS, canPlay, canTargetCard, confirmOrders, hasCardEffect, playCard, releaseHold, swingDirections, undoCard } from './cards.js';
import { FACTION_ORDER, getFaction } from './factions.js';
import {
  ORDER_KEYS,
  ORDERS_OF_BATTLE,
  createOrderCandidate,
  nearestTerrainOrderCandidate,
  withOrderLayout
} from './orders-of-battle.js';
import { battleLineBonus, createFormationSnapshot, directionOffset, formationDescription } from './formations.js';
import { canStartDrag, createDragState, getDragResult, moveDragState } from './drag.js';
import { UNITS, getEffectiveClass, getUnitDef, getUnitStats } from './units.js';
import {
  assignRosterDeployment,
  benchUnit,
  createCampaign,
  computeDamage,
  deployUnit,
  explainDamage,
  getReserveUnits,
  getRosterXp,
  getSideUnits,
  getUnitAt,
  moveAdjustedUnit,
  moveDeploymentUnit,
  prepareNextBattle,
  resolveCombatRound,
  rollInitiative,
  setCadreUnit,
  startBattle
} from './engine.js';
import { BoardRenderer, boardCellRect, drawCardPreview, drawSpritePreview, getBoardPointFromEvent, getCellFromEvent, loadCardSheet } from './renderer.js';
import { loadSpriteSheet } from './sprites.js';
import { capVeteranXp, createPendingVeteranChoice, getEnemyVeteranCount, takeVeterans } from './veterans.js';
import { TERRAIN_KINDS, terrainAt, terrainRuleAt } from './terrain.js';
import {
  clearSavedGame,
  createProgress,
  isGameCompleted,
  loadSavedGame,
  normalizeProgress,
  recordSeriesResult,
  saveSavedGame
} from './storage.js';

const byId = (id) => document.getElementById(id);
const elements = {
  startScreen: byId('startScreen'),
  gameScreen: byId('gameScreen'),
  overallProgress: byId('overallProgress'),
  startMessage: byId('startMessage'),
  veteranChoicePanel: byId('veteranChoicePanel'),
  veteranChoiceDescription: byId('veteranChoiceDescription'),
  veteranCandidates: byId('veteranCandidates'),
  veteranChoiceCount: byId('veteranChoiceCount'),
  veteranChoiceApply: byId('veteranChoiceApply'),
  veteranRosterPanel: byId('veteranRosterPanel'),
  veteranRoster: byId('veteranRoster'),
  continueButton: byId('continueButton'),
  clearProgress: byId('clearProgressButton'),
  factionCards: byId('factionCards'),
  canvas: byId('gameCanvas'),
  commandTable: byId('commandTable'),
  cardPanel: byId('cardPanel'),
  cardHand: byId('cardHand'),
  cardHint: byId('cardHint'),
  cardHintDismiss: byId('cardHintDismiss'),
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
  deploymentOrder: byId('deploymentOrder'),
  endTurn: byId('endTurnButton'),
  giveUp: byId('giveUpButton'),
  orderPanel: byId('orderPanel'),
  orderList: byId('orderList'),
  playerRoster: byId('playerRoster'),
  enemyRoster: byId('enemyRoster'),
  rosterKicker: byId('rosterKicker'),
  unitDetails: byId('unitDetails'),
  cadreControls: byId('cadreControls'),
  reservePanel: byId('reservePanel'),
  reserveHeading: byId('reserveHeading'),
  reserveList: byId('reserveList'),
  log: byId('battleLog'),
  battleTrack: byId('battleTrack'),
  roundTrack: byId('roundTrack'),
  factionHint: byId('factionHint'),
  status: byId('statusMessage'),
  initiativeBar: byId('initiativeBar'),
  playerDieValue: byId('playerDieValue'),
  enemyDieValue: byId('enemyDieValue'),
  initiativeText: byId('initiativeText'),
  outcomeOverlay: byId('outcomeOverlay'),
  outcomeTitle: byId('outcomeTitle'),
  outcomeText: byId('outcomeText'),
  outcomeRestart: byId('outcomeRestartButton'),
  outcomeSecondary: byId('outcomeSecondaryButton'),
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
const DEBRIS_DELAY = 250;
const ENEMY_ORDER_REVEAL_DELAY = 1000;
let state;
let progress = createProgress(FACTION_ORDER);
let savedCampaign = null;
let selectedUnitId = null;
let hoveredUnitId = null;
let hoveredTerrainCell = null;
let isResolving = false;
let gameVersion = 0;
let storageWarningShown = false;
let veteranSelection = null;
let lastOrderSelection = null;
let selectedCardId = null;
let pointingCardId = null;
let pendingCardPlay = null;
let aiOrdersPlanning = null;
let enemyCommandReveal = null;
let activeDrag = null;
let suppressNextClick = false;
let suppressedPointerId = null;
const VETERAN_CHOICE_LOCK = 'Schließe zuerst die Veteranenwahl ab.';

function factionForSide(side) {
  return getFaction(side === SIDES.PLAYER ? 'rome' : state.enemyFaction);
}

function sideName(side) {
  return factionForSide(side).name;
}

function shouldConcealEnemy(snapshot) {
  return snapshot.deploysFirst === SIDES.PLAYER && snapshot.enemyRevealed === false;
}

function cardRenderOptions() {
  const cardId = pointingCardId ?? selectedCardId;
  const card = cardId ? state.cards?.[SIDES.PLAYER]?.hand.find((candidate) => candidate.id === cardId) : null;
  const allowedUnitIds = card && state.phase === 'orders'
    ? state.units.filter((unit) => unit.side === SIDES.PLAYER && unit.hp > 0 && canTargetCard(state, SIDES.PLAYER, card.id, unit.id)).map((unit) => unit.id)
    : [];
  return {
    cardTargeting: card ? { cardId: card.id, key: card.key, allowedUnitIds } : null,
    pendingCardPlay,
    enemyCommandReveal
  };
}

function renderBoard(snapshot, options = {}) {
  const enemyVeil = shouldConcealEnemy(snapshot)
    ? `${getFaction(snapshot.enemyFaction).commander} wartet deine Aufstellung ab`
    : null;
  renderer.render(snapshot, { ...options, enemyVeil });
}

function prepareTerrainArt(version) {
  const terrain = state.terrain;
  renderer.prepareTerrain(terrain).then((painted) => {
    if (painted && version === gameVersion && state?.terrain === terrain) {
      render();
    }
  });
}

function deploymentOrderText() {
  if (state.phase === 'orders') {
    return `Befehlspause ${state.orders.number} vor Runde ${state.round}: Bis zu ${CARD_PLAYS} Karten, höchstens eine je Einheit.`;
  }
  const commander = factionForSide(SIDES.ENEMY).commander;
  if (state.battleNumber === 1) {
    return `${commander} stellt in Partie 1 zuerst auf.`;
  }
  if (state.deploysFirst === SIDES.PLAYER) {
    return 'Du hast die letzte entschiedene Partie gewonnen und stellst zuerst auf.';
  }
  return `${commander} hat die letzte entschiedene Partie gewonnen und stellt zuerst auf.`;
}

function renderFaction() {
  const enemy = factionForSide(SIDES.ENEMY);
  elements.factionKicker.textContent = `${enemy.commander} · ${enemy.theatre} · ${enemy.years} · Karte: ${TERRAIN_KINDS[state.terrain?.kind] ?? TERRAIN_KINDS.plain}`;
  elements.enemyLand.textContent = enemy.land;
  elements.enemyDieLabel.textContent = enemy.name;
  elements.scoreLabel.textContent = `Siege (Du : ${enemy.name})`;
  elements.xpLabel.textContent = `Serien-EP (Du : ${enemy.name})`;
  elements.enemyRosterHeading.textContent = `${enemy.name}: ${KADER_SIZE} Einheiten`;
  elements.factionHint.textContent = `Taktischer Hinweis: ${enemy.hint}`;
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

function reportStorageWarning(warning) {
  if (!warning || storageWarningShown) {
    return;
  }
  storageWarningShown = true;
  elements.startMessage.textContent = warning;
  setStatus(warning, 'error');
}

function persistState() {
  if (!state || !['deployment', 'orders', 'gameover'].includes(state.phase)) {
    return;
  }
  if (state.battleNumber === 1 && state.phase === 'deployment') {
    progress = { ...progress, romanCadre: state.roster[SIDES.PLAYER].map((unit) => unit.unitKey) };
  }
  const result = saveSavedGame({ progress, campaign: state });
  if (result.ok && !result.skipped) {
    savedCampaign = state;
  }
  reportStorageWarning(result.warning);
}

function formatScore(score) {
  return `${score?.player ?? 0} : ${score?.enemy ?? 0}`;
}

function factionStatus(entry) {
  if (!entry || entry.played === 0) {
    return 'Noch nicht gespielt';
  }
  if (entry.defeated) {
    const best = entry.bestDefeatedDifficulty ?? entry.defeatedScore?.difficulty;
    const grade = DIFFICULTIES[best]?.label;
    return `Besiegt ${formatScore(entry.defeatedScore ?? entry.lastScore)}${grade ? ` · Höchster Grad: ${grade}` : ''}`;
  }
  if (entry.lastResult === 'enemy') {
    return `Zuletzt verloren ${formatScore(entry.lastScore)}`;
  }
  if (entry.lastResult === 'draw') {
    return `Zuletzt unentschieden ${formatScore(entry.lastScore)}`;
  }
  return `Zuletzt gespielt ${formatScore(entry.lastScore)}`;
}

function ensureVeteranSelection() {
  const choice = progress.pendingVeteranChoice;
  if (!choice) {
    veteranSelection = null;
    return null;
  }
  if (!veteranSelection) {
    veteranSelection = new Set(choice.candidates.map((unused, index) => index).slice(0, choice.slots));
  }
  return choice;
}

function createVeteranCard(candidate, options = {}) {
  const definition = getUnitDef({ unitKey: candidate.unitKey });
  const selectable = options.selectable === true;
  const card = document.createElement(selectable ? 'button' : 'article');
  if (selectable) {
    card.type = 'button';
  }
  card.className = `veteran-card${options.selected ? ' selected' : ''}`;
  const icon = document.createElement('canvas');
  icon.width = 112;
  icon.height = 96;
  icon.setAttribute('role', 'img');
  icon.setAttribute('aria-label', definition.name);
  drawSpritePreview(icon, candidate.unitKey, 'rome');
  const name = document.createElement('strong');
  name.textContent = candidate.name ?? definition.name;
  const unit = document.createElement('span');
  unit.textContent = definition.name;
  const level = document.createElement('span');
  level.className = candidate.name ? 'veteran-level' : '';
  level.textContent = `${candidate.name ? '★ ' : ''}Stufe ${candidate.level ?? levelForXp(candidate.xp)}`;
  const xp = document.createElement('span');
  xp.textContent = `${candidate.xp} EP`;
  const kills = document.createElement('span');
  kills.textContent = `${candidate.kills} Kills`;
  card.append(icon, name, unit, level, xp, kills);
  if (selectable) {
    const carried = document.createElement('span');
    carried.className = 'veteran-xp';
    carried.textContent = `Geht mit ${capVeteranXp(candidate.xp)} EP in die nächste Serie`;
    card.append(carried);
    card.disabled = options.disabled === true;
    card.setAttribute('aria-pressed', String(options.selected === true));
    card.addEventListener('click', () => {
      const choice = ensureVeteranSelection();
      if (!choice) {
        return;
      }
      if (veteranSelection.has(options.index)) {
        veteranSelection.delete(options.index);
      } else if (veteranSelection.size < choice.slots) {
        veteranSelection.add(options.index);
      }
      renderStartScreen();
    });
  } else {
    const series = document.createElement('span');
    series.textContent = `${candidate.series} Serien`;
    card.append(series);
  }
  return card;
}

function renderVeteranPanels() {
  const choice = ensureVeteranSelection();
  elements.veteranChoicePanel.hidden = !choice;
  elements.veteranRosterPanel.hidden = Boolean(choice) || progress.veterans.length === 0;
  elements.veteranCandidates.replaceChildren();
  elements.veteranRoster.replaceChildren();
  if (choice) {
    elements.veteranChoiceDescription.textContent = 'Wähle, wer dich in die nächste Serie begleitet.';
    choice.candidates.forEach((candidate, index) => {
      const selected = veteranSelection.has(index);
      elements.veteranCandidates.append(createVeteranCard(candidate, {
        selectable: true,
        selected,
        disabled: !selected && veteranSelection.size >= choice.slots,
        index
      }));
    });
    elements.veteranChoiceCount.textContent = `${veteranSelection.size} von ${choice.slots} gewählt`;
  }
  for (const veteran of progress.veterans) {
    elements.veteranRoster.append(createVeteranCard(veteran));
  }
}

function applyVeteranChoice() {
  const choice = ensureVeteranSelection();
  if (!choice) {
    return;
  }
  try {
    progress = takeVeterans(progress, choice, [...veteranSelection].sort((left, right) => left - right));
  } catch (error) {
    elements.startMessage.textContent = error.message;
    return;
  }
  veteranSelection = null;
  savedCampaign = null;
  const result = saveSavedGame({ progress, campaign: null });
  reportStorageWarning(result.warning);
  showStartScreen();
  elements.startMessage.textContent = progress.veterans.length > 0
    ? 'Veteranen für die nächste Serie übernommen.'
    : 'Keine Veteranen mitgenommen.';
}

function renderStartScreen() {
  const defeated = FACTION_ORDER.filter((key) => progress.factions[key]?.defeated).length;
  const choiceLocked = Boolean(progress.pendingVeteranChoice);
  elements.overallProgress.textContent = `${defeated} von ${FACTION_ORDER.length} Fraktionen besiegt${isGameCompleted(progress, FACTION_ORDER) ? ' – Spiel geschafft!' : ''}`;
  elements.continueButton.hidden = !savedCampaign || savedCampaign.campaignOver || choiceLocked;
  elements.continueButton.title = choiceLocked ? VETERAN_CHOICE_LOCK : '';
  renderVeteranPanels();
  elements.factionCards.replaceChildren();
  for (const key of FACTION_ORDER) {
    const faction = getFaction(key);
    const entry = progress.factions[key];
    const card = document.createElement('article');
    card.className = 'panel faction-card';
    const title = document.createElement('h2');
    title.textContent = faction.name;
    const commander = document.createElement('p');
    commander.className = 'faction-commander';
    commander.textContent = `${faction.commander} · ${faction.theatre} · ${faction.years}`;
    const difficulty = document.createElement('p');
    difficulty.className = 'faction-difficulty';
    difficulty.textContent = `Schwierigkeit: ${'●'.repeat(faction.difficulty)} (${faction.difficulty}/5)`;
    const intro = document.createElement('p');
    intro.textContent = faction.intro;
    const hint = document.createElement('p');
    hint.className = 'faction-hint';
    hint.textContent = `Hinweis: ${faction.hint}`;
    const status = document.createElement('p');
    status.className = `faction-status${entry.defeated ? ' defeated' : ''}`;
    status.textContent = factionStatus(entry);
    const units = document.createElement('div');
    units.className = 'faction-units';
    const unitKeys = [...new Set(faction.cadre)];
    for (const unitKey of unitKeys) {
      const definition = getUnitDef({ unitKey });
      const unit = document.createElement('div');
      unit.className = 'faction-unit';
      const canvas = document.createElement('canvas');
      canvas.width = 112;
      canvas.height = 96;
      canvas.className = 'faction-unit-sprite';
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', definition.name);
      drawSpritePreview(canvas, unitKey, key);
      const name = document.createElement('span');
      name.textContent = definition.shortName;
      unit.append(canvas, name);
      units.append(unit);
    }
    const difficultyLabel = document.createElement('label');
    difficultyLabel.className = 'difficulty-select';
    difficultyLabel.textContent = 'Grad für diese Serie';
    const difficultySelect = document.createElement('select');
    difficultySelect.setAttribute('aria-label', `${faction.name}: Schwierigkeitsgrad`);
    for (const [key, settings] of Object.entries(DIFFICULTIES)) {
      const option = document.createElement('option');
      option.value = key;
      option.textContent = settings.label;
      difficultySelect.append(option);
    }
    difficultySelect.value = DEFAULT_DIFFICULTY;
    difficultyLabel.append(difficultySelect);
    const challenge = document.createElement('button');
    challenge.type = 'button';
    challenge.className = 'pixel-button primary challenge-button';
    challenge.textContent = 'Herausfordern';
    challenge.disabled = choiceLocked;
    challenge.title = choiceLocked ? VETERAN_CHOICE_LOCK : '';
    challenge.addEventListener('click', () => createGame(key, difficultySelect.value));
    const veteranInfo = document.createElement('p');
    veteranInfo.className = 'faction-veterans';
    const updateVeteranInfo = () => {
      const count = getEnemyVeteranCount(progress, key, FACTION_ORDER, difficultySelect.value, progress.veterans.length);
      veteranInfo.textContent = `Gegnerische Veteranen (${DIFFICULTIES[difficultySelect.value].label}): ${count}`;
    };
    difficultySelect.addEventListener('change', updateVeteranInfo);
    updateVeteranInfo();
    card.append(title, commander, difficulty, intro, hint, status, units, difficultyLabel, challenge, veteranInfo);
    elements.factionCards.append(card);
  }
}

function showStartScreen() {
  cancelActiveDrag(false);
  selectedUnitId = null;
  selectedCardId = null;
  pointingCardId = null;
  pendingCardPlay = null;
  lastOrderSelection = null;
  aiOrdersPlanning = null;
  enemyCommandReveal = null;
  isResolving = false;
  elements.startScreen.hidden = false;
  elements.gameScreen.hidden = true;
  elements.outcomeOverlay.hidden = true;
  elements.outcomeSecondary.hidden = true;
  renderStartScreen();
}

function confirmAction(message) {
  return typeof globalThis.confirm === 'function' && globalThis.confirm(message);
}

function handleClearProgress() {
  if (!confirmAction('Fortschritt, Veteranen und laufende Serie wirklich löschen?')) {
    return;
  }
  progress = createProgress(FACTION_ORDER);
  veteranSelection = null;
  savedCampaign = null;
  const result = clearSavedGame();
  reportStorageWarning(result.warning);
  showStartScreen();
  if (result.ok) {
    elements.startMessage.textContent = 'Fortschritt gelöscht.';
  }
}

function handleGiveUp() {
  if (!state || state.campaignOver || !confirmAction('Serie aufgeben und als verloren werten?')) {
    return;
  }
  gameVersion += 1;
  isResolving = false;
  progress = recordSeriesResult(progress, state.enemyFaction, SIDES.ENEMY, state.score, state.difficulty);
  state.seriesResultRecorded = true;
  savedCampaign = null;
  const result = saveSavedGame({ progress, campaign: null });
  reportStorageWarning(result.warning);
  showStartScreen();
}

function coordinate(unit) {
  return `${String.fromCharCode(65 + unit.col)}${BOARD_ROWS - unit.row}`;
}

function initiativeDescription() {
  const initiative = state.initiative;
  if (!initiative) {
    return 'Noch nicht gewürfelt.';
  }
  if (state.phase === 'resolving' || state.phase === 'orders' || state.phase === 'gameover') {
    return `Wurf ${initiative.playerRoll} : ${initiative.enemyRoll}`;
  }
  if (initiative.winner === 'draw') {
    return `Gleichstand ${initiative.playerRoll} : ${initiative.enemyRoll} – keine Bonusverschiebung.`;
  }
  const allowance = initiative.winner === SIDES.PLAYER ? 'du darfst' : `die ${sideName(SIDES.ENEMY)} dürfen`;
  return `Wurf ${initiative.playerRoll} : ${initiative.enemyRoll} – ${allowance} noch ${initiative.remaining} von ${initiative.difference} Einheiten verschieben.`;
}

function instructionText() {
  if (hoveredTerrainCell) {
    const rule = terrainRuleAt(state, hoveredTerrainCell.row, hoveredTerrainCell.col);
    if (rule && terrainAt(state, hoveredTerrainCell.row, hoveredTerrainCell.col) !== '.') {
      return `${rule.name}: ${rule.hint}`;
    }
  }
  if (state.phase === 'aiPlanning') {
    return `${factionForSide(SIDES.ENEMY).commander} berät sich mit seinen Offizieren ...`;
  }
  if (state.phase === 'orders') {
    if (pendingCardPlay) {
      return 'Schwenken: Klicke einen der beiden Pfeile an der Einheit, um links oder rechts zu wählen.';
    }
    const card = state.cards[SIDES.PLAYER].hand.find((candidate) => candidate.id === selectedCardId);
    if (card) {
      return `${CARD_DEFINITIONS[card.key].name}: Klicke eine leuchtende Einheit oder ziehe die Karte auf sie. Ein gespielter Befehl wird durch Klick auf die Karte zurückgenommen.`;
    }
    return `Befehlspause vor Runde ${state.round}: Spiele bis zu ${CARD_PLAYS} Karten oder bestätige ohne Karte mit „Weiter kämpfen“.`;
  }
  if (state.phase === 'resolving') {
    return 'Der Kampf läuft automatisch. Bis zur nächsten Befehlspause oder Entscheidung sind keine weiteren Befehle möglich.';
  }
  if (state.phase === 'gameover') {
    return state.campaignOver ? 'Die Serie ist beendet. Starte bei Bedarf eine neue Serie.' : 'Die Partie ist beendet. Bereite dich auf die nächste Partie vor.';
  }
  if (state.phase === 'adjustment') {
    const initiative = state.initiative;
    if (initiative.winner === 'draw') {
      return 'Würfelgleichstand: Es gibt keine Bonusverschiebung. Danach beginnt die erste Befehlspause.';
    }
    if (initiative.winner === SIDES.ENEMY) {
      return `Die ${sideName(SIDES.ENEMY)} haben den Würfelvorteil und verschieben bis zu ${initiative.difference} Einheiten.`;
    }
    if (initiative.remaining > 0) {
      return `Du hast den Würfelvorteil: Klicke eine Einheit und ein Nachbarfeld oder ziehe sie dorthin. Noch ${initiative.remaining} Verschiebungen.`;
    }
    return 'Deine Bonusverschiebungen sind verbraucht. Du kannst jetzt zur ersten Befehlspause gehen.';
  }
  const selected = state.units.find((unit) => unit.id === selectedUnitId && unit.side === SIDES.PLAYER);
  const reserve = !selected ? state.roster[SIDES.PLAYER].find((unit) => unit.id === selectedUnitId) : null;
  if (reserve) {
    return `${getUnitDef(reserve).name} aus der Reserve ausgewählt: Klicke oder ziehe sie auf ein eigenes Feld in deinen drei linken Reihen.`;
  }
  if (selected) {
    return `${getUnitDef(selected).name} ausgewählt: Klicke ein Feld oder eine Reservekarte; du kannst die Einheit auch direkt dorthin ziehen.`;
  }
  if (shouldConcealEnemy(state)) {
    return `${factionForSide(SIDES.ENEMY).commander} wartet deine Aufstellung ab. Wähle eine Feldeinheit oder eine Reservekarte.`;
  }
  return `Die ${sideName(SIDES.ENEMY)} sind sichtbar. Wähle eine Feldeinheit oder eine Reservekarte.`;
}

function renderHeader() {
  const phaseNames = {
    deployment: 'Aufstellung',
    aiPlanning: 'Gegner plant',
    adjustment: 'Initiative',
    orders: 'Befehlspause',
    resolving: 'Automatischer Kampf',
    gameover: state.campaignOver ? 'Serie beendet' : 'Partie beendet'
  };
  elements.round.textContent = String(state.round);
  elements.phase.textContent = phaseNames[state.phase];
  elements.battleNumber.textContent = `${state.battleNumber} / ${MAX_BATTLES}`;
  if (state.phase === 'deployment') {
    elements.actionsLabel.textContent = 'Einheiten';
    elements.actions.textContent = `${getSideUnits(state, SIDES.PLAYER).length} / ${MAX_UNITS_PER_SIDE}`;
  } else if (state.phase === 'aiPlanning') {
    elements.actionsLabel.textContent = 'Status';
    elements.actions.textContent = 'Beratung';
  } else if (state.phase === 'adjustment') {
    elements.actionsLabel.textContent = 'Bonuszüge';
    elements.actions.textContent = String(state.initiative.remaining);
  } else if (state.phase === 'orders') {
    elements.actionsLabel.textContent = 'Gespielt';
    elements.actions.textContent = `${state.orders.plays[SIDES.PLAYER].length} von ${CARD_PLAYS}`;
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

function renderBattleTrack() {
  elements.battleTrack.replaceChildren();
  for (let battle = 1; battle <= MAX_BATTLES; battle += 1) {
    const result = state.battleHistory.find((entry) => entry.battle === battle);
    const winner = result?.winner ?? null;
    const current = !result && battle === state.battleNumber;
    const symbol = winner === SIDES.PLAYER ? '✓' : winner === SIDES.ENEMY ? '✕' : winner === 'draw' ? '═' : current ? '▶' : '·';
    const label = winner === SIDES.PLAYER ? 'Sieg' : winner === SIDES.ENEMY ? 'Niederlage' : winner === 'draw' ? 'Unentschieden' : current ? 'Aktuell' : 'Offen';
    const item = document.createElement('li');
    item.className = `battle-${winner ?? (current ? 'current' : 'open')}`;
    item.textContent = `${battle}: ${symbol} ${label}`;
    item.setAttribute('aria-label', `Partie ${battle}: ${label}`);
    elements.battleTrack.append(item);
  }
}

function renderRoundTrack() {
  elements.roundTrack.replaceChildren();
  for (let round = 1; round <= MAX_COMBAT_ROUNDS; round += 1) {
    const past = round < state.round || (state.phase === 'gameover' && round === state.round);
    const current = !past && round === state.round;
    const pause = (round - 1) % PHASE_ROUNDS === 0;
    const label = past ? 'Abgeschlossen' : current ? 'Aktuell' : 'Offen';
    const item = document.createElement('li');
    item.className = `round-${past ? 'past' : current ? 'current' : 'open'}${pause ? ' round-pause' : ''}`;
    item.textContent = pause ? `${round} ◆` : String(round);
    item.setAttribute('aria-label', `Kampfrunde ${round}${pause ? ': Befehlspause' : ''}, ${label}`);
    if (current) {
      item.setAttribute('aria-current', 'step');
    }
    elements.roundTrack.append(item);
  }
}

function renderInitiative() {
  const initiative = state.initiative;
  elements.initiativeBar.classList.toggle('rolled', Boolean(initiative));
  elements.playerDieValue.textContent = initiative ? String(initiative.playerRoll) : '–';
  elements.enemyDieValue.textContent = initiative ? String(initiative.enemyRoll) : '–';
  elements.initiativeText.textContent = initiativeDescription();
}

function handleReserveSelection(unitId, event) {
  if (consumeClickSuppression(event)) {
    return;
  }
  if (isResolving || state.phase !== 'deployment') {
    return;
  }
  lastOrderSelection = null;
  const selectedActive = state.units.find((unit) => unit.id === selectedUnitId && unit.side === SIDES.PLAYER && unit.hp > 0);
  if (selectedActive) {
    try {
      const result = benchUnit(state, SIDES.PLAYER, selectedActive.id);
      selectedUnitId = selectedActive.id;
      setStatus(result.message, 'success');
      persistState();
      render();
    } catch (error) {
      setStatus(error.message, 'error');
    }
    return;
  }
  const rosterUnit = state.roster[SIDES.PLAYER].find((unit) => unit.id === unitId);
  if (!rosterUnit) {
    return;
  }
  selectedUnitId = unitId;
  hoveredUnitId = null;
  setStatus(`${getUnitDef(rosterUnit).name} aus der Reserve ausgewählt. Klicke ein eigenes Feld in deinen drei linken Reihen.`, 'player');
  render();
}

function renderRoster(side) {
  const container = side === SIDES.PLAYER ? elements.playerRoster : elements.enemyRoster;
  container.replaceChildren();
  const concealed = side === SIDES.ENEMY && shouldConcealEnemy(state);
  for (const rosterUnit of state.roster[side]) {
    const active = state.units.find((unit) => unit.id === rosterUnit.id && unit.side === side) ?? null;
    const showActive = Boolean(active) && !concealed;
    const unit = showActive ? { ...rosterUnit, ...active } : { ...rosterUnit };
    const stats = getUnitStats(unit);
    const hp = showActive ? unit.hp : stats.maxHp;
    const maxHp = showActive ? unit.maxHp : stats.maxHp;
    const nextLevelXp = getNextLevelXp(unit.xp);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `roster-card${selectedUnitId === unit.id ? ' selected' : ''}${showActive ? ' on-field' : ''}${showActive && hp <= 0 ? ' fallen' : ''}`;
    button.disabled = isResolving && side === SIDES.PLAYER;
    const icon = document.createElement('canvas');
    icon.width = 112;
    icon.height = 96;
    icon.className = `roster-sprite roster-${unit.type}`;
    icon.setAttribute('role', 'img');
    icon.setAttribute('aria-label', getUnitDef(unit).name);
    drawSpritePreview(icon, unit.unitKey, side === SIDES.PLAYER ? 'rome' : state.enemyFaction);
    const name = document.createElement('strong');
    name.className = 'roster-name';
    name.textContent = unit.veteran?.name ? `${unit.veteran.name} · ${getUnitDef(unit).shortName}` : getUnitDef(unit).shortName;
    const level = document.createElement('span');
    level.className = `roster-level${unit.veteran ? ' veteran-level' : ''}`;
    level.textContent = `${unit.veteran ? '★ ' : ''}Stufe ${unit.level}`;
    const xp = document.createElement('span');
    xp.className = 'roster-xp';
    xp.textContent = nextLevelXp === null ? `${unit.xp} EP · Max` : `${unit.xp} / ${nextLevelXp} EP`;
    const kills = document.createElement('span');
    kills.className = 'roster-kills';
    kills.textContent = `${unit.kills + (unit.battleKills ?? 0)} Kills`;
    const hpLabel = document.createElement('span');
    hpLabel.className = 'roster-hp';
    hpLabel.textContent = `${Math.max(0, hp)} / ${maxHp} LP`;
    button.append(icon, name, level, xp, kills, hpLabel);
    button.addEventListener('click', (event) => {
      if (side === SIDES.PLAYER && state.phase === 'deployment' && !active) {
        handleReserveSelection(unit.id, event);
        return;
      }
      selectedUnitId = unit.id;
      hoveredUnitId = null;
      const field = showActive ? ` auf ${coordinate(active)}` : '';
      setStatus(`${sideName(side)}: ${getUnitDef(unit).name}, Stufe ${unit.level}, ${unit.xp} EP${field}.`);
      render();
    });
    if (side === SIDES.PLAYER && !active) {
      button.classList.add('draggable-reserve');
      attachDragListeners(button, { kind: 'reserve', unitId: unit.id });
    }
    container.append(button);
  }
}

function renderRosters() {
  elements.rosterKicker.textContent = `Partie ${state.battleNumber} · ${KADER_SIZE} Kaderplätze, ${MAX_UNITS_PER_SIDE} auf dem Feld · EP und Stufen bleiben erhalten`;
  renderRoster(SIDES.PLAYER);
  renderRoster(SIDES.ENEMY);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function formationSummaryHtml() {
  const formations = createFormationSnapshot(state.units, state.terrain);
  const rows = [];
  const shownLines = new Set();
  for (const unit of getSideUnits(state, SIDES.PLAYER)) {
    const formation = formations.get(unit.id);
    const line = formation?.battleLine ?? [];
    const lineKey = line.map((candidate) => candidate.id).sort().join('|');
    if (line.length >= 2 && !shownLines.has(lineKey)) {
      shownLines.add(lineKey);
      const bonus = battleLineBonus(line.length);
      const denseTarget = line.some((candidate) => !formations.get(candidate.id)?.largeShield)
        ? ' · Fernangriffe +1 gegen Einheiten ohne Großschild'
        : '';
      rows.push(`<li><strong>Schlachtreihe aus ${line.length}</strong>: +${bonus} Schaden nach vorn, ${bonus} weniger von vorn${denseTarget}</li>`);
    }
    if (formation?.cavalryWedge) {
      rows.push(`<li><strong>${escapeHtml(getUnitDef(unit).shortName)}</strong>: Reiterkeil +1 Schaden nach Bewegung</li>`);
    }
    if (formation?.coveredArchers) {
      rows.push(`<li><strong>${escapeHtml(getUnitDef(unit).shortName)}</strong>: Gedeckte Schützen 1 weniger Schaden aus Abstand 2 oder mehr</li>`);
    }
  }
  const content = rows.length > 0 ? `<ul>${rows.join('')}</ul>` : '<p class="muted">Keine Formationen aktiv.</p>';
  return `<section class="damage-panel formation-summary"><h3>Formationen deiner Armee</h3>${content}</section>`;
}

function attackRange(unit) {
  const stats = getUnitStats(unit);
  const base = unit.ability?.id === 'salvo' && !unit.hasAttacked ? Math.max(2, stats.range) : stats.range;
  return base + (unit.type === 'archer' && terrainAt(state, unit.row, unit.col) === 'H' ? 1 : 0);
}

function attackExplanationHtml(unit) {
  const target = state.units.find((candidate) => (
    candidate.id === hoveredUnitId && candidate.hp > 0 && candidate.side !== unit.side
  ));
  if (!target) {
    return '<section class="damage-panel"><h3>So rechnet sich der Angriff</h3><p class="muted">Bewege den Mauszeiger über einen Gegner oder tippe ihn an.</p></section>';
  }
  const snapshot = state.units.filter((candidate) => candidate.hp > 0);
  const explanation = explainDamage(unit, target, { snapshot, terrain: state.terrain });
  const total = computeDamage(unit, target, snapshot, null, { terrain: state.terrain });
  const distance = Math.abs(unit.row - target.row) + Math.abs(unit.col - target.col);
  const rangeNote = distance > attackRange(unit) ? ' <strong>außer Reichweite</strong>' : '';
  const rows = explanation.map((entry) => (
    `<li><span>${escapeHtml(entry.label)}</span><strong>${entry.value > 0 ? '+' : ''}${entry.value}</strong></li>`
  )).join('');
  return `<section class="damage-panel"><h3>So rechnet sich der Angriff</h3><p class="damage-target">${escapeHtml(getUnitDef(target).name)}${rangeNote}</p><ul>${rows}<li class="damage-total"><span>Summe</span><strong>${total}</strong></li></ul></section>`;
}

function renderUnitDetails() {
  const selectedActive = state.units.find((candidate) => candidate.id === selectedUnitId) ?? null;
  const selectedRoster = selectedActive
    ? state.roster[selectedActive.side].find((candidate) => candidate.id === selectedActive.id)
    : [...state.roster[SIDES.PLAYER], ...state.roster[SIDES.ENEMY]].find((candidate) => candidate.id === selectedUnitId);
  let unit = selectedActive ?? selectedRoster;
  if (!unit) {
    elements.unitDetails.innerHTML = `<p class="muted">Wähle eine Einheit auf dem Feld oder im Kader aus.</p>${state.phase === 'deployment' ? formationSummaryHtml() : ''}`;
    return;
  }
  const concealed = shouldConcealEnemy(state) && unit.side === SIDES.ENEMY;
  if (concealed) {
    unit = selectedRoster;
  }
  const active = concealed ? null : selectedActive;
  const fieldDetails = active ? `<div><dt>Feld</dt><dd>${coordinate(active)}</dd></div>` : '';
  const terrainRule = active ? terrainRuleAt(state, active.row, active.col) : null;
  const terrainDetails = terrainRule
    ? `<div><dt>Gelände</dt><dd><strong>${escapeHtml(terrainRule.name)}</strong> – ${escapeHtml(terrainRule.description)}</dd></div>`
    : '';
  const stats = getUnitStats(unit);
  const nextLevelXp = getNextLevelXp(unit.xp);
  const definition = getUnitDef(unit);
  const abilityReference = unit.ability === undefined ? definition.ability : unit.ability;
  const ability = abilityReference ? ABILITIES[abilityReference.id] : null;
  const abilityName = ability ? (definition.abilityName ?? ability.name) : null;
  const abilityDetails = ability
    ? `<div><dt>Fähigkeit</dt><dd><strong>${abilityName}</strong> – ${ability.text}</dd></div>`
    : '<div><dt>Fähigkeit</dt><dd>Keine Fähigkeit</dd></div>';
  const classRules = {
    cavalry: 'Reiter: +2 gegen Fußtruppen ohne Speerwall.',
    light: 'Leichte: +1 gegen Schwere und Lockere Ordnung aus Abstand 2.',
    heavy: 'Schwere: kein allgemeiner Klassenbonus.',
    archer: 'Fernkämpfer: kein Klassenbonus; Reichweite und dichte Ziele.'
  };
  const brace = abilityReference?.id === 'brace' ? ' Speerwall: +2 gegen Reiter und hebt Reiterbonus, Ansturm und Reiterkeil auf.' : '';
  const matchup = `<p class="unit-matchup">${classRules[getEffectiveClass(unit)]}${brace}</p>`;
  const formation = concealed ? 'Noch nicht aufgedeckt' : active ? formationDescription(unit, state.units, state.terrain) : 'Reserve';
  const largeShield = getUnitDef(unit).largeShield
    ? '<div><dt>Großschild</dt><dd>Schützt vor dem Fernkampf-Nachteil der Schlachtreihe</dd></div>'
    : '';
  const veteranDetails = unit.veteran
    ? `<div><dt>Name</dt><dd>${escapeHtml(unit.veteran.name ?? 'Veteran')}</dd></div>`
    : '';
  const hp = active ? unit.hp : stats.maxHp;
  elements.unitDetails.innerHTML = `
    <div class="unit-title"><canvas id="unitDetailSprite" class="unit-detail-sprite" width="112" height="96" role="img" aria-label="${getUnitDef(unit).name}"></canvas><strong>${getUnitDef(unit).name}</strong><span>${sideName(unit.side)}</span></div>
    <dl class="unit-stats">
      ${fieldDetails}
      ${terrainDetails}
      <div><dt>Klasse</dt><dd>${UNIT_TYPES[unit.type].name}</dd></div>
      ${veteranDetails}
      <div><dt>Formation</dt><dd>${formation}</dd></div>
      ${largeShield}
      <div><dt>Stufe</dt><dd>${unit.level} / ${MAX_LEVEL}</dd></div>
      <div><dt>Erfahrung</dt><dd>${unit.xp}${nextLevelXp === null ? ' EP · Max' : ` / ${nextLevelXp} EP`}</dd></div>
      <div><dt>Leben</dt><dd>${Math.max(0, hp)} / ${stats.maxHp}</dd></div>
      <div><dt>Schaden</dt><dd>${stats.damage}</dd></div>
      <div><dt>Reichweite</dt><dd>${stats.range}</dd></div>
      <div><dt>Bewegung</dt><dd>${stats.movement}</dd></div>
      ${abilityDetails}
      <div><dt>Kills</dt><dd>${unit.kills + (unit.battleKills ?? 0)}</dd></div>
    </dl>
    <p class="unit-description">${getUnitDef(unit).description}</p>
    ${matchup}
    ${state.phase === 'deployment' ? formationSummaryHtml() : active ? attackExplanationHtml(unit) : ''}
  `;
  const detailSprite = elements.unitDetails.querySelector('#unitDetailSprite');
  drawSpritePreview(detailSprite, unit.unitKey, unit.side === SIDES.PLAYER ? 'rome' : state.enemyFaction);
  if (state.phase === 'orders' && active?.side === SIDES.PLAYER && hasCardEffect(active, 'halten')) {
    const release = document.createElement('button');
    release.id = 'releaseHoldButton';
    release.type = 'button';
    release.className = 'pixel-button small release-hold';
    release.textContent = 'Weitermarschieren';
    release.addEventListener('click', () => {
      if (releaseHold(state, active.id)) {
        setStatus(`${getUnitDef(active).name} marschiert wieder geradeaus.`, 'success');
        persistState();
        render();
      }
    });
    elements.unitDetails.append(release);
  }
}

function abilityShortText(definition) {
  if (!definition.ability) {
    return 'Keine Fähigkeit';
  }
  const ability = ABILITIES[definition.ability.id];
  return `${ability.name}${definition.ability.bonus ? ` +${definition.ability.bonus}` : ''}`;
}

function handleCadreSelection(unitId, unitKey) {
  if (isResolving) {
    return;
  }
  lastOrderSelection = null;
  try {
    const result = setCadreUnit(state, unitId, unitKey);
    setStatus(result.message, result.changed ? 'success' : 'info');
    persistState();
    render();
  } catch (error) {
    setStatus(error.message, 'error');
  }
}

function cadreDisabledReason(rosterUnit, definition) {
  if (isResolving) {
    return 'Der Kader ist gerade gesperrt.';
  }
  if (rosterUnit.veteran) {
    return 'Veteranen behalten ihre Einheit die ganze Serie; ihr Kaderplatz bleibt unverändert.';
  }
  return getRomanClassChangeError(state.roster[SIDES.PLAYER], rosterUnit, definition);
}

function renderCadre() {
  const container = elements.cadreControls;
  container.replaceChildren();
  const rosterUnit = state.roster[SIDES.PLAYER].find((candidate) => candidate.id === selectedUnitId);
  if (!rosterUnit || state.phase !== 'deployment' || state.battleNumber !== 1) {
    return;
  }
  const heading = document.createElement('h3');
  heading.className = 'cadre-heading';
  heading.textContent = 'Kader umbauen';
  const groups = document.createElement('div');
  groups.className = 'cadre-groups';
  const counts = getRomanClassCounts(state.roster[SIDES.PLAYER]);
  for (const [type, typeDefinition] of Object.entries(UNIT_TYPES)) {
    const group = document.createElement('section');
    group.className = 'cadre-group';
    const groupHeading = document.createElement('h3');
    groupHeading.textContent = `${typeDefinition.shortName} ${counts[type]} von ${ROMAN_CLASS_MAX}`;
    const options = document.createElement('div');
    options.className = 'cadre-options';
    const definitions = Object.values(UNITS).filter((definition) => definition.faction === 'rome' && definition.type === type);
    for (const definition of definitions) {
      const button = document.createElement('button');
      const active = definition.key === rosterUnit.unitKey;
      const reason = cadreDisabledReason(rosterUnit, definition);
      button.type = 'button';
      button.className = `pixel-button small cadre-option${active ? ' active' : ''}`;
      button.disabled = Boolean(reason);
      if (reason) {
        button.title = reason;
      }
      button.setAttribute('aria-pressed', String(active));
      const icon = document.createElement('canvas');
      icon.width = 112;
      icon.height = 96;
      icon.className = 'cadre-sprite';
      icon.setAttribute('role', 'img');
      icon.setAttribute('aria-label', definition.name);
      drawSpritePreview(icon, definition.key, 'rome');
      const name = document.createElement('strong');
      name.textContent = definition.shortName;
      const stats = document.createElement('span');
      stats.textContent = `${definition.hp} LP · ${definition.damage} SCH · RW ${definition.range} · BW ${definition.movement}`;
      const ability = document.createElement('span');
      ability.textContent = abilityShortText(definition);
      button.append(icon, name, stats, ability);
      button.addEventListener('click', () => handleCadreSelection(rosterUnit.id, definition.key));
      options.append(button);
    }
    group.append(groupHeading, options);
    groups.append(group);
  }
  container.append(heading, groups);
}

function renderCards() {
  const active = state.phase === 'orders';
  elements.cardPanel.hidden = !active;
  elements.commandTable.classList.toggle('orders-active', active);
  elements.cardHand.replaceChildren();
  elements.cardHint.hidden = !active || state.battleNumber !== 1 || state.orders.number !== 1 || progress.cardHintDismissed;
  if (!active) {
    return;
  }
  for (const card of state.cards[SIDES.PLAYER].hand) {
    const definition = CARD_DEFINITIONS[card.key];
    const played = state.orders.plays[SIDES.PLAYER].some((play) => play.cardId === card.id);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `command-card${selectedCardId === card.id ? ' selected' : ''}${played ? ' played' : ''}`;
    button.dataset.cardId = card.id;
    button.dataset.cardKey = card.key;
    button.disabled = isResolving;
    button.setAttribute('aria-pressed', String(selectedCardId === card.id || played));
    button.setAttribute('aria-label', `${definition.name}: ${definition.text}${played ? ' Gespielt; Klick nimmt den Befehl zurück.' : ''}`);
    const icon = document.createElement('canvas');
    icon.width = 78;
    icon.height = 78;
    icon.className = 'command-card-image';
    icon.setAttribute('role', 'img');
    icon.setAttribute('aria-label', definition.name);
    drawCardPreview(icon, card.key);
    const name = document.createElement('strong');
    name.textContent = definition.name;
    const text = document.createElement('span');
    text.textContent = definition.text;
    button.append(icon, name, text);
    button.addEventListener('click', (event) => {
      if (consumeClickSuppression(event)) {
        return;
      }
      if (played) {
        const result = undoCard(state, SIDES.PLAYER, card.id);
        selectedCardId = null;
        pendingCardPlay = null;
        setStatus(result.message, 'success');
        persistState();
        render();
        return;
      }
      selectedCardId = selectedCardId === card.id ? null : card.id;
      pendingCardPlay = null;
      selectedUnitId = null;
      render();
    });
    attachDragListeners(button, { kind: 'card', cardId: card.id });
    elements.cardHand.append(button);
  }
}

function renderReserve() {
  const reserve = getReserveUnits(state, SIDES.PLAYER);
  elements.reservePanel.hidden = state.phase !== 'deployment';
  elements.reserveHeading.textContent = `Reserve: ${reserve.length} Einheiten bleiben draußen`;
  elements.reserveList.replaceChildren();
  if (state.phase !== 'deployment') {
    return;
  }
  for (const rosterUnit of reserve) {
    const stats = getUnitStats(rosterUnit);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `reserve-card reserve-${rosterUnit.type}${selectedUnitId === rosterUnit.id ? ' selected' : ''}`;
    button.disabled = isResolving;
    const icon = document.createElement('canvas');
    icon.width = 112;
    icon.height = 96;
    icon.className = 'reserve-sprite';
    icon.setAttribute('role', 'img');
    icon.setAttribute('aria-label', getUnitDef(rosterUnit).name);
    drawSpritePreview(icon, rosterUnit.unitKey, 'rome');
    const name = document.createElement('strong');
    name.textContent = getUnitDef(rosterUnit).shortName;
    const level = document.createElement('span');
    level.textContent = `${rosterUnit.veteran ? '★ ' : ''}Stufe ${rosterUnit.level}`;
    const hp = document.createElement('span');
    hp.textContent = `${stats.maxHp} LP`;
    const damage = document.createElement('span');
    damage.textContent = `${stats.damage} SCH`;
    button.append(icon, name, level, hp, damage);
    button.addEventListener('click', (event) => handleReserveSelection(rosterUnit.id, event));
    attachDragListeners(button, { kind: 'reserve', unitId: rosterUnit.id });
    elements.reserveList.append(button);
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

function createOrderSketch(definition) {
  const sketch = document.createElement('span');
  sketch.className = 'order-sketch';
  sketch.setAttribute('aria-hidden', 'true');
  for (const row of definition.rows) {
    const rowElement = document.createElement('span');
    rowElement.className = 'order-sketch-row';
    for (const symbol of row) {
      const dot = document.createElement('span');
      dot.className = symbol === '.' ? 'order-dot order-dot-empty' : `order-dot order-dot-${symbol}`;
      rowElement.append(dot);
    }
    sketch.append(rowElement);
  }
  return sketch;
}

function renderOrders() {
  elements.orderPanel.hidden = state.phase !== 'deployment';
  elements.orderList.replaceChildren();
  for (const key of ORDER_KEYS) {
    const definition = ORDERS_OF_BATTLE[key];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `order-button order-button-${key}${lastOrderSelection?.order === key ? ' active' : ''}`;
    button.dataset.order = key;
    button.disabled = isResolving || state.phase !== 'deployment';
    button.setAttribute('aria-pressed', String(lastOrderSelection?.order === key));
    button.setAttribute('aria-label', `${definition.name} aufstellen`);
    const name = document.createElement('span');
    name.className = 'order-name';
    name.textContent = definition.name;
    button.append(createOrderSketch(definition), name);
    button.addEventListener('click', () => handleOrderSelection(key));
    elements.orderList.append(button);
  }
}

function handleOrderSelection(key) {
  if (state.phase !== 'deployment' || isResolving) {
    return;
  }
  try {
    const repeated = lastOrderSelection?.order === key;
    let candidate;
    if (repeated) {
      candidate = withOrderLayout(lastOrderSelection, { mirrored: !lastOrderSelection.mirrored });
    } else {
      const pool = getSideUnits(state, SIDES.PLAYER);
      for (const rosterUnit of state.roster[SIDES.PLAYER]) {
        if (pool.length >= MAX_UNITS_PER_SIDE) {
          break;
        }
        if (!pool.some((unit) => unit.id === rosterUnit.id)) {
          pool.push(rosterUnit);
        }
      }
      candidate = createOrderCandidate(key, pool, { side: SIDES.PLAYER });
    }
    candidate = nearestTerrainOrderCandidate(candidate, state.terrain);
    if (!candidate) {
      throw new Error('Diese Schlachtordnung passt auf keiner Verschiebung ohne Flussfeld.');
    }
    assignRosterDeployment(state, SIDES.PLAYER, candidate.assignments);
    lastOrderSelection = candidate;
    selectedUnitId = null;
    hoveredUnitId = null;
    setStatus(`${ORDERS_OF_BATTLE[key].name} ${candidate.mirrored ? 'gespiegelt ' : ''}aufgestellt.`, 'success');
    persistState();
    render();
  } catch (error) {
    setStatus(error.message, 'error');
  }
}

function renderControls() {
  elements.instruction.textContent = instructionText();
  if (state.phase === 'deployment') {
    elements.endTurn.disabled = isResolving || getSideUnits(state, SIDES.PLAYER).length !== MAX_UNITS_PER_SIDE;
    elements.endTurn.textContent = shouldConcealEnemy(state) ? 'Aufstellung beenden' : 'Aufstellung beenden & würfeln';
  } else if (state.phase === 'aiPlanning') {
    elements.endTurn.disabled = true;
    elements.endTurn.textContent = 'Gegner plant …';
  } else if (state.phase === 'adjustment') {
    const playerBonus = state.initiative.winner === SIDES.PLAYER;
    let buttonText = 'Zur Befehlspause …';
    if (playerBonus) {
      buttonText = state.initiative.remaining > 0 ? 'Bonus beenden & Karten wählen' : 'Zur Befehlspause';
    } else if (state.initiative.winner === SIDES.ENEMY) {
      buttonText = `${sideName(SIDES.ENEMY)} verschieben …`;
    }
    elements.endTurn.disabled = isResolving || !playerBonus;
    elements.endTurn.textContent = buttonText;
  } else if (state.phase === 'orders') {
    elements.endTurn.disabled = isResolving;
    elements.endTurn.textContent = 'Weiter kämpfen';
  } else {
    elements.endTurn.disabled = true;
    elements.endTurn.textContent = isResolving ? 'Kampf läuft …' : 'Partie beendet';
  }
  elements.giveUp.disabled = state.campaignOver;
  elements.canvas.classList.toggle('is-fighting', isResolving);
}

function render() {
  renderFaction();
  elements.deploymentOrder.textContent = deploymentOrderText();
  renderBoard(state, { selectedUnitId, drag: activeDrag?.result ?? null, ...cardRenderOptions() });
  renderHeader();
  renderBattleTrack();
  renderRoundTrack();
  renderInitiative();
  renderRosters();
  renderUnitDetails();
  renderCadre();
  renderCards();
  renderReserve();
  renderOrders();
  renderLog();
  renderControls();
}

function showGameScreen() {
  elements.startScreen.hidden = true;
  elements.gameScreen.hidden = false;
}

async function runAiDeploymentPlanning(version, successMessage) {
  isResolving = true;
  setStatus(`${factionForSide(SIDES.ENEMY).commander} berät sich mit seinen Offizieren ...`, 'enemy');
  render();
  const started = globalThis.performance?.now?.() ?? 0;
  try {
    await planAiDeploymentAsync(state);
    if (version !== gameVersion) {
      return false;
    }
    if (state.phase === 'aiPlanning') {
      state.phase = 'deployment';
    }
    const elapsed = Math.round((globalThis.performance?.now?.() ?? started) - started);
    setStatus(`${successMessage} KI-Aufstellung in ${elapsed} ms berechnet.`, 'player');
    persistState();
    return true;
  } catch (error) {
    if (version === gameVersion) {
      if (state.phase === 'aiPlanning') {
        state.phase = 'deployment';
      }
      setStatus(error.message, 'error');
    }
    return false;
  } finally {
    if (version === gameVersion) {
      isResolving = false;
      render();
    }
  }
}

async function createGame(factionKey, difficulty = DEFAULT_DIFFICULTY) {
  if (progress.pendingVeteranChoice) {
    elements.startMessage.textContent = VETERAN_CHOICE_LOCK;
    return;
  }
  if (savedCampaign && !savedCampaign.campaignOver) {
    if (!confirmAction('Die gespeicherte Serie aufgeben und als verloren werten?')) {
      return;
    }
    progress = recordSeriesResult(progress, savedCampaign.enemyFaction, SIDES.ENEMY, savedCampaign.score, savedCampaign.difficulty);
    savedCampaign.seriesResultRecorded = true;
  }
  gameVersion += 1;
  const enemyVeterans = getEnemyVeteranCount(progress, factionKey, FACTION_ORDER, difficulty, progress.veterans.length);
  state = createCampaign({
    seed: createSeed(),
    enemyFaction: factionKey,
    difficulty,
    veterans: progress.veterans,
    enemyVeterans,
    romanCadre: progress.romanCadre
  });
  state.seriesResultRecorded = false;
  selectedUnitId = null;
  selectedCardId = null;
  pointingCardId = null;
  pendingCardPlay = null;
  lastOrderSelection = null;
  aiOrdersPlanning = null;
  enemyCommandReveal = null;
  isResolving = false;
  elements.outcomeOverlay.hidden = true;
  elements.outcomeSecondary.hidden = true;
  showGameScreen();
  prepareTerrainArt(gameVersion);
  await runAiDeploymentPlanning(gameVersion, `Partie 1 von ${MAX_BATTLES}: Die ${factionForSide(SIDES.ENEMY).adjective} Formation ist sichtbar. Stelle deine acht ${sideName(SIDES.PLAYER)} auf.`);
}

async function startNextBattle() {
  if (state.campaignOver && state.campaignWinner === SIDES.PLAYER) {
    showStartScreen();
    return;
  }
  if (state.campaignOver) {
    await createGame(state.enemyFaction, state.difficulty);
    return;
  }
  gameVersion += 1;
  prepareNextBattle(state);
  selectedUnitId = null;
  selectedCardId = null;
  pointingCardId = null;
  pendingCardPlay = null;
  lastOrderSelection = null;
  aiOrdersPlanning = null;
  enemyCommandReveal = null;
  isResolving = false;
  elements.outcomeOverlay.hidden = true;
  elements.outcomeSecondary.hidden = true;
  prepareTerrainArt(gameVersion);
  if (state.deploysFirst === SIDES.ENEMY) {
    await runAiDeploymentPlanning(gameVersion, `Partie ${state.battleNumber} von ${MAX_BATTLES}: Alle Einheiten sind mit vollen LP zurück und behalten ihre EP.`);
    return;
  }
  setStatus(`Du stellst zuerst auf. ${factionForSide(SIDES.ENEMY).commander} wartet deine Aufstellung ab.`, 'player');
  render();
  persistState();
}

function resumeGame() {
  if (!savedCampaign) {
    return;
  }
  gameVersion += 1;
  state = savedCampaign;
  state.seriesResultRecorded ??= false;
  state.difficulty ??= DEFAULT_DIFFICULTY;
  state.deploysFirst ??= SIDES.ENEMY;
  state.enemyRevealed ??= true;
  selectedUnitId = null;
  selectedCardId = null;
  pointingCardId = null;
  pendingCardPlay = null;
  lastOrderSelection = null;
  aiOrdersPlanning = null;
  enemyCommandReveal = null;
  isResolving = false;
  elements.outcomeOverlay.hidden = true;
  elements.outcomeSecondary.hidden = true;
  showGameScreen();
  prepareTerrainArt(gameVersion);
  render();
  if (state.phase === 'gameover') {
    showOutcome();
  } else if (state.phase === 'orders') {
    setStatus(`Serie fortgesetzt: Befehlspause ${state.orders.number} vor Runde ${state.round} mit ${state.orders.plays[SIDES.PLAYER].length} offenen Befehlen.`, 'player');
    startAiOrdersPlanning();
  } else {
    setStatus(`Serie fortgesetzt: Partie ${state.battleNumber} von ${MAX_BATTLES} beginnt wieder bei der Aufstellung.`, 'player');
  }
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
    renderBoard(before, { motion, motionProgress: step / MOVEMENT_STEPS, selectedUnitId });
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
  const debris = events
    .filter((event) => event.type === 'death' && state.units.find((unit) => unit.id === event.unitId)?.destroyedByScythe)
    .map((event) => ({ unitId: event.unitId }));
  if (attacks.length === 0) {
    return true;
  }
  const frame = createMovementFrame(before, events);
  for (let step = 0; step <= ATTACK_STEPS; step += 1) {
    renderBoard(frame, { attacks, experience, debris, feedbackProgress: step / ATTACK_STEPS, selectedUnitId });
    await wait(ATTACK_STEP_DELAY);
    if (version !== gameVersion) {
      return false;
    }
  }
  if (debris.length > 0) {
    renderBoard(state, { debris, feedbackProgress: 1, selectedUnitId });
    await wait(DEBRIS_DELAY);
    if (version !== gameVersion) {
      return false;
    }
  }
  return true;
}

async function handleDeploymentClick(event) {
  if (isResolving) {
    return;
  }
  lastOrderSelection = null;
  const cell = getCellFromEvent(elements.canvas, event);
  if (!cell) {
    return;
  }
  const clickedUnit = getUnitAt(state, cell.row, cell.col);
  if (shouldConcealEnemy(state) && clickedUnit?.side === SIDES.ENEMY) {
    setStatus(`${factionForSide(SIDES.ENEMY).commander} wartet deine Aufstellung ab.`, 'info');
    render();
    return;
  }
  const selected = state.units.find((unit) => unit.id === selectedUnitId && unit.side === SIDES.PLAYER && unit.hp > 0);
  const reserve = !selected ? state.roster[SIDES.PLAYER].find((unit) => unit.id === selectedUnitId) : null;
  if (reserve) {
    try {
      const result = deployUnit(state, SIDES.PLAYER, reserve.id, cell);
      selectedUnitId = result.unit.id;
      setStatus(result.message, 'success');
      persistState();
    } catch (error) {
      setStatus(error.message, 'error');
    }
    render();
    return;
  }
  if (clickedUnit?.side === SIDES.PLAYER) {
    selectedUnitId = clickedUnit.id;
    setStatus(`${getUnitDef(clickedUnit).name} ausgewählt. Klicke ein freies Feld oder eine Reservekarte.`, 'player');
    render();
    return;
  }
  if (!selected) {
    if (clickedUnit) {
      selectedUnitId = clickedUnit.id;
      setStatus(`${sideName(clickedUnit.side)}: ${getUnitDef(clickedUnit).name} auf ${coordinate(clickedUnit)}.`, clickedUnit.side);
    } else {
      setStatus('Wähle zuerst eine deiner Einheiten oder eine Reservekarte aus.', 'error');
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
    persistState();
    renderHeader();
    renderRosters();
    renderUnitDetails();
    renderReserve();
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

async function handleOrdersClick(event) {
  if (isResolving) {
    return;
  }
  if (handlePendingCardDirection(event)) {
    return;
  }
  const cell = getCellFromEvent(elements.canvas, event);
  const unit = cell ? getUnitAt(state, cell.row, cell.col) : null;
  if (selectedCardId && unit) {
    playCardOnUnit(selectedCardId, unit.id);
    return;
  }
  if (!unit) {
    if (selectedCardId) {
      selectedCardId = null;
      pendingCardPlay = null;
      render();
    }
    return;
  }
  selectedUnitId = unit.id;
  hoveredUnitId = null;
  render();
}

function updateHoveredUnit(event) {
  if (!state || elements.gameScreen.hidden || activeDrag) {
    return;
  }
  const cell = getCellFromEvent(elements.canvas, event);
  const hovered = cell ? getUnitAt(state, cell.row, cell.col) : null;
  const selected = state.units.find((unit) => unit.id === selectedUnitId && unit.hp > 0);
  const next = hovered && selected && hovered.side !== selected.side ? hovered.id : null;
  const nextTerrain = cell && terrainAt(state, cell.row, cell.col) !== '.' ? cell : null;
  const terrainChanged = (nextTerrain?.row ?? null) !== (hoveredTerrainCell?.row ?? null) ||
    (nextTerrain?.col ?? null) !== (hoveredTerrainCell?.col ?? null);
  hoveredTerrainCell = nextTerrain;
  if (next !== hoveredUnitId) {
    hoveredUnitId = next;
    renderUnitDetails();
  }
  if (terrainChanged) {
    renderControls();
  }
}

async function handleCanvasClick(event) {
  if (consumeClickSuppression(event)) {
    return;
  }
  if (isResolving && state.phase !== 'resolving') {
    return;
  }
  if (state.phase === 'orders' && !isResolving) {
    await handleOrdersClick(event);
    return;
  }
  if (state.phase !== 'deployment') {
    const cell = getCellFromEvent(elements.canvas, event);
    const clickedUnit = cell ? getUnitAt(state, cell.row, cell.col) : null;
    const selected = state.units.find((unit) => unit.id === selectedUnitId && unit.hp > 0);
    if (clickedUnit && selected && clickedUnit.side !== selected.side) {
      hoveredUnitId = clickedUnit.id;
      renderUnitDetails();
      return;
    }
  }
  if (isResolving) {
    return;
  }
  if (state.phase === 'deployment') {
    await handleDeploymentClick(event);
  } else if (state.phase === 'adjustment') {
    await handleAdjustmentClick(event);
  }
}

function clearClickSuppression() {
  suppressNextClick = false;
  suppressedPointerId = null;
}

function consumeClickSuppression(event) {
  if (!suppressNextClick) {
    return false;
  }
  if (event?.detail === 0) {
    return false;
  }
  if (event?.pointerId !== undefined && suppressedPointerId !== null && event.pointerId !== suppressedPointerId) {
    return false;
  }
  clearClickSuppression();
  return true;
}

function armClickSuppression(pointerId) {
  suppressNextClick = true;
  suppressedPointerId = pointerId ?? null;
}

function beginDrag(source, element, event) {
  clearClickSuppression();
  if (activeDrag || !state || elements.gameScreen.hidden || (event.button !== undefined && event.button !== 0)) {
    return;
  }
  if (!canStartDrag(state, source, isResolving)) {
    return;
  }
  if (source.kind === 'card') {
    pointingCardId = source.cardId;
    pendingCardPlay = null;
    renderBoard(state, { selectedUnitId, ...cardRenderOptions() });
  }
  activeDrag = {
    drag: createDragState(source, { pointerId: event.pointerId, x: event.clientX, y: event.clientY }),
    sourceElement: element,
    ghost: null,
    result: null
  };
  element.setPointerCapture?.(event.pointerId);
}

function attachDragListeners(element, source) {
  element.addEventListener('pointerdown', (event) => beginDrag(source, element, event));
  element.addEventListener('pointermove', moveActiveDrag);
  element.addEventListener('pointerup', finishActiveDrag);
  element.addEventListener('pointercancel', () => cancelActiveDrag());
}

function beginCanvasDrag(event) {
  clearClickSuppression();
  if (!state || isResolving || !['deployment', 'adjustment'].includes(state.phase)) {
    return;
  }
  const cell = getCellFromEvent(elements.canvas, event);
  const unit = cell ? getUnitAt(state, cell.row, cell.col) : null;
  if (!unit || unit.side !== SIDES.PLAYER) {
    return;
  }
  beginDrag({ kind: 'field', unitId: unit.id }, elements.canvas, event);
}

function dragDropTarget(event) {
  const cell = getCellFromEvent(elements.canvas, event);
  if (cell) {
    if (activeDrag?.drag.source.kind === 'card') {
      const unit = getUnitAt(state, cell.row, cell.col);
      return unit ? { kind: 'unit', unitId: unit.id, ...cell } : { kind: 'cell', ...cell };
    }
    return { kind: 'cell', ...cell };
  }
  if (state.phase === 'deployment' && !elements.reservePanel.hidden) {
    const rect = elements.reservePanel.getBoundingClientRect();
    const right = rect.right ?? rect.left + rect.width;
    const bottom = rect.bottom ?? rect.top + rect.height;
    if (event.clientX >= rect.left && event.clientX <= right && event.clientY >= rect.top && event.clientY <= bottom) {
      return { kind: 'reserve' };
    }
  }
  return null;
}

function createDragGhost(unit, card) {
  if (!document.body || (!unit && !card)) {
    return null;
  }
  const ghost = document.createElement('div');
  ghost.className = 'drag-ghost';
  ghost.setAttribute('aria-hidden', 'true');
  const icon = document.createElement('canvas');
  icon.width = 112;
  icon.height = 96;
  if (card) {
    drawCardPreview(icon, card.key);
  } else {
    drawSpritePreview(icon, unit.unitKey, 'rome');
  }
  const label = document.createElement('span');
  label.className = 'drag-ghost-label';
  label.textContent = card ? CARD_DEFINITIONS[card.key].name : getUnitDef(unit).shortName;
  ghost.append(icon, label);
  document.body.append(ghost);
  return ghost;
}

function positionDragGhost(event) {
  if (!activeDrag?.ghost?.style) {
    return;
  }
  activeDrag.ghost.style.left = `${event.clientX}px`;
  activeDrag.ghost.style.top = `${event.clientY}px`;
}

function updateDragDom() {
  if (!activeDrag?.result) {
    return;
  }
  const { result, sourceElement } = activeDrag;
  if (sourceElement !== elements.canvas) {
    sourceElement.classList.add('drag-source');
  }
  elements.canvas.classList.add('is-dragging');
  const overReserve = result.target?.kind === 'reserve';
  elements.reservePanel.classList.toggle('drag-target-valid', overReserve && result.allowed);
  elements.reservePanel.classList.toggle('drag-target-invalid', overReserve && !result.allowed);
}

function cleanupDrag(active) {
  pointingCardId = null;
  active.sourceElement.classList.remove('drag-source');
  elements.canvas.classList.remove('is-dragging');
  elements.reservePanel.classList.remove('drag-target-valid', 'drag-target-invalid');
  active.ghost?.remove?.();
  if (active.sourceElement.hasPointerCapture?.(active.drag.pointerId)) {
    active.sourceElement.releasePointerCapture?.(active.drag.pointerId);
  }
  if (activeDrag === active) {
    activeDrag = null;
  }
}

function moveActiveDrag(event) {
  if (!activeDrag || activeDrag.drag.pointerId !== event.pointerId) {
    return;
  }
  activeDrag.drag = moveDragState(activeDrag.drag, { x: event.clientX, y: event.clientY });
  if (!activeDrag.drag.dragging) {
    return;
  }
  event.preventDefault?.();
  activeDrag.result = getDragResult(state, activeDrag.drag, dragDropTarget(event));
  activeDrag.ghost ??= createDragGhost(activeDrag.result.unit, activeDrag.result.card);
  positionDragGhost(event);
  updateDragDom();
  renderBoard(state, { selectedUnitId, drag: activeDrag.result, ...cardRenderOptions() });
}

function finalizeCardPlay(cardId, unitId, direction) {
  try {
    const result = playCard(state, SIDES.PLAYER, { cardId, unitId, direction });
    selectedCardId = null;
    pointingCardId = null;
    pendingCardPlay = null;
    selectedUnitId = unitId;
    setStatus(result.message, 'success');
    persistState();
    render();
  } catch (error) {
    setStatus(error.message, 'error');
  }
}

function playCardOnUnit(cardId, unitId) {
  const card = state.cards[SIDES.PLAYER].hand.find((candidate) => candidate.id === cardId);
  const unit = state.units.find((candidate) => candidate.id === unitId && candidate.side === SIDES.PLAYER && candidate.hp > 0);
  if (!card || !unit || !canTargetCard(state, SIDES.PLAYER, cardId, unitId)) {
    return;
  }
  if (card.key !== 'schwenken') {
    finalizeCardPlay(cardId, unitId, null);
    return;
  }
  const directions = swingDirections(unit).filter((direction) => canPlay(state, SIDES.PLAYER, { cardId, unitId, direction }));
  if (directions.length === 0) {
    return;
  }
  if (directions.length === 1) {
    finalizeCardPlay(cardId, unitId, directions[0]);
    return;
  }
  pendingCardPlay = { cardId, unitId, directions };
  selectedCardId = cardId;
  selectedUnitId = unitId;
  setStatus('Schwenken: Wähle einen der beiden Pfeile für links oder rechts.', 'player');
  render();
}

function handlePendingCardDirection(event) {
  if (!pendingCardPlay) {
    return false;
  }
  const unit = state.units.find((candidate) => candidate.id === pendingCardPlay.unitId && candidate.hp > 0);
  if (!unit) {
    pendingCardPlay = null;
    render();
    return true;
  }
  const point = getBoardPointFromEvent(elements.canvas, event);
  const rect = boardCellRect(unit.row, unit.col);
  const start = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  for (const direction of pendingCardPlay.directions) {
    const offset = directionOffset(unit.side, direction);
    const end = { x: start.x - offset.row * rect.width, y: start.y + offset.col * rect.height };
    if (Math.hypot(point.x - end.x, point.y - end.y) <= rect.width / 2) {
      finalizeCardPlay(pendingCardPlay.cardId, pendingCardPlay.unitId, direction);
      return true;
    }
  }
  pendingCardPlay = null;
  selectedCardId = null;
  render();
  return true;
}

function swapDragUnits(result) {
  const first = state.units.find((unit) => unit.id === result.source.unitId && unit.side === SIDES.PLAYER && unit.hp > 0);
  const second = state.units.find((unit) => unit.row === result.target.row && unit.col === result.target.col && unit.side === SIDES.PLAYER && unit.hp > 0);
  if (!first || !second) {
    throw new Error('Die tauschenden Einheiten sind nicht mehr verfügbar.');
  }
  const firstTarget = { row: second.row, col: second.col };
  const secondTarget = { row: first.row, col: first.col };
  const firstName = getUnitDef(first).name;
  const secondName = getUnitDef(second).name;
  benchUnit(state, SIDES.PLAYER, first.id);
  benchUnit(state, SIDES.PLAYER, second.id);
  deployUnit(state, SIDES.PLAYER, first.id, firstTarget);
  deployUnit(state, SIDES.PLAYER, second.id, secondTarget);
  return `${firstName} und ${secondName} tauschen die Plätze.`;
}

function applyDragResult(result) {
  if (result.action === 'play-card') {
    playCardOnUnit(result.card.id, result.target.unitId);
    return;
  }
  let message;
  if (state.phase === 'deployment') {
    lastOrderSelection = null;
  }
  if (result.action === 'deploy' || result.action === 'reserve-swap') {
    message = deployUnit(state, SIDES.PLAYER, result.source.unitId, result.target).message;
    selectedUnitId = result.source.unitId;
  } else if (result.action === 'move') {
    message = moveDeploymentUnit(state, SIDES.PLAYER, result.source.unitId, result.target).message;
    selectedUnitId = result.source.unitId;
  } else if (result.action === 'swap') {
    message = swapDragUnits(result);
    selectedUnitId = result.source.unitId;
  } else if (result.action === 'bench') {
    message = benchUnit(state, SIDES.PLAYER, result.source.unitId).message;
    selectedUnitId = result.source.unitId;
  } else if (result.action === 'adjust') {
    message = moveAdjustedUnit(state, SIDES.PLAYER, result.source.unitId, result.target).message;
    selectedUnitId = null;
  } else {
    return;
  }
  hoveredUnitId = null;
  setStatus(message, 'success');
  persistState();
  render();
}

function finishActiveDrag(event) {
  if (!activeDrag || activeDrag.drag.pointerId !== event.pointerId) {
    return;
  }
  const active = activeDrag;
  active.drag = moveDragState(active.drag, { x: event.clientX, y: event.clientY });
  if (!active.drag.dragging) {
    cleanupDrag(active);
    return;
  }
  event.preventDefault?.();
  armClickSuppression(active.drag.pointerId);
  const result = getDragResult(state, active.drag, dragDropTarget(event));
  cleanupDrag(active);
  if (!result.allowed) {
    render();
    return;
  }
  try {
    applyDragResult(result);
  } catch (error) {
    setStatus(error.message, 'error');
    render();
  }
}

function cancelActiveDrag(shouldRender = true) {
  if (!activeDrag) {
    return;
  }
  armClickSuppression(activeDrag.drag.pointerId);
  cleanupDrag(activeDrag);
  if (shouldRender && state) {
    render();
  }
}

function bestPlayerUnit() {
  return state.roster[SIDES.PLAYER].reduce((best, unit) => unit.kills > best.kills ? unit : best, state.roster[SIDES.PLAYER][0]);
}

function commanderClosing(winner, commander) {
  if (winner === SIDES.PLAYER) {
    return `${commander} muss sich nach dieser Serie geschlagen geben.`;
  }
  if (winner === SIDES.ENEMY) {
    return `${commander} hat diese Serie gegen Rom gewonnen.`;
  }
  return `${commander} und Rom trennen sich unentschieden.`;
}

function showOutcome() {
  if (!state.campaignOver) {
    const titles = {
      player: `Sieg für ${factionForSide(SIDES.PLAYER).land}!`,
      enemy: `Sieg für ${factionForSide(SIDES.ENEMY).land}`,
      draw: 'Unentschieden'
    };
    elements.outcomeTitle.textContent = titles[state.winner];
    elements.outcomeText.textContent = state.lastBattleMessage;
    elements.outcomeRestart.textContent = 'Nächste Partie';
    elements.outcomeSecondary.hidden = true;
    elements.outcomeOverlay.classList.remove('triumph');
    elements.outcomeOverlay.hidden = false;
    persistState();
    return;
  }
  const wasCompleted = isGameCompleted(progress, FACTION_ORDER);
  if (!state.seriesResultRecorded) {
    progress = recordSeriesResult(progress, state.enemyFaction, state.campaignWinner, state.score, state.difficulty);
    state.seriesResultRecorded = true;
  }
  if (state.campaignWinner === SIDES.PLAYER && !progress.pendingVeteranChoice) {
    progress.pendingVeteranChoice = createPendingVeteranChoice(progress, state.enemyFaction, state.roster[SIDES.PLAYER], FACTION_ORDER);
    veteranSelection = null;
  }
  const completed = isGameCompleted(progress, FACTION_ORDER);
  const triumph = completed && !wasCompleted && state.campaignWinner === SIDES.PLAYER;
  const titles = {
    player: 'Serie gewonnen!',
    enemy: 'Serie verloren',
    draw: 'Serie unentschieden'
  };
  const enemy = factionForSide(SIDES.ENEMY);
  const best = bestPlayerUnit();
  const finalLines = [
    `Endstand ${formatScore(state.score)} · Unentschieden ${state.score.draw}`,
    `Schwierigkeit: ${DIFFICULTIES[state.difficulty]?.label ?? DIFFICULTIES[DEFAULT_DIFFICULTY].label}`,
    `Beste Einheit: ${getUnitDef(best).shortName} mit ${best.kills} Kills`,
    commanderClosing(state.campaignWinner, enemy.commander)
  ];
  if (state.campaignWinner === SIDES.PLAYER) {
    finalLines.push('Wähle, wer dich in die nächste Serie begleitet.');
  }
  if (triumph) {
    finalLines.push('', 'Alle Endstände:');
    for (const key of FACTION_ORDER) {
      finalLines.push(`${getFaction(key).name}: ${formatScore(progress.factions[key].lastScore)}`);
    }
  }
  elements.outcomeTitle.textContent = triumph ? 'Triumph – alle Fraktionen besiegt!' : titles[state.campaignWinner];
  elements.outcomeText.textContent = finalLines.join('\n');
  elements.outcomeRestart.textContent = state.campaignWinner === SIDES.PLAYER ? 'Veteranen wählen' : 'Revanche';
  elements.outcomeSecondary.textContent = 'Zur Auswahl';
  elements.outcomeSecondary.hidden = false;
  elements.outcomeOverlay.classList.toggle('triumph', triumph);
  elements.outcomeOverlay.hidden = false;
  persistState();
}

function startAiOrdersPlanning() {
  if (!state || state.phase !== 'orders') {
    return Promise.resolve([]);
  }
  if (state.aiOrdersPause === state.orders.number) {
    return Promise.resolve(state.orders.plays.enemy);
  }
  if (aiOrdersPlanning?.version === gameVersion && aiOrdersPlanning.battleNumber === state.battleNumber && aiOrdersPlanning.ordersNumber === state.orders.number) {
    return aiOrdersPlanning.promise;
  }
  const planning = {
    version: gameVersion,
    battleNumber: state.battleNumber,
    ordersNumber: state.orders.number,
    promise: null
  };
  aiOrdersPlanning = planning;
  planning.promise = planAiOrdersAsync(state, {
    isCurrent: () => aiOrdersPlanning === planning && planning.version === gameVersion && state?.phase === 'orders' &&
      state.battleNumber === planning.battleNumber && state.orders.number === planning.ordersNumber
  });
  planning.promise.then(() => {
    if (aiOrdersPlanning !== planning) {
      return;
    }
    aiOrdersPlanning = null;
    persistState();
    render();
  }).catch((error) => {
    if (aiOrdersPlanning !== planning) {
      return;
    }
    aiOrdersPlanning = null;
    setStatus(error.message, 'error');
    render();
  });
  return planning.promise;
}

async function confirmOrdersAndRun(version) {
  const reveal = state.orders.plays.enemy.flatMap((play) => {
    const card = state.cards.enemy.hand.find((candidate) => candidate.id === play.cardId);
    return card ? [{ ...play, key: card.key }] : [];
  });
  isResolving = true;
  enemyCommandReveal = null;
  confirmOrders(state);
  selectedCardId = null;
  pointingCardId = null;
  pendingCardPlay = null;
  if (reveal.length > 0 && !(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false)) {
    enemyCommandReveal = reveal;
    setStatus('Die gegnerischen Befehle werden aufgedeckt.', 'enemy');
    render();
    await wait(ENEMY_ORDER_REVEAL_DELAY);
    if (version !== gameVersion) {
      return;
    }
    enemyCommandReveal = null;
  }
  await runAutomaticBattle(version);
}

async function runAutomaticBattle(version) {
  isResolving = true;
  enemyCommandReveal = null;
  try {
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
      } else if (state.phase === 'orders') {
        setStatus(`Befehlspause vor Runde ${state.round}: Wähle Karten oder kämpfe ohne neue Befehle weiter.`, 'player');
        startAiOrdersPlanning();
        persistState();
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
  if (state.phase !== 'deployment' || isResolving || getSideUnits(state, SIDES.PLAYER).length !== MAX_UNITS_PER_SIDE) {
    return;
  }
  const version = gameVersion;
  if (shouldConcealEnemy(state)) {
    state.phase = 'aiPlanning';
    selectedUnitId = null;
    const planned = await runAiDeploymentPlanning(version, 'Die gegnerische Antwort ist aufgedeckt.');
    if (!planned || version !== gameVersion || state.phase !== 'deployment') {
      return;
    }
  }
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
    startBattle(state);
    isResolving = false;
    selectedCardId = null;
    pendingCardPlay = null;
    startAiOrdersPlanning();
    setStatus(`Erste Befehlspause vor Runde ${state.round}: Du hast ${state.cards[SIDES.PLAYER].hand.length} Karten auf der Hand.`, 'player');
    persistState();
    render();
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
    startBattle(state);
    selectedCardId = null;
    pendingCardPlay = null;
    startAiOrdersPlanning();
    setStatus(`Erste Befehlspause vor Runde ${state.round}: Wähle bis zu ${CARD_PLAYS} Karten.`, 'player');
    persistState();
    render();
    return;
  }
  if (state.phase === 'orders' && !isResolving) {
    const version = gameVersion;
    try {
      if (aiOrdersPlanning) {
        isResolving = true;
        setStatus('Der gegnerische Feldherr überlegt.', 'enemy');
        render();
        await aiOrdersPlanning.promise;
        if (version !== gameVersion || state.phase !== 'orders') {
          return;
        }
        isResolving = false;
      }
      await confirmOrdersAndRun(version);
    } catch (error) {
      if (version === gameVersion) {
        isResolving = false;
        setStatus(error.message, 'error');
        render();
      }
    }
  }
}

elements.canvas.addEventListener('click', handleCanvasClick);
elements.canvas.addEventListener('mousemove', updateHoveredUnit);
elements.canvas.addEventListener('pointerdown', beginCanvasDrag);
elements.canvas.addEventListener('pointermove', moveActiveDrag);
elements.canvas.addEventListener('pointerup', finishActiveDrag);
elements.canvas.addEventListener('pointercancel', () => cancelActiveDrag());
elements.canvas.addEventListener('mouseleave', () => {
  if (activeDrag) {
    return;
  }
  hoveredUnitId = null;
  hoveredTerrainCell = null;
  renderUnitDetails();
  renderControls();
});
elements.endTurn.addEventListener('click', handleStartButton);
elements.giveUp.addEventListener('click', handleGiveUp);
elements.outcomeRestart.addEventListener('click', startNextBattle);
elements.outcomeSecondary.addEventListener('click', showStartScreen);
elements.continueButton.addEventListener('click', resumeGame);
elements.clearProgress.addEventListener('click', handleClearProgress);
elements.veteranChoiceApply.addEventListener('click', applyVeteranChoice);
elements.cardHintDismiss.addEventListener('click', () => {
  progress = { ...progress, cardHintDismissed: true };
  persistState();
  render();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && activeDrag) {
    event.preventDefault?.();
    cancelActiveDrag();
    return;
  }
  if (event.key === 'Escape') {
    clearClickSuppression();
  }
  if (event.key === 'Escape' && state?.phase === 'orders' && !isResolving) {
    selectedCardId = null;
    pointingCardId = null;
    pendingCardPlay = null;
    selectedUnitId = null;
    hoveredUnitId = null;
    setStatus('Kartenauswahl aufgehoben.');
    render();
    return;
  }
  if (!state || elements.gameScreen.hidden || isResolving || (state.phase !== 'deployment' && state.phase !== 'adjustment')) {
    return;
  }
  if (event.key === 'Escape') {
    selectedUnitId = null;
    hoveredUnitId = null;
    setStatus('Auswahl aufgehoben.');
    render();
  }
});

const loaded = loadSavedGame();
progress = normalizeProgress(loaded.data?.progress, FACTION_ORDER);
savedCampaign = loaded.data?.campaign ?? null;
reportStorageWarning(loaded.warning);
showStartScreen();
Promise.all([loadSpriteSheet(), loadCardSheet()]).then(() => {
  renderStartScreen();
  if (state) {
    render();
  }
});
