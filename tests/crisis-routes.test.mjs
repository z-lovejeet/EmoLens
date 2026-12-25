// Someone's own word for a feeling is checked before any AI sees it.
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
const post = async (route, body) => {
  const response = await route.POST(new Request('http://localhost/', { method: 'POST', body: JSON.stringify(body) }));
  return { status: response.status, body: await response.json() };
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
