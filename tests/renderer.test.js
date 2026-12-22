import test from 'node:test';
import assert from 'node:assert/strict';
import { BoardRenderer } from '../src/renderer.js';
import { makeUnit } from './helpers.js';

function createContext() {
  const target = { texts: [], lines: 0, dashes: [] };
  return new Proxy(target, {
    get(object, property) {
      if (property in object) {
        return object[property];
      }
      if (property === 'fillText' || property === 'strokeText') {
        return (text) => {
          object.texts.push(String(text));
        };
      }
      if (property === 'setLineDash') {
        return (values) => {
          object.dashes.push([...values]);
        };
      }
      if (property === 'lineTo') {
        return () => {
          object.lines += 1;
        };
      }
      return () => {};
    },
    set(object, property, value) {
      object[property] = value;
      return true;
    }
  });
}

test('Angriffspfeile werden gezeichnet und Schaden pro Ziel wird summiert', () => {
  const context = createContext();
  const canvas = { width: 640, height: 640, getContext: () => context };
  const renderer = new BoardRenderer(canvas);
  const archer = makeUnit('unit-1', 'player', 'archer', 5, 0);
  const light = makeUnit('unit-2', 'player', 'light', 5, 1);
  const target = makeUnit('unit-3', 'enemy', 'heavy', 3, 0);
  const state = {
    phase: 'resolving',
    initiative: null,
    units: [archer, light, target]
  };
  const attacks = [
    { type: 'attack', attackerId: archer.id, targetId: target.id, amount: 2 },
    { type: 'attack', attackerId: light.id, targetId: target.id, amount: 3 }
  ];
  const experience = [
    { type: 'experience', unitId: archer.id, targetId: target.id, amount: 10 },
    { type: 'experience', unitId: light.id, targetId: target.id, amount: 10 }
  ];
  renderer.render(state, { attacks, experience, feedbackProgress: 1 });
  assert.equal(context.lines > 0, true);
  assert.equal(context.texts.includes('-5'), true);
  assert.equal(context.texts.includes('-2'), false);
  assert.equal(context.texts.includes('-3'), false);
  assert.equal(context.texts.includes('+10 EP'), true);
});

test('Der gestrichelte Schusspfeil hängt vom Abstand statt von der Klasse ab', () => {
  const context = createContext();
  const canvas = { width: 640, height: 640, getContext: () => context };
  const renderer = new BoardRenderer(canvas);
  const heavy = makeUnit('unit-heavy', 'player', 'heavy', 5, 0);
  const archer = makeUnit('unit-archer', 'player', 'archer', 5, 1);
  const distantTarget = makeUnit('unit-distant', 'enemy', 'heavy', 3, 0);
  const adjacentTarget = makeUnit('unit-adjacent', 'enemy', 'light', 5, 2);
  const state = {
    phase: 'resolving',
    initiative: null,
    units: [heavy, archer, distantTarget, adjacentTarget]
  };
  const attacks = [
    { type: 'attack', attackerId: heavy.id, targetId: distantTarget.id, amount: 3 },
    { type: 'attack', attackerId: archer.id, targetId: adjacentTarget.id, amount: 2 }
  ];
  renderer.render(state, { attacks, feedbackProgress: 1 });
  assert.deepEqual(context.dashes.slice(0, 4), [[10, 6], [], [], []]);
});

test('Absitzen und Durchgehen werden mit eigenen Feld-Labels angezeigt', () => {
  const context = createContext();
  const canvas = { width: 640, height: 640, getContext: () => context };
  const renderer = new BoardRenderer(canvas);
  const dismount = makeUnit('unit-dismount', 'player', 'cavalry', 5, 0, { ability: { id: 'dismount' }, hasAttacked: true });
  const rampage = makeUnit('unit-rampage', 'enemy', 'cavalry', 5, 2, { ability: { id: 'rampage' }, rampageActive: true });
  const state = { phase: 'resolving', initiative: null, units: [dismount, rampage] };
  renderer.render(state);
  assert.equal(context.texts.includes('ZU FUSS'), true);
  assert.equal(context.texts.includes('PANIK'), true);
});
