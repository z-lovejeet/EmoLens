// How a tip's written instructions become a list of steps.
// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './support/load-app.mjs';

const { stepsOf } = await import('../src/lib/checkin.ts');
const { getStaticCopingStrategies } = await import('../src/lib/ai/fallback.ts');

test('a number that ends a sentence stays in its step', () => {
  // Word for word from the AI. Losing these numbers makes a breathing exercise useless.
  const box = 'Step 1: Sit or stand with a straight back. Step 2: Inhale through the nose for a count of 4. Step 3: Hold the breath for a count of 4. Step 4: Exhale slowly through the mouth for a count of 6. Step 5: Repeat the cycle 4 times total.';
  assert.deepEqual(stepsOf(box), [
    'Sit or stand with a straight back.',
    'Inhale through the nose for a count of 4.',
    'Hold the breath for a count of 4.',
    'Exhale slowly through the mouth for a count of 6.',
    'Repeat the cycle 4 times total.',
  ]);
});

test('numbered steps work too, on one line or several', () => {
  const steps = ['Breathe in for a count of 4.', 'Hold for a count of 2.', 'Breathe out for a count of 6.'];
  const numbered = steps.map((step, i) => `${i + 1}. ${step}`);
  assert.deepEqual(stepsOf(numbered.join(' ')), steps);
  assert.deepEqual(stepsOf(numbered.join('\n')), steps);
  assert.deepEqual(stepsOf(steps.join('\n')), steps);
});

test('instructions without steps stay whole', () => {
  const plain = 'Hold something cold for 30 seconds. Notice how it feels.';
  assert.deepEqual(stepsOf(plain), [plain]);
});

test('the built-in tips keep every number', () => {
  const numbers = (text) => text.match(/\d+/g) ?? [];
  for (const emotion of ['anxiety', 'sadness', 'general']) {
    for (const { name, fullInstructions } of getStaticCopingStrategies(emotion)) {
      const steps = stepsOf(fullInstructions);
      assert.ok(steps.length > 1, name);
      assert.deepEqual(numbers(steps.join(' ')), numbers(fullInstructions.replace(/Step \d+:/g, '')), name);
    }
  }
});
