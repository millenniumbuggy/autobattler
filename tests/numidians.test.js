import test from 'node:test';
import assert from 'node:assert/strict';
import { FACTION_ORDER, getFaction } from '../src/factions.js';
import { createCampaign, deployUnit, resolveCombatRound, rollInitiative, startBattle } from '../src/engine.js';
import { BoardRenderer, SPRITES } from '../src/renderer.js';
import { UNITS } from '../src/units.js';
import { makeClassRosterUnit, setManualInitiative } from './helpers.js';
import { confirmOrders } from '../src/cards.js';

const NUMIDIAN_UNITS = {
  numidia_runner: ['Numidische Läufer', 'Läufer', 'light', 7, 3, 1, 1, { id: 'escort' }, 3],
  numidia_legionary: ['Jubas Legionäre', 'Legionär', 'heavy', 10, 3, 1, 1, { id: 'salvo', bonus: 1 }, 3],
  numidia_archer: ['Numidische Bogenschützen', 'Bogenschütze', 'archer', 4, 2, 3, 1, null, 3],
  numidia_rider: ['Numidische Reiter', 'Num. Reiter', 'cavalry', 4, 2, 2, 2, { id: 'skirmish' }, 3],
  numidia_elephant: ['Kriegselefant', 'Elefant', 'cavalry', 11, 3, 1, 1, { id: 'rampage' }, 2]
};

function createNumidianState(seed = 1201) {
  const state = createCampaign({ seed, enemyFaction: 'numidians' });
  const elephant = state.roster.enemy.find((unit) => unit.unitKey === 'numidia_elephant');
  const rider = state.units.filter((unit) => unit.unitKey === 'numidia_rider').at(-1);
  deployUnit(state, 'enemy', elephant.id, { row: rider.row, col: rider.col });
  return state;
}

function resolveFirstRound(state) {
  setManualInitiative(state);
  startBattle(state);
  confirmOrders(state);
  return resolveCombatRound(state);
}

function resolveElephantAtHp(hp, maxHp = UNITS.numidia_elephant.hp) {
  const state = createNumidianState(1202);
  const elephant = state.units.find((unit) => unit.unitKey === 'numidia_elephant');
  const roman = makeClassRosterUnit(state, 'player', 'heavy', 4, 3);
  elephant.row = 3;
  elephant.col = 3;
  elephant.maxHp = maxHp;
  elephant.hp = hp;
  state.units = [elephant, roman];
  const events = resolveFirstRound(state);
  return {
    active: elephant.rampageActive,
    attacks: events.filter((event) => event.type === 'attack' && event.attackerId === elephant.id)
  };
}

test('Numidische Einheiten, Kader und Metadaten entsprechen dem Auftrag', () => {
  assert.deepEqual(FACTION_ORDER.slice(0, 6), ['gauls', 'germans', 'britons', 'pompeians', 'pontus', 'numidians']);
  for (const [key, expected] of Object.entries(NUMIDIAN_UNITS)) {
    const definition = UNITS[key];
    assert.ok(definition, key);
    assert.equal(definition.faction, 'numidians');
    assert.deepEqual([
      definition.name,
      definition.shortName,
      definition.type,
      definition.hp,
      definition.damage,
      definition.range,
      definition.movement,
      definition.ability
    ], expected.slice(0, 8));
    assert.ok(SPRITES[key], key);
  }
  const faction = getFaction('numidians');
  assert.equal(faction.name, 'Numider');
  assert.equal(faction.adjective, 'numidische');
  assert.equal(faction.land, 'Numidien');
  assert.equal(faction.commander, 'Juba I.');
  assert.equal(faction.years, '46 v. Chr.');
  assert.equal(faction.theatre, 'Thapsus');
  assert.equal(faction.difficulty, 4);
  assert.deepEqual(faction.palette, { P: '#cfa35a', M: '#b8b8ae', W: '#8a5a3a', B: '#6f6a66' });
  assert.equal(faction.intro, 'König Juba kämpft an der Seite deiner letzten Gegner. An beiden Flügeln warten Kriegselefanten.');
  assert.equal(faction.hint, 'Bring die Elefanten schnell auf halbe Lebenspunkte. Dann trampeln sie die eigenen Leute nieder.');
  assert.deepEqual(faction.cadre, ['numidia_runner', 'numidia_runner', 'numidia_legionary', 'numidia_legionary', 'numidia_legionary', 'numidia_archer', 'numidia_archer', 'numidia_rider', 'numidia_rider', 'numidia_rider', 'numidia_elephant', 'numidia_elephant']);
});

test('Ein numidischer Reiter weicht bei freiem Hinterfeld aus und greift danach aus Abstand 2 an', () => {
  const state = createNumidianState(1203);
  const rider = state.units.find((unit) => unit.unitKey === 'numidia_rider');
  const opponent = makeClassRosterUnit(state, 'player', 'heavy', 5, 4, 0, { movement: 0 });
  rider.row = 5;
  rider.col = 3;
  state.units = [rider, opponent];
  const events = resolveFirstRound(state);
  assert.deepEqual([rider.row, rider.col], [4, 3]);
  assert.deepEqual([opponent.row, opponent.col], [5, 4]);
  assert.equal(Math.abs(rider.row - opponent.row) + Math.abs(rider.col - opponent.col), 2);
  assert.equal(rider.movedThisRound, true);
  assert.equal(events.some((event) => event.type === 'attack' && event.attackerId === rider.id && event.targetId === opponent.id && event.amount === 4), true);
  assert.equal(opponent.hp, 6);
});

test('Ein Elefant geht ab der Hälfte seiner maximalen LP durch, nicht darüber', () => {
  const aboveHalf = resolveElephantAtHp(6);
  const belowHalf = resolveElephantAtHp(5);
  const exactlyHalf = resolveElephantAtHp(6, 12);
  assert.equal(aboveHalf.active, false);
  assert.equal(belowHalf.active, true);
  assert.equal(exactlyHalf.active, true);
  assert.equal(aboveHalf.attacks.length, 1);
  assert.equal(belowHalf.attacks.length, 1);
  assert.equal(exactlyHalf.attacks.length, 1);
  assert.equal(belowHalf.attacks[0].amount, 3);
  assert.equal(exactlyHalf.attacks[0].amount, 3);
});

test('Vernichtet ein durchgehender Elefant eine eigene Einheit, bekommt niemand dafür EP', () => {
  const state = createNumidianState(1204);
  const elephant = state.units.find((unit) => unit.unitKey === 'numidia_elephant');
  const friendly = state.units.find((unit) => unit.unitKey === 'numidia_archer');
  const roman = makeClassRosterUnit(state, 'player', 'heavy', 4, 3, 0, { range: 0, movement: 0 });
  elephant.row = 3;
  elephant.col = 3;
  elephant.hp = 5;
  friendly.row = 3;
  friendly.col = 2;
  friendly.hp = 2;
  friendly.range = 0;
  friendly.movement = 0;
  state.units = [elephant, friendly, roman];
  const events = resolveFirstRound(state);
  assert.equal(elephant.rampageActive, true);
  assert.equal(friendly.hp <= 0, true);
  assert.equal(events.some((event) => event.type === 'death' && event.unitId === friendly.id), true);
  assert.equal(events.some((event) => event.type === 'experience' && event.targetId === friendly.id), false);
  assert.equal(state.units.every((unit) => unit.xp === 0), true);
});

test('Elefanten zählen als Kavallerie für Escort und für den Reiterbonus', () => {
  const state = createNumidianState(1205);
  const runner = state.units.find((unit) => unit.unitKey === 'numidia_runner');
  const elephant = state.units.find((unit) => unit.unitKey === 'numidia_elephant');
  const distantHeavy = makeClassRosterUnit(state, 'player', 'heavy', 11, 9, 0, { range: 0, movement: 0 });
  runner.row = 3;
  runner.col = 2;
  elephant.row = 3;
  elephant.col = 3;
  state.units = [runner, elephant, distantHeavy];
  resolveFirstRound(state);
  assert.equal(runner.escortActive, true);

  const heavyState = createNumidianState(1208);
  const heavyElephant = heavyState.units.find((unit) => unit.unitKey === 'numidia_elephant');
  const heavy = makeClassRosterUnit(heavyState, 'player', 'heavy', 4, 3);
  heavyElephant.row = 3;
  heavyElephant.col = 3;
  heavyState.units = [heavyElephant, heavy];
  const heavyEvents = resolveFirstRound(heavyState);
  assert.equal(heavyEvents.some((event) => event.type === 'attack' && event.attackerId === heavy.id && event.targetId === heavyElephant.id && event.amount === 3), true);

  const archerState = createNumidianState(1206);
  const archerElephant = archerState.units.find((unit) => unit.unitKey === 'numidia_elephant');
  const archer = makeClassRosterUnit(archerState, 'player', 'archer', 4, 3);
  archerElephant.row = 3;
  archerElephant.col = 3;
  archerState.units = [archerElephant, archer];
  const archerEvents = resolveFirstRound(archerState);
  assert.equal(archerEvents.some((event) => event.type === 'attack' && event.attackerId === archerElephant.id && event.targetId === archer.id && event.amount === 5), true);
});

test('Ein durchgehender Elefant zeigt PANIK und wackelt beim Angriff leicht', () => {
  const target = { fills: [], texts: [] };
  const context = new Proxy(target, {
    get(object, property) {
      if (property in object) {
        return object[property];
      }
      if (property === 'fillRect') {
        return (...args) => {
          object.fills.push({ color: object.fillStyle, args });
        };
      }
      if (property === 'measureText') {
        return (text) => {
          const match = /([\d.]+)px/.exec(object.font ?? '');
          const fontSize = match ? Number(match[1]) : 10;
          return { width: String(text).length * fontSize * 0.6 };
        };
      }
      if (property === 'fillText' || property === 'strokeText') {
        return (text) => {
          object.texts.push(String(text));
        };
      }
      return () => {};
    },
    set(object, property, value) {
      object[property] = value;
      return true;
    }
  });
  const renderer = new BoardRenderer({ width: 1024, height: 640, getContext: () => context });
  const state = createNumidianState(1207);
  const elephant = state.units.find((unit) => unit.unitKey === 'numidia_elephant');
  const roman = makeClassRosterUnit(state, 'player', 'heavy', 3, 2);
  elephant.row = 2;
  elephant.col = 2;
  elephant.hp = 5;
  elephant.rampageActive = false;
  state.phase = 'resolving';
  state.initiative = null;
  state.units = [elephant, roman];
  const attacks = [{ type: 'attack', attackerId: elephant.id, targetId: roman.id, amount: 3 }];
  renderer.render(state, { attacks, feedbackProgress: 0 });
  const elephantFill = () => target.fills.find((fill) => (
    fill.color === 'rgba(140, 180, 90, 0.18)' && fill.args[2] === 64 && fill.args[3] === 64
  ));
  const baselineX = elephantFill().args[0];
  target.fills = [];
  target.texts = [];
  renderer.render(state, { attacks, feedbackProgress: 0.25 });
  const wiggleX = elephantFill().args[0];
  const expectedDelta = -2.56 - Math.sin(0.25 * Math.PI) * 5;
  assert.ok(Math.abs((wiggleX - baselineX) - expectedDelta) < 0.00001);
  assert.equal(target.texts.includes('Elefant'), true);
  assert.equal(target.texts.includes('PANIK'), true);
});
