import { planAiTurn } from './ai.js';
import {
  ACTIONS_PER_ROUND,
  CARD_TYPES,
  SIDES,
  SIDE_NAMES,
  UNIT_TYPES,
  getCardDetails,
  getUnitStats
} from './data.js';
import { createInitialState, getUnitAt, playCard, resolveRound } from './engine.js';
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
  const card = currentCard();
  if (!card) {
    return 'Wähle eine Karte oder klicke eine Einheit an, um ihre Werte zu sehen.';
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
  const phaseNames = { planning: 'Planung', resolving: 'Kampfauswertung', gameover: 'Schlacht beendet' };
  elements.round.textContent = String(state.round);
  elements.phase.textContent = isResolving ? 'Kampfauswertung' : phaseNames[state.phase];
  elements.actions.textContent = `${state.actionsLeft.player} / ${ACTIONS_PER_ROUND}`;
  elements.playerDeck.textContent = String(state.decks.player.length);
  elements.enemyDeck.textContent = String(state.decks.enemy.length);
  elements.enemyHand.textContent = String(state.hands.enemy.length);
  elements.playerUnits.textContent = String(state.units.filter((unit) => unit.side === SIDES.PLAYER).length);
  elements.enemyUnits.textContent = String(state.units.filter((unit) => unit.side === SIDES.ENEMY).length);
}

function renderHand() {
  elements.hand.replaceChildren();
  if (state.hands.player.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'Keine Karten auf der Hand.';
    elements.hand.append(empty);
    return;
  }
  for (const card of state.hands.player) {
    const details = getCardDetails(card);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `game-card${selectedCardId === card.id ? ' selected' : ''}`;
    button.disabled = state.phase !== 'planning' || isResolving || state.actionsLeft.player <= 0;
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
  elements.flankLeft.disabled = !visible || state.phase !== 'planning' || isResolving;
  elements.flankRight.disabled = !visible || state.phase !== 'planning' || isResolving;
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
  elements.endTurn.disabled = state.phase !== 'planning' || isResolving;
  elements.endTurn.textContent = isResolving ? 'Kampf läuft …' : state.phase === 'gameover' ? 'Schlacht beendet' : 'Kampf starten';
  elements.newGame.disabled = isResolving;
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
  setStatus('Wähle eine Karte und stelle deine ersten Truppen auf.', 'player');
  render();
}

function handleCanvasClick(event) {
  if (state.phase !== 'planning' || isResolving) {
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

async function handleEndTurn() {
  if (state.phase !== 'planning' || isResolving) {
    return;
  }
  const version = gameVersion;
  isResolving = true;
  selectedCardId = null;
  setStatus('Die Gallier geben ihre Befehle. Danach beginnt die Kampfauswertung …');
  render();
  await new Promise((resolve) => setTimeout(resolve, 350));
  if (version !== gameVersion) {
    return;
  }
  try {
    resolveRound(state, (currentState) => planAiTurn(currentState, SIDES.ENEMY));
    isResolving = false;
    elements.canvas.classList.add('battle-flash');
    setTimeout(() => elements.canvas.classList.remove('battle-flash'), 450);
    if (state.phase === 'gameover') {
      setStatus(state.log[state.log.length - 1].message, state.winner);
      showOutcome();
    } else {
      setStatus(`Runde ${state.round} beginnt. Dir stehen wieder ${ACTIONS_PER_ROUND} Aktionen zur Verfügung.`, 'player');
    }
  } catch (error) {
    isResolving = false;
    setStatus(error.message, 'error');
  }
  render();
}

elements.canvas.addEventListener('click', handleCanvasClick);
elements.endTurn.addEventListener('click', handleEndTurn);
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
