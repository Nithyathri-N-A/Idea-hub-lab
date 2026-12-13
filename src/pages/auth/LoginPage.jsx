import { useState } from 'react';
import BrandTitle from '../../components/BrandTitle';
import InteractiveLogo from '../../components/InteractiveLogo';
import { signInWithEmail, signInWithGoogle } from '../../services/authService';
import { validateEmail, validatePassword } from '../../utils/authValidation';
import '../../styles/pages/AuthPages.css';

function LoginPage({ onSwitchToSignup, onBackToHome, externalError, clearExternalError }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const displayedError = serverError;

  const handleLogin = async (e) => {
    e.preventDefault();
    setServerError('');
    if (clearExternalError) clearExternalError();

    const emailErr = validateEmail(email);
    const pwdErr = validatePassword(password);

    if (emailErr || pwdErr) {
      setFieldErrors({ email: emailErr, password: pwdErr });
      return;
    }

    setFieldErrors({});
    setLoading(true);
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      setServerError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setServerError('');
    if (clearExternalError) clearExternalError();
    setGoogleLoading(true);
    try {
      await signInWithGoogle('login');
    } catch (err) {
      setServerError(err.message || 'Could not initiate Google sign-in.');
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
            Student Innovation and Collaboration Platform — Pitch ideas, form
            teams, connect with mentors, and discover opportunities.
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
              ← Go to Home
            </button>
          )}
          <header className="auth-header">
            <h2 className="auth-heading">Welcome Back</h2>
            <p className="auth-subtitle">
              Sign in to continue to your Idea Lab Hub workspace.
            </p>
          </header>

          {displayedError && (
            <div className="auth-alert auth-alert--error" role="alert">
              {displayedError}
            </div>
          )}

          <form className="auth-form" onSubmit={handleLogin} noValidate>
            <div className="auth-field">
              <label htmlFor="login-email">
                Email Address <span className="auth-required">*</span>
              </label>
              <input
                id="login-email"
                type="email"
                className={`auth-input${fieldErrors.email ? ' auth-input--error' : ''}`}
                placeholder="name@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, email: '' }));
                }}
                autoComplete="email"
                disabled={loading || googleLoading}
              />
              {fieldErrors.email && (
                <span className="auth-field-error">{fieldErrors.email}</span>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="login-password">
                Password <span className="auth-required">*</span>
              </label>
              <div className="auth-input-wrap">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className={`auth-input auth-input--with-toggle${fieldErrors.password ? ' auth-input--error' : ''
                    }`}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  autoComplete="current-password"
                  disabled={loading || googleLoading}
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

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={loading || googleLoading}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="auth-divider">
            <span>or</span>
          </div>

          <button
            type="button"
            className="auth-google-btn"
            onClick={handleGoogleLogin}
            disabled={loading || googleLoading}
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

          {externalError && (
            <div
              className="auth-alert auth-alert--error"
              role="alert"
              style={{ marginTop: '0.75rem', marginBottom: 0 }}
            >
              {externalError}
            </div>
          )}

          <p className="auth-footer">
            New user?
            <button
              type="button"
              className="auth-link-btn"
              onClick={onSwitchToSignup}
            >
              Sign up
            </button>
          </p>
        </section>
      </div>
    </main>
  );
}

export default LoginPage;
