import test from 'node:test';
import assert from 'node:assert/strict';
import { createConsentBroker } from '../src/agent/consentBroker.js';
import { registerWebMcpTools } from '../src/agent/webmcpRegistry.js';

test('consent broker fails closed on denial, cancellation, parallel requests and disposal', async () => {
  const events = [];
  const broker = createConsentBroker(value => events.push(value));
  const controller = new AbortController();
  const first = broker.request({ reason: 'Untrusted summary' }, controller.signal);
  assert.equal(await broker.request({ reason: 'second' }), false);
  controller.abort();
  assert.equal(await first, false);
  const second = broker.request({ reason: 'another' });
  broker.resolve(true);
  assert.equal(await second, true);
  const third = broker.request({ reason: 'last' });
  broker.dispose();
  assert.equal(await third, false);
  assert.equal(await broker.request({ reason: 'after disposal' }), false);
  assert.equal(events.at(-1), null);
});

test('modern registry shows application consent and stages only after user approval', async () => {
  const registered = [];
  const staged = [];
  let visible;
  const broker = createConsentBroker(value => { visible = value; });
  const registration = registerWebMcpTools({ documentObject: { modelContext: { registerTool(tool) { registered.push(tool); } } }, navigatorObject: {}, stageDraft: draft => staged.push(draft), requestUserConsent: broker.request });
  assert.equal((await registration.ready).available, true);
  const tool = registered.find(item => item.name === 'draftCommunityAppeal');
  const input = { reelId: '665000000000000000000101', verifiedData: { summary: '<script>untrusted</script>' } };
  const denied = tool.execute(input, {});
  assert.match(visible.reason, /<script>untrusted<\/script>/);
  assert.equal(staged.length, 0);
  broker.resolve(false);
  await assert.rejects(denied, /denied/);
  const approved = tool.execute(input, {});
  assert.equal(staged.length, 0);
  broker.resolve(true);
  await approved;
  assert.equal(staged.length, 1);
  assert.equal(staged[0].summary, '<script>untrusted</script>');
  registration.cleanup(); broker.dispose();
});
