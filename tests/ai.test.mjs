// What people get when the AI answers, answers badly, or doesn't answer.
// Run with: npm test
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import './support/load-app.mjs';

const BIG = 'openai/gpt-oss-120b';
const SMALL = 'openai/gpt-oss-20b';

/** Stands in for the AI service: `answers` says what each model does, `asked` records who was asked. */
let answers = {};
let asked = [];
globalThis.fetch = async (url, init) => {
  const { model } = JSON.parse(init.body);
  asked.push({ host: new URL(url).host, model });
  return answers[model] ? answers[model](init) : new Response('{}', { status: 404 });
};
const says = (content, finish_reason = 'stop') => () =>
  Response.json({ choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason }] });
const hangs = ({ signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));

// The app waits seconds for a slow model. Tests don't.
const timeout = AbortSignal.timeout.bind(AbortSignal);
AbortSignal.timeout = () => timeout(40);

let logged = [];
console.error = (...parts) => logged.push(parts.join(' '));
beforeEach(() => {
  process.env.GROQ_API_KEY = 'not-a-real-key';
  [answers, asked, logged] = [{}, [], []];
});

const checkin = await import('../src/app/api/checkin/route.ts');
const select = await import('../src/app/api/checkin/select/route.ts');

const bodyData = [{ zone: 'chest', sensations: [{ type: 'Tight', intensity: 2 }] }];
let person = 0;
const post = async (route, body) => {
  // A new address and thread each time, so tests can't run into the rate limit or each other
  const id = `person-${++person}`;
  const headers = { 'x-forwarded-for': id };
  const response = await route.POST(new Request('http://localhost/', { method: 'POST', headers, body: JSON.stringify({ threadId: id, bodyData, ...body }) }));
  return { status: response.status, body: await response.json() };
};

const wordsFrom = (who) => {
  const word = (emotion, confidence) => ({ emotion, confidence, explanation: 'A plain explanation of it.', bodyConnection: 'How it shows up in the chest.' });
  return JSON.stringify({ validation: 'That sounds like a lot going on.', suggestions: [word(`${who} one`, 0.9), word(`${who} two`, 0.6)] });
};
const tip = (name) => ({ name, icon: 'wind', category: 'breathing', shortDescription: 'A short description.', fullInstructions: 'Step 1: breathe in. Step 2: breathe out.', matchReason: 'It suits a tight chest.' });
const TIPS = JSON.stringify({ strategies: [tip('AI tip one'), tip('AI tip two'), tip('AI tip three')] });
const CARD = JSON.stringify({ emotion: 'Worry', intensityLevel: 'mild', whatHelpsMe: ['AI help one', 'AI help two'], validationMessage: 'This will pass with some quiet.' });

const names = (body) => body.suggestions.map((s) => s.emotion);

test('the AI answers: its words are shown, and only one model is asked', async () => {
  answers = { [BIG]: says(wordsFrom('Big')), [SMALL]: says(wordsFrom('Small')) };
  const { body } = await post(checkin);
  assert.deepEqual(names(body), ['Big one', 'Big two']);
  assert.equal(body.usedFallback, false);
  assert.deepEqual(asked, [{ host: 'api.groq.com', model: BIG }]);
});

const badAnswers = {
  'is cut off halfway': says(wordsFrom('Big').slice(0, 90), 'length'),
  'leaves something out': says(JSON.stringify({ validation: 'That sounds like a lot going on.', suggestions: [] })),
  'no longer exists': () => new Response('{"error":{"code":"model_not_found"}}', { status: 404 }),
  'is over its limit': () => new Response('{"error":{"code":"rate_limit_exceeded"}}', { status: 429 }),
  'never replies': hangs,
};
for (const [problem, answer] of Object.entries(badAnswers)) {
  test(`the first model ${problem}: the second one's words are shown, and not called the standard list`, async () => {
    answers = { [BIG]: answer, [SMALL]: says(wordsFrom('Small')) };
    const { body } = await post(checkin);
    assert.deepEqual(names(body), ['Small one', 'Small two']);
    assert.equal(body.usedFallback, false);
    assert.ok(logged.some((line) => line.includes(BIG)), 'the failure must be logged');
  });
}

test('neither model answers: people get the standard list and are told so', async () => {
  answers = { [BIG]: hangs, [SMALL]: hangs };
  const { status, body } = await post(checkin);
  assert.equal(status, 200);
  assert.ok(body.suggestions.length >= 2);
  assert.equal(body.usedFallback, true);
  assert.deepEqual(asked.map((a) => a.model), [BIG, SMALL]);
});

test('after choosing a word, the tips and the card come from the AI', async () => {
  answers = { [BIG]: (init) => says(init.body.includes('communication card') ? CARD : TIPS)() };
  const { body } = await post(select, { selectedEmotion: 'Worry' });
  assert.deepEqual(body.copingStrategies.map((s) => s.name), ['AI tip one', 'AI tip two', 'AI tip three']);
  assert.deepEqual(body.communicationCard.whatHelpsMe, ['AI help one', 'AI help two']);
});

test('without a key, people still get tips and a card instead of an error', async () => {
  delete process.env.GROQ_API_KEY;
  const { status, body } = await post(select, { selectedEmotion: 'Worry' });
  assert.equal(status, 200);
  assert.ok(body.copingStrategies.length >= 3);
  assert.ok(body.communicationCard.whatHelpsMe.length >= 2);
});

test('what people share is never written to the logs', async () => {
  const private_ = 'my very own word';
  answers = { [BIG]: says(`{"validation": "${private_}"`), [SMALL]: says(JSON.stringify({ validation: private_, suggestions: private_ })) };
  await post(checkin, { bodyData: [{ zone: 'chest', sensations: [{ type: private_, intensity: 2 }] }] });
  assert.ok(logged.length > 0);
  assert.ok(!logged.join('\n').includes(private_));
});
