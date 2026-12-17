import admin from 'firebase-admin';

/**
 * Ensures firebase-admin is initialized once from environment variables
 * when running in production/development without a pre-initialized app.
 */
export function ensureFirebaseAdminInitialized() {
  if (admin.apps.length > 0) {
    return admin.app();
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (projectId && clientEmail && privateKey) {
    return admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  }

  return admin.initializeApp();
}

/**
 * Factory for Express 5 Bearer token guard.
 * Uses firebase-admin by default and allows injecting a verifier in tests.
 */
export function createVerifyFirebaseToken(verifyIdTokenFn) {
  return async function verifyFirebaseTokenMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing token' });
    }

    const token = authHeader.split('Bearer ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Missing token' });
    }

    try {
      let decoded;
      if (verifyIdTokenFn) {
        decoded = await verifyIdTokenFn(token);
      } else {
        ensureFirebaseAdminInitialized();
        decoded = await admin.auth().verifyIdToken(token);
      }
      req.user = decoded;
      return next();
    } catch (err) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  };
}

/**
 * Express 5 Bearer token guard that verifies Firebase ID tokens
 * before any protected route or MongoDB write can execute.
 */
export const verifyFirebaseToken = createVerifyFirebaseToken();
