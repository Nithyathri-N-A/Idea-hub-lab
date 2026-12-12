import { useState } from 'react';
import BrandTitle from '../../components/BrandTitle';
import InteractiveLogo from '../../components/InteractiveLogo';
import {
  completeEmailSignup,
  findUserByEmail,
  sendEmailOtp,
  signInWithGoogle,
  verifyEmailOtp,
} from '../../services/authService';
import {
  validateConfirmPassword,
  validateEmail,
  validateName,
  validatePassword,
  validatePhone,
} from '../../utils/authValidation';
import '../../styles/pages/AuthPages.css';

function SignupPage({ onSwitchToLogin, onBackToHome, onSignupSuccess }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [otpSent, setOtpSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handlePhoneChange = (e) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(digitsOnly);
    setFieldErrors((prev) => ({ ...prev, phone: '' }));
  };

  const handleSendOtp = async () => {
    setServerError('');
    setSuccessMsg('');

    const emailErr = validateEmail(email);
    if (emailErr) {
      setFieldErrors((prev) => ({ ...prev, email: emailErr }));
      return;
    }

    setSendingOtp(true);
    try {
      const existing = await findUserByEmail(email);
      if (existing) {
        setServerError(
          'An account with this email already exists. Please sign in instead.'
        );
        return;
      }

      await sendEmailOtp(email);
      setOtpSent(true);
      setSuccessMsg('A 6-digit verification code has been sent to your email.');
    } catch (err) {
      setServerError(err.message || 'Could not send verification code.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleConfirmOtp = async () => {
    setServerError('');
    setSuccessMsg('');

    if (!otp || otp.trim().length !== 6) {
      setFieldErrors((prev) => ({
        ...prev,
        otp: 'Please enter the 6-digit verification code.',
      }));
      return;
    }

    setVerifyingOtp(true);
    try {
      await verifyEmailOtp(email, otp);
      setEmailVerified(true);
      setOtpSent(false);
      setFieldErrors((prev) => ({ ...prev, otp: '' }));
      setSuccessMsg('Email verified! Now set your password below.');
    } catch (err) {
      setServerError(err.message || 'Invalid verification code.');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleEmailSignup = async (e) => {
    e.preventDefault();
    setServerError('');
    setSuccessMsg('');

    const nameErr = validateName(name);
    const phoneErr = validatePhone(phone);
    const emailErr = validateEmail(email);
    const pwdErr = validatePassword(password);
    const confirmErr = validateConfirmPassword(password, confirmPassword);

    if (nameErr || phoneErr || emailErr || pwdErr || confirmErr) {
      setFieldErrors({
        name: nameErr,
        phone: phoneErr,
        email: emailErr,
        password: pwdErr,
        confirmPassword: confirmErr,
      });
      return;
    }

    if (!emailVerified) {
      setServerError('Please verify your email address with the 6-digit code first.');
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      await completeEmailSignup({ name, phone, email, password });
      if (onSignupSuccess) {
        await onSignupSuccess();
      }
    } catch (err) {
      setServerError(err.message || 'Could not complete registration.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignup = async () => {
    setServerError('');
    setSuccessMsg('');

    const nameErr = validateName(name);
    const phoneErr = validatePhone(phone);

    if (nameErr || phoneErr) {
      setFieldErrors((prev) => ({
        ...prev,
        name: nameErr,
        phone: phoneErr,
      }));
      setServerError(
        'Please enter your Name and 10-digit Phone Number before continuing with Google.'
      );
      return;
    }

    setFieldErrors({});
    setGoogleLoading(true);
    try {
      await signInWithGoogle('signup', { name: name.trim(), phone: phone.trim() });
    } catch (err) {
      setServerError(err.message || 'Could not initiate Google signup.');
      setGoogleLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-split-layout">
        <aside className="auth-showcase">
          <InteractiveLogo size="lg" />
          <BrandTitle />
          <p className="auth-showcase-tagline">
            Student Innovation and Collaboration Platform — Join to pitch ideas,
            build teams, and connect with mentors.
          </p>
        </aside>

        <section className="auth-card">
          {onBackToHome && (
            <button
              type="button"
              className="auth-link-btn"
              style={{ marginLeft: 0, marginBottom: '0.75rem', fontSize: '0.84rem' }}
              onClick={onBackToHome}
            >
              ← Back to Home
            </button>
          )}
          <header className="auth-header">
            <h2 className="auth-heading">Create Your Account</h2>
            <p className="auth-subtitle">
              Verify your email and join the innovation ecosystem.
            </p>
          </header>

        {serverError && (
          <div className="auth-alert auth-alert--error" role="alert">
            {serverError}
          </div>
        )}

        {successMsg && (
          <div className="auth-alert auth-alert--success" role="status">
            {successMsg}
          </div>
        )}

        <form className="auth-form" onSubmit={handleEmailSignup} noValidate>
          <div className="auth-field">
            <label htmlFor="signup-name">
              Full Name <span className="auth-required">*</span>
            </label>
            <input
              id="signup-name"
              type="text"
              className={`auth-input${fieldErrors.name ? ' auth-input--error' : ''}`}
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setFieldErrors((prev) => ({ ...prev, name: '' }));
              }}
              autoComplete="name"
              disabled={submitting || googleLoading}
            />
            {fieldErrors.name && (
              <span className="auth-field-error">{fieldErrors.name}</span>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="signup-phone">
              Phone Number (10 digits) <span className="auth-required">*</span>
            </label>
            <input
              id="signup-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              className={`auth-input${fieldErrors.phone ? ' auth-input--error' : ''}`}
              placeholder="e.g. 9876543210"
              value={phone}
              onChange={handlePhoneChange}
              autoComplete="tel"
              disabled={submitting || googleLoading}
            />
            {fieldErrors.phone ? (
              <span className="auth-field-error">{fieldErrors.phone}</span>
            ) : (
              <span className="auth-field-hint">
                Required for both email and Google signup ({phone.length}/10 digits)
              </span>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="signup-email">
              Email Address <span className="auth-required">*</span>
            </label>
            <div className="auth-inline-row">
              <input
                id="signup-email"
                type="email"
                className={`auth-input${fieldErrors.email ? ' auth-input--error' : ''}`}
                placeholder="name@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailVerified(false);
                  setOtpSent(false);
                  setFieldErrors((prev) => ({ ...prev, email: '' }));
                }}
                autoComplete="email"
                disabled={emailVerified || submitting || googleLoading}
              />
              <button
                type="button"
                className={`auth-verify-btn${
                  emailVerified ? ' auth-verify-btn--verified' : ''
                }`}
                onClick={handleSendOtp}
                disabled={emailVerified || sendingOtp || submitting || googleLoading}
              >
                {emailVerified
                  ? 'Verified ✓'
                  : sendingOtp
                    ? 'Sending...'
                    : otpSent
                      ? 'Resend'
                      : 'Verify'}
              </button>
            </div>
            {fieldErrors.email && (
              <span className="auth-field-error">{fieldErrors.email}</span>
            )}
          </div>

          {otpSent && !emailVerified && (
            <div className="auth-otp-box">
              <span className="auth-otp-hint">
                Enter the 6-digit verification code sent to {email}
              </span>
              <div className="auth-inline-row">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className={`auth-input${fieldErrors.otp ? ' auth-input--error' : ''}`}
                  placeholder="6-digit code"
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                    setFieldErrors((prev) => ({ ...prev, otp: '' }));
                  }}
                />
                <button
                  type="button"
                  className="auth-verify-btn"
                  onClick={handleConfirmOtp}
                  disabled={verifyingOtp}
                >
                  {verifyingOtp ? 'Checking...' : 'Confirm'}
                </button>
              </div>
              {fieldErrors.otp && (
                <span className="auth-field-error">{fieldErrors.otp}</span>
              )}
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="signup-password">
              Password <span className="auth-required">*</span>
            </label>
            <div className="auth-input-wrap">
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                className={`auth-input auth-input--with-toggle${
                  fieldErrors.password ? ' auth-input--error' : ''
                }`}
                placeholder={
                  emailVerified
                    ? 'At least 6 characters'
                    : 'Verify email first to set password'
                }
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, password: '' }));
                }}
                autoComplete="new-password"
                disabled={!emailVerified || submitting || googleLoading}
              />
              <button
                type="button"
                className="auth-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                tabIndex={-1}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {fieldErrors.password && (
              <span className="auth-field-error">{fieldErrors.password}</span>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="signup-confirm-password">
              Confirm Password <span className="auth-required">*</span>
            </label>
            <div className="auth-input-wrap">
              <input
                id="signup-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                className={`auth-input auth-input--with-toggle${
                  fieldErrors.confirmPassword ? ' auth-input--error' : ''
                }`}
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                }}
                autoComplete="new-password"
                disabled={!emailVerified || submitting || googleLoading}
              />
              <button
                type="button"
                className="auth-toggle-btn"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                tabIndex={-1}
              >
                {showConfirmPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {fieldErrors.confirmPassword && (
              <span className="auth-field-error">{fieldErrors.confirmPassword}</span>
            )}
          </div>

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={!emailVerified || submitting || googleLoading}
          >
            {submitting ? 'Creating Account...' : 'Sign Up'}
          </button>
        </form>

        <div className="auth-divider">
          <span>or</span>
        </div>

        <button
          type="button"
          className="auth-google-btn"
          onClick={handleGoogleSignup}
          disabled={submitting || googleLoading}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
            />
          </svg>
          {googleLoading ? 'Connecting to Google...' : 'Continue with Google'}
        </button>

        <p className="auth-footer">
          Already have an account?
          <button
            type="button"
            className="auth-link-btn"
            onClick={onSwitchToLogin}
          >
            Sign in
          </button>
        </p>
        </section>
      </div>
    </main>
  );
}

export default SignupPage;
