import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import app from '../server/app.js';
import EvidenceReel from '../models/EvidenceReel.js';
import AppealSignature from '../models/AppealSignature.js';

test('anonymous endorsement API validates requests and detects duplicates', { skip: !process.env.TEST_MONGODB_REPLICA_URI }, async () => {
  const reelId = new mongoose.Types.ObjectId();
  const missingId = new mongoose.Types.ObjectId();
  let server;
  try {
    await mongoose.connect(process.env.TEST_MONGODB_REPLICA_URI);
    await Promise.all([AppealSignature.init(), EvidenceReel.init()]);
    await EvidenceReel.create({ _id: reelId });
    server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    const patch = (id, cookie) => fetch(`${base}/api/v2/reels/${id}/endorse`, { method: 'PATCH', headers: cookie ? { cookie } : {} });
    assert.equal((await patch('invalid')).status, 400);
    assert.equal((await patch(reelId)).status, 401);
    const identity = await fetch(`${base}/api/v2/identity`, { method: 'POST' });
    assert.equal(identity.status, 204);
    const cookie = identity.headers.get('set-cookie').split(';')[0];
    assert.equal((await patch(missingId, cookie)).status, 404);
    const result = await patch(reelId, cookie);
    assert.equal(result.status, 200);
    assert.equal((await result.json()).endorsements, 1);
    assert.equal((await patch(reelId, cookie)).status, 409);
    assert.equal((await EvidenceReel.findById(reelId)).endorsements, 1);
  } finally {
    if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    if (mongoose.connection.readyState === 1) {
      await AppealSignature.deleteMany({ reelId: { $in: [reelId, missingId] } });
      await EvidenceReel.deleteOne({ _id: reelId });
    }
    await mongoose.disconnect();
  }
});
