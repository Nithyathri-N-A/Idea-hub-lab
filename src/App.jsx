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
import StudentProfile from './pages/student/StudentProfile';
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
    if (activePage === 'student-profile') {
      return <StudentProfile userProfile={userProfile} />;
    }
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

  const navigationItems = [
    { id: 'dashboard', label: 'Mentor Dashboard' },
    { id: 'assigned-projects', label: 'Assigned Projects' },
    { id: 'team-progress', label: 'Team Progress' },
    { id: 'feedback', label: 'Feedback' },
    { id: 'contact-teams', label: 'Contact Teams' },
    { id: 'registration', label: 'Mentor Registration' },
    { id: 'student-profile', label: 'Student Profile' },
  ];

  return (
    <div className="app-shell">
      <nav className="app-switcher" aria-label="Application pages">
        <div className="app-switcher-inner">
          <span className="app-switcher-label">Idea Lab Hub</span>
          <div className="app-switcher-actions">
            {navigationItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`app-switcher-btn${
                  activePage === item.id ? ' app-switcher-btn--active' : ''
                }`}
                onClick={() => setActivePage(item.id)}
                aria-current={activePage === item.id ? 'page' : undefined}
              >
                {item.label}
              </button>
            ))}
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
