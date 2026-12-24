import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { PendingBackendAlert } from '../components/ConfigNotice';
import { useToast } from '../context/ToastContext';
import { getFirebaseErrorMessage, isFirebaseConfigured } from '../lib/firebase';
import { validateEmail } from '../lib/validation';
import { loginWithEmail } from '../services/authService';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const redirectPath = (location.state as { from?: string } | null)?.from || '/dashboard';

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
      setError(emailCheck.error || 'Enter a valid email.');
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
      await loginWithEmail(email, password);
      showToast({
        type: 'success',
        title: 'Welcome back',
        description: 'Signed in securely to CivicEye AI.',
      });
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(getFirebaseErrorMessage(err, 'Unable to sign in. Please verify your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page animate-fade-up">
      <div className="auth-shell">
        <div className="auth-aside">
          <div>
            <BrandLogo />
            <h2 style={{ marginTop: 28 }}>Citizen Access Portal</h2>
            <p>
              Sign in to report public infrastructure issues, inspect AI severity estimates, and
              receive status notifications.
            </p>
            <ul className="auth-aside-list">
              <li>
                <CheckCircle2 size={17} color="#34D399" /> Private access to your complaint history
              </li>
              <li>
                <CheckCircle2 size={17} color="#34D399" /> Direct camera upload & GPS tagging
              </li>
              <li>
                <CheckCircle2 size={17} color="#34D399" /> Track resolution with unique IDs
              </li>
            </ul>
          </div>
          <p style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.6)' }}>
            Are you a municipal administrator?{' '}
            <Link to="/admin/login" style={{ color: '#34D399', fontWeight: 600 }}>
              Use the Admin Portal
            </Link>
          </p>
        </div>

        <div className="auth-form-pane">
          <span className="page-eyebrow">Citizen Authentication</span>
          <h1 style={{ fontSize: '1.65rem', marginBottom: 6 }}>Sign In</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 20 }}>
            Access your CivicEye AI citizen dashboard.
          </p>

          <div style={{ marginBottom: 16 }}>
            <PendingBackendAlert feature="Citizen Login" />
          </div>

          {error && (
            <div className="alert alert-danger" role="alert" style={{ marginBottom: 16 }}>
              <div>{error}</div>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="login-email" className="form-label">
                Email Address
              </label>
              <div className="input-with-icon">
                <Mail size={17} className="input-icon" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  className="form-input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="login-password" className="form-label">
                Password
                <Link
                  to="/reset-password"
                  style={{ fontSize: '0.8rem', color: 'var(--navy-700)', fontWeight: 600 }}
                >
                  Forgot password?
                </Link>
              </label>
              <div className="input-with-icon">
                <Lock size={17} className="input-icon" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="form-input"
                  style={{ paddingRight: 44 }}
                  placeholder="Enter your password"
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
              className="btn btn-primary btn-lg btn-full"
              disabled={submitting || !isFirebaseConfigured}
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="spin" /> Signing In…
                </>
              ) : (
                'Sign In to Dashboard'
              )}
            </button>
          </form>

          <p className="auth-footer-link">
            New to CivicEye AI? <Link to="/register">Create a citizen account</Link>
          </p>
        </div>
      </div>
    </div>
  );
};
