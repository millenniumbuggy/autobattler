import test from 'node:test';
import assert from 'node:assert/strict';
import { FACTION_ORDER, getFaction } from '../src/factions.js';
import { createCampaign, resolveCombatRound, rollInitiative, startBattle } from '../src/engine.js';
import { SPRITES } from '../src/renderer.js';
import { UNITS } from '../src/units.js';
import { makeRosterUnit } from './helpers.js';

const POMPEIAN_UNITS = {
  pompey_thracian: ['Thrakische Söldner', 'Thraker', 'light', 7, 2, 2, 1, { id: 'skirmish' }, 3],
  pompey_legionary: ['Pompeianische Legionäre', 'Legionär', 'heavy', 10, 3, 1, 1, { id: 'salvo', bonus: 1 }, 4],
  pompey_archer: ['Östliche Bogenschützen', 'Bogenschütze', 'archer', 5, 2, 3, 1, null, 3],
  pompey_rider: ['Reiter des Labienus', 'Pomp. Reiter', 'cavalry', 7, 3, 1, 2, { id: 'charge', bonus: 2 }, 3]
};

function resolveRiderAgainst(unitKey) {
  const state = createCampaign({ seed: 1001, enemyFaction: 'pompeians' });
  const rider = state.units.find((unit) => unit.unitKey === 'pompey_rider');
  const definition = UNITS[unitKey];
  const roman = makeRosterUnit(state, 'player', definition.type, 6, 3, 0, {
    unitKey,
    ability: definition.ability ? { ...definition.ability } : null
  });
  rider.row = 3;
  rider.col = 3;
  state.units = [rider, roman];
  rollInitiative(state);
  startBattle(state);
  const events = resolveCombatRound(state);
  const attack = events.find((event) => event.type === 'attack' && event.attackerId === rider.id);
  return {
    amount: attack.amount,
    explanation: attack.explanation,
    moved: rider.movedThisRound,
    riderHp: rider.hp,
    romanHp: roman.hp
  };
}

test('Pompeianische Einheiten, Höchstzahlen, Metadaten und Startaufstellung entsprechen dem Auftrag', () => {
  assert.deepEqual(FACTION_ORDER.slice(0, 4), ['gauls', 'germans', 'britons', 'pompeians']);
  for (const [key, expected] of Object.entries(POMPEIAN_UNITS)) {
    const definition = UNITS[key];
    assert.ok(definition, key);
    assert.equal(definition.faction, 'pompeians');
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
  const faction = getFaction('pompeians');
  assert.equal(faction.name, 'Pompeianer');
  assert.equal(faction.adjective, 'pompeianische');
  assert.equal(faction.land, 'Pompeius');
  assert.equal(faction.commander, 'Gnaeus Pompeius Magnus');
  assert.equal(faction.years, '48 v. Chr.');
  assert.equal(faction.theatre, 'Pharsalos');
  assert.equal(faction.difficulty, 3);
  assert.deepEqual(faction.palette, { P: '#d8d0bd', M: '#9aa3a8', W: '#d7a06b', B: '#5f4630' });
  assert.notEqual(faction.palette.P, getFaction('rome').palette.P);
  assert.equal(faction.intro, 'Pompeius war dein Verbündeter. Jetzt setzt er alles auf die Reiterei an deiner rechten Flanke.');
  assert.equal(faction.hint, 'Stelle die vierte Linie gegen die Reiter. Speerwall nimmt ihnen den Ansturm.');
  assert.deepEqual(faction.limits, Object.fromEntries(Object.entries(POMPEIAN_UNITS).map(([key, values]) => [key, values[8]])));
  assert.deepEqual(faction.army.map((slot) => [slot.unit, slot.row, slot.col]), [
    ['pompey_archer', 1, 8],
    ['pompey_rider', 2, 9],
    ['pompey_rider', 2, 8],
    ['pompey_rider', 1, 9],
    ['pompey_legionary', 1, 4],
    ['pompey_legionary', 1, 5],
    ['pompey_legionary', 1, 6],
    ['pompey_thracian', 2, 2]
  ]);
});

test('Der Ansturm gibt +2; der Speerwall hebt Ansturm und Reiterbonus auf', () => {
  const againstLegionary = resolveRiderAgainst('rome_legionary');
  const againstFourthLine = resolveRiderAgainst('rome_fourth_line');
  assert.equal(againstLegionary.moved, true);
  assert.equal(againstFourthLine.moved, true);
  assert.equal(againstLegionary.amount, 7);
  assert.equal(againstFourthLine.amount, 3);
  assert.deepEqual(againstLegionary.explanation.filter((entry) => entry.key === 'charge').map((entry) => entry.value), [2]);
  assert.deepEqual(againstLegionary.explanation.filter((entry) => entry.key === 'cavalry-foot').map((entry) => entry.value), [2]);
  assert.equal(againstFourthLine.explanation.some((entry) => ['charge', 'cavalry-foot'].includes(entry.key)), false);
  assert.deepEqual([againstLegionary.riderHp, againstLegionary.romanHp], [3, 3]);
  assert.deepEqual([againstFourthLine.riderHp, againstFourthLine.romanHp], [2, 8]);
});
