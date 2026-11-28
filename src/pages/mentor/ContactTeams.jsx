import { useState } from 'react';
import { CONTACT_TEAMS_LIST } from '../../data/contactTeamsData';
import '../../styles/pages/ContactTeams.css';

function getStatusBadgeClass(status) {
  if (status === 'Completed') {
    return 'ct-status-badge ct-status-badge--completed';
  }
  if (status === 'In Progress') {
    return 'ct-status-badge ct-status-badge--in-progress';
  }
  return 'ct-status-badge ct-status-badge--not-started';
}

function ContactTeams() {
  const [searchQuery, setSearchQuery] = useState('');

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredTeams = CONTACT_TEAMS_LIST.filter((team) => {
    if (!normalizedQuery) {
      return true;
    }
    return (
      team.teamName.toLowerCase().includes(normalizedQuery) ||
      team.projectTitle.toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div className="ct-page">
      <header className="ct-hero">
        <div className="ct-hero-inner">
          <span className="ct-eyebrow">
            <span className="ct-eyebrow-dot" aria-hidden="true" />
            Mentor Workspace • Idea Lab Hub
          </span>
          <h1 className="ct-title">Contact Teams</h1>
          <p className="ct-subtitle">
            Connect directly with your assigned student teams, view team leaders
            and members, and send mentorship emails.
          </p>
        </div>
      </header>

      <main className="ct-main">
        <section className="ct-search-card" aria-label="Search assigned teams">
          <div className="ct-search-row">
            <div className="ct-search-group">
              <label className="ct-label" htmlFor="team-search">
                Search by Team Name or Project Title
              </label>
              <div className="ct-search-wrap">
                <span className="ct-search-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <circle
                      cx="11"
                      cy="11"
                      r="7"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <path
                      d="M20 20L16.65 16.65"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                <input
                  id="team-search"
                  type="text"
                  className="ct-input"
                  placeholder="Search teams by name or project title..."
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </div>
            </div>

            <div className="ct-search-meta">
              <span className="ct-count-pill">
                Showing <strong>{filteredTeams.length}</strong> of{' '}
                <strong>{CONTACT_TEAMS_LIST.length}</strong> teams
              </span>
              {searchQuery.trim() !== '' && (
                <button
                  type="button"
                  className="ct-clear-btn"
                  onClick={() => setSearchQuery('')}
                >
                  Clear Search
                </button>
              )}
            </div>
          </div>
        </section>

        {filteredTeams.length === 0 ? (
          <section className="ct-empty-state" role="status">
            <h2>No teams found</h2>
            <p>
              No assigned team matched "{searchQuery}". Try another team name or
              project title.
            </p>
            <button
              type="button"
              className="ct-primary-btn"
              onClick={() => setSearchQuery('')}
            >
              Show All Teams
            </button>
          </section>
        ) : (
          <section className="ct-grid" aria-label="Assigned student teams">
            {filteredTeams.map((team) => {
              const mailtoHref = `mailto:${team.contactEmail}?subject=${encodeURIComponent(
                `Idea Lab Hub Mentorship - ${team.projectTitle}`
              )}`;

              return (
                <article key={team.id} className="ct-card">
                  <div className="ct-card-header">
                    <div>
                      <span className="ct-team-pill">{team.teamName}</span>
                      <h2 className="ct-card-title">{team.projectTitle}</h2>
                    </div>
                    <span className={getStatusBadgeClass(team.projectStatus)}>
                      {team.projectStatus}
                    </span>
                  </div>

                  <div className="ct-info-box">
                    <div className="ct-info-row">
                      <span className="ct-info-label">Team Leader</span>
                      <strong className="ct-info-value">{team.leaderName}</strong>
                    </div>
                    <div className="ct-info-row">
                      <span className="ct-info-label">Contact Email</span>
                      <a href={mailtoHref} className="ct-email-link">
                        {team.contactEmail}
                      </a>
                    </div>
                  </div>

                  <div className="ct-members-section">
                    <span className="ct-info-label">
                      Team Members ({team.members.length})
                    </span>
                    <ul className="ct-members-list">
                      {team.members.map((member) => (
                        <li key={member} className="ct-member-chip">
                          {member}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="ct-card-footer">
                    <a
                      href={mailtoHref}
                      className="ct-primary-btn ct-contact-link-btn"
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <rect
                          x="3"
                          y="5"
                          width="18"
                          height="14"
                          rx="2"
                          stroke="currentColor"
                          strokeWidth="2"
                        />
                        <path
                          d="M3 7L12 13L21 7"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span>Contact Team</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}

export default ContactTeams;
