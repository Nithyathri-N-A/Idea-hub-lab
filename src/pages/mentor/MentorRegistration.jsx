import { useRef, useState } from 'react';
import { registerMentor } from '../../services/mentorService';
import {
  DEPARTMENT_OPTIONS,
  EXPERIENCE_OPTIONS,
  EXPERTISE_OPTIONS,
  INITIAL_FORM_DATA,
  QUALIFICATION_OPTIONS,
  validateField,
  validateForm,
} from '../../utils/mentorValidation';
import '../../styles/pages/MentorRegistration.css';

const FIELD_ORDER = Object.keys(INITIAL_FORM_DATA);

function FormField({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  error,
  required = false,
  placeholder,
  options,
  fullWidth = false,
  autoComplete,
  inputRef,
  disabled = false,
}) {
  const errorId = `${id}-error`;
  const hasError = Boolean(error);

  return (
    <div className={`mentor-field${fullWidth ? ' mentor-field--full' : ''}`}>
      <label className="mentor-label" htmlFor={id}>
        <span>{label}</span>
        {required ? (
          <span className="mentor-required" aria-hidden="true">
            *
          </span>
        ) : (
          <span className="mentor-optional">(Optional)</span>
        )}
      </label>

      {options ? (
        <div className="mentor-select-wrap">
          <select
            ref={inputRef}
            id={id}
            name={name}
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            required={required}
            disabled={disabled}
            aria-required={required}
            aria-invalid={hasError}
            aria-describedby={hasError ? errorId : undefined}
            className={`mentor-control mentor-select${hasError ? ' mentor-control--error' : ''}${!value ? ' mentor-select--placeholder' : ''
              }`}
          >
            <option value="">{placeholder}</option>
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <span className="mentor-select-chevron" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
              <path
                d="M5 7.5L10 12.5L15 7.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </div>
      ) : (
        <input
          ref={inputRef}
          id={id}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          aria-required={required}
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : undefined}
          className={`mentor-control${hasError ? ' mentor-control--error' : ''}`}
        />
      )}

      {hasError && (
        <p id={errorId} className="mentor-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function MentorRegistration() {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submittedMentor, setSubmittedMentor] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const fieldRefs = useRef({});
  const isSubmittingRef = useRef(false);

  const setFieldRef = (name) => (element) => {
    fieldRefs.current[name] = element;
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (touched[name] || errors[name]) {
      const nextError = validateField(name, value);
      setErrors((prev) => ({ ...prev, [name]: nextError }));
    }
  };

  const handleBlur = (event) => {
    const { name, value } = event.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const nextError = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: nextError }));
  };

  const resetForm = () => {
    if (isSubmittingRef.current) return;
    setFormData(INITIAL_FORM_DATA);
    setErrors({});
    setTouched({});
    setSubmittedMentor(null);
    setSubmitError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmittingRef.current) {
      return;
    }

    setSubmitError('');
    setSubmittedMentor(null);

    const allTouched = FIELD_ORDER.reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
    setTouched(allTouched);

    const { isValid, errors: validationErrors } = validateForm(formData);
    setErrors(validationErrors);

    if (!isValid) {
      const firstInvalidField = FIELD_ORDER.find((key) => validationErrors[key]);
      if (firstInvalidField && fieldRefs.current[firstInvalidField]) {
        fieldRefs.current[firstInvalidField].focus();
      }
      return;
    }

    const sanitizedData = Object.fromEntries(
      Object.entries(formData).map(([key, val]) => [key, val.trim()])
    );

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      await registerMentor(sanitizedData);
      setSubmittedMentor(sanitizedData);
      setFormData(INITIAL_FORM_DATA);
      setErrors({});
      setTouched({});
    } catch (err) {
      setSubmitError(
        err.message || 'Unable to complete mentor registration. Please try again.'
      );
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="mentor-page">
      <nav className="mentor-topbar" aria-label="Mentor module navigation">
        <div className="mentor-topbar-inner">
          <a href="#top" className="mentor-brand">
            <span className="mentor-brand-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span>Idea Lab Hub</span>
          </a>

          <div className="mentor-nav-links">
            <a href="#user-details-section" className="mentor-nav-link">
              User Details
            </a>
            <a href="#mentor-details-section" className="mentor-nav-link">
              Mentor Details
            </a>
            <span className="mentor-nav-link mentor-nav-link--active" aria-current="page">
              Mentor Registration
            </span>
          </div>
        </div>
      </nav>

      <header id="top" className="mentor-hero">
        <div className="mentor-hero-inner">
          <span className="mentor-eyebrow">
            <span className="mentor-eyebrow-dot" aria-hidden="true" />
            Mentor Portal • Idea Lab Hub
          </span>
          <h1 className="mentor-title">Mentor Registration</h1>
          <p className="mentor-subtitle">
            Join our innovation ecosystem and guide aspiring student innovators.
          </p>
        </div>
      </header>

      <main className="mentor-main">
        <div className="mentor-card">
          {submitError && (
            <section className="mentor-error-banner" role="alert" aria-live="assertive">
              <div className="mentor-error-banner-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.2" />
                  <path
                    d="M12 8V13M12 16.5H12.01"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <div className="mentor-error-banner-content">
                <h2>Registration Failed</h2>
                <p>{submitError}</p>
              </div>
              <button
                type="button"
                className="mentor-error-banner-dismiss"
                onClick={() => setSubmitError('')}
              >
                Dismiss
              </button>
            </section>
          )}

          {submittedMentor && (
            <section className="mentor-success" role="status" aria-live="polite">
              <div className="mentor-success-icon" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M20 6L9 17L4 12"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="mentor-success-content">
                <h2>Registration Submitted Successfully!</h2>
                <p>
                  Thank you, <strong>{submittedMentor.fullName}</strong>. Your mentor
                  application for{' '}
                  <span className="mentor-highlight">{submittedMentor.expertise}</span> (
                  {submittedMentor.organization}) has been recorded.
                </p>
                <div className="mentor-success-meta">
                  <span>Email: {submittedMentor.email}</span>
                  <span>Department: {submittedMentor.department}</span>
                  <span>Experience: {submittedMentor.experience}</span>
                </div>
              </div>
              <button
                type="button"
                className="mentor-success-dismiss"
                onClick={() => setSubmittedMentor(null)}
              >
                Dismiss
              </button>
            </section>
          )}

          <div className="mentor-card-header">
            <div>
              <h2 className="mentor-card-heading">Application Form</h2>
              <p className="mentor-card-description">
                Complete your profile below to connect with student teams at{' '}
                <a href="#mentor-details-section" className="mentor-inline-link">
                  Idea Lab Hub
                </a>
                .
              </p>
            </div>
            <p className="mentor-legend">
              <span className="mentor-required" aria-hidden="true">
                *
              </span>{' '}
              Indicates mandatory field
            </p>
          </div>

          <form className="mentor-form" onSubmit={handleSubmit} noValidate>
            <section
              id="user-details-section"
              className="mentor-section"
              aria-labelledby="user-details-heading"
            >
              <div className="mentor-section-header">
                <span className="mentor-section-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M20 21V19C20 16.7909 18.2091 15 16 15H8C5.79086 15 4 16.7909 4 19V21"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx="12"
                      cy="7"
                      r="4"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <div>
                  <h3 id="user-details-heading" className="mentor-section-title">
                    User Details
                  </h3>
                  <p className="mentor-section-subtitle">
                    Primary contact information for mentor onboarding.
                  </p>
                </div>
              </div>

              <div className="mentor-grid">
                <FormField
                  id="fullName"
                  name="fullName"
                  label="Full Name"
                  value={formData.fullName}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.fullName}
                  required
                  fullWidth
                  placeholder="Enter your full name"
                  autoComplete="name"
                  disabled={isSubmitting}
                  inputRef={setFieldRef('fullName')}
                />

                <FormField
                  id="email"
                  name="email"
                  label="Email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.email}
                  required
                  placeholder="mentor@organization.com"
                  autoComplete="email"
                  disabled={isSubmitting}
                  inputRef={setFieldRef('email')}
                />

                <FormField
                  id="phone"
                  name="phone"
                  label="Phone Number"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.phone}
                  required
                  placeholder="+91 98765 43210"
                  autoComplete="tel"
                  disabled={isSubmitting}
                  inputRef={setFieldRef('phone')}
                />
              </div>
            </section>

            <section
              id="mentor-details-section"
              className="mentor-section"
              aria-labelledby="mentor-details-heading"
            >
              <div className="mentor-section-header">
                <span className="mentor-section-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M22 10V15M2 10L12 5L22 10L12 15L2 10Z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M6 12.5V16.5C6 18.1569 8.68629 19.5 12 19.5C15.3137 19.5 18 18.1569 18 16.5V12.5"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <div>
                  <h3 id="mentor-details-heading" className="mentor-section-title">
                    Mentor Details
                  </h3>
                  <p className="mentor-section-subtitle">
                    Academic or industry background, expertise, and public profiles.
                  </p>
                </div>
              </div>

              <div className="mentor-grid">
                <FormField
                  id="department"
                  name="department"
                  label="Department"
                  value={formData.department}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.department}
                  required
                  placeholder="Select department"
                  options={DEPARTMENT_OPTIONS}
                  disabled={isSubmitting}
                  inputRef={setFieldRef('department')}
                />

                <FormField
                  id="expertise"
                  name="expertise"
                  label="Field of Expertise"
                  value={formData.expertise}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.expertise}
                  required
                  placeholder="Select field of expertise"
                  options={EXPERTISE_OPTIONS}
                  disabled={isSubmitting}
                  inputRef={setFieldRef('expertise')}
                />

                <FormField
                  id="qualification"
                  name="qualification"
                  label="Qualification"
                  value={formData.qualification}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.qualification}
                  required
                  placeholder="Select highest qualification"
                  options={QUALIFICATION_OPTIONS}
                  disabled={isSubmitting}
                  inputRef={setFieldRef('qualification')}
                />

                <FormField
                  id="experience"
                  name="experience"
                  label="Years of Experience"
                  value={formData.experience}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.experience}
                  required
                  placeholder="Select years of experience"
                  options={EXPERIENCE_OPTIONS}
                  disabled={isSubmitting}
                  inputRef={setFieldRef('experience')}
                />

                <FormField
                  id="designation"
                  name="designation"
                  label="Designation"
                  value={formData.designation}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.designation}
                  required
                  placeholder="e.g., Senior Engineer, Associate Professor"
                  autoComplete="organization-title"
                  disabled={isSubmitting}
                  inputRef={setFieldRef('designation')}
                />

                <FormField
                  id="organization"
                  name="organization"
                  label="Organization"
                  value={formData.organization}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.organization}
                  required
                  placeholder="Company, university, or lab name"
                  autoComplete="organization"
                  disabled={isSubmitting}
                  inputRef={setFieldRef('organization')}
                />

                <FormField
                  id="linkedinUrl"
                  name="linkedinUrl"
                  label="LinkedIn Profile URL"
                  type="url"
                  value={formData.linkedinUrl}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.linkedinUrl}
                  placeholder="https://www.linkedin.com/in/username"
                  autoComplete="url"
                  disabled={isSubmitting}
                  inputRef={setFieldRef('linkedinUrl')}
                />

                <FormField
                  id="githubUrl"
                  name="githubUrl"
                  label="GitHub Profile URL"
                  type="url"
                  value={formData.githubUrl}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.githubUrl}
                  placeholder="https://github.com/username"
                  autoComplete="url"
                  disabled={isSubmitting}
                  inputRef={setFieldRef('githubUrl')}
                />

                <FormField
                  id="portfolioUrl"
                  name="portfolioUrl"
                  label="Portfolio URL"
                  type="url"
                  value={formData.portfolioUrl}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.portfolioUrl}
                  fullWidth
                  placeholder="https://yourportfolio.com"
                  autoComplete="url"
                  disabled={isSubmitting}
                  inputRef={setFieldRef('portfolioUrl')}
                />
              </div>
            </section>

            <div className="mentor-actions">
              <button
                type="button"
                className="mentor-btn mentor-btn--secondary"
                onClick={resetForm}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="mentor-btn mentor-btn--primary"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
              >
                {isSubmitting ? 'Submitting Registration...' : 'Submit Registration'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

export default MentorRegistration;
