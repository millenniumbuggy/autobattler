import test from 'node:test';
import assert from 'node:assert/strict';
import { planAiDeployment } from '../src/ai.js';
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../src/data.js';
import { createCampaign, getSideUnits } from '../src/engine.js';

function enemySnapshot(state) {
  return getSideUnits(state, 'enemy').map((unit) => [unit.id, unit.unitKey, unit.row, unit.col]);
}

test('Die Schwierigkeitsgrade verwenden genau die vorgegebenen Einstellungen', () => {
  assert.deepEqual(DIFFICULTIES, {
    easy: { label: 'Leicht', randomTries: 6, improveTries: 0, diceTrials: 1, bonusSamples: 0, cardSamples: 2, cardPlays: 2 },
    normal: { label: 'Normal', randomTries: 24, improveTries: 72, diceTrials: 1, bonusSamples: 8, cardSamples: 3, cardPlays: 3 },
    hard: { label: 'Schwer', randomTries: 60, improveTries: 180, diceTrials: 1, bonusSamples: 32, cardSamples: 4, cardPlays: 3 }
  });
  assert.deepEqual(DIFFICULTY_ORDER, ['easy', 'normal', 'hard']);
  assert.equal(createCampaign({ seed: 1 }).difficulty, 'normal');
  assert.throws(() => createCampaign({ difficulty: 'unbekannt' }), /Schwierigkeitsgrad/);
});

test('Der Seriengrad steuert die Planung genauso wie die expliziten Grade-Einstellungen', () => {
  for (const difficulty of DIFFICULTY_ORDER) {
    const fromCampaign = createCampaign({ seed: 1520, difficulty });
    const fromSettings = createCampaign({ seed: 1520 });
    const expected = planAiDeployment(fromSettings, DIFFICULTIES[difficulty]);
    const actual = planAiDeployment(fromCampaign);
    assert.deepEqual(actual, expected);
    assert.deepEqual(enemySnapshot(fromCampaign), enemySnapshot(fromSettings));
    assert.equal(fromCampaign.aiRngState, fromSettings.aiRngState);
  }
});
