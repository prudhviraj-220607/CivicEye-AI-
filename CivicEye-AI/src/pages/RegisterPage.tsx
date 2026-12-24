import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { PendingBackendAlert } from '../components/ConfigNotice';
import { useToast } from '../context/ToastContext';
import { getFirebaseErrorMessage, isFirebaseConfigured } from '../lib/firebase';
import { validateEmail, validateFullName, validatePassword } from '../lib/validation';
import { registerCitizen } from '../services/authService';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const nameCheck = validateFullName(name);
    if (!nameCheck.valid) {
      setError(nameCheck.error || 'Enter a valid name.');
      return;
    }
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setError(emailCheck.error || 'Enter a valid email.');
      return;
    }
    const passwordCheck = validatePassword(password);
    if (!passwordCheck.valid) {
      setError(passwordCheck.error || 'Enter a stronger password.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (!isFirebaseConfigured) {
      setError('Firebase Authentication is not configured yet. Add your project values to .env.');
      return;
    }

    setSubmitting(true);
    try {
      await registerCitizen(name, email, password);
      showToast({
        type: 'success',
        title: 'Account created',
        description: 'Your citizen account is ready. Welcome to CivicEye AI!',
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getFirebaseErrorMessage(err, 'Unable to register account. Please try again.'));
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
            <h2 style={{ marginTop: 28 }}>Join CivicEye AI</h2>
            <p>
              Register as a citizen to report damaged roads, broken streetlights, water leaks, and
              other public infrastructure issues in your area.
            </p>
            <ul className="auth-aside-list">
              <li>
                <CheckCircle2 size={17} color="#34D399" /> Standard Citizen role assigned securely
              </li>
              <li>
                <CheckCircle2 size={17} color="#34D399" /> Private information stays protected
              </li>
              <li>
                <CheckCircle2 size={17} color="#34D399" /> Instant unique ID for every report
              </li>
            </ul>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.58)' }}>
            Security notice: Users cannot self-assign administrator privileges.
          </p>
        </div>

        <div className="auth-form-pane">
          <span className="page-eyebrow">Citizen Registration</span>
          <h1 style={{ fontSize: '1.65rem', marginBottom: 6 }}>Create Account</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 20 }}>
            Start reporting civic issues with photo evidence and GPS accuracy.
          </p>

          <div style={{ marginBottom: 16 }}>
            <PendingBackendAlert feature="Citizen Registration" />
          </div>

          {error && (
            <div className="alert alert-danger" role="alert" style={{ marginBottom: 16 }}>
              <div>{error}</div>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="reg-name" className="form-label">
                Full Name
              </label>
              <div className="input-with-icon">
                <User size={17} className="input-icon" />
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  className="form-input"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reg-email" className="form-label">
                Email Address
              </label>
              <div className="input-with-icon">
                <Mail size={17} className="input-icon" />
                <input
                  id="reg-email"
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

            <div className="form-grid-2">
              <div className="form-group">
                <label htmlFor="reg-password" className="form-label">
                  Password
                </label>
                <div className="input-with-icon">
                  <Lock size={17} className="input-icon" />
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="form-input"
                    style={{ paddingRight: 42 }}
                    placeholder="8+ chars, letters & numbers"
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
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="reg-confirm" className="form-label">
                  Confirm Password
                </label>
                <div className="input-with-icon">
                  <Lock size={17} className="input-icon" />
                  <input
                    id="reg-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="form-input"
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-full"
              disabled={submitting || !isFirebaseConfigured}
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="spin" /> Creating Account…
                </>
              ) : (
                'Create Citizen Account'
              )}
            </button>
          </form>

          <p className="auth-footer-link">
            Already registered? <Link to="/login">Sign in here</Link>
          </p>
        </div>
      </div>
    </div>
  );
};
