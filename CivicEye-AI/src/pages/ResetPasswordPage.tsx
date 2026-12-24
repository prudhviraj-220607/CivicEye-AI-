import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { PendingBackendAlert } from '../components/ConfigNotice';
import { getFirebaseErrorMessage, isFirebaseConfigured } from '../lib/firebase';
import { validateEmail } from '../lib/validation';
import { requestPasswordReset } from '../services/authService';

export const ResetPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const check = validateEmail(email);
    if (!check.valid) {
      setError(check.error || 'Enter a valid email.');
      return;
    }

    if (!isFirebaseConfigured) {
      setError('Firebase Authentication is not configured yet. Add your project values to .env.');
      return;
    }

    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(getFirebaseErrorMessage(err, 'Could not send reset link. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page animate-fade-up">
      <div className="auth-shell auth-shell-single">
        <div className="auth-form-pane">
          <span className="page-eyebrow">Account Recovery</span>
          <h1 style={{ fontSize: '1.6rem', marginBottom: 6 }}>Reset Password</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 20 }}>
            Enter your registered email address and Firebase will send a secure reset link.
          </p>

          <div style={{ marginBottom: 16 }}>
            <PendingBackendAlert feature="Password Reset" />
          </div>

          {sent ? (
            <div className="alert alert-success" role="status">
              <CheckCircle2 size={18} className="alert-icon" />
              <div>
                <div className="alert-title">Reset Email Requested</div>
                <div>
                  If an account exists for <strong>{email}</strong>, a password reset link has been
                  sent. Please check your inbox and spam folder.
                </div>
              </div>
            </div>
          ) : (
            <>
              {error && (
                <div className="alert alert-danger" role="alert" style={{ marginBottom: 16 }}>
                  <div>{error}</div>
                </div>
              )}

              <form className="form-stack" onSubmit={handleSubmit} noValidate>
                <div className="form-group">
                  <label htmlFor="reset-email" className="form-label">
                    Email Address
                  </label>
                  <div className="input-with-icon">
                    <Mail size={17} className="input-icon" />
                    <input
                      id="reset-email"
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

                <button
                  type="submit"
                  className="btn btn-primary btn-lg btn-full"
                  disabled={submitting || !isFirebaseConfigured}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={18} className="spin" /> Sending Link…
                    </>
                  ) : (
                    'Send Reset Link'
                  )}
                </button>
              </form>
            </>
          )}

          <p className="auth-footer-link">
            <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <ArrowLeft size={15} /> Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
