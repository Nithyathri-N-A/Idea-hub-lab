import { useState } from 'react';
import MentorDashboard from './pages/MentorDashboard';
import MentorRegistration from './pages/MentorRegistration';
import './App.css';

function App() {
  const [activePage, setActivePage] = useState('dashboard');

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

      {activePage === 'dashboard' ? <MentorDashboard /> : <MentorRegistration />}
    </div>
  );
}

export default App;
