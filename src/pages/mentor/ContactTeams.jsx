import { useCallback, useEffect, useState } from 'react';
import { getMentorContactTeams } from '../../services/mentorService';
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

function ContactTeams({ userProfile = null }) {
  const [searchQuery, setSearchQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [pageState, setPageState] = useState({
    status: 'ready',
    user: null,
    mentor: null,
    teams: [],
  });

  const loadContactTeams = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const result = await getMentorContactTeams(userProfile?.id ?? null);
      setPageState(result);
    } catch (err) {
      setFetchError(
        err.message || 'Unable to load assigned teams from Supabase.'
      );
    } finally {
      setLoading(false);
    }
  }, [userProfile?.id]);

  useEffect(() => {
    loadContactTeams();
  }, [loadContactTeams]);

  const teamsList = pageState.teams;
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredTeams = teamsList.filter((team) => {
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
            {pageState.mentor
              ? `${pageState.mentor.designation || 'Mentor'}${
                  pageState.mentor.organization
                    ? ` • ${pageState.mentor.organization}`
                    : ''
                }`
              : 'Mentor Workspace • Idea Lab Hub'}
          </span>
          <h1 className="ct-title">Contact Teams</h1>
          <p className="ct-subtitle">
            Connect directly with your assigned student teams, view team leaders
            and members, and send mentorship emails.
          </p>
        </div>
      </header>

      <main className="ct-main">
        {fetchError && (
          <section className="ct-error" role="alert">
            <div>
              <strong>Unable to load assigned teams</strong>
              <p>{fetchError}</p>
            </div>
            <button
              type="button"
              className="ct-retry-btn"
              onClick={loadContactTeams}
            >
              Retry
            </button>
          </section>
        )}

        {!loading && !fetchError && pageState.status === 'unauthenticated' && (
          <section className="ct-notice" role="status">
            <p>
              No active mentor login session found. Please sign in with a mentor
              account to view your assigned student teams.
            </p>
          </section>
        )}

        {!loading && !fetchError && pageState.status === 'not_mentor' && (
          <section className="ct-notice" role="status">
            <p>
              The signed-in account does not have the mentor role. Switch to a
              mentor account to access Contact Teams.
            </p>
          </section>
        )}

        {!loading && !fetchError && pageState.status === 'profile_incomplete' && (
          <section className="ct-notice" role="status">
            <p>
              Your mentor profile is not completed yet. Complete Mentor
              Registration so student teams can be assigned to you.
            </p>
          </section>
        )}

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
                  disabled={loading}
                />
              </div>
            </div>

            <div className="ct-search-meta">
              <span className="ct-count-pill">
                Showing <strong>{filteredTeams.length}</strong> of{' '}
                <strong>{teamsList.length}</strong> teams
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

        {loading ? (
          <section className="ct-loading" role="status" aria-live="polite">
            <span className="ct-spinner" aria-hidden="true" />
            <p>Loading assigned student teams from Supabase...</p>
          </section>
        ) : filteredTeams.length === 0 ? (
          <section className="ct-empty-state" role="status">
            <h2>
              {teamsList.length === 0
                ? 'No assigned teams yet'
                : 'No teams found'}
            </h2>
            <p>
              {teamsList.length === 0
                ? 'Student teams assigned to your mentor profile in mentor_assignments will appear here.'
                : `No assigned team matched "${searchQuery}". Try another team name or project title.`}
            </p>
            {searchQuery.trim() !== '' && (
              <button
                type="button"
                className="ct-primary-btn"
                onClick={() => setSearchQuery('')}
              >
                Show All Teams
              </button>
            )}
          </section>
        ) : (
          <section className="ct-grid" aria-label="Assigned student teams">
            {filteredTeams.map((team) => {
              const hasEmail = Boolean(team.contactEmail);
              const mailtoHref = hasEmail
                ? `mailto:${team.contactEmail}?subject=${encodeURIComponent(
                    `Idea Lab Hub Mentorship - ${team.projectTitle}`
                  )}`
                : '';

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
                      {hasEmail ? (
                        <a href={mailtoHref} className="ct-email-link">
                          {team.contactEmail}
                        </a>
                      ) : (
                        <span className="ct-muted-text">Not available</span>
                      )}
                    </div>
                  </div>

                  <div className="ct-members-section">
                    <span className="ct-info-label">
                      Team Members ({team.members.length})
                    </span>
                    {team.members.length === 0 ? (
                      <p className="ct-muted-text">
                        No members listed in team_members for this team yet.
                      </p>
                    ) : (
                      <ul className="ct-members-list">
                        {team.members.map((member) => (
                          <li key={member} className="ct-member-chip">
                            {member}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="ct-card-footer">
                    {hasEmail ? (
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
                    ) : (
                      <button
                        type="button"
                        className="ct-primary-btn ct-contact-link-btn"
                        disabled
                      >
                        Email Not Available
                      </button>
                    )}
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
