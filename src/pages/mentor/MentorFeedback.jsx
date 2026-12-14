import { useCallback, useEffect, useRef, useState } from 'react';
import { FEEDBACK_CATEGORIES } from '../../data/mentorFeedbackData';
import { getMentorFeedbackData } from '../../services/mentorService';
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

function MentorFeedback({ userProfile = null }) {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submissionNotice, setSubmissionNotice] = useState('');
  const formSectionRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [pageState, setPageState] = useState({
    status: 'ready',
    user: null,
    mentor: null,
    projects: [],
    recordedReviews: [],
  });

  const loadFeedbackData = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const result = await getMentorFeedbackData(userProfile?.id ?? null);
      setPageState(result);
    } catch (err) {
      setFetchError(
        err.message || 'Unable to load mentor feedback data from Supabase.'
      );
    } finally {
      setLoading(false);
    }
  }, [userProfile?.id]);

  useEffect(() => {
    loadFeedbackData();
  }, [loadFeedbackData]);

  const projectsList = pageState.projects;
  const recordedReviews = pageState.recordedReviews;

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
    setSubmissionNotice('');
    if (formSectionRef.current) {
      formSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const { isValid, errors: validationErrors } = validateFeedbackForm(formData);
    setErrors(validationErrors);

    if (!isValid) {
      setSubmissionNotice('');
      return;
    }

    const chosenProject = projectsList.find(
      (project) => project.id === formData.projectId
    );

    setSubmissionNotice(
      `Form validated for ${chosenProject?.title || 'the selected project'}, but saving structured mentor feedback to Supabase is currently unavailable because the shared schema does not yet include a mentor_feedback table or mentor_id/rating/category columns on idea_reviews.`
    );
  };

  return (
    <div className="mf-page">
      <header className="mf-hero">
        <div className="mf-hero-inner">
          <span className="mf-eyebrow">
            <span className="mf-eyebrow-dot" aria-hidden="true" />
            {pageState.mentor
              ? `${pageState.mentor.designation || 'Mentor'}${
                  pageState.mentor.organization
                    ? ` • ${pageState.mentor.organization}`
                    : ''
                }`
              : 'Mentor Workspace • Idea Lab Hub'}
          </span>
          <h1 className="mf-title">Mentor Feedback</h1>
          <p className="mf-subtitle">
            Share structured reviews, highlight team strengths, and guide student
            innovators on their next milestone.
          </p>
        </div>
      </header>

      <main className="mf-main">
        {fetchError && (
          <section className="mf-error-banner" role="alert">
            <div>
              <strong>Unable to load mentor feedback data</strong>
              <p>{fetchError}</p>
            </div>
            <button
              type="button"
              className="mf-retry-btn"
              onClick={loadFeedbackData}
            >
              Retry
            </button>
          </section>
        )}

        {!loading && !fetchError && pageState.status === 'unauthenticated' && (
          <section className="mf-notice" role="status">
            <p>
              No active mentor login session found. Please sign in with a mentor
              account to view your assigned projects.
            </p>
          </section>
        )}

        {!loading && !fetchError && pageState.status === 'not_mentor' && (
          <section className="mf-notice" role="status">
            <p>
              The signed-in account does not have the mentor role. Switch to a
              mentor account to access Mentor Feedback.
            </p>
          </section>
        )}

        {!loading && !fetchError && pageState.status === 'profile_incomplete' && (
          <section className="mf-notice" role="status">
            <p>
              Your mentor profile is not completed yet. Complete Mentor
              Registration so student projects can be assigned to you.
            </p>
          </section>
        )}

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
              {projectsList.length} Assigned Projects
            </span>
          </div>

          {loading ? (
            <div className="mf-loading" role="status" aria-live="polite">
              <span className="mf-spinner" aria-hidden="true" />
              <p>Loading assigned projects from Supabase...</p>
            </div>
          ) : projectsList.length === 0 ? (
            <div className="mf-empty" role="status">
              <p>
                No assigned student projects found for your mentor profile yet.
              </p>
            </div>
          ) : (
            <div className="mf-projects-grid">
              {projectsList.map((project) => {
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
          )}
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

          <div className="mf-notice mf-notice--inline" role="note">
            <p>
              <strong>Database Note:</strong> Saving structured mentor feedback
              (category, star rating, strengths, improvements, and suggestions)
              is currently unavailable because the shared Supabase schema has no{' '}
              <code>mentor_feedback</code> table and <code>idea_reviews</code>{' '}
              does not include <code>mentor_id</code>.
            </p>
          </div>

          {submissionNotice && (
            <div className="mf-success mf-notice-warning" role="status" aria-live="polite">
              <p className="mf-success-text">{submissionNotice}</p>
              <button
                type="button"
                className="mf-success-dismiss"
                onClick={() => setSubmissionNotice('')}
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
                  disabled={loading || projectsList.length === 0}
                  aria-invalid={Boolean(errors.projectId)}
                >
                  <option value="">
                    {projectsList.length === 0
                      ? 'No assigned projects available'
                      : 'Choose a student project'}
                  </option>
                  {projectsList.map((project) => (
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
                  setSubmissionNotice('');
                }}
              >
                Clear Form
              </button>
              <button
                type="submit"
                className="mf-primary-btn"
                disabled={loading || projectsList.length === 0}
              >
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
                Previous Feedback &amp; Recorded Reviews
              </h2>
              <p className="mf-panel-subtitle">
                Evaluation records from Supabase <code>idea_reviews</code> for your
                assigned projects. Dedicated mentor feedback history requires a{' '}
                <code>mentor_feedback</code> table.
              </p>
            </div>
            <span className="mf-count-pill">
              {recordedReviews.length} Records
            </span>
          </div>

          {loading ? (
            <div className="mf-loading" role="status" aria-live="polite">
              <span className="mf-spinner" aria-hidden="true" />
              <p>Loading recorded reviews from Supabase...</p>
            </div>
          ) : recordedReviews.length === 0 ? (
            <div className="mf-empty" role="status">
              <p>
                No review records found in <code>idea_reviews</code> for your
                assigned projects yet.
              </p>
            </div>
          ) : (
            <div className="mf-history-list">
              {recordedReviews.map((entry) => (
                <article key={entry.id} className="mf-history-card">
                  <div className="mf-history-top">
                    <div>
                      <div className="mf-history-badges">
                        <span className="mf-domain-pill">{entry.domain}</span>
                        <span className="mf-category-badge">
                          Review: {entry.reviewStatus}
                        </span>
                      </div>
                      <h3 className="mf-history-title">{entry.projectTitle}</h3>
                      <p className="mf-history-meta">
                        Team: <strong>{entry.teamName}</strong> •{' '}
                        {entry.reviewedDate}
                      </p>
                    </div>

                    <span className="mf-domain-pill">
                      {entry.isSelected ? 'Selected' : 'Not Selected'}
                    </span>
                  </div>

                  <div className="mf-history-details mf-history-details--single">
                    <div>
                      <span className="mf-detail-label">Recorded Remarks</span>
                      <p>{entry.remarks}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default MentorFeedback;
