import * as admin from 'firebase-admin';
import { onRequest } from 'firebase-functions/v2/https';

if (!admin.apps.length) {
  admin.initializeApp();
}

// Re-uses the hardened Express app when deployed to Firebase Cloud Functions v2
export const api = onRequest({ region: 'asia-south1', cors: true }, async (req, res) => {
  const { createApp } = await import('../../backend/dist/backend/src/app.js');
  const app = createApp();
  return app(req, res);
});
