import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { assertFirebaseConfigured, db, isFirebaseConfigured, storage } from '../lib/firebase';
import { generateComplaintId } from '../lib/validation';
import type {
  ComplaintRecord,
  ComplaintStatus,
  ComplaintUpdate,
  NewComplaintInput,
  PublicIssuePin,
} from '../types';

function sanitizeFileExtension(mimeType: string): string {
  switch (mimeType) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    default:
      return 'jpg';
  }
}

/**
 * Uploads the validated issue photograph to Firebase Cloud Storage and creates
 * both the complaint record and initial 'Submitted' update entry atomically.
 */
export async function submitComplaint(
  userId: string,
  input: NewComplaintInput
): Promise<ComplaintRecord> {
  assertFirebaseConfigured();

  const complaintId = generateComplaintId();
  const ext = sanitizeFileExtension(input.imageFile.type);
  const storagePath = `complaints/${userId}/${complaintId}/photo.${ext}`;
  const storageRef = ref(storage!, storagePath);

  await uploadBytes(storageRef, input.imageFile, {
    contentType: input.imageFile.type,
    customMetadata: {
      complaintId,
      uploadedBy: userId,
    },
  });
  const imageUrl = await getDownloadURL(storageRef);

  const now = new Date().toISOString();
  const record: ComplaintRecord = {
    complaintId,
    userId,
    category: input.category,
    description: input.description.trim(),
    imageUrl,
    imageStoragePath: storagePath,
    latitude: input.latitude,
    longitude: input.longitude,
    address: input.address.trim(),
    aiClassification: input.aiClassification,
    severity: input.severity,
    status: 'Submitted',
    assignedDepartment: 'Unassigned',
    createdAt: now,
    updatedAt: now,
  };

  const updateId = `${complaintId}-init`;
  const initialUpdate: ComplaintUpdate = {
    updateId,
    complaintId,
    ownerUid: userId,
    status: 'Submitted',
    remarks: 'Complaint submitted by citizen and queued for review.',
    updatedBy: userId,
    updatedByRole: 'citizen',
    updatedAt: now,
  };

  const batch = writeBatch(db!);
  batch.set(doc(db!, 'complaints', complaintId), record);
  batch.set(doc(db!, 'complaintUpdates', updateId), initialUpdate);
  await batch.commit();

  return record;
}

export async function fetchCitizenComplaints(userId: string): Promise<ComplaintRecord[]> {
  if (!isFirebaseConfigured || !db) {
    return [];
  }
  const q = query(
    collection(db, 'complaints'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => d.data() as ComplaintRecord);
}

export async function fetchComplaintById(complaintId: string): Promise<ComplaintRecord | null> {
  assertFirebaseConfigured();
  const snap = await getDoc(doc(db!, 'complaints', complaintId));
  return snap.exists() ? (snap.data() as ComplaintRecord) : null;
}

export async function fetchComplaintUpdates(
  complaintId: string,
  ownerUid?: string
): Promise<ComplaintUpdate[]> {
  if (!isFirebaseConfigured || !db) {
    return [];
  }
  const q = ownerUid
    ? query(
        collection(db, 'complaintUpdates'),
        where('ownerUid', '==', ownerUid),
        where('complaintId', '==', complaintId),
        orderBy('updatedAt', 'asc')
      )
    : query(
        collection(db, 'complaintUpdates'),
        where('complaintId', '==', complaintId),
        orderBy('updatedAt', 'asc')
      );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => d.data() as ComplaintUpdate);
}

export async function fetchAllComplaintsForAdmin(): Promise<ComplaintRecord[]> {
  assertFirebaseConfigured();
  const q = query(collection(db!, 'complaints'), orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => d.data() as ComplaintRecord);
}

/**
 * Updates complaint status/department and logs an immutable update history entry.
 * Server-side Firestore Security Rules strictly enforce admin authorization.
 */
export async function adminUpdateComplaint(params: {
  complaintId: string;
  ownerUid: string;
  status: ComplaintStatus;
  assignedDepartment: string;
  remarks: string;
  adminUid: string;
}): Promise<void> {
  assertFirebaseConfigured();
  const now = new Date().toISOString();
  const updateId = `${params.complaintId}-${Date.now()}`;

  await updateDoc(doc(db!, 'complaints', params.complaintId), {
    status: params.status,
    assignedDepartment: params.assignedDepartment,
    updatedAt: now,
  });

  const historyEntry: ComplaintUpdate = {
    updateId,
    complaintId: params.complaintId,
    ownerUid: params.ownerUid,
    status: params.status,
    remarks: params.remarks.trim() || `Status changed to ${params.status}.`,
    updatedBy: params.adminUid,
    updatedByRole: 'admin',
    updatedAt: now,
  };

  await setDoc(doc(db!, 'complaintUpdates', updateId), historyEntry);
}

/**
 * Reads anonymized public map pins from `publicIssues`.
 * No citizen personal info (userId, name, email) is ever queried or exposed here.
 */
export async function fetchPublicIssuePins(): Promise<PublicIssuePin[]> {
  if (!isFirebaseConfigured || !db) {
    return [];
  }
  const q = query(collection(db, 'publicIssues'), orderBy('updatedAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs
    .map((d) => d.data() as PublicIssuePin)
    .filter((pin) => typeof pin.latitude === 'number' && typeof pin.longitude === 'number');
}
