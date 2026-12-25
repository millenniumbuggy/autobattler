import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { ROSTERS } from '../src/catalog.js';

const moduleNames = readdirSync(new URL('../src/', import.meta.url)).filter((name) => name.endsWith('.js'));
const moduleUrl = (name) => new URL(`../src/${name}`, import.meta.url);
const rootUrl = (path) => new URL(`../${path}`, import.meta.url);

function exportsOf(url) {
  const source = readFileSync(url, 'utf8');
  const names = new Set();
  for (const match of source.matchAll(/export\s+(?:async\s+)?(?:const|let|var|function\s*\*?|class)\s+([A-Za-z_$][\w$]*)/g)) names.add(match[1]);
  for (const match of source.matchAll(/export\s*\{([^}]+)\}/g)) {
    for (const entry of match[1].split(',')) names.add(entry.trim().split(/\s+as\s+/)[0]);
  }
  return names;
}

test('45.2: Alle referenzierten Dateien und dynamischen Assets existieren', () => {
  const html = readFileSync(rootUrl('index.html'), 'utf8');
  for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const reference = match[1];
    if (/^(?:data:|https?:|#)/.test(reference)) continue;
    assert.equal(existsSync(rootUrl(reference)), true, reference);
  }
  const css = readFileSync(rootUrl('styles.css'), 'utf8');
  for (const match of css.matchAll(/url\(([^)]+)\)/g)) {
    const reference = match[1].trim().replace(/^['"]|['"]$/g, '');
    if (/^(?:data:|https?:)/.test(reference)) continue;
    assert.equal(existsSync(rootUrl(reference)), true, reference);
  }
  for (const name of moduleNames) {
    const source = readFileSync(moduleUrl(name), 'utf8');
    for (const match of source.matchAll(/from\s*['"]([^'"]+)['"]/g)) {
      const reference = match[1];
      assert.equal(reference.startsWith('.'), true, `${name}: externe Abhängigkeit ${reference}`);
      assert.equal(existsSync(new URL(reference, moduleUrl(name))), true, `${name}: ${reference}`);
    }
  }
  for (const path of ['assets/soldiers.json', 'assets/soldiers.png']) assert.equal(existsSync(rootUrl(path)), true, path);
  for (const faction of Object.keys(ROSTERS).filter((key) => key !== 'rome')) {
    const path = `assets/fields/${faction}.png`;
    assert.equal(existsSync(rootUrl(path)), true, path);
  }
});

test('45.3: Alle benannten Importe zeigen auf vorhandene Exporte', () => {
  for (const name of moduleNames) {
    const source = readFileSync(moduleUrl(name), 'utf8');
    for (const match of source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)) {
      const target = new URL(match[2], moduleUrl(name));
      assert.equal(existsSync(target), true, `${name}: ${match[2]}`);
      const exported = exportsOf(target);
      for (const entry of match[1].split(',')) {
        const imported = entry.trim().split(/\s+as\s+/)[0];
        assert.equal(exported.has(imported), true, `${name}: ${imported} wird von ${match[2]} nicht exportiert`);
      }
    }
  }
});
