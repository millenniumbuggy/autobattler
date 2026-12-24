import test from 'node:test';
import assert from 'node:assert/strict';
import { FACTION_ORDER, getFaction } from '../src/factions.js';
import { createCampaign, resolveCombatRound, rollInitiative, startBattle } from '../src/engine.js';
import { BoardRenderer, SPRITES } from '../src/renderer.js';
import { UNITS } from '../src/units.js';
import { makeClassRosterUnit, makeRosterUnit } from './helpers.js';

const PONTUS_UNITS = {
  pontus_javelin: ['Pontische Speerwerfer', 'Speerwerfer', 'light', 7, 2, 2, 1, { id: 'skirmish' }, 3],
  pontus_phalanx: ['Pontische Phalanx', 'Phalangit', 'heavy', 11, 3, 1, 1, { id: 'brace' }, 4],
  pontus_archer: ['Bosporanische Bogenschützen', 'Bosporaner', 'archer', 6, 2, 3, 1, null, 3],
  pontus_scythed_chariot: ['Sichelwagen', 'Sichelwagen', 'cavalry', 5, 5, 1, 2, { id: 'scythe' }, 2]
};

function createPontusState(seed = 1101) {
  const state = createCampaign({ seed, enemyFaction: 'pontus' });
  const chariot = state.units.find((unit) => unit.unitKey === 'pontus_scythed_chariot');
  chariot.row = 3;
  chariot.col = 3;
  return { state, chariot };
}

function resolveFirstRound(state) {
  rollInitiative(state);
  startBattle(state);
  return resolveCombatRound(state);
}

test('Pontische Einheiten, Höchstzahlen, Metadaten und Startaufstellung entsprechen dem Auftrag', () => {
  assert.deepEqual(FACTION_ORDER.slice(0, 5), ['gauls', 'germans', 'britons', 'pompeians', 'pontus']);
  for (const [key, expected] of Object.entries(PONTUS_UNITS)) {
    const definition = UNITS[key];
    assert.ok(definition, key);
    assert.equal(definition.faction, 'pontus');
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
  const faction = getFaction('pontus');
  assert.equal(faction.name, 'Pontier');
  assert.equal(faction.adjective, 'pontische');
  assert.equal(faction.land, 'Pontos');
  assert.equal(faction.commander, 'Pharnakes II.');
  assert.equal(faction.years, '47 v. Chr.');
  assert.equal(faction.theatre, 'Zela');
  assert.equal(faction.difficulty, 2);
  assert.deepEqual(faction.palette, { P: '#7d3f86', M: '#d0b45c', W: '#c9956a', B: '#5a3b2a' });
  assert.equal(faction.intro, 'Pharnakes greift an, während deine Männer noch schanzen. Vor seiner Linie rollen Sichelwagen.');
  assert.equal(faction.hint, 'Sichelwagen treffen auch die Nachbarn ihres Ziels. Stelle deine Einheiten mit Lücken auf.');
  assert.deepEqual(faction.limits, Object.fromEntries(Object.entries(PONTUS_UNITS).map(([key, values]) => [key, values[8]])));
  assert.deepEqual(faction.army.map((slot) => [slot.unit, slot.row, slot.col]), [
    ['pontus_archer', 0, 5],
    ['pontus_archer', 0, 6],
    ['pontus_scythed_chariot', 2, 3],
    ['pontus_scythed_chariot', 2, 8],
    ['pontus_phalanx', 1, 4],
    ['pontus_phalanx', 1, 5],
    ['pontus_phalanx', 1, 6],
    ['pontus_javelin', 2, 5]
  ]);
});

test('Ein Sichelwagen ist nach seinem ersten Angriff vernichtet', () => {
  const { state, chariot } = createPontusState();
  const roman = makeClassRosterUnit(state, 'player', 'heavy', 4, 3);
  state.units = [chariot, roman];
  const events = resolveFirstRound(state);
  assert.equal(chariot.hasAttacked, true);
  assert.equal(chariot.hp, 0);
  assert.equal(chariot.destroyedByScythe, true);
  assert.equal(events.some((event) => event.type === 'death' && event.unitId === chariot.id), true);
  assert.equal(roman.hp, 3);
});

test('Zwei Gegner mit einem freien Feld dazwischen werden nicht beide getroffen', () => {
  const { state, chariot } = createPontusState(1102);
  const mainTarget = makeClassRosterUnit(state, 'player', 'heavy', 4, 3);
  const distantTarget = makeClassRosterUnit(state, 'player', 'archer', 4, 5);
  state.units = [chariot, mainTarget, distantTarget];
  const events = resolveFirstRound(state);
  const chariotAttacks = events.filter((event) => event.type === 'attack' && event.attackerId === chariot.id);
  assert.deepEqual(chariotAttacks.map((event) => event.targetId), [mainTarget.id]);
  assert.equal(mainTarget.hp, 3);
  assert.equal(distantTarget.hp, 5);
});

test('Sterben die letzten Gegner nur durch ihre eigenen Sichelräder, gewinnt Rom durch Vernichtung', () => {
  const { state, chariot } = createPontusState(1103);
  const roman = makeRosterUnit(state, 'player', 'heavy', 4, 3, 0, {
    unitKey: 'rome_fourth_line',
    ability: { id: 'brace' },
    range: 0,
    movement: 0
  });
  state.units = [chariot, roman];
  const events = resolveFirstRound(state);
  assert.equal(events.some((event) => event.type === 'attack' && event.attackerId === roman.id), false);
  assert.equal(chariot.destroyedByScythe, true);
  assert.equal(chariot.hp, 0);
  assert.equal(roman.hp, 6);
  assert.equal(state.phase, 'gameover');
  assert.equal(state.winner, 'player');
  assert.equal(state.winReason, 'annihilation');
});

test('Sichelwagen erzeugen Pfeile zu jedem Getroffenen und Trümmer auf ihrem Feld', () => {
  const target = { lines: 0, fills: [], texts: [] };
  const context = new Proxy(target, {
    get(object, property) {
      if (property in object) {
        return object[property];
      }
      if (property === 'lineTo') {
        return () => {
          object.lines += 1;
        };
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
  const { state, chariot } = createPontusState(1104);
  const firstTarget = makeClassRosterUnit(state, 'player', 'heavy', 3, 3);
  const secondTarget = makeClassRosterUnit(state, 'player', 'archer', 3, 4);
  chariot.row = 2;
  chariot.hp = 0;
  chariot.destroyedByScythe = true;
  state.phase = 'resolving';
  state.initiative = null;
  state.units = [chariot, firstTarget, secondTarget];
  const attacks = [firstTarget, secondTarget].map((unit) => ({
    type: 'attack',
    attackerId: chariot.id,
    targetId: unit.id,
    amount: 5
  }));
  renderer.render(state, { attacks, debris: [{ unitId: chariot.id }], feedbackProgress: 1 });
  assert.equal(target.lines, 34);
  const debris = target.fills.slice(-3);
  assert.deepEqual(debris.map((fill) => fill.color), ['#d0b45c', '#d0b45c', '#5a3b2a']);
  const expected = [
    [844.8, 227.2, 12.8, 7.68],
    [871.68, 211.2, 8.96, 12.8],
    [858.88, 235.52, 17.92, 7.68]
  ];
  for (let index = 0; index < expected.length; index += 1) {
    for (let part = 0; part < 4; part += 1) {
      assert.ok(Math.abs(debris[index].args[part] - expected[index][part]) < 0.00001);
    }
  }
});
