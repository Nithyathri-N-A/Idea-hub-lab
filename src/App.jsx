import { useState } from 'react';
import AssignedProjects from './pages/AssignedProjects';
import ContactTeams from './pages/ContactTeams';
import MentorDashboard from './pages/MentorDashboard';
import MentorFeedback from './pages/MentorFeedback';
import MentorRegistration from './pages/MentorRegistration';
import TeamProgress from './pages/TeamProgress';
import './App.css';

function App() {
  const [activePage, setActivePage] = useState('dashboard');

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
        </div>
      </nav>

      {renderPage()}
    </div>
  );
}

export default App;
