import React, { useEffect, useState } from 'react';
import { Bell, Loader2, LogOut, Save, ShieldCheck, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getFirebaseErrorMessage } from '../lib/firebase';
import { formatDateTime, validateFullName } from '../lib/validation';
import {
  updateCitizenProfileName,
  updateNotificationPreference,
} from '../services/authService';
import {
  enablePushNotifications,
  getNotificationStatus,
  type NotificationStatus,
} from '../services/notificationService';

export const ProfilePage: React.FC = () => {
  const { user, profile, refreshProfile, signOutUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(profile?.name || '');
  const [saving, setSaving] = useState(false);
  const [notifStatus, setNotifStatus] = useState<NotificationStatus>('permission-default');
  const [notifBusy, setNotifBusy] = useState(false);

  useEffect(() => {
    setName(profile?.name || '');
  }, [profile?.name]);

  useEffect(() => {
    getNotificationStatus().then(setNotifStatus);
  }, []);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const check = validateFullName(name);
    if (!check.valid) {
      showToast({ type: 'error', title: 'Invalid Name', description: check.error });
      return;
    }

    setSaving(true);
    try {
      await updateCitizenProfileName(user.uid, name);
      await refreshProfile();
      showToast({ type: 'success', title: 'Profile Updated', description: 'Your display name has been saved.' });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Update Failed',
        description: getFirebaseErrorMessage(err),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEnableNotifications = async () => {
    if (!user) return;
    setNotifBusy(true);
    try {
      const result = await enablePushNotifications(user.uid);
      if (result.enabled) {
        await updateNotificationPreference(user.uid, true);
        await refreshProfile();
        setNotifStatus('granted');
        showToast({ type: 'success', title: 'Notifications Enabled', description: result.message });
      } else {
        showToast({ type: 'warning', title: 'Notifications Not Enabled', description: result.message });
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Notification Error',
        description: getFirebaseErrorMessage(err),
      });
    } finally {
      setNotifBusy(false);
    }
  };

  const handleLogout = async () => {
    await signOutUser();
    navigate('/');
  };

  return (
    <div className="container page-section animate-fade-up">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">Account Settings</span>
          <h1 className="page-title">User Profile</h1>
          <p className="page-subtitle">
            Manage your CivicEye AI identity, role verification, and push notification preferences.
          </p>
        </div>
        <button type="button" className="btn btn-outline" onClick={handleLogout}>
          <LogOut size={16} /> Secure Logout
        </button>
      </div>

      <div className="dashboard-split">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Personal Information</h2>
              <p className="card-subtitle">Only minimal identity details are stored for accountability.</p>
            </div>
            <span className={`badge ${profile?.role === 'admin' ? 'badge-green' : 'badge-navy'}`}>
              <ShieldCheck size={13} />
              {profile?.role === 'admin' ? 'Administrator' : 'Citizen'}
            </span>
          </div>

          <form className="form-stack" onSubmit={handleSaveName}>
            <div className="form-group">
              <label htmlFor="profile-name" className="form-label">
                Full Name
              </label>
              <div className="input-with-icon">
                <User size={17} className="input-icon" />
                <input
                  id="profile-name"
                  className="form-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input className="form-input" value={profile?.email || ''} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Member Since</label>
                <input
                  className="form-input"
                  value={profile?.createdAt ? formatDateTime(profile.createdAt) : '—'}
                  disabled
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Account UID</label>
              <input className="form-input mono-id" value={profile?.uid || ''} disabled />
            </div>

            <div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 size={16} className="spin" /> Saving…
                  </>
                ) : (
                  <>
                    <Save size={16} /> Save Profile
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Push Notifications (FCM)</h2>
              <p className="card-subtitle">
                Get alerts for complaint submission, status changes, and resolution.
              </p>
            </div>
            <Bell size={20} color="#059669" />
          </div>

          <div className="form-stack">
            {notifStatus === 'pending-config' && (
              <div className="alert alert-warning">
                <div>
                  <div className="alert-title">FCM Pending Configuration</div>
                  Add <code>VITE_FIREBASE_VAPID_KEY</code> in <code>.env</code> and configure
                  Cloud Messaging in Phase 7 to activate browser push alerts.
                </div>
              </div>
            )}
            {notifStatus === 'unsupported' && (
              <div className="alert alert-info">
                <div>This browser does not support Firebase Cloud Messaging web push alerts.</div>
              </div>
            )}
            {notifStatus === 'permission-denied' && (
              <div className="alert alert-danger">
                <div>
                  Browser notifications are blocked. Enable them in your browser site settings to
                  receive real-time complaint status updates.
                </div>
              </div>
            )}
            {notifStatus === 'granted' && (
              <div className="alert alert-success">
                <div>Push notifications are enabled on this device.</div>
              </div>
            )}

            <button
              type="button"
              className="btn btn-navy"
              onClick={handleEnableNotifications}
              disabled={notifBusy || notifStatus === 'unsupported' || notifStatus === 'pending-config'}
            >
              {notifBusy ? (
                <>
                  <Loader2 size={16} className="spin" /> Configuring…
                </>
              ) : (
                <>
                  <Bell size={16} />
                  {notifStatus === 'granted' ? 'Refresh Device Token' : 'Enable Status Alerts'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
