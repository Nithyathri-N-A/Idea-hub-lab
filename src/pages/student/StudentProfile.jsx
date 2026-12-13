
import { useEffect, useState } from 'react';

import Sidebar from '../../components/Sidebar.jsx';
import ProfileHeader from '../../components/ProfileHeader.jsx';
import AcademicInfoCard from '../../components/AcademicInfoCard.jsx';
import TagListCard from '../../components/TagListCard.jsx';

import {
  validateStudentProfile,
  isClickableUrl,
} from '../../utils/profileValidation.js';

import { supabase } from '../../services/supabaseClient.js';

import {
  MenuIcon,
  LinkedInIcon,
  GitHubIcon,
  GlobeIcon,
  ExternalLinkIcon,
} from '../../components/Icons.jsx';

const EMPTY_PROFILE = {
  id: null,
  studentId: '',
  fullName: '',
  avatarUrl: '',
  city: '',
  college: '',
  branch: '',
  yearOfStudy: '',
  usn: '',
  interests: [],
  skills: [],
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

function arrayToText(value) {
  return Array.isArray(value) ? value.join(', ') : '';
}

function yearToNumber(value) {
  const match = String(value).match(/^([1-4])/);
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

function StudentProfile({ userProfile }) {
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [formData, setFormData] = useState(EMPTY_PROFILE);

  const [userRowId, setUserRowId] = useState(null);
  const [studentRowId, setStudentRowId] = useState(null);

  const [activeItemId, setActiveItemId] = useState('profile');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');

  // Load the logged-in user's database records.
  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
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
          .select('id, name, email')
          .eq('email', authUser.email.toLowerCase())
          .maybeSingle();

        if (userError) throw userError;

        if (!userRow) {
          throw new Error(
            'Your account was not found in the users table. Please contact your team member.'
          );
        }

        let { data: studentRow, error: studentError } = await supabase
          .from('students')
          .select('*')
          .eq('user_id', userRow.id)
          .maybeSingle();

        if (studentError) throw studentError;

        // Create a blank student record only if one does not exist.
        if (!studentRow) {
          const { data: newStudent, error: insertError } = await supabase
            .from('students')
            .insert({ user_id: userRow.id })
            .select('*')
            .single();

          if (insertError) throw insertError;

          studentRow = newStudent;
        }

        if (cancelled) return;

        const loadedProfile = {
          ...EMPTY_PROFILE,
          id: studentRow.id,
          fullName: userRow.name || userProfile?.name || '',
          usn: studentRow.usn || '',
          college: studentRow.college || '',
          branch: studentRow.branch || '',
          city: studentRow.city || '',
          yearOfStudy: numberToYear(studentRow.year_of_study),
          skills: textToArray(studentRow.skills),
          interests: textToArray(studentRow.interest),
          links: {
            linkedin: studentRow.linkedin || '',
            github: studentRow.github || '',
            portfolio: studentRow.portfolio || '',
          },
        };

        setUserRowId(userRow.id);
        setStudentRowId(studentRow.id);
        setProfile(loadedProfile);
        setFormData(loadedProfile);
      } catch (error) {
        console.error('Student profile loading error:', error);

        if (!cancelled) {
          setNotice(
            error.message || 'Unable to load your profile from Supabase.'
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [userProfile]);

  const openEditForm = () => {
    setFormData({
      ...profile,
      links: { ...profile.links },
    });

    setErrors({});
    setIsEditing(true);
  };

  const handleFieldChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: '',
    }));
  };

  const handleLinkChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      links: {
        ...previous.links,
        [name]: value,
      },
    }));

    setErrors((previous) => ({
      ...previous,
      [`links.${name}`]: '',
    }));
  };

  // Save academic details and social links.
  const saveProfile = async (event) => {
    event.preventDefault();

    const validationErrors = validateStudentProfile(formData);

    // Student ID is not currently a database column.
    delete validationErrors.studentId;

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) return;

    if (!studentRowId || !userRowId) {
      setNotice(
        'Your database profile is not ready. Please refresh the page.'
      );
      return;
    }

    setIsSaving(true);
    setNotice('');

    try {
      const studentUpdates = {
        usn: formData.usn.trim(),
        city: formData.city.trim(),
        college: formData.college.trim(),
        branch: formData.branch.trim(),
        year_of_study: yearToNumber(formData.yearOfStudy),
        github: formData.links.github.trim() || null,
        linkedin: formData.links.linkedin.trim() || null,
        portfolio: formData.links.portfolio.trim() || null,
        skills: arrayToText(profile.skills),
        interest: arrayToText(profile.interests),
      };

      // Update student details and verify that a row was updated.
      const { data: updatedStudentRows, error: studentUpdateError } =
        await supabase
          .from('students')
          .update(studentUpdates)
          .eq('id', studentRowId)
          .select('id');

      if (studentUpdateError) throw studentUpdateError;

      if (!updatedStudentRows || updatedStudentRows.length === 0) {
        throw new Error(
          'Your student details were not updated. Check the students table UPDATE permissions.'
        );
      }

      // Update the name in the users table and verify the result.
      const { data: updatedUserRows, error: nameUpdateError } =
        await supabase
          .from('users')
          .update({ name: formData.fullName.trim() })
          .eq('id', userRowId)
          .select('id');

      if (nameUpdateError) throw nameUpdateError;

      if (!updatedUserRows || updatedUserRows.length === 0) {
        throw new Error(
          'Your academic details were saved, but your name could not be updated in the users table.'
        );
      }

      const updatedProfile = {
        ...profile,
        ...formData,
        fullName: formData.fullName.trim(),
        studentId: profile.studentId,
        skills: [...profile.skills],
        interests: [...profile.interests],
        links: { ...formData.links },
      };

      setProfile(updatedProfile);
      setFormData(updatedProfile);
      setIsEditing(false);

      setNotice('Your profile has been saved successfully!');
    } catch (error) {
      console.error('Student profile save error:', error);

      setNotice(
        error.message || 'Unable to save your profile. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setErrors({});
  };

  // Save skills and interests to Supabase.
  const saveTagList = async (field, items) => {
    if (!studentRowId) {
      setNotice('Student record not found. Please refresh the page.');
      return;
    }

    const column = field === 'skills' ? 'skills' : 'interest';
    const value = arrayToText(items);

    // Update the displayed list immediately.
    setProfile((previous) => ({
      ...previous,
      [field]: items,
    }));

    setNotice('');

    try {
      const { data: updatedRows, error: updateError } = await supabase
        .from('students')
        .update({ [column]: value })
        .eq('id', studentRowId)
        .select('id, skills, interest');

      if (updateError) throw updateError;

      if (!updatedRows || updatedRows.length === 0) {
        throw new Error(
          'No student record was updated. Check database permissions.'
        );
      }

      const savedValue =
        column === 'skills'
          ? updatedRows[0].skills
          : updatedRows[0].interest;

      if (savedValue !== value) {
        throw new Error(
          'The saved value does not match the entered value.'
        );
      }

      setNotice(
        `${field === 'skills' ? 'Skills' : 'Interests'} saved successfully!`
      );
    } catch (error) {
      console.error(`Unable to save ${field}:`, error);

      setNotice(`Unable to save ${field}: ${error.message}`);
    }
  };

  const updateInterests = (items) => {
    saveTagList('interests', items);
  };

  const updateSkills = (items) => {
    saveTagList('skills', items);
  };

  // Photo preview remains local until Storage is configured.
  const handlePhotoChange = (avatarUrl) => {
    setProfile((previous) => ({
      ...previous,
      avatarUrl,
    }));
  };

  const socialLinks = [
    {
      name: 'LinkedIn',
      url: profile.links.linkedin,
      Icon: LinkedInIcon,
    },
    {
      name: 'GitHub',
      url: profile.links.github,
      Icon: GitHubIcon,
    },
    {
      name: 'Portfolio',
      url: profile.links.portfolio,
      Icon: GlobeIcon,
    },
  ];

  const isProfilePage = activeItemId === 'profile';

  return (
    <div className="dashboard-layout">
      <Sidebar
        activeItemId={activeItemId}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onSelectNav={(item) => {
          setActiveItemId(item.id);
          setIsSidebarOpen(false);
        }}
        onLogoutClick={() => {
          setNotice('Please use the app logout option to sign out.');
        }}
      />

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <button
            type="button"
            className="mobile-menu-button"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Open navigation menu"
          >
            <MenuIcon size={22} />
          </button>

          <div>
            <p className="topbar-eyebrow">Student Innovation Hub</p>
            <h1 className="topbar-title">
              {isProfilePage
                ? 'My Profile'
                : activeItemId.charAt(0).toUpperCase() +
                activeItemId.slice(1)}
            </h1>
          </div>
        </header>

        {notice && (
          <div className="dashboard-notice" role="status">
            {notice}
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
          <section className="coming-soon-card">
            <h2>Loading your profile...</h2>
            <p>Please wait while we retrieve your information.</p>
          </section>
        ) : isProfilePage ? (
          <div className="profile-page-content">
            <section className="page-intro">
              <div>
                <h2>Your Student Profile</h2>
                <p>
                  Manage your academic details, interests, skills, and links.
                </p>
              </div>
            </section>

            <ProfileHeader
              fullName={profile.fullName}
              studentId={profile.studentId || 'Not assigned'}
              avatarUrl={profile.avatarUrl}
              branch={profile.branch}
              college={profile.college}
              onPhotoChange={handlePhotoChange}
              onEditClick={openEditForm}
            />

            {isEditing && (
              <section className="edit-profile-card">
                <div className="section-heading">
                  <div>
                    <h2>Edit Profile</h2>
                    <p>Update your personal and academic information.</p>
                  </div>
                </div>

                <form onSubmit={saveProfile}>
                  <div className="edit-form-grid">
                    <div className="form-field">
                      <label htmlFor="fullName">Student Name *</label>
                      <input
                        id="fullName"
                        name="fullName"
                        value={formData.fullName}
                        onChange={handleFieldChange}
                      />
                      {errors.fullName && (
                        <span className="field-error">{errors.fullName}</span>
                      )}
                    </div>

                    <div className="form-field">
                      <label htmlFor="studentId">Student ID</label>
                      <input
                        id="studentId"
                        name="studentId"
                        value={formData.studentId}
                        onChange={handleFieldChange}
                        placeholder="Not assigned"
                      />
                      <small>Student ID storage will be added later.</small>
                    </div>

                    <div className="form-field">
                      <label htmlFor="city">City *</label>
                      <input
                        id="city"
                        name="city"
                        value={formData.city}
                        onChange={handleFieldChange}
                      />
                      {errors.city && (
                        <span className="field-error">{errors.city}</span>
                      )}
                    </div>

                    <div className="form-field">
                      <label htmlFor="college">College *</label>
                      <input
                        id="college"
                        name="college"
                        value={formData.college}
                        onChange={handleFieldChange}
                      />
                      {errors.college && (
                        <span className="field-error">{errors.college}</span>
                      )}
                    </div>

                    <div className="form-field">
                      <label htmlFor="branch">Branch *</label>
                      <input
                        id="branch"
                        name="branch"
                        value={formData.branch}
                        onChange={handleFieldChange}
                      />
                      {errors.branch && (
                        <span className="field-error">{errors.branch}</span>
                      )}
                    </div>

                    <div className="form-field">
                      <label htmlFor="yearOfStudy">Year of Study *</label>
                      <select
                        id="yearOfStudy"
                        name="yearOfStudy"
                        value={formData.yearOfStudy}
                        onChange={handleFieldChange}
                      >
                        <option value="">Select year</option>
                        <option>1st Year</option>
                        <option>2nd Year</option>
                        <option>3rd Year</option>
                        <option>4th Year</option>
                      </select>
                      {errors.yearOfStudy && (
                        <span className="field-error">
                          {errors.yearOfStudy}
                        </span>
                      )}
                      <small>
                        Postgraduate year mapping is not configured yet.
                      </small>
                    </div>

                    <div className="form-field">
                      <label htmlFor="usn">USN *</label>
                      <input
                        id="usn"
                        name="usn"
                        value={formData.usn}
                        onChange={handleFieldChange}
                      />
                      {errors.usn && (
                        <span className="field-error">{errors.usn}</span>
                      )}
                    </div>
                  </div>

                  <div className="edit-form-divider" />

                  <h3 className="form-subheading">Social Links</h3>

                  <div className="edit-form-grid">
                    <div className="form-field">
                      <label htmlFor="linkedin">LinkedIn URL</label>
                      <input
                        id="linkedin"
                        name="linkedin"
                        type="url"
                        placeholder="https://linkedin.com/in/..."
                        value={formData.links.linkedin}
                        onChange={handleLinkChange}
                      />
                      {errors['links.linkedin'] && (
                        <span className="field-error">
                          {errors['links.linkedin']}
                        </span>
                      )}
                    </div>

                    <div className="form-field">
                      <label htmlFor="github">GitHub URL</label>
                      <input
                        id="github"
                        name="github"
                        type="url"
                        placeholder="https://github.com/..."
                        value={formData.links.github}
                        onChange={handleLinkChange}
                      />
                      {errors['links.github'] && (
                        <span className="field-error">
                          {errors['links.github']}
                        </span>
                      )}
                    </div>

                    <div className="form-field">
                      <label htmlFor="portfolio">Portfolio URL</label>
                      <input
                        id="portfolio"
                        name="portfolio"
                        type="url"
                        placeholder="https://yourportfolio.com"
                        value={formData.links.portfolio}
                        onChange={handleLinkChange}
                      />
                      {errors['links.portfolio'] && (
                        <span className="field-error">
                          {errors['links.portfolio']}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="edit-form-actions">
                    <button
                      type="button"
                      className="form-cancel-button"
                      onClick={cancelEdit}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="form-save-button"
                      disabled={isSaving}
                    >
                      {isSaving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </section>
            )}

            <section className="profile-details-grid">
              <div className="profile-card academic-card">
                <div className="section-heading">
                  <div>
                    <h2>Academic Information</h2>
                    <p>Your education details</p>
                  </div>
                </div>

                <AcademicInfoCard
                  city={profile.city}
                  college={profile.college}
                  branch={profile.branch}
                  yearOfStudy={profile.yearOfStudy}
                  usn={profile.usn}
                />
              </div>

              <div className="profile-card tags-card">
                <TagListCard
                  title="Areas of Interest"
                  subtitle="Topics you're interested in"
                  items={profile.interests}
                  onChange={updateInterests}
                  variant="interests"
                  placeholder="Add an interest..."
                  emptyText="Add topics that interest you."
                  compact
                />
              </div>

              <div className="profile-card tags-card">
                <TagListCard
                  title="Skills"
                  subtitle="Your technical and creative skills"
                  items={profile.skills}
                  onChange={updateSkills}
                  variant="skills"
                  placeholder="Add a skill..."
                  emptyText="Add skills you have learned."
                  compact
                />
              </div>

              <div className="profile-card social-card">
                <div className="section-heading">
                  <div>
                    <h2>Social Profiles</h2>
                    <p>Connect with me online</p>
                  </div>
                </div>

                <div className="social-links-list">
                  {socialLinks.map(({ name, url, Icon }) => (
                    <div className="social-link-row" key={name}>
                      <span className="social-link-icon">
                        <Icon size={20} />
                      </span>

                      <span className="social-link-name">{name}</span>

                      {isClickableUrl(url) ? (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${name} profile`}
                        >
                          <ExternalLinkIcon />
                        </a>
                      ) : (
                        <span className="social-link-empty">Not added</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        ) : (
          <section className="coming-soon-card">
            <h2>
              {activeItemId.charAt(0).toUpperCase() +
                activeItemId.slice(1)}
            </h2>

            <p>
              This section will be available when its feature is developed.
              Your Student Profile page is ready to use.
            </p>

            <button
              type="button"
              className="form-save-button"
              onClick={() => setActiveItemId('profile')}
            >
              Return to My Profile
            </button>
          </section>
        )}
      </main>
    </div>
  );
}

export default StudentProfile;
