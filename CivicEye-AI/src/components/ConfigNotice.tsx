import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { isFirebaseConfigured, missingFirebaseKeys } from '../lib/firebase';

export const ConfigNoticeStrip: React.FC = () => {
  if (isFirebaseConfigured) {
    return null;
  }
  return (
    <div className="config-strip" role="status">
      <div className="container config-strip-inner">
        <div className="config-strip-text">
          <AlertTriangle size={15} />
          <span>
            <strong>Backend Pending Configuration:</strong> Connect Firebase in{' '}
            <code>.env</code> (missing: {missingFirebaseKeys.join(', ')}) to enable live
            authentication, database storage, and Gemini AI Cloud Functions.
          </span>
        </div>
        <span className="badge badge-warning">No Mock Data Active</span>
      </div>
    </div>
  );
};

export const PendingBackendAlert: React.FC<{ feature: string }> = ({ feature }) => {
  if (isFirebaseConfigured) {
    return null;
  }
  return (
    <div className="alert alert-warning" role="alert">
      <AlertTriangle size={18} className="alert-icon" />
      <div>
        <div className="alert-title">{feature} — Pending Firebase Configuration</div>
        <div>
          Live backend credentials are not configured yet. Copy <code>.env.example</code> to{' '}
          <code>.env</code> and provide your Firebase Web App config before using this action.
          CivicEye AI never simulates login, storage, or AI responses.
        </div>
      </div>
    </div>
  );
};
