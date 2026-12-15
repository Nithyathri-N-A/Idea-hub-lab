import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from './hooks/useAuth';
import { getStudentProfileCompletion } from './services/studentService';
import GlobalLoader from './components/GlobalLoader';
import InteractiveLogo from './components/InteractiveLogo';

import CompleteProfilePage from './pages/auth/CompleteProfilePage';
import LoginPage from './pages/auth/LoginPage';
import RoleSelectionPage from './pages/auth/RoleSelectionPage';
import SignupPage from './pages/auth/SignupPage';

import MessagesPage from './pages/shared/MessagesPage';
import SettingsPage from './pages/shared/SettingsPage';
import StartupHomePage from './pages/shared/StartupHomePage';

import MentorDashboard from './pages/mentor/MentorDashboard';
import MentorProfilePage from './pages/mentor/MentorProfilePage';
import MentorRegistrationPage from './pages/mentor/MentorRegistrationPage';
import { getMentorProfileCompletion } from './services/mentorService';

import StudentIdeasPage from './pages/student/StudentIdeasPage';
import StudentProfile from './pages/student/StudentProfile';
import StudentRegistrationPage from './pages/student/StudentRegistrationPage';
import StudentTeamsPage from './pages/student/StudentTeamsPage';

import IndustryProblemsPage from './pages/investor/IndustryProblemsPage';
import InvestorDashboard from './pages/investor/InvestorDashboard';
import InvestorProfilePage from './pages/investor/InvestorProfilePage';
import InvestorRegistrationPage from './pages/investor/InvestorRegistrationPage';
import { getInvestorProfileCompletion } from './services/investorService';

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
      { id: 'messages', label: 'Messages' },
    ],
  },
  mentor: {
    label: 'Mentor',
    defaultDashboard: 'mentor-dashboard',
    items: [
      { id: 'home', label: 'Home' },
      { id: 'mentor-dashboard', label: 'Assigned Ideas' },
      { id: 'mentor-profile', label: 'My Profile' },
      { id: 'messages', label: 'Messages' },
    ],
  },
  investor: {
    label: 'Investor',
    defaultDashboard: 'investor-dashboard',
    items: [
      { id: 'home', label: 'Home' },
      { id: 'investor-dashboard', label: 'Published Ideas' },
      { id: 'industry-problems', label: 'Industry Problems' },
      { id: 'investor-profile', label: 'Company Profile' },
      { id: 'messages', label: 'Messages' },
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
    studentProfile,
    setStudentProfile,
    orgProfile,
    setOrgProfile,
    mentorProfile,
    setMentorProfile,
    loading,
    authError,
    setAuthError,
    needsProfileCompletion,
    completeProfile,
    assignRole,
    refreshProfile,
    refreshStudentProfile,
    logout,
  } = useAuth();

  const [authView, setAuthView] = useState('startup');
  const [guestRoleView, setGuestRoleView] = useState('home'); // 'home' | 'role-select' | 'settings'
  const [activePage, setActivePage] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [minLoadElapsed, setMinLoadElapsed] = useState(() =>
    Boolean(userProfile)
  );
  const [skippedStudentReg, setSkippedStudentReg] = useState(false);
  const [showStudentOnboarding, setShowStudentOnboarding] = useState(false);
  const [skippedInvestorReg, setSkippedInvestorReg] = useState(false);
  const [showInvestorOnboarding, setShowInvestorOnboarding] = useState(false);
  const [skippedMentorReg, setSkippedMentorReg] = useState(false);
  const [showMentorOnboarding, setShowMentorOnboarding] = useState(false);
  const fadeTimerRef = useRef(null);

  useEffect(() => {
    if (minLoadElapsed) return undefined;
    const timer = setTimeout(() => {
      setMinLoadElapsed(true);
    }, 4000);
    return () => clearTimeout(timer);
  }, [minLoadElapsed]);

  useEffect(() => {
    if (authError && (!session || !userProfile) && authView === 'startup') {
      setAuthView('login');
    }
  }, [authError, session, userProfile, authView]);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    const rafId = requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    });
    return () => cancelAnimationFrame(rafId);
  }, [
    activePage,
    authView,
    showStudentOnboarding,
    needsProfileCompletion,
    loading,
    minLoadElapsed,
    userProfile?.role,
    studentProfile?.id,
    skippedStudentReg,
  ]);

  const navigateWithFade = useCallback((callback) => {
    if (fadeTimerRef.current) {
      clearTimeout(fadeTimerRef.current);
    }
    setIsFadingOut(true);
    fadeTimerRef.current = setTimeout(() => {
      callback();
      window.scrollTo({ top: 0, behavior: 'instant' });
      setIsFadingOut(false);
    }, 200);
  }, []);

  const handleLogout = async () => {
    navigateWithFade(async () => {
      await logout();
      setAuthView('login');
      setActivePage('home');
      setSkippedStudentReg(false);
      setShowStudentOnboarding(false);
      setMobileMenuOpen(false);
    });
  };

  if (loading || !minLoadElapsed) {
    return <GlobalLoader message="Idea Lab Hub" fullScreen />;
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
    if (guestRoleView === 'role-select') {
      return (
        <div key="role-select" className={`${fadeClass} page-transition-enter`}>
          <RoleSelectionPage
            userName={userProfile.name}
            onSelectRole={async (role) => {
              await assignRole(role);
              setGuestRoleView('home');
              setActivePage('home');
            }}
            onBackToHome={() => navigateWithFade(() => setGuestRoleView('home'))}
            onLogout={handleLogout}
          />
        </div>
      );
    }

    if (guestRoleView === 'settings') {
      return (
        <div key="voter-settings" className={`${fadeClass} page-transition-enter`}>
          <SettingsPage
            userProfile={userProfile}
            roleLabel="Community Member (No Role)"
            isProfileComplete={false}
            onBackToHome={() => navigateWithFade(() => setGuestRoleView('home'))}
            onOpenRoleSelection={() =>
              navigateWithFade(() => setGuestRoleView('role-select'))
            }
            onLogout={handleLogout}
          />
        </div>
      );
    }

    return (
      <div key="voter-home" className={`${fadeClass} page-transition-enter`}>
        <StartupHomePage
          isAuthenticated
          userId={userProfile.id}
          userRole=""
          userName={userProfile.name}
          onNavigateWithFade={navigateWithFade}
          onOpenRoleSelection={() =>
            navigateWithFade(() => setGuestRoleView('role-select'))
          }
          onOpenSettings={() =>
            navigateWithFade(() => setGuestRoleView('settings'))
          }
        />
      </div>
    );
  }

  // Step 3: Student Registration Gate (with Skip option)
  const studentCompletion =
    normalizedRole === 'student'
      ? getStudentProfileCompletion(studentProfile)
      : { isComplete: true, percent: 100, missingFields: [] };

  if (
    normalizedRole === 'student' &&
    ((!studentCompletion.isComplete && !skippedStudentReg) || showStudentOnboarding)
  ) {
    return (
      <div key="student-onboarding" className={`${fadeClass} page-transition-enter`}>
        <StudentRegistrationPage
          userProfile={userProfile}
          existingStudent={studentProfile}
          onSuccess={(savedRow) => {
            navigateWithFade(() => {
              setStudentProfile(savedRow);
              setSkippedStudentReg(false);
              setShowStudentOnboarding(false);
              setActivePage('home');
            });
          }}
          onSkip={() => {
            navigateWithFade(() => {
              setSkippedStudentReg(true);
              setShowStudentOnboarding(false);
              setActivePage('home');
            });
          }}
        />
      </div>
    );
  }

  // Step 3b: Investor / Company Registration Gate (with Skip option)
  const investorCompletion =
    normalizedRole === 'investor'
      ? getInvestorProfileCompletion(orgProfile)
      : { isComplete: true, percent: 100, missingFields: [] };

  if (
    normalizedRole === 'investor' &&
    ((!investorCompletion.isComplete && !skippedInvestorReg) ||
      showInvestorOnboarding)
  ) {
    return (
      <div
        key="investor-onboarding"
        className={`${fadeClass} page-transition-enter`}
      >
        <InvestorRegistrationPage
          userProfile={userProfile}
          existingOrg={orgProfile}
          onSuccess={(savedRow) => {
            navigateWithFade(() => {
              setOrgProfile(savedRow);
              setSkippedInvestorReg(false);
              setShowInvestorOnboarding(false);
              setActivePage('home');
            });
          }}
          onSkip={() => {
            navigateWithFade(() => {
              setSkippedInvestorReg(true);
              setShowInvestorOnboarding(false);
              setActivePage('home');
            });
          }}
        />
      </div>
    );
  }

  // Step 3c: Mentor Registration Gate (with Skip option)
  const mentorCompletion =
    normalizedRole === 'mentor'
      ? getMentorProfileCompletion(mentorProfile)
      : { isComplete: true, percent: 100, missingFields: [] };

  if (
    normalizedRole === 'mentor' &&
    ((!mentorCompletion.isComplete && !skippedMentorReg) ||
      showMentorOnboarding)
  ) {
    return (
      <div
        key="mentor-onboarding"
        className={`${fadeClass} page-transition-enter`}
      >
        <MentorRegistrationPage
          userProfile={userProfile}
          existingMentor={mentorProfile}
          onSuccess={(savedRow) => {
            navigateWithFade(() => {
              setMentorProfile(savedRow);
              setSkippedMentorReg(false);
              setShowMentorOnboarding(false);
              setActivePage('home');
            });
          }}
          onSkip={() => {
            navigateWithFade(() => {
              setSkippedMentorReg(true);
              setShowMentorOnboarding(false);
              setActivePage('home');
            });
          }}
        />
      </div>
    );
  }

  const roleConfig = ROLE_NAVIGATION[normalizedRole];
  const dynamicRoleItems =
    normalizedRole === 'student' && !studentCompletion.isComplete
      ? [
          ...roleConfig.items,
          {
            id: 'complete-profile',
            label: `Complete Profile (${studentCompletion.percent}%)`,
          },
        ]
      : normalizedRole === 'investor' && !investorCompletion.isComplete
        ? [
            ...roleConfig.items,
            {
              id: 'complete-investor-profile',
              label: `Complete Profile (${investorCompletion.percent}%)`,
            },
          ]
        : normalizedRole === 'mentor' && !mentorCompletion.isComplete
          ? [
              ...roleConfig.items,
              {
                id: 'complete-mentor-profile',
                label: `Complete Profile (${mentorCompletion.percent}%)`,
              },
            ]
          : roleConfig.items;

  const allowedIds = new Set([
    ...dynamicRoleItems.map((item) => item.id),
    'settings',
  ]);
  const currentPage = allowedIds.has(activePage) ? activePage : 'home';

  const handleSelectNav = (id) => {
    if (id === 'complete-profile') {
      navigateWithFade(() => {
        setShowStudentOnboarding(true);
        setMobileMenuOpen(false);
      });
      return;
    }
    if (id === 'complete-investor-profile') {
      navigateWithFade(() => {
        setShowInvestorOnboarding(true);
        setMobileMenuOpen(false);
      });
      return;
    }
    if (id === 'complete-mentor-profile') {
      navigateWithFade(() => {
        setShowMentorOnboarding(true);
        setMobileMenuOpen(false);
      });
      return;
    }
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
          userId={userProfile.id}
          userRole={normalizedRole}
          userName={userProfile.name}
          studentProfile={studentProfile}
          onCompleteProfile={() =>
            navigateWithFade(() => setShowStudentOnboarding(true))
          }
          onNavigateWithFade={navigateWithFade}
          onOpenDashboard={() =>
            navigateWithFade(() => setActivePage(roleConfig.defaultDashboard))
          }
        />
      );
    }

    if (currentPage === 'settings') {
      const isProfileComplete =
        normalizedRole === 'student'
          ? studentCompletion.isComplete
          : normalizedRole === 'investor'
            ? investorCompletion.isComplete
            : normalizedRole === 'mentor'
              ? mentorCompletion.isComplete
              : false;

      return (
        <SettingsPage
          userProfile={userProfile}
          roleLabel={roleConfig.label}
          isProfileComplete={isProfileComplete}
          onChangeRole={async (newRole) => {
            await assignRole(newRole);
            setSkippedStudentReg(false);
            setShowStudentOnboarding(false);
            setSkippedInvestorReg(false);
            setShowInvestorOnboarding(false);
            setSkippedMentorReg(false);
            setShowMentorOnboarding(false);
            setActivePage('home');
          }}
          onLogout={handleLogout}
        />
      );
    }

    if (currentPage === 'messages') {
      return (
        <MessagesPage
          role={normalizedRole}
          userProfile={userProfile}
          studentProfile={studentProfile}
          mentorProfile={mentorProfile}
          orgProfile={orgProfile}
        />
      );
    }

    // Strict Student-Only Interface
    if (normalizedRole === 'student') {
      if (currentPage === 'student-ideas') {
        return (
          <StudentIdeasPage
            userProfile={userProfile}
            studentProfile={studentProfile}
            onCompleteProfile={() =>
              navigateWithFade(() => setShowStudentOnboarding(true))
            }
          />
        );
      }
      if (currentPage === 'student-teams') {
        return (
          <StudentTeamsPage
            studentProfile={studentProfile}
            onCompleteProfile={() =>
              navigateWithFade(() => setShowStudentOnboarding(true))
            }
            onOpenIdeas={() =>
              navigateWithFade(() => setActivePage('student-ideas'))
            }
          />
        );
      }
      return (
        <StudentProfile
          userProfile={userProfile}
          studentProfile={studentProfile}
          onStudentSaved={(savedRow) => setStudentProfile(savedRow)}
          onUserUpdated={refreshProfile}
        />
      );
    }

    // Strict Mentor-Only Interface
    if (normalizedRole === 'mentor') {
      if (currentPage === 'mentor-profile') {
        return (
          <MentorProfilePage
            userProfile={userProfile}
            mentorProfile={mentorProfile}
            onMentorSaved={(savedRow) => setMentorProfile(savedRow)}
          />
        );
      }
      return (
        <MentorDashboard
          userProfile={userProfile}
          mentorProfile={mentorProfile}
          onCompleteProfile={() =>
            navigateWithFade(() => setShowMentorOnboarding(true))
          }
        />
      );
    }

    // Strict Investor-Only Interface
    if (normalizedRole === 'investor') {
      if (currentPage === 'industry-problems') {
        return (
          <IndustryProblemsPage
            orgProfile={orgProfile}
            onCompleteProfile={() =>
              navigateWithFade(() => setShowInvestorOnboarding(true))
            }
          />
        );
      }
      if (currentPage === 'investor-profile') {
        return (
          <InvestorProfilePage
            userProfile={userProfile}
            orgProfile={orgProfile}
            onOrgSaved={(savedRow) => setOrgProfile(savedRow)}
          />
        );
      }
      return (
        <InvestorDashboard
          userProfile={userProfile}
          orgProfile={orgProfile}
          onCompleteProfile={() =>
            navigateWithFade(() => setShowInvestorOnboarding(true))
          }
        />
      );
    }

    // Strict Reviewer-Only Interface
    if (normalizedRole === 'reviewer') {
      return <ReviewerDashboard userProfile={userProfile} />;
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
          {dynamicRoleItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`role-nav-btn${currentPage === item.id ? ' role-nav-btn--active' : ''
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
            {userProfile.name}
          </div>
          <button
            type="button"
            className={`role-nav-btn${currentPage === 'settings' ? ' role-nav-btn--active' : ''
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
          {normalizedRole === 'student' && !studentCompletion.isComplete && (
            <div className="complete-profile-banner-wrap">
              <div className="complete-profile-banner" role="region" aria-label="Complete profile reminder">
                <div>
                  <h3>
                    Complete Your Student Profile
                    <span className="complete-profile-progress">
                      {studentCompletion.percent}% Done
                    </span>
                  </h3>
                  <p>
                    Missing: {studentCompletion.missingFields.join(', ')}. Complete
                    your profile so teammates and mentors can discover you.
                  </p>
                </div>
                <button
                  type="button"
                  className="student-reg-submit-btn"
                  onClick={() => navigateWithFade(() => setShowStudentOnboarding(true))}
                >
                  Complete Profile →
                </button>
              </div>
            </div>
          )}
          {renderRolePage()}
        </div>
      </div>
    </div>
  );
}

export default App;
