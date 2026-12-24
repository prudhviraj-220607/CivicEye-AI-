import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import * as logger from 'firebase-functions/logger';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import {
  onDocumentCreated,
  onDocumentUpdated,
  onDocumentWritten,
} from 'firebase-functions/v2/firestore';
import { defineSecret } from 'firebase-functions/params';
import { analyzeImageWithGemini } from './gemini';
import {
  decodeAndValidateImageBase64,
  isAllowedCategory,
  isValidCoordinatePair,
} from './validation';

initializeApp();

const db = getFirestore();
const geminiApiKey = defineSecret('GEMINI_API_KEY');

const REGION = process.env.FUNCTION_REGION || 'us-central1';

interface AnalyzeCallableInput {
  imageBase64?: unknown;
  mimeType?: unknown;
  userHintCategory?: unknown;
}

/**
 * Callable HTTPS Function: Secure server-side Google Gemini image analysis.
 * - Requires authenticated Firebase user.
 * - Validates MIME type, size (<= 5 MB), and binary magic bytes.
 * - Reads GEMINI_API_KEY exclusively from Cloud Secret Manager.
 * - Never fabricates results when unconfigured or failing.
 */
export const analyzeCivicIssue = onCall<AnalyzeCallableInput>(
  {
    region: REGION,
    secrets: [geminiApiKey],
    cors: true,
    maxInstances: 10,
    timeoutSeconds: 60,
    memory: '512MiB',
  },
  async (request) => {
    if (!request.auth?.uid) {
      throw new HttpsError('unauthenticated', 'Please sign in to run AI image analysis.');
    }

    const apiKey = geminiApiKey.value();
    if (!apiKey || apiKey.trim().length === 0) {
      throw new HttpsError(
        'failed-precondition',
        'Server-side Gemini API key is not configured yet.'
      );
    }

    let decoded;
    try {
      decoded = decodeAndValidateImageBase64(request.data?.imageBase64, request.data?.mimeType);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid image upload.';
      throw new HttpsError('invalid-argument', msg);
    }

    const userHintCategory = isAllowedCategory(request.data?.userHintCategory)
      ? request.data.userHintCategory
      : undefined;

    try {
      const analysis = await analyzeImageWithGemini({
        apiKey,
        imageBuffer: decoded.buffer,
        mimeType: decoded.mimeType,
        userHintCategory,
        modelName: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      });

      logger.info('AI analysis completed', {
        uid: request.auth.uid,
        category: analysis.category,
        severity: analysis.severity,
        model: analysis.model,
      });

      return analysis;
    } catch (err) {
      logger.error('Gemini analysis failed', {
        uid: request.auth.uid,
        message: err instanceof Error ? err.message : 'Unknown error',
      });
      throw new HttpsError(
        'internal',
        'AI image analysis failed temporarily. Please retry or classify the issue manually.'
      );
    }
  }
);

/**
 * Firestore Trigger: Maintains privacy-safe `publicIssues` projection for the public Leaflet map.
 * Strips all private citizen data (userId, description, imageUrl, emails, names).
 */
export const syncPublicIssueOnWrite = onDocumentWritten(
  {
    document: 'complaints/{complaintId}',
    region: REGION,
  },
  async (event) => {
    const complaintId = event.params.complaintId;
    const publicRef = db.collection('publicIssues').doc(complaintId);
    const afterData = event.data?.after.data();

    if (!afterData) {
      await publicRef.delete().catch(() => undefined);
      return;
    }

    const lat = afterData.latitude;
    const lng = afterData.longitude;
    if (!isValidCoordinatePair(lat, lng)) {
      await publicRef.delete().catch(() => undefined);
      return;
    }

    await publicRef.set({
      complaintId: String(afterData.complaintId || complaintId),
      category: String(afterData.category || 'other'),
      severity: String(afterData.severity || 'Medium'),
      status: String(afterData.status || 'Submitted'),
      latitude: lat,
      longitude: lng as number,
      address: String(afterData.address || '').slice(0, 240),
      assignedDepartment: String(afterData.assignedDepartment || 'Unassigned').slice(0, 120),
      createdAt: String(afterData.createdAt || new Date().toISOString()),
      updatedAt: String(afterData.updatedAt || new Date().toISOString()),
    });
  }
);

async function dispatchCitizenNotification(params: {
  userId: string;
  complaintId: string;
  type: 'submitted' | 'status_changed' | 'resolved';
  title: string;
  body: string;
  status: string;
}): Promise<void> {
  const now = new Date().toISOString();
  const notifRef = db.collection('notifications').doc();

  await notifRef.set({
    notificationId: notifRef.id,
    userId: params.userId,
    complaintId: params.complaintId,
    type: params.type,
    title: params.title,
    body: params.body,
    status: params.status,
    read: false,
    createdAt: now,
  });

  // Also send FCM web push notification if the user registered device tokens
  const tokensSnap = await db.collection('users').doc(params.userId).collection('pushTokens').get();
  if (tokensSnap.empty) return;

  const tokens = tokensSnap.docs
    .map((doc) => doc.data()?.token)
    .filter((token): token is string => typeof token === 'string' && token.length > 0);

  if (tokens.length === 0) return;

  const response = await getMessaging().sendEachForMulticast({
    tokens,
    notification: {
      title: params.title,
      body: params.body,
    },
    data: {
      complaintId: params.complaintId,
      status: params.status,
      url: `/complaints/${params.complaintId}`,
    },
  });

  // Prune stale/unregistered tokens automatically
  const deletions: Array<Promise<unknown>> = [];
  response.responses.forEach((res, idx) => {
    const code = res.error?.code;
    if (
      code === 'messaging/invalid-registration-token' ||
      code === 'messaging/registration-token-not-registered'
    ) {
      deletions.push(
        db
          .collection('users')
          .doc(params.userId)
          .collection('pushTokens')
          .doc(tokens[idx])
          .delete()
          .catch(() => undefined)
      );
    }
  });
  await Promise.all(deletions);
}

/**
 * Firestore Trigger: Notify citizen upon successful complaint submission.
 */
export const notifyCitizenOnComplaintCreated = onDocumentCreated(
  {
    document: 'complaints/{complaintId}',
    region: REGION,
  },
  async (event) => {
    const data = event.data?.data();
    if (!data || typeof data.userId !== 'string') return;
    const complaintId = String(data.complaintId || event.params.complaintId);

    try {
      await dispatchCitizenNotification({
        userId: data.userId,
        complaintId,
        type: 'submitted',
        title: 'Complaint Submitted',
        body: `Your civic issue report ${complaintId} has been received and queued for review.`,
        status: String(data.status || 'Submitted'),
      });
    } catch (err) {
      logger.error('Failed to send submission notification', {
        complaintId,
        message: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }
);

/**
 * Firestore Trigger: Notify citizen whenever complaint status or assigned department changes.
 */
export const notifyCitizenOnStatusChange = onDocumentUpdated(
  {
    document: 'complaints/{complaintId}',
    region: REGION,
  },
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after || typeof after.userId !== 'string') return;

    const statusChanged = before.status !== after.status;
    const departmentChanged = before.assignedDepartment !== after.assignedDepartment;
    if (!statusChanged && !departmentChanged) return;

    const complaintId = String(after.complaintId || event.params.complaintId);
    const nextStatus = String(after.status || 'Updated');
    const nextDept = String(after.assignedDepartment || 'Unassigned');

    const isResolved = nextStatus === 'Resolved';
    const title = isResolved
      ? 'Complaint Resolved'
      : statusChanged
      ? `Status Updated: ${nextStatus}`
      : 'Department Assigned';

    const body = isResolved
      ? `Your report ${complaintId} has been marked as Resolved by ${nextDept}.`
      : statusChanged
      ? `Report ${complaintId} moved to "${nextStatus}" (${nextDept}).`
      : `Report ${complaintId} has been assigned to ${nextDept}.`;

    try {
      await dispatchCitizenNotification({
        userId: after.userId,
        complaintId,
        type: isResolved ? 'resolved' : 'status_changed',
        title,
        body,
        status: nextStatus,
      });
    } catch (err) {
      logger.error('Failed to send status-change notification', {
        complaintId,
        message: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }
);
