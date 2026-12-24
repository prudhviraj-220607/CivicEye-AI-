import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { assertFirebaseConfigured, auth, db } from '../lib/firebase';
import type { UserProfile, UserRole } from '../types';

/**
 * Registers a new citizen account.
 * Security invariant: role is ALWAYS set to 'citizen' and can never be escalated from the client.
 */
export async function registerCitizen(name: string, email: string, password: string): Promise<UserProfile> {
  assertFirebaseConfigured();
  const credential = await createUserWithEmailAndPassword(auth!, email.trim(), password);
  const trimmedName = name.trim();

  await updateProfile(credential.user, { displayName: trimmedName });

  const profile: UserProfile = {
    uid: credential.user.uid,
    name: trimmedName,
    email: credential.user.email ?? email.trim(),
    role: 'citizen',
    createdAt: new Date().toISOString(),
    notificationsEnabled: false,
  };

  await setDoc(doc(db!, 'users', credential.user.uid), profile);
  return profile;
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  assertFirebaseConfigured();
  const credential = await signInWithEmailAndPassword(auth!, email.trim(), password);
  return credential.user;
}

export async function logoutCurrentUser(): Promise<void> {
  assertFirebaseConfigured();
  await signOut(auth!);
}

export async function requestPasswordReset(email: string): Promise<void> {
  assertFirebaseConfigured();
  await sendPasswordResetEmail(auth!, email.trim());
}

/**
 * Loads the authenticated user's profile and verifies admin privileges via Firebase custom claims
 * (with Firestore role fallback only when non-privileged; admin UI always requires server-verified claim/rule).
 */
export async function fetchUserProfile(user: User): Promise<UserProfile> {
  assertFirebaseConfigured();
  const tokenResult = await user.getIdTokenResult(true);
  const hasAdminClaim = tokenResult.claims.admin === true || tokenResult.claims.role === 'admin';

  const snap = await getDoc(doc(db!, 'users', user.uid));
  const data = snap.exists() ? (snap.data() as Partial<UserProfile>) : {};

  // Never trust client-mutable profile fields to grant admin without a custom claim
  const verifiedRole: UserRole = hasAdminClaim ? 'admin' : 'citizen';

  return {
    uid: user.uid,
    name: data.name || user.displayName || 'Citizen',
    email: data.email || user.email || '',
    role: verifiedRole,
    createdAt: data.createdAt || user.metadata.creationTime || new Date().toISOString(),
    notificationsEnabled: Boolean(data.notificationsEnabled),
  };
}

export async function updateCitizenProfileName(uid: string, name: string): Promise<void> {
  assertFirebaseConfigured();
  const trimmedName = name.trim();
  if (auth!.currentUser && auth!.currentUser.uid === uid) {
    await updateProfile(auth!.currentUser, { displayName: trimmedName });
  }
  await updateDoc(doc(db!, 'users', uid), { name: trimmedName });
}

export async function updateNotificationPreference(uid: string, enabled: boolean): Promise<void> {
  assertFirebaseConfigured();
  await updateDoc(doc(db!, 'users', uid), { notificationsEnabled: enabled });
}
