import { planAiAdjustment, planAiTurn } from './ai.js';
import {
  CARD_TYPES,
  DEPLOYMENT_ACTIONS,
  HAND_SIZE,
  SIDES,
  SIDE_NAMES,
  UNIT_TYPES,
  getCardDetails,
  getUnitStats
} from './data.js';
import {
  createInitialState,
  getSideUnits,
  getUnitAt,
  moveAdjustedUnit,
  playCard,
  resolveCombatRound,
  rollInitiative,
  startBattle
} from './engine.js';
import { BoardRenderer, getCellFromEvent } from './renderer.js';

const byId = (id) => document.getElementById(id);
const elements = {
  canvas: byId('gameCanvas'),
  round: byId('roundValue'),
  phase: byId('phaseValue'),
  actions: byId('actionsValue'),
  playerDeck: byId('playerDeckValue'),
  enemyDeck: byId('enemyDeckValue'),
  enemyHand: byId('enemyHandValue'),
  playerUnits: byId('playerUnitValue'),
  enemyUnits: byId('enemyUnitValue'),
  instruction: byId('boardInstruction'),
  endTurn: byId('endTurnButton'),
  newGame: byId('newGameButton'),
  hand: byId('hand'),
  handKicker: byId('handKicker'),
  flankControls: byId('flankControls'),
  flankLeft: byId('flankLeftButton'),
  flankRight: byId('flankRightButton'),
  unitDetails: byId('unitDetails'),
  log: byId('battleLog'),
  status: byId('statusMessage'),
  initiativeOverlay: byId('initiativeOverlay'),
  playerDieValue: byId('playerDieValue'),
  enemyDieValue: byId('enemyDieValue'),
  initiativeText: byId('initiativeText'),
  outcomeOverlay: byId('outcomeOverlay'),
  outcomeTitle: byId('outcomeTitle'),
  outcomeText: byId('outcomeText'),
  outcomeRestart: byId('outcomeRestartButton')
};

const renderer = new BoardRenderer(elements.canvas);
const DICE_DELAY = 1100;
const COMBAT_ROUND_DELAY = 650;
const MOVEMENT_STEP_DELAY = 70;
const MOVEMENT_STEPS = 6;
const ATTACK_STEP_DELAY = 80;
const ATTACK_STEPS = 5;
let state;
let selectedCardId = null;
let selectedUnitId = null;
let flankDirection = 1;
let isResolving = false;
let gameVersion = 0;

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

function currentCard() {
  return state.hands.player.find((card) => card.id === selectedCardId) ?? null;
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
  const allowance = initiative.winner === SIDES.PLAYER ? 'du darfst' : 'die Gallier dürfen';
  return `Wurf ${initiative.playerRoll} : ${initiative.enemyRoll} – ${allowance} noch ${initiative.remaining} von ${initiative.difference} Einheiten verschieben.`;
}

function instructionText() {
  if (state.phase === 'resolving') {
    return 'Der Kampf läuft automatisch. Bis zur Entscheidung sind keine weiteren Befehle möglich.';
  }
  if (state.phase === 'gameover') {
    return 'Die Schlacht ist beendet. Starte bei Bedarf eine neue Schlacht.';
  }
  if (state.phase === 'adjustment') {
    const initiative = state.initiative;
    if (initiative.winner === 'draw') {
      return 'Würfelgleichstand: Es gibt keine Bonusverschiebung. Der Kampf startet automatisch.';
    }
    if (initiative.winner === SIDES.ENEMY) {
      return `Die Gallier haben den Würfelvorteil und verschieben bis zu ${initiative.difference} Einheiten.`;
    }
    if (initiative.remaining > 0) {
      return `Du hast den Würfelvorteil: Wähle eine eigene Einheit und dann ein Nachbarfeld. Noch ${initiative.remaining} Verschiebungen.`;
    }
    return 'Deine Bonusverschiebungen sind verbraucht. Du kannst jetzt den Kampf starten.';
  }
  const card = currentCard();
  if (!card) {
    if (getSideUnits(state, SIDES.PLAYER).length === 0) {
      return 'Die gallische Armee ist bereits sichtbar. Stelle jetzt deine eigene Armee mit acht Aktionen auf.';
    }
    return 'Wähle eine Karte oder klicke eine Einheit an. Wenn deine Armee bereit ist, beendet der Würfel die Aufstellung.';
  }
  if (CARD_TYPES[card.type].kind === 'unit') {
    return `${getCardDetails(card).name} gewählt: Klicke ein freies Feld in Reihe 7 oder 8.`;
  }
  if (card.type === 'upgrade') {
    return 'Training gewählt: Klicke eine eigene Einheit auf dem Feld an.';
  }
  return 'Flankenbefehl gewählt: Wähle links oder rechts und klicke dann eine eigene Einheit an.';
}

function renderHeader() {
  const phaseNames = { deployment: 'Aufstellung', adjustment: 'Initiative', resolving: 'Automatischer Kampf', gameover: 'Schlacht beendet' };
  elements.round.textContent = String(state.round);
  elements.phase.textContent = phaseNames[state.phase];
  elements.actions.textContent = state.phase === 'adjustment'
    ? `${state.initiative.remaining} Züge`
    : `${state.actionsLeft.player} / ${DEPLOYMENT_ACTIONS}`;
  elements.playerDeck.textContent = String(state.decks.player.length);
  elements.enemyDeck.textContent = String(state.decks.enemy.length);
  elements.enemyHand.textContent = String(state.hands.enemy.length);
  elements.playerUnits.textContent = String(getSideUnits(state, SIDES.PLAYER).length);
  elements.enemyUnits.textContent = String(getSideUnits(state, SIDES.ENEMY).length);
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

function renderHand() {
  elements.hand.replaceChildren();
  if (state.phase !== 'deployment') {
    const locked = document.createElement('p');
    locked.className = 'muted';
    locked.textContent = state.phase === 'adjustment'
      ? 'Die Karten sind nach dem Initiative-Wurf gesperrt. Es zählen nur noch die Bonusverschiebungen.'
      : 'Die Aufstellung ist beendet. Während und nach dem Kampf können keine Karten mehr gespielt werden.';
    elements.hand.append(locked);
    return;
  }
  if (state.hands.player.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'Keine Karten mehr auf der Hand. Du kannst würfeln und den Kampf starten.';
    elements.hand.append(empty);
    return;
  }
  for (const card of state.hands.player) {
    const details = getCardDetails(card);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `game-card${selectedCardId === card.id ? ' selected' : ''}`;
    button.disabled = state.phase !== 'deployment' || isResolving || state.actionsLeft.player <= 0;
    button.setAttribute('aria-pressed', String(selectedCardId === card.id));
    const icon = document.createElement('span');
    icon.className = 'card-icon';
    icon.textContent = details.icon;
    const name = document.createElement('span');
    name.className = 'card-name';
    name.textContent = details.name;
    const description = document.createElement('span');
    description.className = 'card-description';
    description.textContent = details.description;
    const kind = document.createElement('span');
    kind.className = 'card-kind';
    kind.textContent = details.kind === 'unit' ? 'Einheit · 1 Aktion' : 'Befehl · 1 Aktion';
    button.append(icon, name, description, kind);
    button.addEventListener('click', () => {
      selectedCardId = selectedCardId === card.id ? null : card.id;
      selectedUnitId = null;
      setStatus(selectedCardId ? instructionText() : 'Kartenauswahl aufgehoben.');
      render();
    });
    elements.hand.append(button);
  }
}

function renderFlankControls() {
  const visible = currentCard()?.type === 'flank';
  elements.flankControls.hidden = !visible;
  elements.flankLeft.classList.toggle('active', flankDirection === -1);
  elements.flankRight.classList.toggle('active', flankDirection === 1);
  elements.flankLeft.setAttribute('aria-pressed', String(flankDirection === -1));
  elements.flankRight.setAttribute('aria-pressed', String(flankDirection === 1));
  elements.flankLeft.disabled = !visible || state.phase !== 'deployment' || isResolving;
  elements.flankRight.disabled = !visible || state.phase !== 'deployment' || isResolving;
}

function renderUnitDetails() {
  const unit = state.units.find((candidate) => candidate.id === selectedUnitId);
  if (!unit) {
    elements.unitDetails.innerHTML = '<p class="muted">Noch keine Einheit ausgewählt.</p>';
    return;
  }
  const stats = getUnitStats(unit);
  elements.unitDetails.innerHTML = `
    <div class="unit-title"><strong>${UNIT_TYPES[unit.type].name}</strong><span>${SIDE_NAMES[unit.side]}</span></div>
    <dl class="unit-stats">
      <div><dt>Feld</dt><dd>${coordinate(unit)}</dd></div>
      <div><dt>Stufe</dt><dd>${unit.level} / 3</dd></div>
      <div><dt>Leben</dt><dd>${unit.hp} / ${stats.maxHp}</dd></div>
      <div><dt>Schaden</dt><dd>${stats.damage}</dd></div>
      <div><dt>Reichweite</dt><dd>${stats.range}</dd></div>
      <div><dt>Bewegung</dt><dd>${stats.movement}</dd></div>
    </dl>
  `;
}

function renderLog() {
  elements.log.replaceChildren();
  for (const entry of state.log.slice(-8).reverse()) {
    const item = document.createElement('li');
    item.className = `log-${entry.tone}`;
    const round = document.createElement('span');
    round.className = 'log-round';
    round.textContent = `R${entry.round}`;
    const message = document.createElement('span');
    message.textContent = entry.message;
    item.append(round, message);
    elements.log.append(item);
  }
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
      buttonText = 'Gallier verschieben …';
    }
    elements.endTurn.disabled = isResolving || !playerBonus;
    elements.endTurn.textContent = buttonText;
  } else {
    elements.endTurn.disabled = true;
    elements.endTurn.textContent = isResolving ? 'Kampf läuft …' : 'Schlacht beendet';
  }
  elements.newGame.disabled = isResolving;
  elements.handKicker.textContent = state.phase === 'deployment'
    ? `Deine Hand · ${HAND_SIZE} Karten`
    : state.phase === 'adjustment' ? 'Initiative-Wurf' : 'Automatischer Kampf';
  elements.canvas.classList.toggle('is-fighting', isResolving);
}

function render() {
  renderer.render(state, { selectedCardId, selectedUnitId, flankDirection });
  renderHeader();
  renderInitiative();
  renderHand();
  renderFlankControls();
  renderUnitDetails();
  renderLog();
  renderControls();
}

function createGame() {
  gameVersion += 1;
  state = createInitialState({ seed: createSeed() });
  planAiTurn(state, SIDES.ENEMY);
  selectedCardId = null;
  selectedUnitId = null;
  flankDirection = 1;
  isResolving = false;
  elements.outcomeOverlay.hidden = true;
  setStatus('Die gallische Aufstellung ist sichtbar. Stelle jetzt deine Armee mit acht Aktionen auf.', 'player');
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
  const motion = events.filter((event) => event.type === 'move' || event.type === 'adjust');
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
  if (attacks.length === 0) {
    return true;
  }
  const frame = createMovementFrame(before, events);
  for (let step = 0; step <= ATTACK_STEPS; step += 1) {
    renderer.render(frame, { attacks, feedbackProgress: step / ATTACK_STEPS, selectedUnitId });
    await wait(ATTACK_STEP_DELAY);
    if (version !== gameVersion) {
      return false;
    }
  }
  return true;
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
    setStatus(`${UNIT_TYPES[clickedUnit.type].name} ausgewählt. Klicke ein freies orthogonales Nachbarfeld.`, 'player');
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
  if (state.phase === 'adjustment') {
    await handleAdjustmentClick(event);
    return;
  }
  if (state.phase !== 'deployment') {
    return;
  }
  const cell = getCellFromEvent(elements.canvas, event);
  if (!cell) {
    return;
  }
  const card = currentCard();
  if (!card) {
    const unit = getUnitAt(state, cell.row, cell.col);
    selectedUnitId = unit?.id ?? null;
    setStatus(unit ? `${UNIT_TYPES[unit.type].name} auf ${coordinate(unit)} ausgewählt.` : 'Feld ausgewählt.');
    render();
    return;
  }
  try {
    let result;
    if (CARD_TYPES[card.type].kind === 'unit') {
      result = playCard(state, SIDES.PLAYER, card.id, cell);
    } else {
      const unit = getUnitAt(state, cell.row, cell.col);
      if (!unit || unit.side !== SIDES.PLAYER) {
        throw new Error('Klicke eine eigene Einheit auf dem Schlachtfeld an.');
      }
      if (card.type === 'upgrade') {
        result = playCard(state, SIDES.PLAYER, card.id, { unitId: unit.id });
      } else {
        result = playCard(state, SIDES.PLAYER, card.id, { unitId: unit.id, direction: flankDirection });
      }
    }
    selectedUnitId = result.unit.id;
    selectedCardId = null;
    setStatus(result.message, 'success');
  } catch (error) {
    setStatus(error.message, 'error');
  }
  render();
}

function showOutcome() {
  const titles = {
    player: 'Sieg für Rom!',
    enemy: 'Sieg für Gallien',
    draw: 'Unentschieden'
  };
  elements.outcomeTitle.textContent = titles[state.winner];
  elements.outcomeText.textContent = state.log[state.log.length - 1].message;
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
        ? `Kampfrunde ${completedRound}: ${attackEvents.length} Angriffe – Pfeile und Schadenszahlen zeigen die Ziele.`
        : `Kampfrunde ${completedRound}: Keine Ziele in Reichweite.`);
      if (!await animateAttack(before, events, version)) {
        return;
      }
      const deaths = events.filter((event) => event.type === 'death').length;
      elements.canvas.classList.add('battle-flash');
      setTimeout(() => elements.canvas.classList.remove('battle-flash'), 250);
      if (state.phase === 'gameover') {
        setStatus(state.log[state.log.length - 1].message, state.winner);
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
  selectedCardId = null;
  selectedUnitId = null;
  try {
    const initiative = rollInitiative(state);
    setStatus(`Initiative-Wurf: Du ${initiative.playerRoll}, Gallier ${initiative.enemyRoll}.`, initiative.winner);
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
      setStatus(`Die Gallier haben ${initiative.enemyRoll} : ${initiative.playerRoll} gewürfelt und nutzen ihren Bonus …`, 'enemy');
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
elements.outcomeRestart.addEventListener('click', createGame);
elements.flankLeft.addEventListener('click', () => {
  flankDirection = -1;
  render();
});
elements.flankRight.addEventListener('click', () => {
  flankDirection = 1;
  render();
});
document.addEventListener('keydown', (event) => {
  if (isResolving || (state.phase !== 'deployment' && state.phase !== 'adjustment')) {
    return;
  }
  if (event.key === 'Escape') {
    selectedCardId = null;
    selectedUnitId = null;
    setStatus('Auswahl aufgehoben.');
    render();
  }
  if (state.phase === 'deployment' && currentCard()?.type === 'flank' && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
    event.preventDefault();
    flankDirection = event.key === 'ArrowLeft' ? -1 : 1;
    render();
  }
});

createGame();
