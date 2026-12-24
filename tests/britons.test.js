import test from 'node:test';
import assert from 'node:assert/strict';
import { FACTION_ORDER, getFaction } from '../src/factions.js';
import {
  createCampaign,
  getEffectiveClass,
  resolveCombatRound,
  rollInitiative,
  startBattle
} from '../src/engine.js';
import { BoardRenderer, SPRITES } from '../src/renderer.js';
import { getUnitStats, UNITS } from '../src/units.js';
import { makeClassRosterUnit } from './helpers.js';

const BRITON_UNITS = {
  briton_warrior: ['Waidkrieger', 'Waidkrieger', 'light', 7, 3, 1, 1, { id: 'cover' }, 'Lockere Ordnung', 3],
  briton_noble: ['Adelsgefolge', 'Gefolgsmann', 'heavy', 10, 3, 1, 1, null, null, 3],
  briton_slinger: ['Hügelfort-Schleuderer', 'Schleuderer', 'archer', 5, 2, 3, 1, null, null, 3],
  briton_chariot: ['Streitwagen', 'Streitwagen', 'cavalry', 6, 3, 2, 2, { id: 'dismount' }, null, 4]
};

function startResolving(state) {
  rollInitiative(state);
  startBattle(state);
}

function resolveClassMatchup(attackerType, hasAttacked) {
  const state = createCampaign({ seed: 901, enemyFaction: 'britons' });
  const chariot = state.units.find((unit) => unit.unitKey === 'briton_chariot');
  const attacker = makeClassRosterUnit(state, 'player', attackerType, 4, 5, 0, { damage: 3 });
  chariot.row = 5;
  chariot.col = 5;
  chariot.range = 0;
  chariot.hasAttacked = hasAttacked;
  chariot.facing = 'zurueck';
  state.units = [attacker, chariot];
  startResolving(state);
  const events = resolveCombatRound(state);
  return {
    amount: events.find((event) => event.type === 'attack' && event.attackerId === attacker.id).amount,
    effectiveClass: getEffectiveClass(chariot)
  };
}

test('Britannische Einheiten, Höchstzahlen, Metadaten und Startaufstellung entsprechen dem Auftrag', () => {
  assert.deepEqual(FACTION_ORDER.slice(0, 3), ['gauls', 'germans', 'britons']);
  for (const [key, expected] of Object.entries(BRITON_UNITS)) {
    const definition = UNITS[key];
    assert.ok(definition, key);
    assert.equal(definition.faction, 'britons');
    assert.deepEqual([
      definition.name,
      definition.shortName,
      definition.type,
      definition.hp,
      definition.damage,
      definition.range,
      definition.movement,
      definition.ability,
      definition.abilityName
    ], expected.slice(0, 9));
    assert.ok(SPRITES[key], key);
  }
  assert.ok(SPRITES.briton_chariot_dismounted);
  const faction = getFaction('britons');
  assert.equal(faction.name, 'Britannier');
  assert.equal(faction.adjective, 'britannische');
  assert.equal(faction.land, 'Britannien');
  assert.equal(faction.commander, 'Cassivellaunus');
  assert.equal(faction.years, '54 v. Chr.');
  assert.equal(faction.theatre, 'An der Themse');
  assert.equal(faction.difficulty, 3);
  assert.deepEqual(faction.palette, { P: '#3f74a8', M: '#c3ccd2', W: '#e3bd98', B: '#6d4a2f' });
  assert.equal(faction.intro, 'Cassivellaunus hat den Großteil seines Heeres entlassen. Geblieben sind seine Streitwagen.');
  assert.equal(faction.hint, 'Die Wagen kämpfen nach dem ersten Angriff zu Fuß weiter. Dann hilft leichte Infanterie.');
  assert.deepEqual(faction.limits, Object.fromEntries(Object.entries(BRITON_UNITS).map(([key, values]) => [key, values[9]])));
  assert.deepEqual(faction.army.map((slot) => [slot.unit, slot.row, slot.col]), [
    ['briton_slinger', 0, 6],
    ['briton_chariot', 2, 1],
    ['briton_chariot', 2, 3],
    ['briton_chariot', 2, 8],
    ['briton_chariot', 2, 9],
    ['briton_noble', 1, 5],
    ['briton_warrior', 2, 5],
    ['briton_warrior', 2, 6]
  ]);
});

test('Ein Streitwagen greift aus Abstand 2 an und behält nach dem Absitzen Reichweite 2', () => {
  const state = createCampaign({ seed: 902, enemyFaction: 'britons' });
  const chariot = state.units.find((unit) => unit.unitKey === 'briton_chariot');
  const opponent = makeClassRosterUnit(state, 'player', 'heavy', 5, 7, 0, { range: 2 });
  chariot.row = 5;
  chariot.col = 5;
  state.units = [chariot, opponent];
  startResolving(state);
  const firstRound = resolveCombatRound(state);
  assert.equal(firstRound.some((event) => event.type === 'attack' && event.attackerId === chariot.id && event.amount === 5), true);
  assert.deepEqual([chariot.row, chariot.col, opponent.row, opponent.col], [5, 5, 5, 7]);
  assert.equal(chariot.hasAttacked, true);
  assert.equal(getEffectiveClass(chariot), 'heavy');
  assert.equal(getUnitStats(chariot).range, 2);
  const secondRound = resolveCombatRound(state);
  assert.equal(secondRound.some((event) => event.type === 'attack' && event.attackerId === chariot.id && event.amount === 3), true);
  assert.deepEqual([chariot.row, chariot.col, opponent.row, opponent.col], [5, 5, 5, 7]);
});

test('Absitzen ändert die wirksame Klasse; nur Leichte gegen Schwere erhalten +1', () => {
  const beforeHeavy = resolveClassMatchup('heavy', false);
  const beforeLight = resolveClassMatchup('light', false);
  const afterHeavy = resolveClassMatchup('heavy', true);
  const afterLight = resolveClassMatchup('light', true);
  assert.equal(beforeHeavy.effectiveClass, 'cavalry');
  assert.equal(afterHeavy.effectiveClass, 'heavy');
  assert.equal(beforeHeavy.amount, beforeLight.amount);
  assert.equal(afterLight.amount, afterHeavy.amount + 1);
  assert.deepEqual([beforeHeavy.amount, beforeLight.amount, afterHeavy.amount, afterLight.amount], [3, 3, 2, 3]);
});

test('Nach dem Absitzen verwendet der Renderer das zweite Streitwagen-Sprite', () => {
  const draws = [];
  const context = {
    fillStyle: '',
    imageSmoothingEnabled: true,
    fillRect(...args) {
      draws.push({ color: this.fillStyle, args });
    }
  };
  const renderer = new BoardRenderer({ width: 1024, height: 640, getContext: () => context });
  const state = createCampaign({ seed: 903, enemyFaction: 'britons' });
  const chariot = state.units.find((unit) => unit.unitKey === 'briton_chariot');
  renderer.drawSprite(chariot, 0, 0, state);
  const mounted = [...draws];
  draws.length = 0;
  renderer.drawSprite({ ...chariot, unitKey: 'briton_chariot_dismounted' }, 0, 0, state);
  const expected = [...draws];
  draws.length = 0;
  chariot.hasAttacked = true;
  renderer.drawSprite(chariot, 0, 0, state);
  assert.deepEqual(draws, expected);
  assert.notDeepEqual(draws, mounted);
});
