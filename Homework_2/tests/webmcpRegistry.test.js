import test from 'node:test';
import assert from 'node:assert/strict';
import { registerWebMcpTools } from '../src/agent/webmcpRegistry.js';

test('modern registry registers three tools and aborts their lifetime on cleanup', () => {
  const tools = [], signals = [];
  const registration = registerWebMcpTools({ documentObject: { modelContext: { registerTool(tool, options) { tools.push(tool.name); signals.push(options.signal); } } }, navigatorObject: {}, stageDraft() {} });
  assert.deepEqual(tools, ['queryEvidenceTelemetry', 'compareBanTimeline', 'draftCommunityAppeal']);
  assert.equal(registration.available, true);
  registration.cleanup();
  assert.ok(signals.every(signal => signal.aborted));
});

test('legacy registry unregisters and fails closed on unsupported or failed registration', () => {
  const removed = [];
  const context = { registerTool() {}, unregisterTool(name) { removed.push(name); } };
  const legacy = registerWebMcpTools({ documentObject: {}, navigatorObject: { modelContext: context }, stageDraft() {} });
  legacy.cleanup();
  assert.equal(removed.length, 3);
  assert.equal(registerWebMcpTools({ documentObject: {}, navigatorObject: {}, stageDraft() {} }).available, false);
  assert.equal(registerWebMcpTools({ documentObject: {}, navigatorObject: { modelContext: { registerTool() {} } }, stageDraft() {} }).available, false);
  let signal;
  const failed = registerWebMcpTools({ documentObject: { modelContext: { registerTool(_tool, options) { signal = options.signal; throw new Error('duplicate'); } } }, navigatorObject: {}, stageDraft() {} });
  assert.equal(failed.available, false);
  assert.equal(signal.aborted, true);
});
