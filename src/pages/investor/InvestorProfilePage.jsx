import { useEffect, useState } from 'react';
import CustomSelect from '../../components/CustomSelect';
import { upsertOrganizationProfile } from '../../services/investorService';
import { isValidOptionalUrl } from '../../utils/profileValidation';
import '../../styles/pages/StudentIdeas.css';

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

function InvestorProfilePage({ userProfile, orgProfile, onOrgSaved }) {
  const [editing, setEditing] = useState(!orgProfile?.id);
  const [orgName, setOrgName] = useState(orgProfile?.org_name || '');
  const [orgType, setOrgType] = useState(orgProfile?.org_type || '');
  const [industry, setIndustry] = useState(orgProfile?.industry || '');
  const [focusFields, setFocusFields] = useState(
    orgProfile?.focus_fields || ''
  );
  const [description, setDescription] = useState(orgProfile?.description || '');
  const [website, setWebsite] = useState(orgProfile?.website || '');
  const [linkedin, setLinkedin] = useState(orgProfile?.linkedin || '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!editing && orgProfile) {
      setOrgName(orgProfile.org_name || '');
      setOrgType(orgProfile.org_type || '');
      setIndustry(orgProfile.industry || '');
      setFocusFields(orgProfile.focus_fields || '');
      setDescription(orgProfile.description || '');
      setWebsite(orgProfile.website || '');
      setLinkedin(orgProfile.linkedin || '');
    }
  }, [orgProfile, editing]);

  const isDirty =
    editing &&
    (orgName !== (orgProfile?.org_name || '') ||
      orgType !== (orgProfile?.org_type || '') ||
      industry !== (orgProfile?.industry || '') ||
      focusFields !== (orgProfile?.focus_fields || '') ||
      description !== (orgProfile?.description || '') ||
      website !== (orgProfile?.website || '') ||
      linkedin !== (orgProfile?.linkedin || ''));

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!orgName.trim()) {
      setError('Organization / Company Name is required.');
      return;
    }
    if (website.trim() && !isValidOptionalUrl(website)) {
      setError('Please enter a valid Website URL.');
      return;
    }
    if (linkedin.trim() && !isValidOptionalUrl(linkedin)) {
      setError('Please enter a valid LinkedIn URL.');
      return;
    }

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
      if (onOrgSaved) onOrgSaved(saved);
      setEditing(false);
      setNotice('Company profile saved!');
    } catch (err) {
      setError(err.message || 'Could not save company profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="sideas-page">
      <div className="sideas-hero-card">
        <div className="sideas-hero-top">
          <div className="sideas-hero-badges">
            <span className="sideas-eyebrow">Investor / Company Profile</span>
            {orgProfile?.org_type && (
              <span className="sideas-domain-chip">{orgProfile.org_type}</span>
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
          {orgProfile?.org_name || userProfile?.name || 'Company Profile'}
        </h1>
        <div className="sideas-hero-meta-grid">
          <div className="sideas-meta-item">
            <span className="sideas-meta-label">Contact Person</span>
            <strong className="sideas-meta-value">{userProfile?.name}</strong>
          </div>
          <div className="sideas-meta-item">
            <span className="sideas-meta-label">Email</span>
            <strong className="sideas-meta-value">{userProfile?.email}</strong>
          </div>
          <div className="sideas-meta-item">
            <span className="sideas-meta-label">Industry</span>
            <strong className="sideas-meta-value">
              {orgProfile?.industry || 'Not set'}
            </strong>
          </div>
        </div>
      </div>

      <section className="sideas-section-card">
        {editing ? (
          <form className="sideas-edit-stack" onSubmit={handleSave}>
            <div className="sideas-grid-2">
              <div className="sideas-field">
                <label>Organization / Company Name *</label>
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                />
              </div>
              <div className="sideas-field">
                <label>Organization Type</label>
                <CustomSelect
                  value={orgType}
                  onChange={(val) => setOrgType(val)}
                  placeholder="Select type"
                  options={ORG_TYPES.map((t) => ({ value: t, label: t }))}
                />
              </div>
              <div className="sideas-field">
                <label>Industry</label>
                <CustomSelect
                  value={industry}
                  onChange={(val) => setIndustry(val)}
                  placeholder="Select industry"
                  options={INDUSTRY_OPTIONS.map((i) => ({
                    value: i,
                    label: i,
                  }))}
                />
              </div>
              <div className="sideas-field">
                <label>Focus Fields (comma-separated)</label>
                <input
                  type="text"
                  placeholder="AI, CleanTech, Robotics"
                  value={focusFields}
                  onChange={(e) => setFocusFields(e.target.value)}
                />
              </div>
              <div className="sideas-field">
                <label>Website</label>
                <input
                  type="url"
                  placeholder="https://company.com"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>
              <div className="sideas-field">
                <label>LinkedIn</label>
                <input
                  type="url"
                  placeholder="https://linkedin.com/company/..."
                  value={linkedin}
                  onChange={(e) => setLinkedin(e.target.value)}
                />
              </div>
            </div>

            <div className="sideas-field">
              <label>Organization Description</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {error && (
              <div className="sideas-alert sideas-alert--error">{error}</div>
            )}

            <div className="sideas-edit-actions">
              {orgProfile?.id && (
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
                  disabled={saving || (Boolean(orgProfile?.id) && !isDirty)}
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
            <div className="sideas-info-panel">
              <span className="sideas-panel-label">About Organization</span>
              <p>{orgProfile?.description || 'No description added yet.'}</p>
            </div>
            <div className="sideas-blueprint-grid">
              <div className="sideas-info-panel">
                <span className="sideas-panel-label">Focus Fields</span>
                <p>{orgProfile?.focus_fields || 'Not specified'}</p>
              </div>
              <div className="sideas-info-panel">
                <span className="sideas-panel-label">Links</span>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  {orgProfile?.website ? (
                    <a
                      href={orgProfile.website}
                      target="_blank"
                      rel="noreferrer"
                      className="sideas-link-btn"
                    >
                      Website ↗
                    </a>
                  ) : null}
                  {orgProfile?.linkedin ? (
                    <a
                      href={orgProfile.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="sideas-link-btn"
                    >
                      LinkedIn ↗
                    </a>
                  ) : null}
                  {!orgProfile?.website && !orgProfile?.linkedin && (
                    <span>No links added</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default InvestorProfilePage;
