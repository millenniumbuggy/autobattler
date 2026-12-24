import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KADER_SIZE,
  ROMAN_CLASS_MAX,
  ROMAN_CLASS_MIN,
  SIDES
} from '../src/data.js';
import { createOrderCandidate } from '../src/orders-of-battle.js';
import {
  createCampaign,
  prepareNextBattle,
  setCadreUnit
} from '../src/engine.js';

const TYPE_ORDER = ['light', 'heavy', 'archer', 'cavalry'];

function makeArmy(counts) {
  return TYPE_ORDER.flatMap((type) => Array.from({ length: counts[type] }, (_, index) => ({
    id: `${type}-${index + 1}`,
    type
  })));
}

function formationFor(units) {
  const candidate = createOrderCandidate('line', units, { side: SIDES.PLAYER });
  return new Map(candidate.assignments.map((assignment) => [
    assignment.unitId,
    { row: assignment.row, col: assignment.col }
  ]));
}

function assertPositions(formation, expected) {
  assert.equal(formation.size, Object.keys(expected).length);
  for (const [id, position] of Object.entries(expected)) {
    assert.deepEqual(formation.get(id), { row: position[0], col: position[1] }, id);
  }
}

function assertErrorMessage(callback, message) {
  assert.throws(callback, (error) => error.message === message);
}

function beginSecondBattle(state) {
  state.phase = 'gameover';
  state.campaignOver = false;
  prepareNextBattle(state);
  assert.equal(state.battleNumber, 2);
}

test('Freier Kader 1: ein Kavallerieplatz wird eine Legion und behält ID, EP und Feld', () => {
  const state = createCampaign({ seed: 2201 });
  const rosterUnit = state.roster.player.find((unit) => unit.id === 'player-cavalry-1');
  const active = state.units.find((unit) => unit.id === rosterUnit.id);
  Object.assign(rosterUnit, { xp: 50, level: 3, kills: 2 });
  Object.assign(active, { xp: 50, level: 3, kills: 2 });
  const position = { row: active.row, col: active.col };
  const result = setCadreUnit(state, rosterUnit.id, 'rome_legionary');
  assert.equal(result.changed, true);
  assert.equal(rosterUnit.id, 'player-cavalry-1');
  assert.equal(active.id, 'player-cavalry-1');
  assert.equal(rosterUnit.type, 'heavy');
  assert.equal(active.type, 'heavy');
  assert.equal(rosterUnit.unitKey, 'rome_legionary');
  assert.equal(active.unitKey, 'rome_legionary');
  assert.deepEqual({ row: active.row, col: active.col }, position);
  assert.deepEqual([active.xp, active.level, active.kills], [50, 3, 2]);
  assert.deepEqual([rosterUnit.xp, rosterUnit.level, rosterUnit.kills], [50, 3, 2]);
});

test('Freier Kader 2: die sechste schwere Einheit und der Verlust der letzten Klasse werden abgelehnt', () => {
  const state = createCampaign({ seed: 2202 });
  setCadreUnit(state, 'player-light-1', 'rome_legionary');
  setCadreUnit(state, 'player-archer-1', 'rome_legionary');
  assertErrorMessage(
    () => setCadreUnit(state, 'player-cavalry-1', 'rome_legionary'),
    'Höchstens fünf Einheiten je Klasse.'
  );
  setCadreUnit(state, 'player-light-2', 'rome_gallic_rider');
  assertErrorMessage(
    () => setCadreUnit(state, 'player-light-3', 'rome_gallic_rider'),
    'Jede Klasse braucht mindestens eine Einheit.'
  );
});

test('Freier Kader 3: ab Partie 2 ist jeder Kaderumbau gesperrt', () => {
  const state = createCampaign({ seed: 2203 });
  beginSecondBattle(state);
  const before = state.roster.player.map((unit) => unit.unitKey);
  assertErrorMessage(
    () => setCadreUnit(state, 'player-cavalry-1', 'rome_legionary'),
    'Der Kader kann nur vor dem Wurf von Partie 1 umgebaut werden.'
  );
  assert.deepEqual(state.roster.player.map((unit) => unit.unitKey), before);
  assert.equal(state.roster.player.length, 12);
});

test('Freie Armee 4: die Schlachtlinie mit 2/2/2/2 entspricht den vorgesehenen Feldern', () => {
  const formation = formationFor(makeArmy({ light: 2, heavy: 2, archer: 2, cavalry: 2 }));
  assertPositions(formation, {
    'cavalry-1': [13, 2],
    'heavy-1': [13, 3],
    'heavy-2': [13, 4],
    'light-1': [13, 5],
    'light-2': [13, 6],
    'cavalry-2': [13, 7],
    'archer-1': [14, 4],
    'archer-2': [14, 5]
  });
});

test('Freie Armee 5: vier Schwere und eine Kavallerie werden nach der Wunschreihenfolge eingeordnet', () => {
  const formation = formationFor(makeArmy({ light: 1, heavy: 4, archer: 2, cavalry: 1 }));
  assertPositions(formation, {
    'cavalry-1': [13, 2],
    'heavy-1': [13, 3],
    'heavy-2': [13, 4],
    'heavy-3': [13, 5],
    'heavy-4': [13, 6],
    'light-1': [13, 7],
    'archer-1': [14, 4],
    'archer-2': [14, 5]
  });
});

test('Freie Armee 6: drei Fernkämpfer und zwei Reiter folgen denselben Platzregeln', () => {
  const formation = formationFor(makeArmy({ light: 2, heavy: 1, archer: 3, cavalry: 2 }));
  assertPositions(formation, {
    'cavalry-1': [13, 2],
    'heavy-1': [13, 3],
    'light-1': [13, 4],
    'light-2': [13, 5],
    'cavalry-2': [13, 6],
    'archer-1': [13, 7],
    'archer-2': [14, 4],
    'archer-3': [14, 5]
  });
});

test('Freie Armee 7: alle 165 Feldverteilungen erhalten acht verschiedene gültige Felder ohne Klassengrenze', () => {
  assert.equal(KADER_SIZE, 12);
  assert.equal(ROMAN_CLASS_MIN, 1);
  assert.equal(ROMAN_CLASS_MAX, 5);
  let distributions = 0;
  for (let light = 0; light <= 8; light += 1) {
    for (let heavy = 0; heavy <= 8 - light; heavy += 1) {
      for (let archer = 0; archer <= 8 - light - heavy; archer += 1) {
        const cavalry = 8 - light - heavy - archer;
        distributions += 1;
        const formation = formationFor(makeArmy({ light, heavy, archer, cavalry }));
        const positions = [...formation.values()];
        assert.equal(formation.size, 8);
        assert.equal(new Set(positions.map((position) => `${position.row}:${position.col}`)).size, 8);
        assert.equal(positions.every((position) => position.row >= 13 && position.row <= 15), true);
        assert.equal(positions.every((position) => Number.isInteger(position.col) && position.col >= 0 && position.col < 10), true);
      }
    }
  }
  assert.equal(distributions, 165);
});
