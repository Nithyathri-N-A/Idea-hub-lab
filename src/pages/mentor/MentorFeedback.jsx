import { useRef, useState } from 'react';
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_PROJECTS,
  INITIAL_PREVIOUS_FEEDBACK,
} from '../../data/mentorFeedbackData';
import '../../styles/pages/MentorFeedback.css';

const INITIAL_FORM = {
  projectId: '',
  category: '',
  rating: 0,
  strengths: '',
  improvements: '',
  suggestions: '',
};

function StarIcon({ filled }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      aria-hidden="true"
    >
      <path
        d="M12 2.5L14.95 8.48L21.55 9.44L16.77 14.1L17.9 20.67L12 17.57L6.1 20.67L7.23 14.1L2.45 9.44L9.05 8.48L12 2.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function validateFeedbackForm(data) {
  const errors = {};

  if (!data.projectId) {
    errors.projectId = 'Please select a project.';
  }
  if (!data.category) {
    errors.category = 'Please select a feedback category.';
  }
  if (!data.rating || data.rating < 1 || data.rating > 5) {
    errors.rating = 'Please choose a rating from 1 to 5 stars.';
  }
  if (!data.strengths.trim()) {
    errors.strengths = 'Please enter project strengths.';
  } else if (data.strengths.trim().length < 5) {
    errors.strengths = 'Strengths must be at least 5 characters.';
  }
  if (!data.improvements.trim()) {
    errors.improvements = 'Please enter areas for improvement.';
  } else if (data.improvements.trim().length < 5) {
    errors.improvements = 'Areas for improvement must be at least 5 characters.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

function MentorFeedback() {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [previousFeedback, setPreviousFeedback] = useState(
    INITIAL_PREVIOUS_FEEDBACK
  );
  const [successMessage, setSuccessMessage] = useState('');
  const formSectionRef = useRef(null);

  const handleFieldChange = (field, value) => {
    const updated = { ...formData, [field]: value };
    setFormData(updated);

    if (errors[field]) {
      const { errors: nextErrors } = validateFeedbackForm(updated);
      setErrors((prev) => ({ ...prev, [field]: nextErrors[field] || '' }));
    }
  };

  const handleSelectProjectCard = (projectId) => {
    handleFieldChange('projectId', projectId);
    setSuccessMessage('');
    if (formSectionRef.current) {
      formSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const { isValid, errors: validationErrors } = validateFeedbackForm(formData);
    setErrors(validationErrors);

    if (!isValid) {
      setSuccessMessage('');
      return;
    }

    const chosenProject = FEEDBACK_PROJECTS.find(
      (project) => project.id === formData.projectId
    );

    const newEntry = {
      id: `prev-${Date.now()}`,
      projectId: chosenProject.id,
      projectTitle: chosenProject.title,
      teamName: chosenProject.teamName,
      domain: chosenProject.domain,
      category: formData.category,
      rating: formData.rating,
      strengths: formData.strengths.trim(),
      improvements: formData.improvements.trim(),
      suggestions: formData.suggestions.trim(),
      submittedDate: 'Just now',
    };

    setPreviousFeedback((prev) => [newEntry, ...prev]);
    setSuccessMessage(
      `Feedback submitted successfully for ${chosenProject.title} (${chosenProject.teamName}).`
    );
    setFormData(INITIAL_FORM);
    setErrors({});
  };

  return (
    <div className="mf-page">
      <header className="mf-hero">
        <div className="mf-hero-inner">
          <span className="mf-eyebrow">
            <span className="mf-eyebrow-dot" aria-hidden="true" />
            Mentor Workspace • Idea Lab Hub
          </span>
          <h1 className="mf-title">Mentor Feedback</h1>
          <p className="mf-subtitle">
            Share structured reviews, highlight team strengths, and guide student
            innovators on their next milestone.
          </p>
        </div>
      </header>

      <main className="mf-main">
        <section
          className="mf-panel"
          aria-labelledby="mf-assigned-projects-heading"
        >
          <div className="mf-panel-header">
            <div>
              <h2 id="mf-assigned-projects-heading" className="mf-panel-title">
                Assigned Student Projects
              </h2>
              <p className="mf-panel-subtitle">
                Select a project card below to pre-fill the feedback form.
              </p>
            </div>
            <span className="mf-count-pill">
              {FEEDBACK_PROJECTS.length} Assigned Projects
            </span>
          </div>

          <div className="mf-projects-grid">
            {FEEDBACK_PROJECTS.map((project) => {
              const isSelected = formData.projectId === project.id;
              return (
                <article
                  key={project.id}
                  className={`mf-project-card${
                    isSelected ? ' mf-project-card--selected' : ''
                  }`}
                >
                  <span className="mf-domain-pill">{project.domain}</span>
                  <h3 className="mf-project-title">{project.title}</h3>
                  <p className="mf-project-team">
                    Team: <strong>{project.teamName}</strong>
                  </p>
                  <button
                    type="button"
                    className={`mf-card-select-btn${
                      isSelected ? ' mf-card-select-btn--active' : ''
                    }`}
                    onClick={() => handleSelectProjectCard(project.id)}
                  >
                    {isSelected ? 'Selected for Feedback' : 'Select Project'}
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        <section
          ref={formSectionRef}
          className="mf-panel mf-form-panel"
          aria-labelledby="mf-form-heading"
        >
          <div className="mf-panel-header">
            <div>
              <h2 id="mf-form-heading" className="mf-panel-title">
                Submit Mentor Feedback
              </h2>
              <p className="mf-panel-subtitle">
                Fields marked with <span className="mf-required">*</span> are
                mandatory.
              </p>
            </div>
          </div>

          {successMessage && (
            <div className="mf-success" role="status" aria-live="polite">
              <span className="mf-success-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M20 6L9 17L4 12"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <p className="mf-success-text">{successMessage}</p>
              <button
                type="button"
                className="mf-success-dismiss"
                onClick={() => setSuccessMessage('')}
              >
                Dismiss
              </button>
            </div>
          )}

          <form className="mf-form" onSubmit={handleSubmit} noValidate>
            <div className="mf-form-grid">
              <div className="mf-field">
                <label className="mf-label" htmlFor="feedback-project">
                  Select Project <span className="mf-required">*</span>
                </label>
                <select
                  id="feedback-project"
                  className={`mf-control${
                    errors.projectId ? ' mf-control--error' : ''
                  }`}
                  value={formData.projectId}
                  onChange={(event) =>
                    handleFieldChange('projectId', event.target.value)
                  }
                  aria-invalid={Boolean(errors.projectId)}
                >
                  <option value="">Choose a student project</option>
                  {FEEDBACK_PROJECTS.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.title} — {project.teamName}
                    </option>
                  ))}
                </select>
                {errors.projectId && (
                  <p className="mf-error" role="alert">
                    {errors.projectId}
                  </p>
                )}
              </div>

              <div className="mf-field">
                <label className="mf-label" htmlFor="feedback-category">
                  Feedback Category <span className="mf-required">*</span>
                </label>
                <select
                  id="feedback-category"
                  className={`mf-control${
                    errors.category ? ' mf-control--error' : ''
                  }`}
                  value={formData.category}
                  onChange={(event) =>
                    handleFieldChange('category', event.target.value)
                  }
                  aria-invalid={Boolean(errors.category)}
                >
                  <option value="">Select category</option>
                  {FEEDBACK_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                {errors.category && (
                  <p className="mf-error" role="alert">
                    {errors.category}
                  </p>
                )}
              </div>
            </div>

            <div className="mf-field">
              <span className="mf-label">
                Rating (1 to 5 Stars) <span className="mf-required">*</span>
              </span>
              <div
                className="mf-rating-row"
                role="radiogroup"
                aria-label="Project rating from 1 to 5 stars"
              >
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= formData.rating;
                  return (
                    <button
                      key={star}
                      type="button"
                      className={`mf-star-btn${
                        active ? ' mf-star-btn--active' : ''
                      }`}
                      onClick={() => handleFieldChange('rating', star)}
                      role="radio"
                      aria-checked={formData.rating === star}
                      aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
                    >
                      <StarIcon filled={active} />
                    </button>
                  );
                })}
                <span className="mf-rating-text">
                  {formData.rating > 0
                    ? `${formData.rating} / 5 Stars`
                    : 'No rating selected'}
                </span>
              </div>
              {errors.rating && (
                <p className="mf-error" role="alert">
                  {errors.rating}
                </p>
              )}
            </div>

            <div className="mf-field">
              <label className="mf-label" htmlFor="feedback-strengths">
                Strengths <span className="mf-required">*</span>
              </label>
              <textarea
                id="feedback-strengths"
                rows="3"
                className={`mf-textarea${
                  errors.strengths ? ' mf-control--error' : ''
                }`}
                placeholder="Highlight what the team executed well..."
                value={formData.strengths}
                onChange={(event) =>
                  handleFieldChange('strengths', event.target.value)
                }
                aria-invalid={Boolean(errors.strengths)}
              />
              {errors.strengths && (
                <p className="mf-error" role="alert">
                  {errors.strengths}
                </p>
              )}
            </div>

            <div className="mf-field">
              <label className="mf-label" htmlFor="feedback-improvements">
                Areas for Improvement <span className="mf-required">*</span>
              </label>
              <textarea
                id="feedback-improvements"
                rows="3"
                className={`mf-textarea${
                  errors.improvements ? ' mf-control--error' : ''
                }`}
                placeholder="Describe technical, design, or presentation gaps to address..."
                value={formData.improvements}
                onChange={(event) =>
                  handleFieldChange('improvements', event.target.value)
                }
                aria-invalid={Boolean(errors.improvements)}
              />
              {errors.improvements && (
                <p className="mf-error" role="alert">
                  {errors.improvements}
                </p>
              )}
            </div>

            <div className="mf-field">
              <label className="mf-label" htmlFor="feedback-suggestions">
                Suggestions <span className="mf-optional">(Optional)</span>
              </label>
              <textarea
                id="feedback-suggestions"
                rows="3"
                className="mf-textarea"
                placeholder="Recommend next steps, resources, or validation experiments..."
                value={formData.suggestions}
                onChange={(event) =>
                  handleFieldChange('suggestions', event.target.value)
                }
              />
            </div>

            <div className="mf-form-actions">
              <button
                type="button"
                className="mf-secondary-btn"
                onClick={() => {
                  setFormData(INITIAL_FORM);
                  setErrors({});
                }}
              >
                Clear Form
              </button>
              <button type="submit" className="mf-primary-btn">
                Submit Feedback
              </button>
            </div>
          </form>
        </section>

        <section
          className="mf-panel"
          aria-labelledby="mf-previous-feedback-heading"
        >
          <div className="mf-panel-header">
            <div>
              <h2 id="mf-previous-feedback-heading" className="mf-panel-title">
                Previous Feedback
              </h2>
              <p className="mf-panel-subtitle">
                History of mentor evaluations shared with student teams.
              </p>
            </div>
            <span className="mf-count-pill">
              {previousFeedback.length} Entries
            </span>
          </div>

          <div className="mf-history-list">
            {previousFeedback.map((entry) => (
              <article key={entry.id} className="mf-history-card">
                <div className="mf-history-top">
                  <div>
                    <div className="mf-history-badges">
                      <span className="mf-domain-pill">{entry.domain}</span>
                      <span className="mf-category-badge">{entry.category}</span>
                    </div>
                    <h3 className="mf-history-title">{entry.projectTitle}</h3>
                    <p className="mf-history-meta">
                      Team: <strong>{entry.teamName}</strong> •{' '}
                      {entry.submittedDate}
                    </p>
                  </div>

                  <div
                    className="mf-history-stars"
                    aria-label={`Rated ${entry.rating} out of 5 stars`}
                  >
                    {[1, 2, 3, 4, 5].map((star) => (
                      <span
                        key={star}
                        className={
                          star <= entry.rating
                            ? 'mf-history-star--filled'
                            : 'mf-history-star--empty'
                        }
                      >
                        <StarIcon filled={star <= entry.rating} />
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mf-history-details">
                  <div>
                    <span className="mf-detail-label">Strengths</span>
                    <p>{entry.strengths}</p>
                  </div>
                  <div>
                    <span className="mf-detail-label">Areas for Improvement</span>
                    <p>{entry.improvements}</p>
                  </div>
                  {entry.suggestions && (
                    <div>
                      <span className="mf-detail-label">Suggestions</span>
                      <p>{entry.suggestions}</p>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

export default MentorFeedback;
