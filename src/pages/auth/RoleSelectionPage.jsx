import { useRef, useState } from 'react';
import InteractiveLogo from '../../components/InteractiveLogo';
import '../../styles/pages/RoleSelectionPage.css';

const ROLE_OPTIONS = [
  {
    id: 'student',
    title: 'Student',
    badge: 'Innovator',
    description:
      'Pitch innovative ideas, form skill-based teams, upload prototypes, and track your review status.',
    highlights: ['Submit & pitch ideas', 'Join teams by skill', 'Track mentor feedback'],
  },
  {
    id: 'mentor',
    title: 'Mentor',
    badge: 'Guide',
    description:
      'Guide selected student teams, monitor project milestones, and share structured feedback.',
    highlights: ['View assigned projects', 'Monitor team progress', 'Direct team messaging'],
  },
  {
    id: 'investor',
    title: 'Investor / Company',
    badge: 'Partner',
    description:
      'Discover approved student innovations, express funding interest, and post real industry problems.',
    highlights: ['Browse vetted ideas', 'Connect with mentors', 'Post industry problems'],
  },
  {
    id: 'reviewer',
    title: 'Reviewing Team',
    badge: 'Evaluator',
    description:
      'Evaluate submitted student ideas, approve or reject proposals, and assign mentors to winning teams.',
    highlights: ['Evaluate submissions', 'Select or reject ideas', 'Assign mentors & publish'],
  },
];

function RoleSelectionPage({ userName, onSelectRole, onBackToHome, onLogout }) {
  const [selectedRole, setSelectedRole] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const continueBtnRef = useRef(null);

  const handleChooseRole = (roleId) => {
    setSelectedRole(roleId);
    setError('');
    setTimeout(() => {
      continueBtnRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 60);
  };

  const handleConfirmRole = async () => {
    if (!selectedRole) {
      setError('Please select a role to continue.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await onSelectRole(selectedRole);
    } catch (err) {
      setError(err.message || 'Could not save your role. Please try again.');
      setSubmitting(false);
    }
  };

  const selectedLabel =
    ROLE_OPTIONS.find((r) => r.id === selectedRole)?.title || 'Role';

  return (
    <main className="role-page">
      <div className="role-container">
        {onBackToHome && (
          <div style={{ marginBottom: '1rem' }}>
            <button
              type="button"
              className="role-back-btn"
              onClick={onBackToHome}
              disabled={submitting}
            >
              ← Back to Ideas &amp; Home
            </button>
          </div>
        )}
        <header className="role-header">
          <div className="role-header-top">
            <InteractiveLogo size="sm" />
            <span className="role-brand-text">IDEA LAB HUB</span>
          </div>
          <h1>Choose Your Role{userName ? `, ${userName}` : ''}</h1>
          <p>
            Select how you want to participate in Idea Lab Hub. Your dashboard
            and tools will be customized for your role.
          </p>
        </header>

        {error && (
          <div className="role-alert" role="alert">
            {error}
          </div>
        )}

        <div className="role-grid" role="radiogroup" aria-label="Select your role">
          {ROLE_OPTIONS.map((role) => {
            const isSelected = selectedRole === role.id;
            return (
              <button
                key={role.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                className={`role-card${isSelected ? ' role-card--selected' : ''}`}
                onClick={() => handleChooseRole(role.id)}
                disabled={submitting}
              >
                <div className="role-card-head">
                  <span className="role-card-badge">{role.badge}</span>
                  <span className="role-card-radio" aria-hidden="true" />
                </div>
                <h2>{role.title}</h2>
                <p className="role-card-desc">{role.description}</p>
                <ul className="role-card-list">
                  {role.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        <footer className="role-footer">
          <button
            ref={continueBtnRef}
            type="button"
            className="role-continue-btn"
            onClick={handleConfirmRole}
            disabled={!selectedRole || submitting}
          >
            {submitting
              ? 'Setting up your workspace...'
              : selectedRole
                ? `Continue as ${selectedLabel}`
                : 'Select a role to continue'}
          </button>

          <button
            type="button"
            className="role-logout-link"
            onClick={onLogout}
            disabled={submitting}
          >
            Sign out &amp; switch account
          </button>
        </footer>
      </div>
    </main>
  );
}

export default RoleSelectionPage;
