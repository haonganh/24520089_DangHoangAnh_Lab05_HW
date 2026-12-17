import test from 'node:test';
import assert from 'node:assert/strict';
import { fpsStatus } from '../src/components/telemetry.js';

test('FPS status follows the slide thresholds and handles missing values', () => {
  assert.equal(fpsStatus(60), 'NOMINAL');
  assert.equal(fpsStatus(59.4), 'NOMINAL');
  assert.equal(fpsStatus(59.39), 'MARGINAL');
  assert.equal(fpsStatus(55), 'MARGINAL');
  assert.equal(fpsStatus(54.99), 'DESYNC');
  assert.equal(fpsStatus(undefined), 'UNAVAILABLE');
  assert.equal(fpsStatus(-1), 'UNAVAILABLE');
});
