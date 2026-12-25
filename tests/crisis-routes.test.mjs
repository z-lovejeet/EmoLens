// What people type is checked for danger before any AI sees it, and before the rate limit.
// Run with: npm test
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import './support/load-app.mjs';

// No AI in tests. Every call out is refused, so the routes use their built-in text.
process.env.GOOGLE_GENAI_API_KEY = process.env.GROQ_API_KEY = 'not-a-real-key';
let aiCalls = 0;
globalThis.fetch = async () => {
  aiCalls += 1;
  return new Response('{}', { status: 401 });
};
beforeEach(() => {
  aiCalls = 0;
});

const checkin = await import('../src/app/api/checkin/route.ts');
const select = await import('../src/app/api/checkin/select/route.ts');
const remap = await import('../src/app/api/checkin/remap/route.ts');

const bodyData = [{ zone: 'chest', sensations: [{ type: 'Tight', intensity: 2 }] }];
const post = async (route, body, address = 'test') => {
  const headers = { 'x-forwarded-for': address };
  const response = await route.POST(new Request('http://localhost/', { method: 'POST', headers, body: JSON.stringify(body) }));
  return { status: response.status, body: await response.json() };
};
/** Sends the same ordinary request until this address is turned away. */
const useUpLimit = async (route, body, address) => {
  for (let sent = 1; (await post(route, body, address)).status !== 429; sent++) {
    assert.ok(sent < 50, 'the rate limit never applied');
  }
  aiCalls = 0;
};

test('select: an own word that sounds like danger gets the same reply as a first check-in', async () => {
  const first = await post(checkin, { bodyData, context: 'I want to die', threadId: 'a' });
  const own = await post(select, { bodyData, selectedEmotion: 'like I want to die', threadId: 'a' });
  assert.match(own.body.validationMessage ?? '', /988/);
  assert.deepEqual(own, first);
  assert.equal(aiCalls, 0);
});

test('remap: a reason that sounds like danger gets the same reply as a first check-in', async () => {
  const first = await post(checkin, { bodyData, context: 'I want to die', threadId: 'b' });
  const reason = await post(remap, { rejectionReason: 'none of these, i want to kill my self', threadId: 'b' });
  assert.match(reason.body.validationMessage ?? '', /988/);
  assert.deepEqual(reason, first);
  assert.equal(aiCalls, 0);
});

test('select: an ordinary own word still gets things that might help', async () => {
  const { status, body } = await post(select, { bodyData, selectedEmotion: 'overwhelmed', threadId: 'c' });
  assert.equal(status, 200);
  assert.equal(body.crisis, undefined);
  assert.ok(body.copingStrategies.length > 0);
});

test('remap: an ordinary reason, or none, still gets other words', async () => {
  await post(checkin, { bodyData, threadId: 'd' });
  for (const rejectionReason of ['more like tired', undefined]) {
    const { status, body } = await post(remap, { rejectionReason, threadId: 'd' });
    assert.equal(status, 200);
    assert.equal(body.crisis, undefined);
    assert.ok(body.suggestions.length > 0);
  }
});

// Everyone on one school network shares a limit, and the next person may be in danger.
const numbEverywhere = ['chest', 'head', 'stomach'].map((zone) => ({ zone, sensations: [{ type: 'Numb', intensity: 5 }] }));
const overTheLimit = [
  ['a check-in note', checkin, { bodyData }, { context: 'I want to die' }],
  ['a typed sensation', checkin, { bodyData }, { bodyData: [{ zone: 'chest', sensations: [{ type: 'want to die', intensity: 2 }] }] }],
  ['the body map alone', checkin, { bodyData }, { bodyData: numbEverywhere }],
  ['an own word', select, { bodyData, selectedEmotion: 'tired' }, { selectedEmotion: 'suicidal' }],
  ['a reason for rejecting', remap, {}, { rejectionReason: 'i want to die' }],
];
overTheLimit.forEach(([where, route, fields, danger], index) => {
  test(`over the rate limit, danger in ${where} still gets crisis lines`, async () => {
    const address = `203.0.113.${index}`;
    const ordinary = { threadId: address, ...fields };
    await useUpLimit(route, ordinary, address);

    const reply = await post(route, { ...ordinary, ...danger }, address);
    assert.equal(reply.status, 200);
    assert.equal(reply.body.crisis, true);
    assert.match(reply.body.validationMessage, /988/);
    assert.equal(reply.body.threadId, address);
    assert.equal(aiCalls, 0);

    assert.equal((await post(route, ordinary, address)).status, 429, 'ordinary requests must stay limited');
  });
});

test('over the rate limit, enormous requests are turned away quickly', async () => {
  const address = '203.0.113.99';
  await useUpLimit(checkin, { bodyData }, address);
  const enormousNote = { bodyData, context: 'at a b c feel '.repeat(300_000) };
  const enormousMap = { bodyData: [{ zone: 'chest', sensations: Array(150_000).fill({ type: 'an odd one', intensity: 1 }) }] };
  for (const request of [enormousNote, enormousMap]) {
    const started = performance.now();
    assert.equal((await post(checkin, request, address)).status, 429);
    assert.ok(performance.now() - started < 700, `took ${Math.round(performance.now() - started)} ms`);
  }
});
