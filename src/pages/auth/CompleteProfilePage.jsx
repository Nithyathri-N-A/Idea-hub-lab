import { useState } from 'react';
import { validateName, validatePhone } from '../../utils/authValidation';
import '../../styles/pages/AuthPages.css';

function CompleteProfilePage({ email, defaultName, onComplete, onLogout }) {
  const [name, setName] = useState(defaultName || '');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const nameErr = validateName(name);
    const phoneErr = validatePhone(phone);

    if (nameErr || phoneErr) {
      setErrors({ name: nameErr, phone: phoneErr });
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await onComplete({ name, phone });
    } catch (err) {
      setServerError(err.message || 'Could not save your profile.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <header className="auth-header">
          <span className="auth-badge">Almost There</span>
          <h1>Complete Your Profile</h1>
          <p className="auth-subtitle">
            Signed in with Google as <strong>{email}</strong>. Please provide your
            name and phone number to continue.
          </p>
        </header>

        {serverError && (
          <div className="auth-alert auth-alert--error" role="alert">
            {serverError}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="complete-name">
              Full Name <span className="auth-required">*</span>
            </label>
            <input
              id="complete-name"
              type="text"
              className={`auth-input${errors.name ? ' auth-input--error' : ''}`}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors((prev) => ({ ...prev, name: '' }));
              }}
              disabled={submitting}
            />
            {errors.name && <span className="auth-field-error">{errors.name}</span>}
          </div>

          <div className="auth-field">
            <label htmlFor="complete-phone">
              Phone Number (10 digits) <span className="auth-required">*</span>
            </label>
            <input
              id="complete-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              className={`auth-input${errors.phone ? ' auth-input--error' : ''}`}
              placeholder="e.g. 9876543210"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                setErrors((prev) => ({ ...prev, phone: '' }));
              }}
              disabled={submitting}
            />
            {errors.phone && <span className="auth-field-error">{errors.phone}</span>}
          </div>

          <button type="submit" className="auth-submit-btn" disabled={submitting}>
            {submitting ? 'Saving...' : 'Continue to Idea Lab Hub'}
          </button>
        </form>

        <p className="auth-footer">
          Want to use another account?
          <button type="button" className="auth-link-btn" onClick={onLogout}>
            Sign out
          </button>
        </p>
      </section>
    </main>
  );
}

export default CompleteProfilePage;
