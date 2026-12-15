import { useEffect, useState } from 'react';
import CustomSelect from '../../components/CustomSelect';
import { canUserChangeRole } from '../../services/authService';
import '../../styles/pages/RoleWorkspace.css';
import '../../styles/pages/StudentIdeas.css';

const ROLE_OPTIONS = [
  { value: 'student', label: 'Student' },
  { value: 'mentor', label: 'Mentor' },
  { value: 'investor', label: 'Investor / Company' },
  { value: 'reviewer', label: 'Reviewer' },
];

function SettingsPage({
  userProfile,
  roleLabel,
  isProfileComplete = true,
  onChangeRole,
  onBackToHome,
  onOpenRoleSelection,
  onLogout,
}) {
  const currentRole = (userProfile?.role || '').toLowerCase();
  const [selectedRole, setSelectedRole] = useState(currentRole || 'student');
  const [eligibility, setEligibility] = useState({
    checked: isProfileComplete,
    allowed: !isProfileComplete,
    reason: '',
  });
  const [changingRole, setChangingRole] = useState(false);
  const [roleError, setRoleError] = useState('');
  const [roleMsg, setRoleMsg] = useState('');

  useEffect(() => {
    setSelectedRole(currentRole || 'student');
  }, [currentRole]);

  useEffect(() => {
    if (isProfileComplete) {
      setEligibility({
        checked: true,
        allowed: false,
        reason:
          'Your profile is complete, so role switching is locked to protect your teams, projects, and assignments.',
      });
      return;
    }

    let active = true;
    canUserChangeRole(userProfile?.id, currentRole)
      .then((res) => {
        if (active) {
          setEligibility({
            checked: true,
            allowed: res.allowed,
            reason: res.reason,
          });
        }
      })
      .catch(() => {
        if (active) {
          setEligibility({ checked: true, allowed: true, reason: '' });
        }
      });

    return () => {
      active = false;
    };
  }, [userProfile?.id, currentRole, isProfileComplete]);

  const handleRoleUpdate = async () => {
    if (!onChangeRole || selectedRole === currentRole || !eligibility.allowed) {
      return;
    }
    setRoleError('');
    setRoleMsg('');
    setChangingRole(true);
    try {
      await onChangeRole(selectedRole);
      setRoleMsg('Role updated! Redirecting to your new workspace...');
    } catch (err) {
      setRoleError(err.message || 'Could not change role.');
    } finally {
      setChangingRole(false);
    }
  };

  return (
    <main className="workspace-page">
      {onBackToHome && (
        <div style={{ marginBottom: '1rem' }}>
          <button
            type="button"
            className="sideas-secondary-btn"
            onClick={onBackToHome}
          >
            ← Back to Home &amp; Ideas
          </button>
        </div>
      )}
      <section className="workspace-banner">
        <div>
          <span className="workspace-eyebrow">Account Settings</span>
          <h1>Account &amp; Session</h1>
          <p>
            Manage your Idea Lab Hub account details, role setup, and session
            preferences.
          </p>
        </div>
      </section>

      <section className="workspace-grid">
        <article className="workspace-card">
          <div className="workspace-card-top">
            <span className="workspace-domain-tag">{roleLabel}</span>
            <span className="workspace-status-pill workspace-status-pill--selected">
              Active
            </span>
          </div>
          <h3>{userProfile.name}</h3>
          <p>
            <strong>Email:</strong> {userProfile.email}
            <br />
            <strong>Phone:</strong> {userProfile.phone || 'Not provided'}
            <br />
            <strong>Role:</strong> {roleLabel}
          </p>
          <div className="workspace-card-footer">
            <span>Signed in to Idea Lab Hub</span>
            <button
              type="button"
              className="app-logout-btn"
              onClick={onLogout}
            >
              Logout
            </button>
          </div>
        </article>

        {currentRole ? (
          <article className="workspace-card">
            <div className="workspace-card-top">
              <span className="workspace-domain-tag">Onboarding Safety Net</span>
              <span
                className={`workspace-status-pill ${
                  eligibility.allowed
                    ? 'sideas-status-pill--pending'
                    : 'workspace-status-pill--selected'
                }`}
              >
                {eligibility.allowed ? 'Editable' : 'Locked'}
              </span>
            </div>
            <h3>Change Role</h3>

            {!eligibility.allowed ? (
              <p>
                {eligibility.reason ||
                  `Your ${roleLabel} profile is complete, so role switching is locked. Use a separate account or contact an admin to change roles.`}
              </p>
            ) : (
              <div className="sideas-edit-stack" style={{ marginTop: '0.5rem' }}>
                <p style={{ margin: 0 }}>
                  You haven&apos;t completed your {roleLabel} profile or created
                  any activity yet. If you picked the wrong role, switch below:
                </p>
                <CustomSelect
                  value={selectedRole}
                  onChange={(val) => {
                    setSelectedRole(val);
                    setRoleError('');
                    setRoleMsg('');
                  }}
                  options={ROLE_OPTIONS}
                />
                {roleError && (
                  <div className="sideas-alert sideas-alert--error">
                    {roleError}
                  </div>
                )}
                {roleMsg && (
                  <div className="sideas-alert sideas-alert--success">
                    {roleMsg}
                  </div>
                )}
                <div className="workspace-card-footer">
                  <span />
                  <button
                    type="button"
                    className="sideas-primary-btn"
                    onClick={handleRoleUpdate}
                    disabled={changingRole || selectedRole === currentRole}
                  >
                    {changingRole ? 'Switching...' : 'Change Role'}
                  </button>
                </div>
              </div>
            )}
          </article>
        ) : (
          <article className="workspace-card">
            <div className="workspace-card-top">
              <span className="workspace-domain-tag">Participation</span>
              <span className="sideas-status-pill--pending workspace-status-pill">
                Voter Only
              </span>
            </div>
            <h3>Join as a Role</h3>
            <p>
              You are currently signed in to browse and upvote ideas. Want to
              submit ideas, mentor teams, review, or invest?
            </p>
            {onOpenRoleSelection && (
              <div className="workspace-card-footer">
                <span />
                <button
                  type="button"
                  className="sideas-primary-btn"
                  onClick={onOpenRoleSelection}
                >
                  Login as a Role
                </button>
              </div>
            )}
          </article>
        )}
      </section>
    </main>
  );
}

export default SettingsPage;
