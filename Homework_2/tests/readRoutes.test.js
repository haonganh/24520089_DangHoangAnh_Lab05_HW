import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../server/app.js';

test('read routes validate input, label demos, and enforce the per-IP limit', async () => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}/api/v2`;
    assert.equal((await fetch(`${base}/reels/anything/endorse`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: '{' })).status, 400);
    assert.equal((await fetch(`${base}/reels/anything/endorse`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: 'x'.repeat(33000) }) })).status, 413);
    const page = await (await fetch(`${base}/reels?page=1&pageSize=1`)).json();
    assert.equal(page.total, 2);
    assert.equal(page.items[0].isDemo, true);
    assert.equal((await fetch(`${base}/reels?pageSize=51`)).status, 400);
    assert.equal((await fetch(`${base}/reels/bad/telemetry`)).status, 400);
    assert.equal((await fetch(`${base}/reels/665000000000000000000199/telemetry`)).status, 404);
    assert.equal((await (await fetch(`${base}/timeline`)).json()).hasVerifiedVideoComparison, false);
    let last;
    for (let i = 0; i < 96; i++) last = await fetch(`${base}/timeline`);
    assert.equal(last.status, 429);
    assert.ok(last.headers.get('retry-after'));
  } finally { await new Promise(resolve => server.close(resolve)); }
});
