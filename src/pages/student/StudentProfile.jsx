import { useEffect, useMemo, useState } from 'react';

import AcademicInfoCard from '../../components/AcademicInfoCard.jsx';
import CustomSelect from '../../components/CustomSelect.jsx';
import GlobalLoader from '../../components/GlobalLoader.jsx';
import ProfileHeader from '../../components/ProfileHeader.jsx';
import {
  ExternalLinkIcon,
  GitHubIcon,
  GlobeIcon,
  LinkedInIcon,
} from '../../components/Icons.jsx';

import { supabase } from '../../services/supabaseClient.js';
import {
  removeProfilePicture,
  uploadProfilePicture,
} from '../../services/storageService.js';
import {
  isClickableUrl,
  validateStudentProfile,
} from '../../utils/profileValidation.js';
import '../../styles/pages/StudentProfile.css';

const EMPTY_PROFILE = {
  id: null,
  fullName: '',
  avatarUrl: '',
  city: '',
  college: '',
  branch: '',
  yearOfStudy: '',
  usn: '',
  interestsText: '',
  skillsText: '',
  links: {
    linkedin: '',
    github: '',
    portfolio: '',
  },
};

function textToArray(value) {
  if (!value) return [];
  return String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function yearToNumber(value) {
  const match = String(value ?? '').match(/^([1-4])/);
  return match ? Number(match[1]) : null;
}

function numberToYear(value) {
  const years = {
    1: '1st Year',
    2: '2nd Year',
    3: '3rd Year',
    4: '4th Year',
  };
  return years[Number(value)] || '';
}

function normalizeStr(val) {
  return String(val ?? '').trim();
}

function StudentProfile({
  userProfile,
  studentProfile,
  onStudentSaved,
  onUserUpdated,
}) {
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [formData, setFormData] = useState(EMPTY_PROFILE);

  const [userRowId, setUserRowId] = useState(userProfile?.id || null);
  const [studentRowId, setStudentRowId] = useState(studentProfile?.id || null);

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function hydrateProfile() {
      if (userProfile) {
        const sRow = studentProfile || {};
        const loaded = {
          ...EMPTY_PROFILE,
          id: sRow.id || null,
          fullName: userProfile.name || '',
          avatarUrl: userProfile.avatar_url || '',
          usn: sRow.usn || '',
          college: sRow.college || '',
          branch: sRow.branch || '',
          city: sRow.city || '',
          yearOfStudy: numberToYear(sRow.year_of_study),
          skillsText: sRow.skills || '',
          interestsText: sRow.interest ?? sRow.interests ?? '',
          links: {
            linkedin: sRow.linkedin || '',
            github: sRow.github || '',
            portfolio: sRow.portfolio || '',
          },
        };
        setUserRowId(userProfile.id);
        setStudentRowId(sRow.id || null);
        setProfile(loaded);
        setFormData(loaded);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const {
          data: { user: authUser },
          error: authError,
        } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (!authUser?.email) {
          throw new Error('Please log in again to load your profile.');
        }

        const { data: userRow, error: userError } = await supabase
          .from('users')
          .select('id, name, email, avatar_url')
          .eq('email', authUser.email.toLowerCase())
          .maybeSingle();
        if (userError) throw userError;
        if (!userRow) throw new Error('Account not found in users table.');

        const { data: studentRow, error: studentError } = await supabase
          .from('students')
          .select('*')
          .eq('user_id', userRow.id)
          .maybeSingle();
        if (studentError) throw studentError;

        if (cancelled) return;
        const sRow = studentRow || {};
        const loaded = {
          ...EMPTY_PROFILE,
          id: sRow.id || null,
          fullName: userRow.name || '',
          avatarUrl: userRow.avatar_url || '',
          usn: sRow.usn || '',
          college: sRow.college || '',
          branch: sRow.branch || '',
          city: sRow.city || '',
          yearOfStudy: numberToYear(sRow.year_of_study),
          skillsText: sRow.skills || '',
          interestsText: sRow.interest ?? sRow.interests ?? '',
          links: {
            linkedin: sRow.linkedin || '',
            github: sRow.github || '',
            portfolio: sRow.portfolio || '',
          },
        };
        setUserRowId(userRow.id);
        setStudentRowId(sRow.id || null);
        setProfile(loaded);
        setFormData(loaded);
      } catch (error) {
        if (!cancelled) {
          setNotice(error.message || 'Unable to load your profile.');
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    hydrateProfile();

    return () => {
      cancelled = true;
    };
  }, [userProfile, studentProfile]);

  // Compute exact changed fields compared to saved profile
  const changedFields = useMemo(() => {
    const changes = {};
    if (normalizeStr(formData.fullName) !== normalizeStr(profile.fullName)) {
      changes.fullName = normalizeStr(formData.fullName);
    }
    if (normalizeStr(formData.usn).toUpperCase() !== normalizeStr(profile.usn).toUpperCase()) {
      changes.usn = normalizeStr(formData.usn).toUpperCase();
    }
    if (normalizeStr(formData.city) !== normalizeStr(profile.city)) {
      changes.city = normalizeStr(formData.city);
    }
    if (normalizeStr(formData.college) !== normalizeStr(profile.college)) {
      changes.college = normalizeStr(formData.college);
    }
    if (normalizeStr(formData.branch) !== normalizeStr(profile.branch)) {
      changes.branch = normalizeStr(formData.branch);
    }
    if (normalizeStr(formData.yearOfStudy) !== normalizeStr(profile.yearOfStudy)) {
      changes.year_of_study = yearToNumber(formData.yearOfStudy);
    }
    if (normalizeStr(formData.skillsText) !== normalizeStr(profile.skillsText)) {
      changes.skills = normalizeStr(formData.skillsText) || null;
    }
    if (normalizeStr(formData.interestsText) !== normalizeStr(profile.interestsText)) {
      changes.interest = normalizeStr(formData.interestsText) || null;
    }
    if (normalizeStr(formData.links.linkedin) !== normalizeStr(profile.links.linkedin)) {
      changes.linkedin = normalizeStr(formData.links.linkedin) || null;
    }
    if (normalizeStr(formData.links.github) !== normalizeStr(profile.links.github)) {
      changes.github = normalizeStr(formData.links.github) || null;
    }
    if (normalizeStr(formData.links.portfolio) !== normalizeStr(profile.links.portfolio)) {
      changes.portfolio = normalizeStr(formData.links.portfolio) || null;
    }
    return changes;
  }, [formData, profile]);

  const hasChanges = Object.keys(changedFields).length > 0;

  const openEditForm = () => {
    setFormData({
      ...profile,
      links: { ...profile.links },
    });
    setErrors({});
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setFormData({
      ...profile,
      links: { ...profile.links },
    });
    setErrors({});
    setIsEditing(false);
  };

  const handleFieldChange = (name, value) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setErrors((prev) => ({
      ...prev,
      [name]: '',
    }));
  };

  const handleLinkChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      links: {
        ...prev.links,
        [name]: value,
      },
    }));
    setErrors((prev) => ({
      ...prev,
      [name]: '',
    }));
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    if (!hasChanges) return;

    const validationErrors = validateStudentProfile(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSaving(true);
    setNotice('');

    try {
      // 1. Update users.name only if fullName changed
      if (changedFields.fullName !== undefined && userRowId) {
        const { error: nameError } = await supabase
          .from('users')
          .update({ name: changedFields.fullName })
          .eq('id', userRowId);
        if (nameError) throw nameError;
      }

      // 2. Build studentUpdates with ONLY changed columns
      const studentUpdates = { ...changedFields };
      delete studentUpdates.fullName;

      let savedStudentRow = null;
      if (Object.keys(studentUpdates).length > 0) {
        if (studentRowId) {
          const { data, error } = await supabase
            .from('students')
            .update(studentUpdates)
            .eq('id', studentRowId)
            .select('*')
            .single();
          if (error) throw error;
          savedStudentRow = data;
        } else {
          const { data, error } = await supabase
            .from('students')
            .insert([{ user_id: userRowId, ...studentUpdates }])
            .select('*')
            .single();
          if (error) throw error;
          savedStudentRow = data;
          setStudentRowId(savedStudentRow.id);
        }
      }

      const updatedProfile = {
        ...formData,
        id: savedStudentRow?.id || profile.id,
        fullName: normalizeStr(formData.fullName),
        usn: normalizeStr(formData.usn).toUpperCase(),
        links: {
          linkedin: normalizeStr(formData.links.linkedin),
          github: normalizeStr(formData.links.github),
          portfolio: normalizeStr(formData.links.portfolio),
        },
      };

      setProfile(updatedProfile);
      setFormData(updatedProfile);
      setIsEditing(false);
      if (savedStudentRow && onStudentSaved) {
        onStudentSaved(savedStudentRow);
      }
      setNotice('Profile changes saved successfully!');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      console.error('Student profile save error:', error);
      setNotice(error.message || 'Unable to save changes. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePhotoUpload = async (previewUrl, file) => {
    if (!userRowId) return;

    if (!previewUrl && !file) {
      setIsSaving(true);
      try {
        await removeProfilePicture(userRowId);
        setProfile((prev) => ({ ...prev, avatarUrl: '' }));
        if (onUserUpdated) await onUserUpdated();
        setNotice('Profile photo removed.');
      } catch (err) {
        setNotice(err.message || 'Unable to remove profile photo.');
      } finally {
        setIsSaving(false);
      }
      return;
    }

    if (file) {
      setIsSaving(true);
      try {
        const publicUrl = await uploadProfilePicture(userRowId, file);
        setProfile((prev) => ({ ...prev, avatarUrl: publicUrl }));
        if (onUserUpdated) await onUserUpdated();
        setNotice('Profile photo compressed and saved!');
      } catch (err) {
        setNotice(err.message || 'Unable to upload profile photo.');
      } finally {
        setIsSaving(false);
      }
    }
  };

  const skillsList = textToArray(profile.skillsText);
  const interestsList = textToArray(profile.interestsText);

  const socialLinks = [
    { name: 'LinkedIn', url: profile.links.linkedin, Icon: LinkedInIcon },
    { name: 'GitHub', url: profile.links.github, Icon: GitHubIcon },
    { name: 'Portfolio', url: profile.links.portfolio, Icon: GlobeIcon },
  ];

  return (
    <div className="dashboard-layout">
      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div>
            <p className="topbar-eyebrow">Student Innovation Hub</p>
            <h1 className="topbar-title">
              {isEditing ? 'Edit Profile' : 'My Profile'}
            </h1>
          </div>
        </header>

        {notice && (
          <div className="dashboard-notice" role="status">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice('')}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
        )}

        {isLoading ? (
          <GlobalLoader message="Loading your profile" fullScreen={false} />
        ) : isEditing ? (
          /* ================= EDIT MODE ================= */
          <div className="profile-page-content">
            <form className="edit-profile-card" onSubmit={handleSaveProfile} noValidate>
              <div className="section-heading">
                <div>
                  <h2>Edit Student Profile</h2>
                  <p>
                    Update your details below. Save Changes activates when you
                    modify any field.
                  </p>
                </div>
              </div>

              <div className="edit-form-grid">
                <div className="form-field">
                  <label htmlFor="edit-fullName">Full Name *</label>
                  <input
                    id="edit-fullName"
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => handleFieldChange('fullName', e.target.value)}
                    disabled={isSaving}
                  />
                  {errors.fullName && (
                    <span className="field-error">{errors.fullName}</span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="edit-usn">USN *</label>
                  <input
                    id="edit-usn"
                    type="text"
                    value={formData.usn}
                    onChange={(e) => handleFieldChange('usn', e.target.value)}
                    disabled={isSaving}
                  />
                  {errors.usn && <span className="field-error">{errors.usn}</span>}
                </div>

                <div className="form-field">
                  <label htmlFor="edit-college">College *</label>
                  <input
                    id="edit-college"
                    type="text"
                    value={formData.college}
                    onChange={(e) => handleFieldChange('college', e.target.value)}
                    disabled={isSaving}
                  />
                  {errors.college && (
                    <span className="field-error">{errors.college}</span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="edit-branch">Branch *</label>
                  <input
                    id="edit-branch"
                    type="text"
                    value={formData.branch}
                    onChange={(e) => handleFieldChange('branch', e.target.value)}
                    disabled={isSaving}
                  />
                  {errors.branch && (
                    <span className="field-error">{errors.branch}</span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="edit-year">Year of Study *</label>
                  <CustomSelect
                    id="edit-year"
                    value={formData.yearOfStudy}
                    placeholder="Select year"
                    hasError={Boolean(errors.yearOfStudy)}
                    disabled={isSaving}
                    options={[
                      '1st Year',
                      '2nd Year',
                      '3rd Year',
                      '4th Year',
                    ]}
                    onChange={(val) => handleFieldChange('yearOfStudy', val)}
                  />
                  {errors.yearOfStudy && (
                    <span className="field-error">{errors.yearOfStudy}</span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="edit-city">City *</label>
                  <input
                    id="edit-city"
                    type="text"
                    value={formData.city}
                    onChange={(e) => handleFieldChange('city', e.target.value)}
                    disabled={isSaving}
                  />
                  {errors.city && (
                    <span className="field-error">{errors.city}</span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="edit-skills">Skills (comma-separated)</label>
                  <input
                    id="edit-skills"
                    type="text"
                    placeholder="e.g. React, Python, IoT"
                    value={formData.skillsText}
                    onChange={(e) => handleFieldChange('skillsText', e.target.value)}
                    disabled={isSaving}
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="edit-interests">Interests (comma-separated)</label>
                  <input
                    id="edit-interests"
                    type="text"
                    placeholder="e.g. CleanTech, AI, HealthTech"
                    value={formData.interestsText}
                    onChange={(e) =>
                      handleFieldChange('interestsText', e.target.value)
                    }
                    disabled={isSaving}
                  />
                </div>
              </div>

              <div className="edit-form-divider" />
              <h3 className="form-subheading">Developer &amp; Social Links</h3>

              <div className="edit-form-grid">
                <div className="form-field">
                  <label htmlFor="edit-linkedin">LinkedIn URL</label>
                  <input
                    id="edit-linkedin"
                    name="linkedin"
                    type="url"
                    placeholder="https://linkedin.com/in/username"
                    value={formData.links.linkedin}
                    onChange={handleLinkChange}
                    disabled={isSaving}
                  />
                  {errors.linkedin && (
                    <span className="field-error">{errors.linkedin}</span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="edit-github">GitHub URL</label>
                  <input
                    id="edit-github"
                    name="github"
                    type="url"
                    placeholder="https://github.com/username"
                    value={formData.links.github}
                    onChange={handleLinkChange}
                    disabled={isSaving}
                  />
                  {errors.github && (
                    <span className="field-error">{errors.github}</span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="edit-portfolio">Portfolio URL</label>
                  <input
                    id="edit-portfolio"
                    name="portfolio"
                    type="url"
                    placeholder="https://yourportfolio.com"
                    value={formData.links.portfolio}
                    onChange={handleLinkChange}
                    disabled={isSaving}
                  />
                  {errors.portfolio && (
                    <span className="field-error">{errors.portfolio}</span>
                  )}
                </div>
              </div>

              <div className="edit-form-actions">
                <button
                  type="button"
                  className="form-cancel-button"
                  onClick={cancelEdit}
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="form-save-button"
                  disabled={!hasChanges || isSaving}
                >
                  {isSaving ? 'Saving Changes...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* ================= VIEW MODE ================= */
          <div className="profile-page-content">
            <ProfileHeader
              fullName={profile.fullName}
              studentId={profile.usn || 'USN not set'}
              avatarUrl={profile.avatarUrl}
              branch={profile.branch}
              college={profile.college}
              onPhotoChange={handlePhotoUpload}
              onEditClick={openEditForm}
            />

            <div className="profile-details-grid">
              <div className="profile-card academic-card">
                <div className="section-heading">
                  <div>
                    <h2>Academic Details</h2>
                    <p>Your university, branch, and location information.</p>
                  </div>
                </div>
                <AcademicInfoCard
                  usn={profile.usn}
                  college={profile.college}
                  branch={profile.branch}
                  yearOfStudy={profile.yearOfStudy}
                  city={profile.city}
                />
              </div>

              <div className="profile-card">
                <div className="section-heading">
                  <div>
                    <h2>Skills</h2>
                    <p>Technical and creative skills on your profile.</p>
                  </div>
                </div>
                <div className="tag-chip-list">
                  {skillsList.length > 0 ? (
                    skillsList.map((skill) => (
                      <span key={skill} className="tag-chip is-skills">
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="tag-empty-text">
                      No skills added yet. Click Edit Profile to add skills.
                    </span>
                  )}
                </div>
              </div>

              <div className="profile-card">
                <div className="section-heading">
                  <div>
                    <h2>Interests</h2>
                    <p>Domains and innovation areas you explore.</p>
                  </div>
                </div>
                <div className="tag-chip-list">
                  {interestsList.length > 0 ? (
                    interestsList.map((interest) => (
                      <span key={interest} className="tag-chip is-interests">
                        {interest}
                      </span>
                    ))
                  ) : (
                    <span className="tag-empty-text">
                      No interests added yet. Click Edit Profile to add interests.
                    </span>
                  )}
                </div>
              </div>

              <div className="profile-card academic-card">
                <div className="section-heading">
                  <div>
                    <h2>Developer &amp; Social Links</h2>
                    <p>Profiles shared with teammates and mentors.</p>
                  </div>
                </div>
                <div className="social-links-list">
                  {socialLinks.map(({ name, url, Icon }) => (
                    <div key={name} className="social-link-row">
                      <span className="social-link-icon">
                        <Icon size={18} />
                      </span>
                      <span className="social-link-name">{name}</span>
                      {isClickableUrl(url) ? (
                        <a href={url} target="_blank" rel="noreferrer">
                          <ExternalLinkIcon size={16} />
                        </a>
                      ) : (
                        <span className="social-link-empty">Not added</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default StudentProfile;
