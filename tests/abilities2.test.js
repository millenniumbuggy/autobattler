import test from 'node:test';
import assert from 'node:assert/strict';
import { ABILITIES } from '../src/abilities.js';
import { BOARD_COLS, BOARD_ROWS, MAX_BATTLES, MAX_COMBAT_ROUNDS } from '../src/data.js';
import { planAiAdjustment, planAiDeployment } from '../src/ai.js';
import {
  createCampaign,
  getEffectiveClass,
  prepareNextBattle,
  resolveCombatRound,
  rollInitiative,
  startBattle
} from '../src/engine.js';
import { makeClassRosterUnit, setManualInitiative } from './helpers.js';
import { confirmOrders } from '../src/cards.js';

function resolveFirstCombatRound(state) {
  setManualInitiative(state);
  startBattle(state);
  confirmOrders(state);
  return resolveCombatRound(state);
}

test('Plänkeln weicht bei direktem Nachbargegner nach hinten aus und greift normal an', () => {
  const state = createCampaign({ seed: 301 });
  const player = makeClassRosterUnit(state, 'player', 'light', 6, 3, 0, { range: 2, ability: { id: 'skirmish' } });
  const enemy = makeClassRosterUnit(state, 'enemy', 'heavy', 5, 3);
  state.units = [player, enemy];
  resolveFirstCombatRound(state);
  assert.equal(player.row, 7);
  assert.equal(player.col, 3);
  assert.equal(player.hp, 6);
  assert.equal(enemy.hp, 7);
});

test('Begleitläufer wird bei mehr als vier Feldern auf eine Bewegung begrenzt', () => {
  const state = createCampaign({ seed: 302 });
  const light = makeClassRosterUnit(state, 'enemy', 'light', 2, 3, 0, { ability: { id: 'escort' } });
  const cavalry = makeClassRosterUnit(state, 'enemy', 'cavalry', 2, 2);
  const player = makeClassRosterUnit(state, 'player', 'heavy', 11, 3);
  state.units = [light, cavalry, player];
  resolveFirstCombatRound(state);
  assert.equal(light.escortActive, true);
  assert.equal(light.row, 3);
  assert.equal(light.col, 3);
});

test('Begleitläufer erlaubt bei nahem Gegner weiterhin zwei Teilschritte', () => {
  const state = createCampaign({ seed: 302 });
  state.round = 2;
  const light = makeClassRosterUnit(state, 'enemy', 'light', 2, 3, 0, { ability: { id: 'escort' } });
  const cavalry = makeClassRosterUnit(state, 'enemy', 'cavalry', 2, 2);
  const archer = makeClassRosterUnit(state, 'player', 'archer', 6, 3);
  const heavy = makeClassRosterUnit(state, 'player', 'heavy', 15, 0);
  state.units = [light, cavalry, archer, heavy];
  resolveFirstCombatRound(state);
  assert.equal(light.escortActive, true);
  assert.deepEqual([light.row, light.col], [4, 3]);
});

test('Absitzen ändert Klasse, Schaden und Schadensreduktion erst nach dem ersten Angriff', () => {
  const state = createCampaign({ seed: 303 });
  const enemy = makeClassRosterUnit(state, 'enemy', 'cavalry', 3, 3, 0, { ability: { id: 'dismount' } });
  const player = makeClassRosterUnit(state, 'player', 'heavy', 4, 3);
  state.units = [enemy, player];
  resolveFirstCombatRound(state);
  assert.equal(enemy.hp, 5);
  assert.equal(getEffectiveClass(enemy), 'heavy');
  assert.equal(state.log.filter((entry) => entry.message.includes('sitzt ab')).length, 1);
  resolveCombatRound(state);
  assert.equal(enemy.hp, 3);
  assert.equal(state.log.filter((entry) => entry.message.includes('sitzt ab')).length, 1);
});

test('Sichelräder treffen Hauptziel und Nachbarn und Zerstörung vergibt gewohnte EP', () => {
  const state = createCampaign({ seed: 304 });
  const enemy = makeClassRosterUnit(state, 'enemy', 'cavalry', 3, 3, 0, { hp: 6, damage: 5, ability: { id: 'scythe' } });
  const heavy = makeClassRosterUnit(state, 'player', 'heavy', 4, 3);
  const archer = makeClassRosterUnit(state, 'player', 'archer', 5, 3);
  state.units = [enemy, heavy, archer];
  const events = resolveFirstCombatRound(state);
  assert.equal(heavy.hp, 3);
  assert.equal(archer.hp <= 0, true);
  assert.equal(enemy.hp, 0);
  assert.equal(enemy.destroyedByScythe, true);
  assert.equal(events.filter((event) => event.type === 'attack' && event.attackerId === enemy.id).length, 2);
  assert.equal(state.roster.player.find((unit) => unit.id === heavy.id).xp, 10);
  assert.equal(state.roster.player.find((unit) => unit.id === archer.id).xp, 10);
  assert.equal(state.log.filter((entry) => entry.message.includes('zerschellt im Sichelangriff')).length, 1);
});

test('Durchgehen trifft Freunde und Gegner nur mit Grundschaden plus Stufenbonus', () => {
  const state = createCampaign({ seed: 305 });
  const enemy = makeClassRosterUnit(state, 'enemy', 'cavalry', 3, 3, 0, { maxHp: 14, hp: 7, damage: 4, ability: { id: 'rampage' } });
  const player = makeClassRosterUnit(state, 'player', 'heavy', 4, 3);
  const archer = makeClassRosterUnit(state, 'enemy', 'archer', 2, 3);
  state.units = [enemy, player, archer];
  const events = resolveFirstCombatRound(state);
  assert.equal(player.hp, 4);
  assert.equal(archer.hp, 1);
  assert.equal(enemy.rampageActive, true);
  const rampageAttacks = events.filter((event) => event.type === 'attack' && event.attackerId === enemy.id);
  assert.equal(rampageAttacks.length, 2);
  assert.equal(rampageAttacks.every((event) => event.amount === 4), true);
});

test('Durchgehen vergibt keine EP für vernichtete eigene Einheiten', () => {
  const state = createCampaign({ seed: 307 });
  const enemy = makeClassRosterUnit(state, 'enemy', 'cavalry', 3, 3, 0, { maxHp: 14, hp: 7, damage: 5, ability: { id: 'rampage' } });
  const player = makeClassRosterUnit(state, 'player', 'heavy', 4, 3);
  const archer = makeClassRosterUnit(state, 'enemy', 'archer', 2, 3, 0, { hp: 4 });
  state.units = [enemy, player, archer];
  const events = resolveFirstCombatRound(state);
  assert.equal(archer.hp <= 0, true);
  assert.equal(events.some((event) => event.type === 'experience' && event.targetId === archer.id), false);
  assert.equal(enemy.xp, 0);
});

test('Eine Serie mit allen elf Fähigkeiten läuft ohne Fehler und doppelte Felder', () => {
  const state = createCampaign({ seed: 306 });
  const abilityIds = Object.keys(ABILITIES);
  const seen = new Set();
  assert.equal(abilityIds.length, 11);
  for (let battle = 1; battle <= MAX_BATTLES; battle += 1) {
    planAiDeployment(state);
    state.units.forEach((unit, index) => {
      const id = abilityIds[(index + battle - 1) % abilityIds.length];
      unit.ability = { id, bonus: 1 };
      seen.add(id);
      if (id === 'rampage') {
        unit.hp = Math.max(1, Math.floor(unit.maxHp / 2));
      }
    });
    const initiative = rollInitiative(state);
    if (initiative.winner !== 'draw') {
      planAiAdjustment(state, initiative.winner);
    }
    startBattle(state);
    confirmOrders(state);
    let rounds = 0;
    while (state.phase !== 'gameover' && rounds < MAX_COMBAT_ROUNDS) {
      if (state.phase === 'orders') {
        confirmOrders(state);
      }
      resolveCombatRound(state);
      rounds += 1;
      const living = state.units.filter((unit) => unit.hp > 0);
      const positions = living.map((unit) => `${unit.row}:${unit.col}`);
      assert.equal(new Set(positions).size, positions.length);
      assert.equal(living.every((unit) => unit.row >= 0 && unit.row < BOARD_ROWS && unit.col >= 0 && unit.col < BOARD_COLS), true);
    }
    assert.equal(state.phase, 'gameover');
    if (battle < MAX_BATTLES) {
      prepareNextBattle(state);
    }
  }
  assert.equal(seen.size, 11);
  assert.equal(state.campaignOver, true);
});
