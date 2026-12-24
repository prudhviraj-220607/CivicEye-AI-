# CivicEye AI

**Smart Civic Issue Detection and Reporting System**  
**Team Name:** UrbanVision  
**Mission:** *"See the Problem. Report the Problem. Improve the City."*

CivicEye AI is a full-stack, security-first smart-city platform built with **React + TypeScript + Vite**, **Firebase** (Authentication, Cloud Firestore, Cloud Storage, Cloud Functions v2, Cloud Messaging, Hosting), **Leaflet + OpenStreetMap**, and **Google Gemini AI** (invoked strictly server-side).

---

## Key Features

- **Citizen Portal:** Email/password registration, login, password reset, profile management, and role-based access control.
- **Civic Issue Reporting:** Camera capture or gallery upload (JPEG/PNG/WebP ≤ 5 MB), client + server validation, live preview, GPS geolocation with manual Leaflet pin refinement, and unique tracking IDs (`CEV-YYYYMMDD-XXXXXX`).
- **Secure Gemini AI Analysis:** Server-side Cloud Function (`analyzeCivicIssue`) verifies authentication, MIME type, file size, and binary magic bytes before calling Google Gemini with a secret key stored in Google Cloud Secret Manager. Output is treated strictly as an estimate and never fabricated.
- **End-to-End Tracking:** Lifecycle statuses (`Submitted` → `Under Review` → `Assigned` → `In Progress` → `Resolved` / `Rejected`) with an immutable `complaintUpdates` history timeline.
- **Administrator Console:** Verified admin-only access (Firebase custom claims), search and multi-filter table (category, severity, status), analytics charts, photo/location inspection, AI estimate review, department assignment, and official remarks.
- **Privacy-Preserving Live Map:** Interactive Leaflet + OpenStreetMap view powered by an anonymized `publicIssues` collection automatically synced by Cloud Functions — no citizen names, emails, or `userId`s are ever exposed publicly.
- **Notifications (In-App + FCM):** Automatic notifications on submission, status changes, and resolution, persisted in `notifications` and delivered via Firebase Cloud Messaging where supported.

---

## Project Structure

```text
kpr 1/
├── public/
│   ├── favicon.svg
│   └── firebase-messaging-sw.js      # FCM background push service worker
├── src/
│   ├── components/                   # Navbar, Footer, LeafletMap, StatusBadge, ProtectedRoute, etc.
│   ├── context/                      # AuthContext (custom-claim verified), ToastContext
│   ├── lib/                          # constants.ts, firebase.ts, validation.ts
│   ├── pages/                        # Home, Auth, Dashboards, Report, Detail, Map, Profile
│   ├── services/                     # auth, complaint, ai, notification services
│   ├── styles/                       # index.css, pages.css (Navy / White / Green design system)
│   ├── test/                         # Vitest unit & component tests
│   └── types/                        # Shared TypeScript interfaces
├── functions/
│   ├── src/
│   │   ├── index.ts                  # analyzeCivicIssue, syncPublicIssueOnWrite, notifications
│   │   ├── gemini.ts                 # @google/generative-ai server-side integration
│   │   ├── validation.ts             # Magic-byte, MIME, size & JSON schema validation
│   │   └── __tests__/                # Backend unit tests
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── scripts/
│   └── setAdminClaim.mjs             # Trusted CLI utility to grant/revoke admin claims
├── firebase.json                     # Hosting, Firestore, Storage, Functions & Emulators config
├── .firebaserc.example
├── firestore.rules                   # Strict RBAC & validation rules
├── firestore.indexes.json            # Required composite indexes
├── storage.rules                     # Owner-scoped, <= 5 MB image-only storage rules
├── .env.example                      # Frontend environment template (NO Gemini key!)
└── README.md
```

---

## Prerequisites

1. **Node.js LTS** (v20 or v22) with `npm` — https://nodejs.org
2. **Firebase CLI**:
   ```bash
   npm install -g firebase-tools
   firebase login
   ```
3. **Firebase Project** (https://console.firebase.google.com):
   - Register a **Web App**
   - Enable **Authentication** → Email/Password
   - Create **Cloud Firestore** database
   - Enable **Cloud Storage**
   - Enable **Blaze** billing plan (required for Cloud Functions making outbound calls to Gemini API)
   - Optional: generate a **Web Push Certificate (VAPID key)** under *Project Settings → Cloud Messaging*
4. **Google Gemini API Key** — https://aistudio.google.com/apikey
5. *(Optional)* **Java 11+** if running the local Firebase Emulator Suite

---

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
npm --prefix functions install
```

### 2. Configure Frontend Environment

Copy `.env.example` to `.env` and fill in your **real** Firebase Web App values:

```bash
cp .env.example .env
```

> **Security:** Never place `GEMINI_API_KEY` or any private service account secret in `.env`. Variables prefixed with `VITE_` are bundled into public browser code.

### 3. Link Your Firebase Project

Copy `.firebaserc.example` to `.firebaserc` and replace `YOUR_FIREBASE_PROJECT_ID` with your real Firebase project ID:

```bash
cp .firebaserc.example .firebaserc
```

### 4. Configure Server-Side Gemini Secret

Store the Gemini API key in Google Cloud Secret Manager:

```bash
firebase functions:secrets:set GEMINI_API_KEY
```

For local emulator testing only, create `functions/.secret.local` (git-ignored) with:

```env
GEMINI_API_KEY=your_real_gemini_api_key
```

---

## Running Locally & Testing

### Frontend Dev Server

```bash
npm run dev
```

### Type-Check, Build & Unit Tests

```bash
npm run lint                      # TypeScript check (frontend)
npm test                          # Vitest unit & component tests (frontend)
npm run build                     # Production build -> dist/

npm --prefix functions run build  # Compile Cloud Functions
npm --prefix functions test       # Vitest unit tests (backend validation & Gemini parsing)
```

### Local Firebase Emulators *(requires Java 11+)*

Set `VITE_USE_FIREBASE_EMULATORS=true` in `.env`, then run:

```bash
firebase emulators:start
```

---

## Granting Administrator Access

Users can **never** self-assign administrator rights. After registering the admin account through the normal Sign Up page, grant the custom claim from a trusted machine using a Firebase Admin service account key:

```powershell
# PowerShell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\service-account.json"
node scripts/setAdminClaim.mjs admin@municipality.gov grant
```

Ask the administrator to sign out and sign back in (refreshing the ID token) so the `admin: true` claim takes effect in both the UI and Security Rules.

---

## Deployment to Firebase

Deploy rules, indexes, functions, and the Hosting frontend:

```bash
npm run build
firebase deploy --only firestore:rules,firestore:indexes,storage
firebase deploy --only functions
firebase deploy --only hosting
```

Or deploy everything together:

```bash
npm run build && firebase deploy
```

After deployment, Firebase Hosting prints your live public URL (`https://<project-id>.web.app`).

---

## Security Architecture Summary

- **No frontend secrets:** Gemini API key lives exclusively in Cloud Secret Manager and is accessed only inside `analyzeCivicIssue`.
- **No fake AI or mock records:** Unconfigured integrations explicitly display a pending notice instead of generating fake data.
- **Strict RBAC:** Both `firestore.rules` and `storage.rules` verify server-signed Firebase Auth custom claims (`request.auth.token.admin == true`).
- **Owner isolation:** Citizens can only read their own `complaints`, `complaintUpdates`, and `notifications`; `publicIssues` contains only anonymized map coordinates/status/category.
- **Input & file hardening:** Client-side validation + Storage rule enforcement (JPEG/PNG/WebP ≤ 5 MB) + server-side magic-byte verification in `functions/src/validation.ts`.
