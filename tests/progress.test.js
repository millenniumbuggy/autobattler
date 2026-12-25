import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCampaign } from '../src/campaign.js';
import { emptyStore, loadStore, saveStore } from '../src/storage.js';
import { foeVeterans, recordCampaign, veteranCandidates, veteranName, veteranSlots } from '../src/progress.js';

function memoryStorage() {
  const data = new Map();
  return {
    getItem(key) { return data.has(key) ? data.get(key) : null; },
    setItem(key, value) { data.set(key, String(value)); }
  };
}

function completed(enemy = 'gauls', winner = 0, difficulty = 'normal', battle = 7) {
  return { enemy, winner, difficulty, battle, over: true };
}

test('47.1: Veteranenslots zählen jeden besiegten Gegner nur einmal', () => {
  assert.equal(veteranSlots({}), 0);
  assert.equal(veteranSlots({ gauls: { won: 1 } }), 1);
  assert.equal(veteranSlots({ gauls: { won: 8 } }), 1);
  assert.equal(veteranSlots({ gauls: { won: 1 }, germans: { won: 2 } }), 1);
  assert.equal(veteranSlots({ gauls: { won: 1 }, germans: { won: 1 }, britons: { won: 1 } }), 2);
  assert.equal(veteranSlots({ gauls: { won: 0 }, germans: { won: 1 }, britons: { won: 1 }, pontus: { won: 1 } }), 2);
});

test('47.2: Höchstens drei verschiedene Kandidaten, nach Kills und Alter', () => {
  const troops = [
    { id: 5, key: 'rome_javelin', kills: 4 },
    { id: 2, key: 'rome_legionary', kills: 9 },
    { id: 7, key: 'rome_legionary', kills: 9 },
    { id: 1, key: 'rome_cretan_archer', kills: 9 },
    { id: 3, key: 'rome_gallic_rider', kills: 2 },
    { id: 4, key: 'rome_balearic_slinger', kills: 1 }
  ];
  const candidates = veteranCandidates({ sides: [{ troops }] });
  assert.equal(candidates.length, 3);
  assert.deepEqual(candidates.map((troop) => troop.id), [1, 2, 5]);
  assert.equal(new Set(candidates.map((troop) => troop.key)).size, 3);
});

test('47.3: Veteranennamen sind eindeutig und erhalten bei Erschöpfung II', () => {
  assert.equal(veteranName('heavy', []), 'Pullos Männer');
  assert.equal(veteranName('light', []), 'Balventius\' Schar');
  assert.equal(veteranName('archer', []), 'Kydons Schützen');
  assert.equal(veteranName('cavalry', []), 'Volusenus\' Reiter');
  const veterans = [
    { name: 'Pullos Männer' },
    { name: 'Vorenus\' Männer' },
    { name: 'Die Sechste Kohorte' },
    { name: 'Scaevas Kohorte' }
  ];
  assert.equal(veteranName('heavy', veterans), 'Pullos Männer II');
  assert.equal(veteranName('heavy', [...veterans, { name: 'Pullos Männer II' }]), 'Pullos Männer III');
});

test('47.4: Leichte Gegner haben keine, normale gleich viele und schwere einen Veteranen mehr', () => {
  assert.equal(foeVeterans('easy', 2), 0);
  assert.equal(foeVeterans('normal', 2), 2);
  assert.equal(foeVeterans('hard', 2), 3);
});

test('47.5: Schwerer Sieg schlägt normalen Sieg, Niederlage ändert best nicht', () => {
  const progress = {};
  recordCampaign(progress, { ...completed(), over: false });
  assert.deepEqual(progress, {});
  recordCampaign(progress, completed('gauls', 0, 'normal', 5));
  recordCampaign(progress, completed('gauls', 0, 'hard', 9));
  assert.deepEqual(progress.gauls.best, { difficulty: 'hard', battles: 9 });
  assert.equal(progress.gauls.won, 2);
  recordCampaign(progress, completed('gauls', 1, 'easy', 3));
  assert.equal(progress.gauls.lost, 1);
  assert.deepEqual(progress.gauls.best, { difficulty: 'hard', battles: 9 });
  recordCampaign(progress, completed('gauls', 0, 'hard', 8));
  assert.deepEqual(progress.gauls.best, { difficulty: 'hard', battles: 8 });
});

test('47.6: Zwei Veteranen erzeugen auf Normal je zwei römische und gegnerische Stufe-2-Trupps', () => {
  const veterans = [
    { key: 'rome_legionary', name: 'Pullos Männer' },
    { key: 'rome_cretan_archer', name: 'Kydons Schützen' }
  ];
  const state = createCampaign({ enemy: 'gauls', pack: 'legion', seed: 2, veterans, foeVeterans: foeVeterans('normal', veterans.length) });
  assert.equal(state.sides[0].troops.filter((troop) => troop.level === 2).length, 2);
  assert.equal(state.sides[1].troops.filter((troop) => troop.level === 2).length, 2);
});

test('47.7: Gewählter Veteran übersteht Speichern und Laden', () => {
  const storage = memoryStorage();
  const store = emptyStore();
  store.veterans.push({ key: 'rome_legionary', name: 'Pullos Männer' });
  assert.equal(saveStore(store, storage), true);
  const loaded = loadStore(storage);
  assert.deepEqual(loaded.veterans, store.veterans);
  const state = createCampaign({ enemy: 'gauls', pack: 'legion', seed: 2, veterans: loaded.veterans, foeVeterans: foeVeterans('normal', loaded.veterans.length) });
  assert.equal(state.sides[0].troops.filter((troop) => troop.level === 2).length, 1);
});

test('47.8: Fortschritt ist DOM-frei und die App bindet Auswahl und Speichern ein', () => {
  const progress = readFileSync(new URL('../src/progress.js', import.meta.url), 'utf8');
  assert.doesNotMatch(progress, /document|window|localStorage|Math\.random|\bDate\b/);
  const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  for (const name of ['recordCampaign', 'veteranCandidates', 'veteranSlots', 'veteranName', 'foeVeterans']) assert.ok(app.includes(name), name);
  assert.ok(app.includes('Wer begleitet dich in den nächsten Feldzug?'));
  assert.ok(app.includes('Wen ersetzen sie?'));
  assert.ok(app.includes('Alles behalten'));
  assert.ok(app.includes('Caesar hat alle besiegt!'));
  assert.ok(app.includes('besiegt auf ${LEVELS[record.best.difficulty].name} in ${record.best.battles}'));
  assert.ok(app.includes('foeVeterans: foeVeterans(menu.difficulty, veterans.length)'));
  assert.ok(app.includes('saveStore(database); confirm'));
});
