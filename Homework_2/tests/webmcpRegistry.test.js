import test from 'node:test';
import assert from 'node:assert/strict';
import { registerWebMcpTools } from '../src/agent/webmcpRegistry.js';

test('modern registry registers three tools and aborts their lifetime on cleanup', async () => {
  const tools = [], signals = [];
  const registration = registerWebMcpTools({ documentObject: { modelContext: { registerTool(tool, options) { tools.push(tool.name); signals.push(options.signal); } } }, navigatorObject: {}, stageDraft() {} });
  assert.equal((await registration.ready).available, true);
  assert.deepEqual(tools, ['queryEvidenceTelemetry', 'compareBanTimeline', 'draftCommunityAppeal']);
  registration.cleanup();
  assert.ok(signals.every(signal => signal.aborted));
});

test('legacy registry unregisters and fails closed on unsupported or failed registration', async () => {
  const removed = [];
  const context = { registerTool() {}, unregisterTool(name) { removed.push(name); } };
  const legacy = registerWebMcpTools({ documentObject: {}, navigatorObject: { modelContext: context }, stageDraft() {} });
  assert.equal((await legacy.ready).available, true);
  legacy.cleanup();
  assert.equal(removed.length, 3);
  assert.equal((await registerWebMcpTools({ documentObject: {}, navigatorObject: {}, stageDraft() {} }).ready).available, false);
  assert.equal((await registerWebMcpTools({ documentObject: {}, navigatorObject: { modelContext: { registerTool() {} } }, stageDraft() {} }).ready).available, false);
  let signal;
  const failed = registerWebMcpTools({ documentObject: { modelContext: { registerTool(_tool, options) { signal = options.signal; throw new Error('duplicate'); } } }, navigatorObject: {}, stageDraft() {} });
  assert.equal((await failed.ready).available, false);
  assert.equal(signal.aborted, true);
});

test('asynchronous registration failure and cancellation are cleaned up', async () => {
  let signal;
  const failed = registerWebMcpTools({ documentObject: { modelContext: { async registerTool(_tool, options) { signal = options.signal; throw new Error('async failure'); } } }, navigatorObject: {}, stageDraft() {} });
  assert.equal((await failed.ready).available, false);
  assert.equal(signal.aborted, true);
  let finish;
  const removed = [];
  const context = { registerTool: () => new Promise(resolve => { finish = resolve; }), unregisterTool: name => removed.push(name) };
  const pending = registerWebMcpTools({ documentObject: {}, navigatorObject: { modelContext: context }, stageDraft() {} });
  pending.cleanup();
  finish();
  assert.equal((await pending.ready).available, false);
  assert.deepEqual(removed, ['queryEvidenceTelemetry']);
});

test('registry reports readiness only after all asynchronous registrations settle', async () => {
  const finish = [];
  const names = [];
  const registration = registerWebMcpTools({
    documentObject: { modelContext: { registerTool(tool) {
      names.push(tool.name);
      return new Promise(resolve => finish.push(resolve));
    } } },
    navigatorObject: {},
    stageDraft() {},
  });
  let settled = false;
  registration.ready.then(() => { settled = true; });
  assert.deepEqual(names, ['queryEvidenceTelemetry']);
  assert.equal(settled, false);
  finish.shift()();
  await Promise.resolve();
  assert.deepEqual(names, ['queryEvidenceTelemetry', 'compareBanTimeline']);
  finish.shift()();
  await Promise.resolve();
  assert.deepEqual(names, ['queryEvidenceTelemetry', 'compareBanTimeline', 'draftCommunityAppeal']);
  assert.equal(settled, false);
  finish.shift()();
  assert.equal((await registration.ready).available, true);
  registration.cleanup();
});

test('a second mount registers one clean set of tools after first mount cleanup', async () => {
  const active = new Set();
  const context = {
    async registerTool(tool, { signal }) {
      if (active.has(tool.name)) throw new Error('duplicate tool');
      active.add(tool.name);
      signal.addEventListener('abort', () => active.delete(tool.name), { once: true });
    },
  };
  const options = { documentObject: { modelContext: context }, navigatorObject: {}, stageDraft() {} };
  const first = registerWebMcpTools(options);
  assert.equal((await first.ready).available, true);
  assert.equal(active.size, 3);
  first.cleanup();
  assert.equal(active.size, 0);
  const second = registerWebMcpTools(options);
  assert.equal((await second.ready).available, true);
  assert.deepEqual([...active], ['queryEvidenceTelemetry', 'compareBanTimeline', 'draftCommunityAppeal']);
  second.cleanup();
  assert.equal(active.size, 0);
});
