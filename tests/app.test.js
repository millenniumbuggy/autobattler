import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');

test('45.1: index.html enthält alle beim Start gelesenen IDs genau einmal', () => {
  const required = ['panel', 'overlay', 'field', 'tip', 'moraleRome', 'moraleFoe', 'moraleRomeText', 'moraleFoeText', 'foeName', 'battleTitle', 'battlePlace'];
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of required) {
    assert.equal(ids.filter((candidate) => candidate === id).length, 1, id);
    assert.ok(app.includes(`'${id}'`), `${id} fehlt in src/app.js`);
  }
});

test('45.4: Oberfläche und Module enthalten keine Begriffe der alten Regeln', () => {
  const files = ['../index.html', ...readdirSync(new URL('../src/', import.meta.url)).map((name) => `../src/${name}`)];
  for (const file of files) {
    const text = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.doesNotMatch(text, /Serie|Partie|Befehlspause|Initiative/, file);
  }
});
