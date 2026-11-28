
import { useState } from 'react';

import AssignedProjects from './pages/AssignedProjects';
import ContactTeams from './pages/ContactTeams';
import MentorDashboard from './pages/MentorDashboard';
import MentorFeedback from './pages/MentorFeedback';
import MentorRegistration from './pages/MentorRegistration';
import TeamProgress from './pages/TeamProgress';
import StudentProfile from './pages/StudentProfile.jsx';

import './App.css';

function App() {
  const [activePage, setActivePage] = useState('dashboard');

  const renderPage = () => {
    if (activePage === 'student-profile') {
      return <StudentProfile />;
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
          <span className="app-switcher-label">
            Idea Lab Hub
          </span>

          <div className="app-switcher-actions">
            {navigationItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`app-switcher-btn${
                  activePage === item.id
                    ? ' app-switcher-btn--active'
                    : ''
                }`}
                onClick={() => setActivePage(item.id)}
                aria-current={
                  activePage === item.id ? 'page' : undefined
                }
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {renderPage()}
    </div>
  );
}

export default App;
