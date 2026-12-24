import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { PendingBackendAlert } from '../components/ConfigNotice';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getFirebaseErrorMessage, isFirebaseConfigured } from '../lib/firebase';
import { validateEmail } from '../lib/validation';
import { fetchUserProfile, loginWithEmail, logoutCurrentUser } from '../services/authService';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setError(emailCheck.error || 'Enter a valid administrator email.');
      return;
    }
    if (!password) {
      setError('Password is required.');
      return;
    }
    if (!isFirebaseConfigured) {
      setError('Firebase Authentication is not configured yet. Add your project values to .env.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await loginWithEmail(email, password);
      const profile = await fetchUserProfile(user);
      if (profile.role !== 'admin') {
        await logoutCurrentUser();
        setError(
          'Access denied. This account does not have an authorized administrator claim (admin: true).'
        );
        return;
      }
      await refreshProfile();
      showToast({
        type: 'success',
        title: 'Administrator Verified',
        description: 'Welcome to the CivicEye AI Management Console.',
      });
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(getFirebaseErrorMessage(err, 'Administrator sign-in failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page animate-fade-up">
      <div className="auth-shell">
        <div className="auth-aside" style={{ background: 'linear-gradient(160deg, #061326, #0F294E)' }}>
          <div>
            <BrandLogo />
            <div style={{ marginTop: 28 }}>
              <span className="badge badge-green">
                <ShieldCheck size={14} /> Restricted Console
              </span>
            </div>
            <h2 style={{ marginTop: 14 }}>Administrator Portal</h2>
            <p>
              Authorized municipal administrators review citizen complaints, inspect Gemini AI
              severity estimates, assign responsible departments, and update complaint statuses.
            </p>
            <div
              style={{
                marginTop: 22,
                padding: 14,
                borderRadius: 12,
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.12)',
                fontSize: '0.82rem',
                color: 'rgba(255,255,255,0.78)',
              }}
            >
              Admin privileges are granted exclusively via Firebase Admin SDK custom claims (
              <code>admin: true</code>) and enforced by Firestore & Storage security rules.
            </div>
          </div>
          <p style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.6)' }}>
            Citizen reporting?{' '}
            <Link to="/login" style={{ color: '#34D399', fontWeight: 600 }}>
              Citizen Sign In
            </Link>
          </p>
        </div>

        <div className="auth-form-pane">
          <span className="page-eyebrow">Role-Verified Access</span>
          <h1 style={{ fontSize: '1.65rem', marginBottom: 6 }}>Administrator Login</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 20 }}>
            Sign in with your authorized municipal administrator account.
          </p>

          <div style={{ marginBottom: 16 }}>
            <PendingBackendAlert feature="Administrator Login" />
          </div>

          {error && (
            <div className="alert alert-danger" role="alert" style={{ marginBottom: 16 }}>
              <div>{error}</div>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="admin-email" className="form-label">
                Administrator Email
              </label>
              <div className="input-with-icon">
                <Mail size={17} className="input-icon" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  className="form-input"
                  placeholder="admin@municipality.gov"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="admin-password" className="form-label">
                Password
              </label>
              <div className="input-with-icon">
                <Lock size={17} className="input-icon" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="form-input"
                  style={{ paddingRight: 44 }}
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="input-action"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-navy btn-lg btn-full"
              disabled={submitting || !isFirebaseConfigured}
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="spin" /> Verifying Admin Role…
                </>
              ) : (
                <>
                  <ShieldCheck size={18} /> Sign In as Administrator
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
