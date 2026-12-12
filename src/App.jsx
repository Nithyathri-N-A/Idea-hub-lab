import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from './hooks/useAuth';
import GlobalLoader from './components/GlobalLoader';
import InteractiveLogo from './components/InteractiveLogo';

import CompleteProfilePage from './pages/auth/CompleteProfilePage';
import LoginPage from './pages/auth/LoginPage';
import RoleSelectionPage from './pages/auth/RoleSelectionPage';
import SignupPage from './pages/auth/SignupPage';

import SettingsPage from './pages/shared/SettingsPage';
import StartupHomePage from './pages/shared/StartupHomePage';

import AssignedProjects from './pages/mentor/AssignedProjects';
import ContactTeams from './pages/mentor/ContactTeams';
import MentorDashboard from './pages/mentor/MentorDashboard';
import MentorFeedback from './pages/mentor/MentorFeedback';
import MentorRegistration from './pages/mentor/MentorRegistration';
import TeamProgress from './pages/mentor/TeamProgress';

import StudentIdeasPage from './pages/student/StudentIdeasPage';
import StudentProfile from './pages/student/StudentProfile';
import StudentTeamsPage from './pages/student/StudentTeamsPage';

import IndustryProblemsPage from './pages/investor/IndustryProblemsPage';
import InvestorDashboard from './pages/investor/InvestorDashboard';

import ReviewerDashboard from './pages/reviewer/ReviewerDashboard';

import './styles/App.css';

const ROLE_NAVIGATION = {
  student: {
    label: 'Student',
    defaultDashboard: 'student-profile',
    items: [
      { id: 'home', label: 'Home' },
      { id: 'student-profile', label: 'My Profile' },
      { id: 'student-ideas', label: 'My Ideas' },
      { id: 'student-teams', label: 'Teams' },
    ],
  },
  mentor: {
    label: 'Mentor',
    defaultDashboard: 'mentor-dashboard',
    items: [
      { id: 'home', label: 'Home' },
      { id: 'mentor-dashboard', label: 'Dashboard' },
      { id: 'assigned-projects', label: 'Assigned Projects' },
      { id: 'team-progress', label: 'Team Progress' },
      { id: 'feedback', label: 'Feedback' },
      { id: 'contact-teams', label: 'Contact Teams' },
      { id: 'mentor-registration', label: 'Mentor Registration' },
    ],
  },
  investor: {
    label: 'Investor',
    defaultDashboard: 'investor-dashboard',
    items: [
      { id: 'home', label: 'Home' },
      { id: 'investor-dashboard', label: 'Investor Dashboard' },
      { id: 'industry-problems', label: 'Industry Problems' },
    ],
  },
  reviewer: {
    label: 'Reviewer',
    defaultDashboard: 'reviewer-dashboard',
    items: [
      { id: 'home', label: 'Home' },
      { id: 'reviewer-dashboard', label: 'Review Queue' },
    ],
  },
};

function App() {
  const {
    session,
    userProfile,
    loading,
    authError,
    setAuthError,
    needsProfileCompletion,
    completeProfile,
    assignRole,
    refreshProfile,
    logout,
  } = useAuth();

  const [authView, setAuthView] = useState('startup');
  const [activePage, setActivePage] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [minLoadElapsed, setMinLoadElapsed] = useState(false);
  const fadeTimerRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMinLoadElapsed(true);
    }, 4000);
    return () => clearTimeout(timer);
  }, []);

  const navigateWithFade = useCallback((callback) => {
    if (fadeTimerRef.current) {
      clearTimeout(fadeTimerRef.current);
    }
    setIsFadingOut(true);
    fadeTimerRef.current = setTimeout(() => {
      callback();
      setIsFadingOut(false);
    }, 200);
  }, []);

  const handleLogout = async () => {
    navigateWithFade(async () => {
      await logout();
      setAuthView('login');
      setActivePage('home');
      setMobileMenuOpen(false);
    });
  };

  if (loading || !minLoadElapsed) {
    return <GlobalLoader message="Loading Idea Lab Hub..." fullScreen />;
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

  const fadeClass = `page-fade-shell${isFadingOut ? ' page-fade-shell--exiting' : ''}`;

  if (!session || !userProfile) {
    if (authView === 'login') {
      return (
        <div key="auth-login" className={`${fadeClass} page-transition-enter`}>
          <LoginPage
            onSwitchToSignup={() =>
              navigateWithFade(() => {
                setAuthError('');
                setAuthView('signup');
              })
            }
            onBackToHome={() =>
              navigateWithFade(() => {
                setAuthError('');
                setAuthView('startup');
              })
            }
            externalError={authError}
            clearExternalError={() => setAuthError('')}
          />
        </div>
      );
    }

    if (authView === 'signup') {
      return (
        <div key="auth-signup" className={`${fadeClass} page-transition-enter`}>
          <SignupPage
            onSwitchToLogin={() =>
              navigateWithFade(() => {
                setAuthError('');
                setAuthView('login');
              })
            }
            onBackToHome={() =>
              navigateWithFade(() => {
                setAuthError('');
                setAuthView('startup');
              })
            }
            onSignupSuccess={refreshProfile}
          />
        </div>
      );
    }

    return (
      <div key="public-startup" className={`${fadeClass} page-transition-enter`}>
        <StartupHomePage
          isAuthenticated={false}
          onNavigateWithFade={navigateWithFade}
          onOpenLogin={() =>
            navigateWithFade(() => {
              setAuthError('');
              setAuthView('login');
            })
          }
          onOpenSignup={() =>
            navigateWithFade(() => {
              setAuthError('');
              setAuthView('signup');
            })
          }
        />
      </div>
    );
  }

  const normalizedRole = userProfile.role?.toLowerCase();
  if (!normalizedRole || !ROLE_NAVIGATION[normalizedRole]) {
    return (
      <div key="role-select" className={`${fadeClass} page-transition-enter`}>
        <RoleSelectionPage
          userName={userProfile.name}
          onSelectRole={async (role) => {
            await assignRole(role);
            setActivePage('home');
          }}
          onLogout={handleLogout}
        />
      </div>
    );
  }

  const roleConfig = ROLE_NAVIGATION[normalizedRole];
  const allowedIds = new Set([
    ...roleConfig.items.map((item) => item.id),
    'settings',
  ]);
  const currentPage = allowedIds.has(activePage) ? activePage : 'home';

  const handleSelectNav = (id) => {
    if (id === currentPage) {
      setMobileMenuOpen(false);
      return;
    }
    navigateWithFade(() => {
      setActivePage(id);
      setMobileMenuOpen(false);
    });
  };

  const renderRolePage = () => {
    if (currentPage === 'home') {
      return (
        <StartupHomePage
          isAuthenticated
          userRole={normalizedRole}
          userName={userProfile.name}
          onNavigateWithFade={navigateWithFade}
          onOpenDashboard={() =>
            navigateWithFade(() => setActivePage(roleConfig.defaultDashboard))
          }
        />
      );
    }

    if (currentPage === 'settings') {
      return (
        <SettingsPage
          userProfile={userProfile}
          roleLabel={roleConfig.label}
          onLogout={handleLogout}
        />
      );
    }

    // Strict Student-Only Interface
    if (normalizedRole === 'student') {
      if (currentPage === 'student-ideas') return <StudentIdeasPage />;
      if (currentPage === 'student-teams') return <StudentTeamsPage />;
      return <StudentProfile userProfile={userProfile} />;
    }

    // Strict Mentor-Only Interface
    if (normalizedRole === 'mentor') {
      if (currentPage === 'assigned-projects') return <AssignedProjects />;
      if (currentPage === 'team-progress') return <TeamProgress />;
      if (currentPage === 'feedback') return <MentorFeedback />;
      if (currentPage === 'contact-teams') return <ContactTeams />;
      if (currentPage === 'mentor-registration') return <MentorRegistration />;
      return <MentorDashboard />;
    }

    // Strict Investor-Only Interface
    if (normalizedRole === 'investor') {
      if (currentPage === 'industry-problems') return <IndustryProblemsPage />;
      return <InvestorDashboard />;
    }

    // Strict Reviewer-Only Interface
    if (normalizedRole === 'reviewer') {
      return <ReviewerDashboard />;
    }

    return null;
  };

  return (
    <div className="role-shell">
      {mobileMenuOpen && (
        <div
          className="role-sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`role-sidebar${mobileMenuOpen ? ' role-sidebar--open' : ''}`}
        aria-label={`${roleConfig.label} navigation`}
      >
        <div className="role-sidebar-brand">
          <InteractiveLogo size="sm" />
          <div className="role-sidebar-brand-info">
            <span className="role-sidebar-title">IDEA LAB HUB</span>
            <span className="app-role-badge">{roleConfig.label}</span>
          </div>
          <button
            type="button"
            className="role-sidebar-close"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
          >
            ✕
          </button>
        </div>

        <nav className="role-sidebar-nav">
          {roleConfig.items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`role-nav-btn${
                currentPage === item.id ? ' role-nav-btn--active' : ''
              }`}
              onClick={() => handleSelectNav(item.id)}
              aria-current={currentPage === item.id ? 'page' : undefined}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="role-sidebar-footer">
          <div className="role-user-pill" title={userProfile.name}>
            Hi, {userProfile.name}
          </div>
          <button
            type="button"
            className={`role-nav-btn${
              currentPage === 'settings' ? ' role-nav-btn--active' : ''
            }`}
            onClick={() => handleSelectNav('settings')}
            aria-current={currentPage === 'settings' ? 'page' : undefined}
          >
            Settings
          </button>
        </div>
      </aside>

      <div className="role-shell-main">
        <div className="role-mobile-bar">
          <div className="role-mobile-brand">
            <InteractiveLogo size="sm" />
            <span className="role-sidebar-title">IDEA LAB HUB</span>
          </div>
          <button
            type="button"
            className="role-mobile-menu-btn"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
          >
            ☰
          </button>
        </div>

        <div key={currentPage} className={`role-shell-content ${fadeClass} page-transition-enter`}>
          {renderRolePage()}
        </div>
      </div>
    </div>
  );
}

export default App;
