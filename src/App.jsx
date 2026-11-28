import { useState } from 'react';
import { useAuth } from './hooks/useAuth';
import AssignedProjects from './pages/mentor/AssignedProjects';
import CompleteProfilePage from './pages/auth/CompleteProfilePage';
import ContactTeams from './pages/mentor/ContactTeams';
import LoginPage from './pages/auth/LoginPage';
import MentorDashboard from './pages/mentor/MentorDashboard';
import MentorFeedback from './pages/mentor/MentorFeedback';
import MentorRegistration from './pages/mentor/MentorRegistration';
import SignupPage from './pages/auth/SignupPage';
import TeamProgress from './pages/mentor/TeamProgress';
import './styles/App.css';

function App() {
  const {
    session,
    userProfile,
    loading,
    authError,
    setAuthError,
    needsProfileCompletion,
    completeProfile,
    refreshProfile,
    logout,
  } = useAuth();

  const [authView, setAuthView] = useState('login');
  const [activePage, setActivePage] = useState('dashboard');

  const handleLogout = async () => {
    await logout();
    setAuthView('login');
  };

  if (loading) {
    return (
      <div className="auth-loading-screen">
        <div className="auth-spinner" />
        <span>Loading Idea Lab Hub...</span>
      </div>
    );
  }

  if (needsProfileCompletion && session) {
    return (
      <CompleteProfilePage
        email={session.user.email}
        defaultName={session.user.user_metadata?.full_name || ''}
        onComplete={completeProfile}
        onLogout={handleLogout}
      />
    );
  }

  if (!session || !userProfile) {
    if (authView === 'signup') {
      return (
        <SignupPage
          onSwitchToLogin={() => {
            setAuthError('');
            setAuthView('login');
          }}
          onSignupSuccess={refreshProfile}
        />
      );
    }

    return (
      <LoginPage
        onSwitchToSignup={() => {
          setAuthError('');
          setAuthView('signup');
        }}
        externalError={authError}
        clearExternalError={() => setAuthError('')}
      />
    );
  }

  const renderPage = () => {
    if (activePage === 'assigned-projects') {
      return <AssignedProjects />;
    }
    if (activePage === 'team-progress') {
      return <TeamProgress />;
    }
    if (activePage === 'feedback') {
      return <MentorFeedback />;
    }
    if (activePage === 'contact-teams') {
      return <ContactTeams />;
    }
    if (activePage === 'registration') {
      return <MentorRegistration />;
    }
    return <MentorDashboard />;
  };

  return (
    <div className="app-shell">
      <nav className="app-switcher" aria-label="Mentor module pages">
        <div className="app-switcher-inner">
          <span className="app-switcher-label">Idea Lab Hub • Mentor Module</span>
          <div className="app-switcher-actions">
            <button
              type="button"
              className={`app-switcher-btn${
                activePage === 'dashboard' ? ' app-switcher-btn--active' : ''
              }`}
              onClick={() => setActivePage('dashboard')}
              aria-current={activePage === 'dashboard' ? 'page' : undefined}
            >
              Mentor Dashboard
            </button>
            <button
              type="button"
              className={`app-switcher-btn${
                activePage === 'assigned-projects' ? ' app-switcher-btn--active' : ''
              }`}
              onClick={() => setActivePage('assigned-projects')}
              aria-current={activePage === 'assigned-projects' ? 'page' : undefined}
            >
              Assigned Projects
            </button>
            <button
              type="button"
              className={`app-switcher-btn${
                activePage === 'team-progress' ? ' app-switcher-btn--active' : ''
              }`}
              onClick={() => setActivePage('team-progress')}
              aria-current={activePage === 'team-progress' ? 'page' : undefined}
            >
              Team Progress
            </button>
            <button
              type="button"
              className={`app-switcher-btn${
                activePage === 'feedback' ? ' app-switcher-btn--active' : ''
              }`}
              onClick={() => setActivePage('feedback')}
              aria-current={activePage === 'feedback' ? 'page' : undefined}
            >
              Feedback
            </button>
            <button
              type="button"
              className={`app-switcher-btn${
                activePage === 'contact-teams' ? ' app-switcher-btn--active' : ''
              }`}
              onClick={() => setActivePage('contact-teams')}
              aria-current={activePage === 'contact-teams' ? 'page' : undefined}
            >
              Contact Teams
            </button>
            <button
              type="button"
              className={`app-switcher-btn${
                activePage === 'registration' ? ' app-switcher-btn--active' : ''
              }`}
              onClick={() => setActivePage('registration')}
              aria-current={activePage === 'registration' ? 'page' : undefined}
            >
              Mentor Registration
            </button>
          </div>
          <div className="app-user-controls">
            <span className="app-user-name">Hi, {userProfile.name}</span>
            <button type="button" className="app-logout-btn" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </nav>

      {renderPage()}
    </div>
  );
}

export default App;
