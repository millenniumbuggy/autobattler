import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCampaign } from '../src/campaign.js';
import { emptyStore, loadStore, saveStore, validCampaign } from '../src/storage.js';

const KEY = 'caesars-feldzug-2';
const OLD_KEY = 'caesars-feldzuege-v1';

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem(key) { return data.has(key) ? data.get(key) : null; },
    setItem(key, value) { data.set(key, String(value)); },
    removeItem(key) { data.delete(key); }
  };
}

function validStore() {
  const store = emptyStore();
  store.campaign = createCampaign({ enemy: 'gauls', pack: 'legion', seed: 2 });
  store.progress.gauls = { won: 2, lost: 1, best: { difficulty: 'normal', battles: 8 } };
  store.veterans = [{ key: 'rome_legionary', name: 'Aulus' }, { key: 'rome_gallic_rider', name: 'Boudicca' }];
  store.settings = { speed: 4, muted: true, hints: false, seen: ['place'] };
  return store;
}

test('46.1: Speichern und Laden ergibt denselben Stand', () => {
  const storage = memoryStorage();
  const store = validStore();
  assert.equal(saveStore(store, storage), true);
  assert.deepEqual(loadStore(storage), store);
});

test('46.2: Kaputtes JSON, null, eine Zahl und Version 99 ergeben emptyStore', () => {
  for (const raw of ['{', 'null', '7', JSON.stringify({ version: 99 })]) {
    assert.deepEqual(loadStore(memoryStorage({ [KEY]: raw })), emptyStore());
  }
  assert.deepEqual(loadStore(memoryStorage()), emptyStore());
});

test('46.3: Ungültige Feldzüge werden zu null, Fortschritt und Veteranen bleiben', () => {
  const store = validStore();
  const raw = JSON.stringify(store);
  const mutations = [
    (campaign) => { campaign.enemy = 'unbekannt'; },
    (campaign) => { campaign.sides[0].troops[0].level = 5; },
    (campaign) => { campaign.sides[0].troops[0].col = 99; }
  ];
  for (const mutate of mutations) {
    const candidate = JSON.parse(raw);
    mutate(candidate.campaign);
    assert.equal(validCampaign(candidate.campaign), false);
    const storage = memoryStorage({ [KEY]: JSON.stringify(candidate) });
    const loaded = loadStore(storage);
    assert.equal(loaded.campaign, null);
    assert.deepEqual(loaded.progress, store.progress);
    assert.deepEqual(loaded.veterans, store.veterans);
  }
});

test('46.4: Unbekannte und überzählige Veteranen werden entfernt', () => {
  const store = validStore();
  store.veterans = [
    { key: 'rome_legionary', name: 'Aulus' },
    { key: 'unbekannt', name: 'X' },
    { key: 'rome_gallic_rider', name: 'Boudicca' },
    { key: 'rome_javelin', name: 'Caius' }
  ];
  const loaded = loadStore(memoryStorage({ [KEY]: JSON.stringify(store) }));
  assert.deepEqual(loaded.veterans, [
    { key: 'rome_legionary', name: 'Aulus' },
    { key: 'rome_gallic_rider', name: 'Boudicca' }
  ]);
});

test('46.5: Lese-, Schreib- und Serialisierungsfehler werden abgefangen', () => {
  const broken = {
    getItem() { throw new Error('lesen'); },
    setItem() { throw new Error('schreiben'); }
  };
  assert.doesNotThrow(() => loadStore(broken));
  assert.deepEqual(loadStore(broken), emptyStore());
  assert.equal(saveStore(emptyStore(), broken), false);
  const circular = {};
  circular.self = circular;
  assert.equal(saveStore(circular, memoryStorage()), false);
});

test('46.6: Der alte Speicherstand migriert nur den Fortschritt und bleibt liegen', () => {
  const old = JSON.stringify({ progress: { factions: { gauls: { defeated: true }, germans: { defeated: false } } }, campaign: { enemy: 'gauls' } });
  const storage = memoryStorage({ [OLD_KEY]: old });
  const loaded = loadStore(storage);
  assert.equal(loaded.progress.gauls.won, 1);
  assert.equal(loaded.progress.germans.won, 0);
  assert.equal(loaded.campaign, null);
  assert.deepEqual(loaded.veterans, []);
  assert.equal(storage.getItem(OLD_KEY), old);
});

test('46.7: Die App kapselt den Speicher und speichert nicht während der Schlacht', () => {
  const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /localStorage|store\.read|store\.write/);
  assert.ok(app.includes('loadStore') && app.includes('saveStore'));
  assert.ok(app.includes('database.settings.speed') && app.includes('database.settings.muted'));
  const battle = app.slice(app.indexOf('function startBattle()'), app.indexOf('function finishBattle()'));
  assert.doesNotMatch(battle, /saveCampaign|saveStore/);
});
