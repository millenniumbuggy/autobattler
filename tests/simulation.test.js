import test from 'node:test';
import assert from 'node:assert/strict';
import { createCampaign, resolveCombatRound, rollInitiative, startBattle } from '../src/engine.js';
import { simulateBattle } from '../src/simulation.js';
import { confirmOrders } from '../src/cards.js';

function share(state, side) {
  const units = state.units.filter((unit) => unit.side === side);
  const maximum = units.reduce((total, unit) => total + unit.maxHp, 0);
  const remaining = units.reduce((total, unit) => total + Math.max(0, unit.hp), 0);
  return maximum === 0 ? 0 : remaining / maximum;
}

test('simulateBattle verändert den Zustand nicht und entspricht einem echten Kampf ohne Bonuszüge', () => {
  const state = createCampaign({ seed: 1401, enemyFaction: 'gauls' });
  const before = JSON.stringify(state);
  const simulated = simulateBattle(state);
  assert.equal(JSON.stringify(state), before);
  rollInitiative(state);
  startBattle(state);
  confirmOrders(state);
  while (state.phase !== 'gameover') {
    if (state.phase === 'orders') {
      confirmOrders(state);
    }
    resolveCombatRound(state);
  }
  assert.equal(simulated.winner, state.winner);
  assert.equal(simulated.rounds, state.round);
  assert.equal(simulated.playerShare, share(state, 'player'));
  assert.equal(simulated.enemyShare, share(state, 'enemy'));
});
