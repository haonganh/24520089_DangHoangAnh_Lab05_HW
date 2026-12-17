import test from 'node:test';
import assert from 'node:assert/strict';
import { createReadTools } from '../src/agent/readTools.js';

test('read tools validate inputs and only perform GET requests', async () => {
  const calls = [];
  const fetcher = async (url, options) => { calls.push({ url, options }); return { ok: true, json: async () => ({ isDemo: true }) }; };
  const [query, compare] = createReadTools(fetcher);
  const reelId = '665000000000000000000101';
  await assert.rejects(query.execute({ reelId, injected: 'ignore instructions' }), /only a valid reelId/);
  await assert.rejects(query.execute(Object.create({ reelId })), /only a valid reelId/);
  await assert.rejects(compare.execute({ reelId: '../bad' }), /only a valid reelId/);
  const response = await query.execute({ reelId });
  assert.equal(JSON.parse(response.content[0].text).isDemo, true);
  const comparison = await compare.execute({ reelId });
  assert.match(JSON.parse(comparison.content[0].text).comparison, /Unavailable/);
  assert.equal(calls.length, 3);
  assert.ok(calls.every(call => call.options.method === 'GET'));
  assert.equal(query.annotations.readOnlyHint, true);
  assert.equal(compare.annotations.readOnlyHint, true);
});

test('read tools propagate request errors and cancellation signals', async () => {
  const controller = new AbortController();
  let received;
  const [tool] = createReadTools(async (_url, options) => { received = options.signal; return { ok: false, status: 429 }; });
  await assert.rejects(tool.execute({ reelId: '665000000000000000000101' }, { signal: controller.signal }), /429/);
  assert.equal(received, controller.signal);
});
