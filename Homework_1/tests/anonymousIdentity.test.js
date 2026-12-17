import test from 'node:test';
import assert from 'node:assert/strict';
import { initializeAnonymousIdentity, IdentityCoordinationUnavailableError } from '../src/components/anonymousIdentity.js';

test('shared lock serializes first-time identity creation across simulated tabs', async () => {
  let tail = Promise.resolve();
  const locks = { request: (_name, callback) => {
    const running = tail.then(callback);
    tail = running.catch(() => {});
    return running;
  } };
  let cookie = null, active = 0, maxActive = 0, created = 0;
  let releaseFirst;
  const barrier = new Promise(resolve => { releaseFirst = resolve; });
  const fetcher = async () => {
    active++; maxActive = Math.max(maxActive, active);
    if (!cookie) { created++; await barrier; cookie = 'same-token'; }
    active--;
    return { ok: true };
  };
  const first = initializeAnonymousIdentity(locks, fetcher);
  const second = initializeAnonymousIdentity(locks, fetcher);
  await Promise.resolve();
  releaseFirst();
  await Promise.all([first, second]);
  assert.equal(maxActive, 1);
  assert.equal(created, 1);
  assert.equal(cookie, 'same-token');
});

test('identity fails closed if locks are unavailable or the endpoint fails', async () => {
  await assert.rejects(initializeAnonymousIdentity(null, async () => ({ ok: true })), IdentityCoordinationUnavailableError);
  await assert.rejects(initializeAnonymousIdentity({ request: async (_name, callback) => callback() }, async () => ({ ok: false })), /Identity initialization failed/);
});
