import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ROMAN_CLASS_MAX,
  ROMAN_CLASS_MIN,
  getStandardFormation
} from '../src/data.js';
import {
  createCampaign,
  prepareNextBattle,
  setUnitLoadout
} from '../src/engine.js';

const TYPE_ORDER = ['light', 'heavy', 'archer', 'cavalry'];

function makeArmy(counts) {
  return TYPE_ORDER.flatMap((type) => Array.from({ length: counts[type] }, (_, index) => ({
    id: `${type}-${index + 1}`,
    type
  })));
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

test('Freie Armee 1: ein Kavallerieplatz wird eine Legion und behält ID, EP und Feld', () => {
  const state = createCampaign({ seed: 2201 });
  const rosterUnit = state.roster.player.find((unit) => unit.id === 'player-cavalry-1');
  const active = state.units.find((unit) => unit.id === rosterUnit.id);
  Object.assign(rosterUnit, { xp: 50, level: 3, kills: 2 });
  Object.assign(active, { xp: 50, level: 3, kills: 2 });
  const position = { row: active.row, col: active.col };
  const result = setUnitLoadout(state, rosterUnit.id, 'rome_legionary');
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

test('Freie Armee 2: die fünfte schwere Einheit und der Verlust der letzten Klasse werden abgelehnt', () => {
  const state = createCampaign({ seed: 2202 });
  setUnitLoadout(state, 'player-light-1', 'rome_legionary');
  setUnitLoadout(state, 'player-archer-1', 'rome_legionary');
  assertErrorMessage(
    () => setUnitLoadout(state, 'player-cavalry-1', 'rome_legionary'),
    'Höchstens vier Einheiten je Klasse.'
  );
  assertErrorMessage(
    () => setUnitLoadout(state, 'player-light-2', 'rome_gallic_rider'),
    'Jede Klasse braucht mindestens eine Einheit.'
  );
});

test('Freie Armee 3: ab Partie 2 ist ein Klassenwechsel genau einmal und rücknehmbar', () => {
  const state = createCampaign({ seed: 2203 });
  beginSecondBattle(state);
  setUnitLoadout(state, 'player-cavalry-1', 'rome_legionary');
  assert.deepEqual(state.loadoutChange, {
    unitId: 'player-cavalry-1',
    from: 'rome_gallic_rider',
    to: 'rome_legionary'
  });
  assertErrorMessage(
    () => setUnitLoadout(state, 'player-cavalry-1', 'rome_fourth_line'),
    'Ab Partie 2 ist nur ein Platztausch erlaubt. Nimm den bestehenden Tausch zuerst zurück.'
  );
  assertErrorMessage(
    () => setUnitLoadout(state, 'player-light-1', 'rome_antesignani'),
    'Ab Partie 2 ist nur ein Platztausch erlaubt. Nimm den bestehenden Tausch zuerst zurück.'
  );
  setUnitLoadout(state, 'player-cavalry-1', 'rome_gallic_rider');
  assert.equal(state.loadoutChange, null);
  assert.equal(state.roster.player.find((unit) => unit.id === 'player-cavalry-1').type, 'cavalry');
  setUnitLoadout(state, 'player-light-1', 'rome_legionary');
  assert.equal(state.loadoutChange.unitId, 'player-light-1');
});

test('Freie Armee 4: die Standardaufstellung mit 2/2/2/2 entspricht den vorgesehenen Feldern', () => {
  const formation = getStandardFormation(makeArmy({ light: 2, heavy: 2, archer: 2, cavalry: 2 }));
  assertPositions(formation, {
    'light-1': [13, 3],
    'light-2': [13, 6],
    'heavy-1': [14, 4],
    'heavy-2': [14, 5],
    'archer-1': [15, 4],
    'archer-2': [15, 5],
    'cavalry-1': [14, 3],
    'cavalry-2': [14, 6]
  });
});

test('Freie Armee 5: vier Schwere und eine Kavallerie stehen lückenlos um das Zentrum', () => {
  const formation = getStandardFormation(makeArmy({ light: 1, heavy: 4, archer: 2, cavalry: 1 }));
  assertPositions(formation, {
    'light-1': [13, 3],
    'heavy-1': [14, 3],
    'heavy-2': [14, 4],
    'heavy-3': [14, 5],
    'heavy-4': [14, 6],
    'archer-1': [15, 4],
    'archer-2': [15, 5],
    'cavalry-1': [14, 2]
  });
});

test('Freie Armee 6: drei Fernkämpfer und zwei Reiter umgeben eine einzelne schwere Einheit', () => {
  const formation = getStandardFormation(makeArmy({ light: 2, heavy: 1, archer: 3, cavalry: 2 }));
  assertPositions(formation, {
    'light-1': [13, 3],
    'light-2': [13, 6],
    'heavy-1': [14, 4],
    'archer-1': [15, 3],
    'archer-2': [15, 4],
    'archer-3': [15, 5],
    'cavalry-1': [14, 3],
    'cavalry-2': [14, 5]
  });
});

test('Freie Armee 7: alle 31 erlaubten Verteilungen erhalten acht verschiedene gültige Felder', () => {
  assert.equal(ROMAN_CLASS_MIN, 1);
  assert.equal(ROMAN_CLASS_MAX, 4);
  let distributions = 0;
  for (let light = ROMAN_CLASS_MIN; light <= ROMAN_CLASS_MAX; light += 1) {
    for (let heavy = ROMAN_CLASS_MIN; heavy <= ROMAN_CLASS_MAX; heavy += 1) {
      for (let archer = ROMAN_CLASS_MIN; archer <= ROMAN_CLASS_MAX; archer += 1) {
        const cavalry = 8 - light - heavy - archer;
        if (cavalry < ROMAN_CLASS_MIN || cavalry > ROMAN_CLASS_MAX) {
          continue;
        }
        distributions += 1;
        const formation = getStandardFormation(makeArmy({ light, heavy, archer, cavalry }));
        const positions = [...formation.values()];
        assert.equal(formation.size, 8);
        assert.equal(new Set(positions.map((position) => `${position.row}:${position.col}`)).size, 8);
        assert.equal(positions.every((position) => position.row >= 13 && position.row <= 15), true);
        assert.equal(positions.every((position) => position.col >= 0 && position.col < 10), true);
      }
    }
  }
  assert.equal(distributions, 31);
});
