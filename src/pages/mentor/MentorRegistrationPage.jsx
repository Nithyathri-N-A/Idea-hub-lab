import { useState } from 'react';
import CustomSelect from '../../components/CustomSelect';
import InteractiveLogo from '../../components/InteractiveLogo';
import { upsertMentorProfile } from '../../services/mentorService';
import { isValidOptionalUrl } from '../../utils/profileValidation';
import '../../styles/pages/StudentRegistrationPage.css';

const FIELD_OPTIONS = [
  'AI & Automation',
  'CleanTech & IoT',
  'HealthTech',
  'EdTech',
  'FinTech',
  'AgriTech',
  'Smart Campus',
  'Social Impact',
  'Other',
];

const EXPERIENCE_OPTIONS = [
  '1–3 Years',
  '3–5 Years',
  '5–10 Years',
  '10+ Years',
];

function MentorRegistrationPage({
  userProfile,
  existingMentor,
  onSuccess,
  onSkip,
}) {
  const [designation, setDesignation] = useState(
    existingMentor?.designation || ''
  );
  const [organization, setOrganization] = useState(
    existingMentor?.organization || ''
  );
  const [department, setDepartment] = useState(
    existingMentor?.department || ''
  );
  const [qualification, setQualification] = useState(
    existingMentor?.qualification || ''
  );
  const [experience, setExperience] = useState(
    existingMentor?.experience || ''
  );
  const [field, setField] = useState(existingMentor?.field || '');
  const [linkedin, setLinkedin] = useState(existingMentor?.linkedin || '');
  const [github, setGithub] = useState(existingMentor?.github || '');
  const [portfolio, setPortfolio] = useState(existingMentor?.portfolio || '');

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const validate = () => {
    const next = {};
    if (!designation.trim()) next.designation = 'Designation is required.';
    if (!organization.trim()) next.organization = 'Organization is required.';
    if (!field.trim()) next.field = 'Please select your domain / field.';
    if (!experience.trim()) next.experience = 'Please select your experience.';
    if (linkedin.trim() && !isValidOptionalUrl(linkedin)) {
      next.linkedin = 'Enter a valid LinkedIn URL starting with https://';
    }
    if (github.trim() && !isValidOptionalUrl(github)) {
      next.github = 'Enter a valid GitHub URL starting with https://';
    }
    if (portfolio.trim() && !isValidOptionalUrl(portfolio)) {
      next.portfolio = 'Enter a valid Portfolio URL starting with https://';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSaving(true);
    try {
      const saved = await upsertMentorProfile(userProfile.id, {
        designation,
        organization,
        department,
        qualification,
        experience,
        field,
        linkedin,
        github,
        portfolio,
      });
      if (onSuccess) onSuccess(saved);
    } catch (err) {
      setServerError(err.message || 'Could not save mentor profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="student-reg-page">
      <div className="student-reg-container">
        <header className="student-reg-header">
          <div className="student-reg-brand">
            <InteractiveLogo size="sm" />
            <span className="student-reg-brand-name">Idea Lab Hub</span>
            <span className="student-reg-badge">Mentor</span>
          </div>
          <h1>Complete Your Mentor Profile</h1>
          <p>
            Share your expertise and background so reviewers can assign
            relevant student innovation teams to you.
          </p>
        </header>

        <section className="student-reg-card">
          {serverError && (
            <div className="student-reg-alert" role="alert">
              {serverError}
            </div>
          )}

          <form className="student-reg-form" onSubmit={handleSubmit} noValidate>
            <span className="student-reg-section-title">
              Professional Details
            </span>

            <div className="student-reg-grid">
              <div className="student-reg-field">
                <label htmlFor="mentor-designation">
                  Designation <span className="student-reg-req">*</span>
                </label>
                <input
                  id="mentor-designation"
                  type="text"
                  placeholder="e.g., Principal AI Architect / Professor"
                  value={designation}
                  onChange={(e) => {
                    setDesignation(e.target.value);
                    setErrors((p) => ({ ...p, designation: '' }));
                  }}
                />
                {errors.designation && (
                  <span className="student-reg-error">{errors.designation}</span>
                )}
              </div>

              <div className="student-reg-field">
                <label htmlFor="mentor-org">
                  Organization / Institution{' '}
                  <span className="student-reg-req">*</span>
                </label>
                <input
                  id="mentor-org"
                  type="text"
                  placeholder="e.g., KLE Tech / Google"
                  value={organization}
                  onChange={(e) => {
                    setOrganization(e.target.value);
                    setErrors((p) => ({ ...p, organization: '' }));
                  }}
                />
                {errors.organization && (
                  <span className="student-reg-error">
                    {errors.organization}
                  </span>
                )}
              </div>

              <div className="student-reg-field">
                <label htmlFor="mentor-field">
                  Primary Domain / Field{' '}
                  <span className="student-reg-req">*</span>
                </label>
                <CustomSelect
                  id="mentor-field"
                  value={field}
                  onChange={(val) => {
                    setField(val);
                    setErrors((p) => ({ ...p, field: '' }));
                  }}
                  placeholder="Select domain"
                  hasError={Boolean(errors.field)}
                  options={FIELD_OPTIONS.map((f) => ({ value: f, label: f }))}
                />
                {errors.field && (
                  <span className="student-reg-error">{errors.field}</span>
                )}
              </div>

              <div className="student-reg-field">
                <label htmlFor="mentor-exp">
                  Experience <span className="student-reg-req">*</span>
                </label>
                <CustomSelect
                  id="mentor-exp"
                  value={experience}
                  onChange={(val) => {
                    setExperience(val);
                    setErrors((p) => ({ ...p, experience: '' }));
                  }}
                  placeholder="Select experience"
                  hasError={Boolean(errors.experience)}
                  options={EXPERIENCE_OPTIONS.map((ex) => ({
                    value: ex,
                    label: ex,
                  }))}
                />
                {errors.experience && (
                  <span className="student-reg-error">{errors.experience}</span>
                )}
              </div>

              <div className="student-reg-field">
                <label htmlFor="mentor-dept">Department</label>
                <input
                  id="mentor-dept"
                  type="text"
                  placeholder="e.g., Computer Science / R&D"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                />
              </div>

              <div className="student-reg-field">
                <label htmlFor="mentor-qual">Highest Qualification</label>
                <input
                  id="mentor-qual"
                  type="text"
                  placeholder="e.g., Ph.D. / M.Tech"
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                />
              </div>
            </div>

            <div className="student-reg-divider" />
            <span className="student-reg-section-title">Social &amp; Links</span>

            <div className="student-reg-grid student-reg-grid--3">
              <div className="student-reg-field">
                <label htmlFor="mentor-linkedin">LinkedIn URL</label>
                <input
                  id="mentor-linkedin"
                  type="url"
                  placeholder="https://linkedin.com/in/..."
                  value={linkedin}
                  onChange={(e) => {
                    setLinkedin(e.target.value);
                    setErrors((p) => ({ ...p, linkedin: '' }));
                  }}
                />
                {errors.linkedin && (
                  <span className="student-reg-error">{errors.linkedin}</span>
                )}
              </div>

              <div className="student-reg-field">
                <label htmlFor="mentor-github">GitHub URL</label>
                <input
                  id="mentor-github"
                  type="url"
                  placeholder="https://github.com/..."
                  value={github}
                  onChange={(e) => {
                    setGithub(e.target.value);
                    setErrors((p) => ({ ...p, github: '' }));
                  }}
                />
                {errors.github && (
                  <span className="student-reg-error">{errors.github}</span>
                )}
              </div>

              <div className="student-reg-field">
                <label htmlFor="mentor-portfolio">Portfolio / Website</label>
                <input
                  id="mentor-portfolio"
                  type="url"
                  placeholder="https://..."
                  value={portfolio}
                  onChange={(e) => {
                    setPortfolio(e.target.value);
                    setErrors((p) => ({ ...p, portfolio: '' }));
                  }}
                />
                {errors.portfolio && (
                  <span className="student-reg-error">{errors.portfolio}</span>
                )}
              </div>
            </div>

            <div className="student-reg-actions">
              {onSkip ? (
                <button
                  type="button"
                  className="student-reg-skip-btn"
                  onClick={onSkip}
                  disabled={saving}
                >
                  Skip for now →
                </button>
              ) : (
                <span />
              )}
              <button
                type="submit"
                className="student-reg-submit-btn"
                disabled={saving}
              >
                {saving ? 'Saving Profile...' : 'Save & Continue'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}

export default MentorRegistrationPage;
