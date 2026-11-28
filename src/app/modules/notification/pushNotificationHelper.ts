import { logger } from '../../../shared/logger';
import config from '../../../config';
import admin from 'firebase-admin';

let firebaseInitialized = false;

const ensureFirebaseInitialized = (): boolean => {
  if (firebaseInitialized || admin.apps.length > 0) {
    firebaseInitialized = true;
    return true;
  }

  const base64Key = config.firebase_api_key_base64?.trim();
  if (!base64Key) {
    logger.warn(
      'Firebase service account key is not configured; skipping push notification.'
    );
    return false;
  }

  try {
    const serviceAccountJson = Buffer.from(base64Key, 'base64').toString(
      'utf8'
    );
    const serviceAccount: admin.ServiceAccount = JSON.parse(serviceAccountJson);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    firebaseInitialized = true;
    return true;
  } catch (error) {
    logger.warn(
      `Failed to initialize Firebase Admin SDK; skipping push notification: ${(error as Error).message}`
    );
    return false;
  }
};

// Multiple users
const sendPushNotifications = async (
  values: admin.messaging.MulticastMessage
) => {
  if (!ensureFirebaseInitialized()) return;
  const res = await admin.messaging().sendEachForMulticast(values);
  logger.info('Notifications sent successfully', res);
};

// Single user
const sendPushNotification = async (values: admin.messaging.Message) => {
  if (!ensureFirebaseInitialized()) return;
  const res = await admin.messaging().send(values);
  logger.info('Notification sent successfully', res);
};

export const pushNotificationHelper = {
  sendPushNotifications,
  sendPushNotification,
};
