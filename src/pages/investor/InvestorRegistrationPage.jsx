import { useState } from 'react';
import CustomSelect from '../../components/CustomSelect';
import InteractiveLogo from '../../components/InteractiveLogo';
import { upsertOrganizationProfile } from '../../services/investorService';
import { isValidOptionalUrl } from '../../utils/profileValidation';
import '../../styles/pages/StudentRegistrationPage.css';

const ORG_TYPES = [
  'Startup / VC',
  'Corporate / Enterprise',
  'Angel Investor',
  'Incubator / Accelerator',
  'R&D Lab',
  'Other',
];

const INDUSTRY_OPTIONS = [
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

function InvestorRegistrationPage({
  userProfile,
  existingOrg,
  onSuccess,
  onSkip,
}) {
  const [orgName, setOrgName] = useState(existingOrg?.org_name || '');
  const [orgType, setOrgType] = useState(existingOrg?.org_type || '');
  const [industry, setIndustry] = useState(existingOrg?.industry || '');
  const [focusFields, setFocusFields] = useState(
    existingOrg?.focus_fields || ''
  );
  const [description, setDescription] = useState(
    existingOrg?.description || ''
  );
  const [website, setWebsite] = useState(existingOrg?.website || '');
  const [linkedin, setLinkedin] = useState(existingOrg?.linkedin || '');

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const validate = () => {
    const next = {};
    if (!orgName.trim()) {
      next.orgName = 'Organization / Company Name is required.';
    }
    if (!orgType.trim()) next.orgType = 'Please select an organization type.';
    if (!industry.trim()) next.industry = 'Please select your primary industry.';
    if (!description.trim()) {
      next.description = 'A brief organization description is required.';
    }
    if (website.trim() && !isValidOptionalUrl(website)) {
      next.website = 'Enter a valid URL starting with https:// or http://';
    }
    if (linkedin.trim() && !isValidOptionalUrl(linkedin)) {
      next.linkedin = 'Enter a valid LinkedIn URL starting with https://';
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
      const saved = await upsertOrganizationProfile(userProfile.id, {
        org_name: orgName,
        org_type: orgType,
        industry,
        focus_fields: focusFields,
        description,
        website,
        linkedin,
      });
      if (onSuccess) onSuccess(saved);
    } catch (err) {
      setServerError(err.message || 'Could not save company profile.');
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
            <span className="student-reg-badge">Investor / Company</span>
          </div>
          <h1>Set Up Your Organization Profile</h1>
          <p>
            Tell student teams and mentors about your company, focus domains,
            and investment or collaboration interests.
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
              Organization Details
            </span>

            <div className="student-reg-grid">
              <div className="student-reg-field">
                <label htmlFor="org-name">
                  Organization / Company Name{' '}
                  <span className="student-reg-req">*</span>
                </label>
                <input
                  id="org-name"
                  type="text"
                  placeholder="e.g., FreshRoute Ventures"
                  value={orgName}
                  onChange={(e) => {
                    setOrgName(e.target.value);
                    setErrors((p) => ({ ...p, orgName: '' }));
                  }}
                />
                {errors.orgName && (
                  <span className="student-reg-error">{errors.orgName}</span>
                )}
              </div>

              <div className="student-reg-field">
                <label htmlFor="org-type">
                  Organization Type <span className="student-reg-req">*</span>
                </label>
                <CustomSelect
                  id="org-type"
                  value={orgType}
                  onChange={(val) => {
                    setOrgType(val);
                    setErrors((p) => ({ ...p, orgType: '' }));
                  }}
                  placeholder="Select type"
                  hasError={Boolean(errors.orgType)}
                  options={ORG_TYPES.map((t) => ({ value: t, label: t }))}
                />
                {errors.orgType && (
                  <span className="student-reg-error">{errors.orgType}</span>
                )}
              </div>

              <div className="student-reg-field">
                <label htmlFor="org-industry">
                  Primary Industry <span className="student-reg-req">*</span>
                </label>
                <CustomSelect
                  id="org-industry"
                  value={industry}
                  onChange={(val) => {
                    setIndustry(val);
                    setErrors((p) => ({ ...p, industry: '' }));
                  }}
                  placeholder="Select industry"
                  hasError={Boolean(errors.industry)}
                  options={INDUSTRY_OPTIONS.map((i) => ({ value: i, label: i }))}
                />
                {errors.industry && (
                  <span className="student-reg-error">{errors.industry}</span>
                )}
              </div>

              <div className="student-reg-field">
                <label htmlFor="org-focus">
                  Focus Fields (comma-separated)
                </label>
                <input
                  id="org-focus"
                  type="text"
                  placeholder="e.g., Edge AI, Robotics, Green Energy"
                  value={focusFields}
                  onChange={(e) => setFocusFields(e.target.value)}
                />
              </div>
            </div>

            <div className="student-reg-divider" />
            <span className="student-reg-section-title">
              Links &amp; Investment Thesis
            </span>

            <div className="student-reg-grid">
              <div className="student-reg-field">
                <label htmlFor="org-website">Company Website</label>
                <input
                  id="org-website"
                  type="url"
                  placeholder="https://company.com"
                  value={website}
                  onChange={(e) => {
                    setWebsite(e.target.value);
                    setErrors((p) => ({ ...p, website: '' }));
                  }}
                />
                {errors.website && (
                  <span className="student-reg-error">{errors.website}</span>
                )}
              </div>

              <div className="student-reg-field">
                <label htmlFor="org-linkedin">LinkedIn URL</label>
                <input
                  id="org-linkedin"
                  type="url"
                  placeholder="https://linkedin.com/company/..."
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
            </div>

            <div className="student-reg-field">
              <label htmlFor="org-desc">
                About Organization &amp; Thesis{' '}
                <span className="student-reg-req">*</span>
              </label>
              <textarea
                id="org-desc"
                rows={4}
                placeholder="Describe what kind of student innovations or prototypes your organization supports..."
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setErrors((p) => ({ ...p, description: '' }));
                }}
              />
              {errors.description && (
                <span className="student-reg-error">{errors.description}</span>
              )}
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

export default InvestorRegistrationPage;
