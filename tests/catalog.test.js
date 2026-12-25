import test from 'node:test';
import assert from 'node:assert/strict';
import { buildNavigation, marchPath } from '../src/battle.js';
import {
  BOONS,
  ENEMIES,
  ENEMY_START,
  FIELDS,
  NOTES,
  PACKS,
  ROSTERS,
  TRAINING,
  TRAINING_COST,
  UNITS
} from '../src/catalog.js';

test('41.1: Roster und Startheere verwenden bekannte Einheiten und gültige Größen', () => {
  assert.equal(ROSTERS.rome.length, 8);
  for (const [faction, roster] of Object.entries(ROSTERS)) {
    if (faction !== 'rome') assert.ok(roster.length === 4 || roster.length === 5, `${faction}: ${roster.length}`);
    for (const key of roster) assert.ok(UNITS[key], `${faction}: ${key} fehlt in UNITS`);
  }
  for (const pack of Object.values(PACKS)) {
    for (const key of pack.troops) assert.ok(UNITS[key], `${key} fehlt in UNITS`);
  }
  for (const [faction, troops] of Object.entries(ENEMY_START)) {
    for (const key of troops) assert.ok(UNITS[key], `${faction}: ${key} fehlt in UNITS`);
  }
});

test('41.2: Jede Einheit hat drei Notizen und eine gültige Ausbildungsliste', () => {
  assert.equal(Object.keys(UNITS).length, 38);
  assert.equal(Object.keys(BOONS).length, 13);
  assert.deepEqual(TRAINING_COST, [4, 6, 8]);
  for (const [key, unit] of Object.entries(UNITS)) {
    assert.equal(unit.key, key);
    assert.equal(NOTES[key]?.length, 3, `${key}: NOTES`);
    assert.ok(NOTES[key].every((text) => typeof text === 'string' && text.length > 0));
    assert.ok(Array.isArray(TRAINING[key]), `${key}: TRAINING fehlt`);
    if (key.startsWith('rome_')) assert.equal(TRAINING[key].length, 3, `${key}: römische Ausbildungen`);
    else assert.ok(TRAINING[key].length <= 2, `${key}: zu viele Ausbildungen`);
  }
});

test('41.3: Ausbildungsschlüssel sind eindeutig und Änderungen haben eine gültige Form', () => {
  for (const [unitKey, trainings] of Object.entries(TRAINING)) {
    const keys = trainings.map((training) => training.key);
    assert.equal(new Set(keys).size, keys.length, `${unitKey}: doppelter Ausbildungsschlüssel`);
    for (const training of trainings) {
      assert.equal(typeof training.name, 'string');
      assert.equal(typeof training.text, 'string');
      for (const change of Object.values(training.change)) {
        assert.equal(Array.isArray(change), true, `${unitKey}/${training.key}`);
        assert.equal(change.length, 2, `${unitKey}/${training.key}`);
        assert.ok(['x', '+', '='].includes(change[0]), `${unitKey}/${training.key}: ${change[0]}`);
      }
    }
  }
});

test('41.4: Jedes Startheer kostet höchstens 26 Denare', () => {
  const armies = [
    ...Object.entries(PACKS).map(([key, pack]) => [key, pack.troops]),
    ...Object.entries(ENEMY_START)
  ];
  for (const [key, troops] of armies) {
    const cost = troops.reduce((sum, unitKey) => sum + UNITS[unitKey].cost, 0);
    assert.ok(cost <= 26, `${key}: ${cost} Denare`);
  }
});

test('41.5: Schlachtfelder haben 16 Zeilen mit 16 erlaubten Zeichen', () => {
  for (const [faction, field] of Object.entries(FIELDS)) {
    assert.equal(field.rows.length, 16, faction);
    for (const row of field.rows) {
      assert.equal(row.length, 16, `${faction}: ${row}`);
      assert.match(row, /^[.WH~=f]{16}$/, `${faction}: ${row}`);
    }
  }
});

test('41.6: Fußtruppen und Reiter finden auf jedem Schlachtfeld einen Weg', () => {
  for (const [faction, field] of Object.entries(FIELDS)) {
    const nav = buildNavigation(field.rows);
    for (const mounted of [false, true]) {
      const path = marchPath(nav, mounted, { x: 8, y: 13.5 }, [{ x: 8, y: 2.5 }]);
      const last = path.at(-1);
      const distance = Math.hypot(last.x - 8, last.y - 2.5);
      assert.ok(distance <= 2, `${faction}, mounted=${mounted}: Restabstand ${distance}`);
    }
  }
});

test('41.7: Die Felder für die Feldzeichen sind überall frei', () => {
  for (const [faction, field] of Object.entries(FIELDS)) {
    for (const row of [0, 15]) {
      for (const col of [4, 11]) assert.equal(field.rows[row][col], '.', `${faction}: Reihe ${row}, Spalte ${col}`);
    }
  }
});

test('41.8: Jede Gegnerfraktion hat Feld, Metadaten und Startheer', () => {
  for (const faction of Object.keys(ROSTERS).filter((key) => key !== 'rome')) {
    assert.ok(FIELDS[faction], `${faction}: FIELDS`);
    assert.ok(ENEMIES[faction], `${faction}: ENEMIES`);
    assert.ok(ENEMY_START[faction], `${faction}: ENEMY_START`);
    assert.equal(typeof ENEMIES[faction].commander, 'string');
    assert.equal(typeof ENEMIES[faction].intro, 'string');
    assert.equal(typeof ENEMIES[faction].hint, 'string');
  }
});

test('41.9: Kontrollwerte der Einheiten stimmen', () => {
  assert.deepEqual(
    (({ cost, soldiers, hp, damage }) => ({ cost, soldiers, hp, damage }))(UNITS.rome_legionary),
    { cost: 3, soldiers: 10, hp: 14, damage: 3.2 }
  );
  assert.deepEqual(
    (({ cost, soldiers, hp, damage }) => ({ cost, soldiers, hp, damage }))(UNITS.rome_gallic_rider),
    { cost: 4, soldiers: 5, hp: 28, damage: 5.8 }
  );
  assert.deepEqual(
    (({ cost, soldiers, hp, damage }) => ({ cost, soldiers, hp, damage }))(UNITS.numidia_elephant),
    { cost: 6, soldiers: 2, hp: 95, damage: 8.5 }
  );
});
