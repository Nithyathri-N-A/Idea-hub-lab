
import { useState } from 'react';

import Sidebar from '../../components/Sidebar.jsx';
import ProfileHeader from '../../components/ProfileHeader.jsx';
import AcademicInfoCard from '../../components/AcademicInfoCard.jsx';
import TagListCard from '../../components/TagListCard.jsx';

import { INITIAL_STUDENT_PROFILE } from '../../data/studentProfileData.js';

import {
  validateStudentProfile,
  isClickableUrl,
} from '../../utils/profileValidation.js';

import {
  MenuIcon,
  LinkedInIcon,
  GitHubIcon,
  GlobeIcon,
  ExternalLinkIcon,
} from '../../components/Icons.jsx';
import '../../styles/pages/StudentProfile.css';

function StudentProfile({ userProfile }) {
  const [profile, setProfile] = useState(() => ({
    ...INITIAL_STUDENT_PROFILE,
    name: userProfile?.name || INITIAL_STUDENT_PROFILE.name,
    links: { ...INITIAL_STUDENT_PROFILE.links },
    interests: [...INITIAL_STUDENT_PROFILE.interests],
    skills: [...INITIAL_STUDENT_PROFILE.skills],
  }));

  const [activeItemId, setActiveItemId] = useState('profile');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(profile);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');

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

  const saveProfile = (event) => {
    event.preventDefault();

    const validationErrors = validateStudentProfile(formData);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setProfile((previous) => ({
      ...previous,
      ...formData,
      links: { ...formData.links },
    }));

    setIsEditing(false);
    setNotice('Your profile has been updated successfully.');
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setErrors({});
  };

  const updateInterests = (items) => {
    setProfile((previous) => ({
      ...previous,
      interests: items,
    }));
  };

  const updateSkills = (items) => {
    setProfile((previous) => ({
      ...previous,
      skills: items,
    }));
  };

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
          setNotice(
            'Logout will be connected when authentication is integrated.'
          );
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

        {isProfilePage ? (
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
              studentId={profile.studentId}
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
                    <p>
                      Update your personal and academic information.
                    </p>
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
                        <span className="field-error">
                          {errors.fullName}
                        </span>
                      )}
                    </div>

                    <div className="form-field">
                      <label htmlFor="studentId">Student ID *</label>
                      <input
                        id="studentId"
                        name="studentId"
                        value={formData.studentId}
                        onChange={handleFieldChange}
                      />
                      {errors.studentId && (
                        <span className="field-error">
                          {errors.studentId}
                        </span>
                      )}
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
                        <option>Postgraduate</option>
                      </select>
                      {errors.yearOfStudy && (
                        <span className="field-error">
                          {errors.yearOfStudy}
                        </span>
                      )}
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

                    <button type="submit" className="form-save-button">
                      Save Changes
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
                        <span className="social-link-empty">
                          Not added
                        </span>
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
