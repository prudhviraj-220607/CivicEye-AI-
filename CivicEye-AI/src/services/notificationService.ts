import { getMessaging, getToken, isSupported, onMessage } from 'firebase/messaging';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  fcmVapidKey,
  firebaseApp,
  isFcmConfigured,
  isFirebaseConfigured,
  publicFirebaseConfig,
} from '../lib/firebase';
import type { AppNotification } from '../types';

export type NotificationStatus =
  | 'unsupported'
  | 'pending-config'
  | 'permission-denied'
  | 'permission-default'
  | 'granted';

export async function getNotificationStatus(): Promise<NotificationStatus> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (!isFcmConfigured) {
    return 'pending-config';
  }
  const supported = await isSupported().catch(() => false);
  if (!supported) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'permission-denied';
  return 'permission-default';
}

function buildServiceWorkerUrl(): string {
  const qs = new URLSearchParams({
    apiKey: publicFirebaseConfig.apiKey,
    projectId: publicFirebaseConfig.projectId,
    messagingSenderId: publicFirebaseConfig.messagingSenderId,
    appId: publicFirebaseConfig.appId,
  });
  return `/firebase-messaging-sw.js?${qs.toString()}`;
}

/**
 * Requests browser push notification permission and registers the device's FCM token
 * under `users/{uid}/pushTokens/{token}` so Cloud Functions can send status-change alerts.
 */
export async function enablePushNotifications(uid: string): Promise<{ enabled: boolean; message: string }> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { enabled: false, message: 'Push notifications are not supported by this browser.' };
  }
  if (!isFcmConfigured || !firebaseApp || !db) {
    return {
      enabled: false,
      message: 'Firebase Cloud Messaging is pending configuration (add VITE_FIREBASE_VAPID_KEY in .env).',
    };
  }
  const supported = await isSupported().catch(() => false);
  if (!supported) {
    return { enabled: false, message: 'Firebase Cloud Messaging is not supported in this browser context.' };
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return { enabled: false, message: 'Notification permission was declined in your browser settings.' };
  }

  const registration = await navigator.serviceWorker.register(buildServiceWorkerUrl());
  const messaging = getMessaging(firebaseApp);
  const token = await getToken(messaging, {
    vapidKey: fcmVapidKey,
    serviceWorkerRegistration: registration,
  });

  if (!token) {
    return { enabled: false, message: 'Could not obtain a push notification token.' };
  }

  await setDoc(doc(db, 'users', uid, 'pushTokens', token), {
    token,
    updatedAt: new Date().toISOString(),
    userAgent: navigator.userAgent.slice(0, 120),
  });

  return { enabled: true, message: 'Push notifications enabled for complaint updates.' };
}

/**
 * Subscribes to foreground FCM push messages when the browser tab is active.
 */
export async function listenToForegroundNotifications(
  handler: (payload: { title: string; body: string; url?: string }) => void
): Promise<() => void> {
  if (!isFcmConfigured || !firebaseApp) {
    return () => undefined;
  }
  const supported = await isSupported().catch(() => false);
  if (!supported) {
    return () => undefined;
  }
  const messaging = getMessaging(firebaseApp);
  return onMessage(messaging, (payload) => {
    const title = payload.notification?.title || 'CivicEye AI Update';
    const body = payload.notification?.body || 'A complaint status has been updated.';
    const url = payload.data?.url;
    handler({ title, body, url });
  });
}

/**
 * Reads the authenticated citizen's in-app notifications created by Cloud Functions.
 */
export async function fetchUserNotifications(uid: string): Promise<AppNotification[]> {
  if (!isFirebaseConfigured || !db) {
    return [];
  }
  const q = query(
    collection(db, 'notifications'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(20)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => d.data() as AppNotification);
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await updateDoc(doc(db, 'notifications', notificationId), { read: true });
}

export async function markAllNotificationsAsRead(notificationIds: string[]): Promise<void> {
  if (!isFirebaseConfigured || !db || notificationIds.length === 0) return;
  const batch = writeBatch(db);
  notificationIds.forEach((id) => {
    batch.update(doc(db!, 'notifications', id), { read: true });
  });
  await batch.commit();
}
