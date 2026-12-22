import { planAiTurn } from './ai.js';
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
import { createInitialState, getSideUnits, getUnitAt, playCard, resolveCombatRound, startBattle } from './engine.js';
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
  outcomeOverlay: byId('outcomeOverlay'),
  outcomeTitle: byId('outcomeTitle'),
  outcomeText: byId('outcomeText'),
  outcomeRestart: byId('outcomeRestartButton')
};

const renderer = new BoardRenderer(elements.canvas);
const DEPLOYMENT_DELAY = 400;
const COMBAT_ROUND_DELAY = 900;
const MOVEMENT_FRAME_DELAY = 350;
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

function instructionText() {
  if (state.phase === 'resolving') {
    return 'Der Kampf läuft automatisch. Bis zur Entscheidung sind keine weiteren Befehle möglich.';
  }
  if (state.phase === 'gameover') {
    return 'Die Schlacht ist beendet. Starte bei Bedarf eine neue Schlacht.';
  }
  const card = currentCard();
  if (!card) {
    if (getSideUnits(state, SIDES.PLAYER).length === 0) {
      return 'Stelle zuerst mindestens eine Einheit auf. Dir stehen acht Aufstellungsaktionen zur Verfügung.';
    }
    return 'Wähle eine Karte oder klicke eine Einheit an. Wenn deine Armee bereit ist, starte den Kampf.';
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
  const phaseNames = { deployment: 'Aufstellung', resolving: 'Automatischer Kampf', gameover: 'Schlacht beendet' };
  elements.round.textContent = String(state.round);
  elements.phase.textContent = phaseNames[state.phase];
  elements.actions.textContent = `${state.actionsLeft.player} / ${DEPLOYMENT_ACTIONS}`;
  elements.playerDeck.textContent = String(state.decks.player.length);
  elements.enemyDeck.textContent = String(state.decks.enemy.length);
  elements.enemyHand.textContent = String(state.hands.enemy.length);
  elements.playerUnits.textContent = String(getSideUnits(state, SIDES.PLAYER).length);
  elements.enemyUnits.textContent = String(getSideUnits(state, SIDES.ENEMY).length);
}

function renderHand() {
  elements.hand.replaceChildren();
  if (state.phase !== 'deployment') {
    const locked = document.createElement('p');
    locked.className = 'muted';
    locked.textContent = 'Die Aufstellung ist beendet. Während und nach dem Kampf können keine Karten mehr gespielt werden.';
    elements.hand.append(locked);
    return;
  }
  if (state.hands.player.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'Keine Karten mehr auf der Hand. Du kannst den Kampf starten.';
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
  elements.endTurn.disabled = state.phase !== 'deployment' || isResolving || getSideUnits(state, SIDES.PLAYER).length === 0;
  elements.endTurn.textContent = isResolving ? 'Kampf läuft …' : state.phase === 'gameover' ? 'Schlacht beendet' : 'Kampf starten';
  elements.newGame.disabled = isResolving;
  elements.handKicker.textContent = state.phase === 'deployment' ? `Deine Hand · ${HAND_SIZE} Karten` : 'Automatischer Kampf';
  elements.canvas.classList.toggle('is-fighting', isResolving);
}

function render() {
  renderer.render(state, { selectedCardId, selectedUnitId, flankDirection });
  renderHeader();
  renderHand();
  renderFlankControls();
  renderUnitDetails();
  renderLog();
  renderControls();
}

function createGame() {
  gameVersion += 1;
  state = createInitialState({ seed: createSeed() });
  selectedCardId = null;
  selectedUnitId = null;
  flankDirection = 1;
  isResolving = false;
  elements.outcomeOverlay.hidden = true;
  setStatus('Aufstellungsphase: Du hast acht Aktionen. Stelle deine Armee auf und starte dann den Kampf.', 'player');
  render();
}

function handleCanvasClick(event) {
  if (state.phase !== 'deployment' || isResolving) {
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

async function handleStartBattle() {
  if (state.phase !== 'deployment' || isResolving || getSideUnits(state, SIDES.PLAYER).length === 0) {
    return;
  }
  const version = gameVersion;
  isResolving = true;
  selectedCardId = null;
  setStatus('Die Gallier stellen ihre Armee auf. Danach läuft der Kampf ohne weitere Eingriffe …');
  render();
  await wait(DEPLOYMENT_DELAY);
  if (version !== gameVersion) {
    return;
  }
  try {
    startBattle(state, (currentState) => planAiTurn(currentState, SIDES.ENEMY));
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
      renderer.render(createMovementFrame(before, events), { selectedUnitId });
      await wait(MOVEMENT_FRAME_DELAY);
      if (version !== gameVersion) {
        return;
      }
      const attacks = events.filter((event) => event.type === 'attack').length;
      const deaths = events.filter((event) => event.type === 'death').length;
      elements.canvas.classList.add('battle-flash');
      setTimeout(() => elements.canvas.classList.remove('battle-flash'), 250);
      if (state.phase === 'gameover') {
        setStatus(state.log[state.log.length - 1].message, state.winner);
      } else {
        setStatus(`Kampfrunde ${completedRound}: ${attacks} Angriffe, ${deaths} Verluste. Kampfrunde ${state.round} läuft automatisch …`);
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

elements.canvas.addEventListener('click', handleCanvasClick);
elements.endTurn.addEventListener('click', handleStartBattle);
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
  if (state.phase !== 'deployment') {
    return;
  }
  if (event.key === 'Escape') {
    selectedCardId = null;
    selectedUnitId = null;
    setStatus('Auswahl aufgehoben.');
    render();
  }
  if (currentCard()?.type === 'flank' && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
    event.preventDefault();
    flankDirection = event.key === 'ArrowLeft' ? -1 : 1;
    render();
  }
});

createGame();
