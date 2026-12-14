import { useEffect, useState } from 'react';
import CustomSelect from '../../components/CustomSelect';
import { upsertMentorProfile } from '../../services/mentorService';
import { isValidOptionalUrl } from '../../utils/profileValidation';
import '../../styles/pages/StudentIdeas.css';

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

function MentorProfilePage({ userProfile, mentorProfile, onMentorSaved }) {
  const [editing, setEditing] = useState(!mentorProfile?.id);
  const [designation, setDesignation] = useState(
    mentorProfile?.designation || ''
  );
  const [organization, setOrganization] = useState(
    mentorProfile?.organization || ''
  );
  const [department, setDepartment] = useState(mentorProfile?.department || '');
  const [qualification, setQualification] = useState(
    mentorProfile?.qualification || ''
  );
  const [experience, setExperience] = useState(mentorProfile?.experience || '');
  const [field, setField] = useState(mentorProfile?.field || '');
  const [linkedin, setLinkedin] = useState(mentorProfile?.linkedin || '');
  const [github, setGithub] = useState(mentorProfile?.github || '');
  const [portfolio, setPortfolio] = useState(mentorProfile?.portfolio || '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!editing && mentorProfile) {
      setDesignation(mentorProfile.designation || '');
      setOrganization(mentorProfile.organization || '');
      setDepartment(mentorProfile.department || '');
      setQualification(mentorProfile.qualification || '');
      setExperience(mentorProfile.experience || '');
      setField(mentorProfile.field || '');
      setLinkedin(mentorProfile.linkedin || '');
      setGithub(mentorProfile.github || '');
      setPortfolio(mentorProfile.portfolio || '');
    }
  }, [mentorProfile, editing]);

  const isDirty =
    editing &&
    (designation !== (mentorProfile?.designation || '') ||
      organization !== (mentorProfile?.organization || '') ||
      department !== (mentorProfile?.department || '') ||
      qualification !== (mentorProfile?.qualification || '') ||
      experience !== (mentorProfile?.experience || '') ||
      field !== (mentorProfile?.field || '') ||
      linkedin !== (mentorProfile?.linkedin || '') ||
      github !== (mentorProfile?.github || '') ||
      portfolio !== (mentorProfile?.portfolio || ''));

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!designation.trim()) {
      setError('Designation is required.');
      return;
    }
    if (linkedin.trim() && !isValidOptionalUrl(linkedin)) {
      setError('Please enter a valid LinkedIn URL.');
      return;
    }
    if (github.trim() && !isValidOptionalUrl(github)) {
      setError('Please enter a valid GitHub URL.');
      return;
    }
    if (portfolio.trim() && !isValidOptionalUrl(portfolio)) {
      setError('Please enter a valid Portfolio URL.');
      return;
    }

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
      if (onMentorSaved) onMentorSaved(saved);
      setEditing(false);
      setNotice('Mentor profile saved!');
    } catch (err) {
      setError(err.message || 'Could not save mentor profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="sideas-page">
      <div className="sideas-hero-card">
        <div className="sideas-hero-top">
          <div className="sideas-hero-badges">
            <span className="sideas-eyebrow">Mentor Profile</span>
            {mentorProfile?.field && (
              <span className="sideas-domain-chip">{mentorProfile.field}</span>
            )}
          </div>
          {!editing && (
            <button
              type="button"
              className="sideas-secondary-btn sideas-btn-sm"
              onClick={() => {
                setNotice('');
                setError('');
                setEditing(true);
              }}
            >
              Edit Profile
            </button>
          )}
        </div>
        <h1 className="sideas-hero-title">
          {userProfile?.name || 'Mentor Profile'}
        </h1>
        <div className="sideas-hero-meta-grid">
          <div className="sideas-meta-item">
            <span className="sideas-meta-label">Designation</span>
            <strong className="sideas-meta-value">
              {mentorProfile?.designation || 'Not set'}
            </strong>
          </div>
          <div className="sideas-meta-item">
            <span className="sideas-meta-label">Organization</span>
            <strong className="sideas-meta-value">
              {mentorProfile?.organization || 'Not set'}
            </strong>
          </div>
          <div className="sideas-meta-item">
            <span className="sideas-meta-label">Experience</span>
            <strong className="sideas-meta-value">
              {mentorProfile?.experience || 'Not set'}
            </strong>
          </div>
          <div className="sideas-meta-item">
            <span className="sideas-meta-label">Email</span>
            <strong className="sideas-meta-value">{userProfile?.email}</strong>
          </div>
        </div>
      </div>

      <section className="sideas-section-card">
        {editing ? (
          <form className="sideas-edit-stack" onSubmit={handleSave}>
            <div className="sideas-grid-2">
              <div className="sideas-field">
                <label>Designation *</label>
                <input
                  type="text"
                  placeholder="e.g., Principal AI Architect / Professor"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                />
              </div>
              <div className="sideas-field">
                <label>Organization</label>
                <input
                  type="text"
                  placeholder="e.g., KLE Tech / Google"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                />
              </div>
              <div className="sideas-field">
                <label>Primary Domain / Field</label>
                <CustomSelect
                  value={field}
                  onChange={(val) => setField(val)}
                  placeholder="Select domain"
                  options={FIELD_OPTIONS.map((f) => ({ value: f, label: f }))}
                />
              </div>
              <div className="sideas-field">
                <label>Experience</label>
                <CustomSelect
                  value={experience}
                  onChange={(val) => setExperience(val)}
                  placeholder="Select experience"
                  options={EXPERIENCE_OPTIONS.map((ex) => ({
                    value: ex,
                    label: ex,
                  }))}
                />
              </div>
              <div className="sideas-field">
                <label>Department</label>
                <input
                  type="text"
                  placeholder="e.g., Computer Science / R&D"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                />
              </div>
              <div className="sideas-field">
                <label>Qualification</label>
                <input
                  type="text"
                  placeholder="e.g., Ph.D. / M.Tech"
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                />
              </div>
              <div className="sideas-field">
                <label>LinkedIn</label>
                <input
                  type="url"
                  placeholder="https://linkedin.com/in/..."
                  value={linkedin}
                  onChange={(e) => setLinkedin(e.target.value)}
                />
              </div>
              <div className="sideas-field">
                <label>GitHub</label>
                <input
                  type="url"
                  placeholder="https://github.com/..."
                  value={github}
                  onChange={(e) => setGithub(e.target.value)}
                />
              </div>
            </div>

            <div className="sideas-field">
              <label>Portfolio / Website</label>
              <input
                type="url"
                placeholder="https://your-portfolio.com"
                value={portfolio}
                onChange={(e) => setPortfolio(e.target.value)}
              />
            </div>

            {error && (
              <div className="sideas-alert sideas-alert--error">{error}</div>
            )}

            <div className="sideas-edit-actions">
              {mentorProfile?.id && (
                <button
                  type="button"
                  className="sideas-secondary-btn"
                  onClick={() => setEditing(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
              )}
              <div className="sideas-save-group sideas-save-group--end">
                {isDirty && (
                  <span className="sideas-unsaved-tag">
                    Unsaved changes — Save changes
                  </span>
                )}
                <button
                  type="submit"
                  className="sideas-primary-btn"
                  disabled={saving || (Boolean(mentorProfile?.id) && !isDirty)}
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="sideas-sections-stack">
            {notice && (
              <div className="sideas-alert sideas-alert--success">{notice}</div>
            )}
            <div className="sideas-blueprint-grid">
              <div className="sideas-info-panel">
                <span className="sideas-panel-label">Department</span>
                <p>{mentorProfile?.department || 'Not specified'}</p>
              </div>
              <div className="sideas-info-panel">
                <span className="sideas-panel-label">Qualification</span>
                <p>{mentorProfile?.qualification || 'Not specified'}</p>
              </div>
              <div className="sideas-info-panel sideas-info-panel--full">
                <span className="sideas-panel-label">Links</span>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  {mentorProfile?.linkedin && (
                    <a
                      href={mentorProfile.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="sideas-link-btn"
                    >
                      LinkedIn ↗
                    </a>
                  )}
                  {mentorProfile?.github && (
                    <a
                      href={mentorProfile.github}
                      target="_blank"
                      rel="noreferrer"
                      className="sideas-link-btn"
                    >
                      GitHub ↗
                    </a>
                  )}
                  {mentorProfile?.portfolio && (
                    <a
                      href={mentorProfile.portfolio}
                      target="_blank"
                      rel="noreferrer"
                      className="sideas-link-btn"
                    >
                      Portfolio ↗
                    </a>
                  )}
                  {!mentorProfile?.linkedin &&
                    !mentorProfile?.github &&
                    !mentorProfile?.portfolio && <span>No links added</span>}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default MentorProfilePage;
