import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createVerifyFirebaseToken,
  verifyFirebaseToken,
} from '../middleware/verifyFirebaseToken.js';

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

test('verifyFirebaseToken rejects missing Authorization header with 401', async () => {
  const req = { headers: {} };
  const res = createMockRes();
  let nextCalled = false;

  await verifyFirebaseToken(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
  assert.deepEqual(res.body, { error: 'Missing token' });
});

test('verifyFirebaseToken rejects non-Bearer scheme with 401', async () => {
  const req = { headers: { authorization: 'Basic abc123' } };
  const res = createMockRes();
  let nextCalled = false;

  await verifyFirebaseToken(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
  assert.deepEqual(res.body, { error: 'Missing token' });
});

test('verifyFirebaseToken rejects invalid token with 401 Unauthorized', async () => {
  const guard = createVerifyFirebaseToken(async () => {
    throw new Error('Token expired');
  });

  const req = { headers: { authorization: 'Bearer bad.jwt.token' } };
  const res = createMockRes();
  let nextCalled = false;

  await guard(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
  assert.deepEqual(res.body, { error: 'Unauthorized' });
});

test('verifyFirebaseToken attaches req.user and calls next() on valid token', async () => {
  const decodedUser = {
    uid: 'user-123',
    email: 'student@uit.edu.vn',
    name: 'Student Tester',
  };

  const guard = createVerifyFirebaseToken(async (token) => {
    assert.equal(token, 'valid.jwt.token');
    return decodedUser;
  });

  const req = { headers: { authorization: 'Bearer valid.jwt.token' } };
  const res = createMockRes();
  let nextCalled = false;

  await guard(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.deepEqual(req.user, decodedUser);
});
