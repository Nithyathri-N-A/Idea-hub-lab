import { useState } from 'react';
import CustomSelect from '../../components/CustomSelect';
import InteractiveLogo from '../../components/InteractiveLogo';
import { saveStudentRegistration } from '../../services/studentService';
import { isValidOptionalUrl } from '../../utils/profileValidation';
import '../../styles/pages/StudentRegistrationPage.css';

function StudentRegistrationPage({
  userProfile,
  existingStudent,
  onSuccess,
  onSkip,
}) {
  const [form, setForm] = useState({
    usn: existingStudent?.usn || '',
    college: existingStudent?.college || '',
    branch: existingStudent?.branch || '',
    year_of_study: existingStudent?.year_of_study
      ? String(existingStudent.year_of_study)
      : '',
    city: existingStudent?.city || '',
    skills: existingStudent?.skills || '',
    interest: existingStudent?.interest || '',
    github: existingStudent?.github || '',
    linkedin: existingStudent?.linkedin || '',
    portfolio: existingStudent?.portfolio || '',
  });

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.usn.trim()) nextErrors.usn = 'USN is required.';
    if (!form.college.trim()) nextErrors.college = 'College name is required.';
    if (!form.branch.trim()) nextErrors.branch = 'Branch / Department is required.';
    if (!form.year_of_study) nextErrors.year_of_study = 'Year of study is required.';
    if (!form.city.trim()) nextErrors.city = 'City is required.';
    if (!form.skills.trim()) {
      nextErrors.skills = 'Please enter at least one skill (comma-separated).';
    }
    if (!form.interest.trim()) {
      nextErrors.interest = 'Please enter at least one interest (comma-separated).';
    }

    if (!isValidOptionalUrl(form.github)) {
      nextErrors.github = 'Enter a valid http(s) GitHub URL.';
    }
    if (!isValidOptionalUrl(form.linkedin)) {
      nextErrors.linkedin = 'Enter a valid http(s) LinkedIn URL.';
    }
    if (!isValidOptionalUrl(form.portfolio)) {
      nextErrors.portfolio = 'Enter a valid http(s) Portfolio URL.';
    }

    return nextErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSaving(true);
    try {
      const saved = await saveStudentRegistration(userProfile.id, form);
      if (onSuccess) {
        onSuccess(saved);
      }
    } catch (err) {
      setServerError(err.message || 'Could not save your student registration.');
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
            <span className="student-reg-brand-name">IDEA LAB HUB</span>
          </div>
          <span className="student-reg-badge">Student Onboarding</span>
          <h1>Complete Your Student Profile{userProfile?.name ? `, ${userProfile.name}` : ''}</h1>
          <p>
            Tell teammates, mentors, and reviewers about your academic background
            and skills. You can also skip and complete this anytime later.
          </p>
        </header>

        <section className="student-reg-card">
          {serverError && (
            <div className="student-reg-alert" role="alert">
              {serverError}
            </div>
          )}

          <form className="student-reg-form" onSubmit={handleSubmit} noValidate>
            <div className="student-reg-section-title">Academic Information</div>

            <div className="student-reg-grid">
              <div className="student-reg-field">
                <label htmlFor="reg-usn">
                  USN / Student ID <span className="student-reg-req">*</span>
                </label>
                <input
                  id="reg-usn"
                  type="text"
                  placeholder="e.g. 01FE25BCS343"
                  value={form.usn}
                  onChange={handleChange('usn')}
                  disabled={saving}
                />
                {errors.usn && <span className="student-reg-error">{errors.usn}</span>}
              </div>

              <div className="student-reg-field">
                <label htmlFor="reg-year">
                  Year of Study <span className="student-reg-req">*</span>
                </label>
                <CustomSelect
                  id="reg-year"
                  value={form.year_of_study}
                  placeholder="Select year"
                  hasError={Boolean(errors.year_of_study)}
                  disabled={saving}
                  options={[
                    { value: '1', label: '1st Year' },
                    { value: '2', label: '2nd Year' },
                    { value: '3', label: '3rd Year' },
                    { value: '4', label: '4th Year' },
                  ]}
                  onChange={(val) => {
                    setForm((prev) => ({ ...prev, year_of_study: val }));
                    setErrors((prev) => ({ ...prev, year_of_study: '' }));
                  }}
                />
                {errors.year_of_study && (
                  <span className="student-reg-error">{errors.year_of_study}</span>
                )}
              </div>

              <div className="student-reg-field">
                <label htmlFor="reg-college">
                  College / University <span className="student-reg-req">*</span>
                </label>
                <input
                  id="reg-college"
                  type="text"
                  placeholder="e.g. KLE Technological University"
                  value={form.college}
                  onChange={handleChange('college')}
                  disabled={saving}
                />
                {errors.college && (
                  <span className="student-reg-error">{errors.college}</span>
                )}
              </div>

              <div className="student-reg-field">
                <label htmlFor="reg-branch">
                  Branch / Department <span className="student-reg-req">*</span>
                </label>
                <input
                  id="reg-branch"
                  type="text"
                  placeholder="e.g. Computer Science & Engineering"
                  value={form.branch}
                  onChange={handleChange('branch')}
                  disabled={saving}
                />
                {errors.branch && (
                  <span className="student-reg-error">{errors.branch}</span>
                )}
              </div>

              <div className="student-reg-field">
                <label htmlFor="reg-city">
                  City <span className="student-reg-req">*</span>
                </label>
                <input
                  id="reg-city"
                  type="text"
                  placeholder="e.g. Hubballi"
                  value={form.city}
                  onChange={handleChange('city')}
                  disabled={saving}
                />
                {errors.city && (
                  <span className="student-reg-error">{errors.city}</span>
                )}
              </div>
            </div>

            <div className="student-reg-divider" />
            <div className="student-reg-section-title">Skills &amp; Interests</div>

            <div className="student-reg-grid">
              <div className="student-reg-field">
                <label htmlFor="reg-skills">
                  Skills (comma-separated) <span className="student-reg-req">*</span>
                </label>
                <input
                  id="reg-skills"
                  type="text"
                  placeholder="e.g. React, Python, IoT, UI/UX"
                  value={form.skills}
                  onChange={handleChange('skills')}
                  disabled={saving}
                />
                {errors.skills && (
                  <span className="student-reg-error">{errors.skills}</span>
                )}
              </div>

              <div className="student-reg-field">
                <label htmlFor="reg-interest">
                  Interests (comma-separated) <span className="student-reg-req">*</span>
                </label>
                <input
                  id="reg-interest"
                  type="text"
                  placeholder="e.g. CleanTech, AI, HealthTech"
                  value={form.interest}
                  onChange={handleChange('interest')}
                  disabled={saving}
                />
                {errors.interest && (
                  <span className="student-reg-error">{errors.interest}</span>
                )}
              </div>
            </div>

            <div className="student-reg-divider" />
            <div className="student-reg-section-title">
              Developer &amp; Social Links (Optional)
            </div>

            <div className="student-reg-grid student-reg-grid--3">
              <div className="student-reg-field">
                <label htmlFor="reg-github">GitHub URL</label>
                <input
                  id="reg-github"
                  type="url"
                  placeholder="https://github.com/username"
                  value={form.github}
                  onChange={handleChange('github')}
                  disabled={saving}
                />
                {errors.github && (
                  <span className="student-reg-error">{errors.github}</span>
                )}
              </div>

              <div className="student-reg-field">
                <label htmlFor="reg-linkedin">LinkedIn URL</label>
                <input
                  id="reg-linkedin"
                  type="url"
                  placeholder="https://linkedin.com/in/username"
                  value={form.linkedin}
                  onChange={handleChange('linkedin')}
                  disabled={saving}
                />
                {errors.linkedin && (
                  <span className="student-reg-error">{errors.linkedin}</span>
                )}
              </div>

              <div className="student-reg-field">
                <label htmlFor="reg-portfolio">Portfolio URL</label>
                <input
                  id="reg-portfolio"
                  type="url"
                  placeholder="https://yourportfolio.com"
                  value={form.portfolio}
                  onChange={handleChange('portfolio')}
                  disabled={saving}
                />
                {errors.portfolio && (
                  <span className="student-reg-error">{errors.portfolio}</span>
                )}
              </div>
            </div>

            <div className="student-reg-actions">
              <button
                type="button"
                className="student-reg-skip-btn"
                onClick={onSkip}
                disabled={saving}
              >
                Skip for now →
              </button>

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

export default StudentRegistrationPage;
