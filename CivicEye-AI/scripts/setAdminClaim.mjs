/**
 * CivicEye AI — Trusted Admin Custom Claim Utility
 *
 * Run ONLY from a trusted administrator machine with a Firebase Service Account key
 * (or Application Default Credentials). Never bundle service account keys in the app.
 *
 * Usage:
 *   set GOOGLE_APPLICATION_CREDENTIALS=C:\path\to\service-account.json
 *   node scripts/setAdminClaim.mjs admin@municipality.gov grant
 *   node scripts/setAdminClaim.mjs admin@municipality.gov revoke
 *
 * Note: After granting or revoking, the user must sign out and sign back in
 * (or refresh their ID token) for the new claim to take effect.
 */

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const admin = require('../functions/node_modules/firebase-admin');

const [email, action = 'grant'] = process.argv.slice(2);

if (!email || !['grant', 'revoke'].includes(action)) {
  console.error('Usage: node scripts/setAdminClaim.mjs <email> <grant|revoke>');
  process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.applicationDefault(),
});

async function run() {
  const userRecord = await admin.auth().getUserByEmail(email.trim());
  const isGrant = action === 'grant';

  await admin.auth().setCustomUserClaims(userRecord.uid, {
    admin: isGrant,
    role: isGrant ? 'admin' : 'citizen',
  });

  await admin
    .firestore()
    .collection('users')
    .doc(userRecord.uid)
    .set(
      {
        uid: userRecord.uid,
        email: userRecord.email || email.trim(),
        role: isGrant ? 'admin' : 'citizen',
      },
      { merge: true }
    );

  console.log(
    `Success: ${isGrant ? 'Granted' : 'Revoked'} administrator privileges for ${email} (uid: ${userRecord.uid}).`
  );
  console.log('Ask the user to sign out and sign back in to refresh their ID token.');
}

run().catch((err) => {
  console.error('Failed to update custom claims:', err?.message || err);
  process.exit(1);
});
