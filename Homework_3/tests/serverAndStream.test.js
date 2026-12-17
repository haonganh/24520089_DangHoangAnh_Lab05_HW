import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { EventEmitter } from 'node:events';
import { createApp, startChangeStreamBridge } from '../server.js';

function createInMemoryMessageModel(seed = []) {
  const store = [...seed];
  return {
    store,
    find(query) {
      const filtered = store.filter((doc) => doc.roomId === query.roomId);
      return {
        sort() {
          return {
            limit() {
              return {
                async lean() {
                  return filtered;
                },
              };
            },
          };
        },
      };
    },
    async create(doc) {
      const created = {
        _id: `msg-${store.length + 1}`,
        createdAt: new Date().toISOString(),
        ...doc,
      };
      store.push(created);
      return created;
    },
  };
}

async function withServer(app, fn) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('Express 5 routes enforce room validation and auth guard before MongoDB writes', async () => {
  const MessageModel = createInMemoryMessageModel([
    {
      _id: 'seed-1',
      roomId: 'community-appeal-hub',
      messageContent: 'VOD timestamp verified',
      authorUid: 'u1',
      authorName: 'Reviewer',
    },
  ]);

  const authMiddleware = (req, res, next) => {
    if (req.headers.authorization !== 'Bearer valid-token') {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    req.user = { uid: 'uid-42', name: 'Test User' };
    return next();
  };

  const app = createApp({ MessageModel, authMiddleware });

  await withServer(app, async (baseUrl) => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.ok, true);

    // Unauthenticated POST must return 401 and write 0 records
    const unauthRes = await fetch(`${baseUrl}/api/rooms/community-appeal-hub/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messageContent: 'Should be blocked' }),
    });
    assert.equal(unauthRes.status, 401);
    assert.equal(MessageModel.store.length, 1);

    // Authenticated POST to Room B succeeds
    const validRes = await fetch(`${baseUrl}/api/rooms/hen-ho-nhung-khong-yeu/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-token',
      },
      body: JSON.stringify({ messageContent: 'Tactical point from Khiem' }),
    });
    assert.equal(validRes.status, 201);
    assert.equal(MessageModel.store.length, 2);

    // Invalid roomId returns 400
    const badRoomRes = await fetch(`${baseUrl}/api/rooms/unknown-room/messages`);
    assert.equal(badRoomRes.status, 400);
  });
});

test('startChangeStreamBridge broadcasts scoped room events and reconnects on error', async () => {
  const streams = [];
  const triggered = [];

  const mockCollection = {
    watch() {
      const emitter = new EventEmitter();
      emitter.close = async () => {};
      streams.push(emitter);
      return emitter;
    },
  };

  const mockPusher = {
    async trigger(channel, event, data) {
      triggered.push({ channel, event, data });
    },
  };

  const stop = startChangeStreamBridge({
    collection: mockCollection,
    pusher: mockPusher,
    logger: { error() {} },
    retryDelayMs: 20,
  });

  assert.equal(streams.length, 1);

  streams[0].emit('change', {
    operationType: 'insert',
    fullDocument: {
      _id: 'm-1',
      roomId: 'community-appeal-hub',
      messageContent: 'New evidence uploaded',
    },
  });

  await new Promise((r) => setTimeout(r, 10));
  assert.equal(triggered.length, 2);
  assert.equal(triggered[0].channel, 'room-community-appeal-hub');
  assert.equal(triggered[0].event, 'new-message');
  assert.equal(triggered[1].event, 'evidence-updated');

  // Simulate stream error and verify reconnect
  streams[0].emit('error', new Error('ReplicaSet stepped down'));
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(streams.length, 2);

  await stop();
});
