import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import Pusher from 'pusher';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ChatMessage, VALID_ROOMS } from './models/ChatMessage.js';
import { verifyFirebaseToken } from './middleware/verifyFirebaseToken.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createPusherClient() {
  const { PUSHER_APP_ID, PUSHER_KEY, PUSHER_SECRET, PUSHER_CLUSTER } = process.env;
  if (!PUSHER_APP_ID || !PUSHER_KEY || !PUSHER_SECRET || !PUSHER_CLUSTER) {
    return null;
  }
  return new Pusher({
    appId: PUSHER_APP_ID,
    key: PUSHER_KEY,
    secret: PUSHER_SECRET,
    cluster: PUSHER_CLUSTER,
    useTLS: true,
  });
}

/**
 * Starts a resilient MongoDB Change Stream on the evidence/chat collection
 * and broadcasts insert/update mutations strictly to `room-${roomId}`.
 */
export function startChangeStreamBridge({
  collection,
  pusher,
  logger = console,
  retryDelayMs = 3000,
}) {
  if (!collection || !pusher) return null;

  let activeStream = null;
  let retryTimer = null;
  let stopped = false;

  const reconnectChangeStream = (err) => {
    logger.error('[ChangeStream] Error detected, scheduling reconnect:', err?.message || err);
    if (activeStream) {
      activeStream.removeAllListeners();
      activeStream.close().catch(() => {});
      activeStream = null;
    }
    if (!stopped && !retryTimer) {
      retryTimer = setTimeout(() => {
        retryTimer = null;
        attachStream();
      }, retryDelayMs);
    }
  };

  const attachStream = () => {
    if (stopped) return;
    const changeStream = collection.watch([], {
      fullDocument: 'updateLookup',
    });
    activeStream = changeStream;

    changeStream.on('change', async (change) => {
      const { operationType, fullDocument } = change;
      if (!fullDocument?.roomId) return;
      if (['insert', 'update'].includes(operationType)) {
        const channelName = `room-${fullDocument.roomId}`;
        if (operationType === 'insert') {
          await pusher.trigger(channelName, 'new-message', fullDocument);
        }
        await pusher.trigger(channelName, 'evidence-updated', {
          operationType,
          document: fullDocument,
        });
      }
    });

    changeStream.on('error', (err) => {
      reconnectChangeStream(err);
    });
  };

  attachStream();

  return () => {
    stopped = true;
    if (retryTimer) clearTimeout(retryTimer);
    if (activeStream) {
      activeStream.removeAllListeners();
      return activeStream.close();
    }
    return Promise.resolve();
  };
}

export function createApp({
  MessageModel = ChatMessage,
  authMiddleware = verifyFirebaseToken,
  clientOrigin = process.env.CLIENT_ORIGIN || '*',
} = {}) {
  const app = express();

  app.use(
    cors({
      origin: clientOrigin === '*' ? true : clientOrigin.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: VALID_ROOMS });
  });

  app.get('/api/rooms/:roomId/messages', async (req, res) => {
    const { roomId } = req.params;
    if (!VALID_ROOMS.includes(roomId)) {
      return res.status(400).json({ error: 'Invalid roomId' });
    }

    try {
      const messages = await MessageModel.find({ roomId }).sort({ createdAt: 1 }).limit(100).lean();
      return res.json({ roomId, messages });
    } catch (err) {
      return res.status(500).json({ error: 'Failed to load room messages' });
    }
  });

  async function handleCreateMessage(req, res) {
    const roomId = req.params.roomId || req.body?.roomId;
    const messageContent = req.body?.messageContent?.trim();
    const authorTag = req.body?.authorTag?.trim() || 'Member';
    const evidenceRef = req.body?.evidenceRef?.trim() || '';

    if (!VALID_ROOMS.includes(roomId)) {
      return res.status(400).json({ error: 'Invalid roomId' });
    }
    if (!messageContent) {
      return res.status(400).json({ error: 'messageContent is required' });
    }
    if (messageContent.length > 2000) {
      return res.status(400).json({ error: 'messageContent exceeds 2000 characters' });
    }

    try {
      const created = await MessageModel.create({
        roomId,
        messageContent,
        authorUid: req.user.uid,
        authorName: req.user.name || req.user.email || 'Verified User',
        authorTag,
        evidenceRef,
        verified: Boolean(evidenceRef),
      });

      return res.status(201).json({ message: created });
    } catch (err) {
      return res.status(500).json({ error: 'Failed to persist message' });
    }
  }

  app.post('/api/rooms/:roomId/messages', authMiddleware, handleCreateMessage);
  app.post('/api/chat', authMiddleware, handleCreateMessage);

  // Serve built Vite SPA in production when dist/ exists
  const distDir = path.join(__dirname, 'dist');
  const distIndex = path.join(distDir, 'index.html');
  if (fs.existsSync(distIndex)) {
    app.use(express.static(distDir));
    app.get('/{*splat}', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      return res.sendFile(distIndex);
    });
  }

  return app;
}

async function startServer() {
  const port = Number(process.env.PORT || 3001);
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    console.error('[Server] MONGODB_URI is not set. Check your .env file.');
    process.exit(1);
  }

  await mongoose.connect(mongoUri);
  console.log('[Server] Connected to MongoDB');

  const pusher = createPusherClient();
  if (pusher) {
    const evidenceCollection = mongoose.connection.collection('evidence_messages');
    startChangeStreamBridge({ collection: evidenceCollection, pusher });
    console.log('[Server] MongoDB Change Stream -> Pusher bridge active');
  } else {
    console.warn('[Server] Pusher credentials incomplete; real-time broadcast disabled');
  }

  const app = createApp();
  app.listen(port, () => {
    console.log(`[Server] Express 5 listening on port ${port}`);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer().catch((err) => {
    console.error('[Server] Fatal startup error:', err);
    process.exit(1);
  });
}
