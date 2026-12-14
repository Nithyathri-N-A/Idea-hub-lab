import { useCallback, useEffect, useState } from 'react';
import { TEAM_STATUS_FILTERS } from '../../data/teamProgressData';
import { getMentorTeamProgress } from '../../services/mentorService';
import '../../styles/pages/TeamProgress.css';

function getStatusBadgeClass(status) {
  switch (status) {
    case 'Delayed':
      return 'tp-status-badge tp-status-badge--delayed';
    case 'Completed':
      return 'tp-status-badge tp-status-badge--completed';
    case 'On Track':
      return 'tp-status-badge tp-status-badge--on-track';
    default:
      return 'tp-status-badge tp-status-badge--not-started';
  }
}

function getMilestoneBadgeClass(status) {
  switch (status) {
    case 'Completed':
      return 'tp-milestone-badge tp-milestone-badge--completed';
    case 'Delayed':
      return 'tp-milestone-badge tp-milestone-badge--delayed';
    case 'In Progress':
      return 'tp-milestone-badge tp-milestone-badge--in-progress';
    default:
      return 'tp-milestone-badge tp-milestone-badge--pending';
  }
}

function TeamProgress({ userProfile = null }) {
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedProject, setSelectedProject] = useState(null);

  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [pageState, setPageState] = useState({
    status: 'ready',
    user: null,
    mentor: null,
    teams: [],
  });

  const loadTeamProgress = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const result = await getMentorTeamProgress(userProfile?.id ?? null);
      setPageState(result);
    } catch (err) {
      setFetchError(
        err.message || 'Unable to load team progress from Supabase.'
      );
    } finally {
      setLoading(false);
    }
  }, [userProfile?.id]);

  useEffect(() => {
    loadTeamProgress();
  }, [loadTeamProgress]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedProject(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const teamsList = pageState.teams;

  const filteredTeams =
    selectedStatus === 'All'
      ? teamsList
      : teamsList.filter((team) => team.status === selectedStatus);

  const delayedCount = teamsList.filter((team) => team.isDelayed).length;
  const onTrackCount = teamsList.filter(
    (team) => team.status === 'On Track'
  ).length;
  const completedCount = teamsList.filter(
    (team) => team.status === 'Completed'
  ).length;

  return (
    <div className="tp-page">
      <header className="tp-hero">
        <div className="tp-hero-inner">
          <span className="tp-eyebrow">
            <span className="tp-eyebrow-dot" aria-hidden="true" />
            {pageState.mentor
              ? `${pageState.mentor.designation || 'Mentor'}${
                  pageState.mentor.organization
                    ? ` • ${pageState.mentor.organization}`
                    : ''
                }`
              : 'Mentor Workspace • Idea Lab Hub'}
          </span>
          <h1 className="tp-title">Team Progress Monitoring</h1>
          <p className="tp-subtitle">
            Track assigned student teams, monitor current idea statuses from
            Supabase, and review recorded workflow checkpoints.
          </p>
        </div>
      </header>

      <main className="tp-main">
        {fetchError && (
          <section className="tp-error" role="alert">
            <div>
              <strong>Unable to load team progress</strong>
              <p>{fetchError}</p>
            </div>
            <button
              type="button"
              className="tp-retry-btn"
              onClick={loadTeamProgress}
            >
              Retry
            </button>
          </section>
        )}

        {!loading && !fetchError && pageState.status === 'unauthenticated' && (
          <section className="tp-notice" role="status">
            <p>
              No active mentor login session found. Please sign in with a mentor
              account to view progress for your assigned teams.
            </p>
          </section>
        )}

        {!loading && !fetchError && pageState.status === 'not_mentor' && (
          <section className="tp-notice" role="status">
            <p>
              The signed-in account does not have the mentor role. Switch to a
              mentor account to view team progress.
            </p>
          </section>
        )}

        {!loading && !fetchError && pageState.status === 'profile_incomplete' && (
          <section className="tp-notice" role="status">
            <p>
              Your mentor profile is not completed yet. Complete Mentor
              Registration so student teams can be assigned to you.
            </p>
          </section>
        )}

        <section className="tp-summary-card" aria-label="Progress overview and filters">
          <div className="tp-summary-top">
            <div className="tp-overview-pills">
              <span className="tp-overview-pill">
                Total Teams: <strong>{teamsList.length}</strong>
              </span>
              <span className="tp-overview-pill">
                On Track: <strong>{onTrackCount}</strong>
              </span>
              <span className="tp-overview-pill tp-overview-pill--delayed">
                Delayed Teams: <strong>{delayedCount}</strong>
              </span>
              <span className="tp-overview-pill">
                Completed: <strong>{completedCount}</strong>
              </span>
            </div>

            <div
              className="tp-filter-group"
              role="group"
              aria-label="Filter projects by status"
            >
              {TEAM_STATUS_FILTERS.map((status) => (
                <button
                  key={status}
                  type="button"
                  disabled={loading}
                  className={`tp-filter-btn${
                    selectedStatus === status ? ' tp-filter-btn--active' : ''
                  }`}
                  onClick={() => setSelectedStatus(status)}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </section>

        {loading ? (
          <section className="tp-loading" role="status" aria-live="polite">
            <span className="tp-spinner" aria-hidden="true" />
            <p>Loading team progress from Supabase...</p>
          </section>
        ) : filteredTeams.length === 0 ? (
          <section className="tp-empty-state" role="status">
            <h2>
              {teamsList.length === 0
                ? 'No assigned teams yet'
                : `No teams match the "${selectedStatus}" filter`}
            </h2>
            <p>
              {teamsList.length === 0
                ? 'Teams assigned to your mentor profile in mentor_assignments will appear here.'
                : 'Select another status filter to view student team progress.'}
            </p>
            {selectedStatus !== 'All' && (
              <button
                type="button"
                className="tp-primary-btn"
                onClick={() => setSelectedStatus('All')}
              >
                Show All Teams
              </button>
            )}
          </section>
        ) : (
          <section className="tp-cards-grid" aria-label="Team progress cards">
            {filteredTeams.map((team) => (
              <article
                key={team.id}
                className={`tp-card${team.isDelayed ? ' tp-card--delayed' : ''}`}
              >
                {team.isDelayed && (
                  <div className="tp-delay-banner" role="note">
                    <span className="tp-delay-dot" aria-hidden="true" />
                    <span>Delayed Project • Needs Mentor Attention</span>
                  </div>
                )}

                <div className="tp-card-header">
                  <div>
                    <span className="tp-domain-tag">{team.domain}</span>
                    <h2 className="tp-card-title">{team.projectTitle}</h2>
                    <p className="tp-team-name">
                      Team: <strong>{team.teamName}</strong> • Lead:{' '}
                      <strong>{team.teamLead}</strong>
                    </p>
                  </div>
                  <span className={getStatusBadgeClass(team.status)}>
                    {team.status} ({team.rawStatus})
                  </span>
                </div>

                <p className="tp-card-description">{team.description}</p>

                <div className="tp-progress-section">
                  <div className="tp-progress-meta">
                    <span>Status-Derived Progress</span>
                    <strong>{team.progress}%</strong>
                  </div>
                  <div
                    className="tp-progress-track"
                    role="progressbar"
                    aria-valuenow={team.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${team.projectTitle} status-derived progress`}
                  >
                    <div
                      className={`tp-progress-fill${
                        team.isDelayed ? ' tp-progress-fill--delayed' : ''
                      }`}
                      style={{ width: `${team.progress}%` }}
                    />
                  </div>
                </div>

                <div className="tp-metrics-grid">
                  <div className="tp-metric-box">
                    <span className="tp-metric-label">Completed Tasks</span>
                    <strong className="tp-metric-value">
                      {team.completedTasks}
                    </strong>
                  </div>
                  <div className="tp-metric-box">
                    <span className="tp-metric-label">Pending Tasks</span>
                    <strong className="tp-metric-value">
                      {team.pendingTasks}
                    </strong>
                  </div>
                  <div className="tp-metric-box">
                    <span className="tp-metric-label">Project Deadline</span>
                    <strong className="tp-metric-value">{team.deadline}</strong>
                  </div>
                </div>

                {team.isDelayed && team.delayNote && (
                  <p className="tp-delay-note">{team.delayNote}</p>
                )}

                <div className="tp-card-footer">
                  <button
                    type="button"
                    className="tp-primary-btn tp-primary-btn--full"
                    onClick={() => setSelectedProject(team)}
                  >
                    View Milestones
                  </button>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>

      {selectedProject && (
        <div
          className="tp-modal-backdrop"
          onClick={() => setSelectedProject(null)}
          role="presentation"
        >
          <div
            className="tp-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tp-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="tp-modal-header">
              <div>
                <div className="tp-modal-badges">
                  <span className="tp-domain-tag">{selectedProject.teamName}</span>
                  <span className={getStatusBadgeClass(selectedProject.status)}>
                    {selectedProject.status} ({selectedProject.rawStatus})
                  </span>
                </div>
                <h2 id="tp-modal-title" className="tp-modal-title">
                  {selectedProject.projectTitle}
                </h2>
                <p className="tp-modal-subtitle">
                  Team Lead: <strong>{selectedProject.teamLead}</strong>
                  {selectedProject.teamLeadEmail
                    ? ` (${selectedProject.teamLeadEmail})`
                    : ''}{' '}
                  • Assigned: <strong>{selectedProject.assignedDate}</strong>
                </p>
              </div>
              <button
                type="button"
                className="tp-modal-close"
                onClick={() => setSelectedProject(null)}
                aria-label="Close milestone details"
              >
                ✕
              </button>
            </div>

            <div className="tp-modal-body">
              <div className="tp-progress-section">
                <div className="tp-progress-meta">
                  <span>
                    Status-Derived Progress (Tasks: {selectedProject.completedTasks} /{' '}
                    {selectedProject.pendingTasks})
                  </span>
                  <strong>{selectedProject.progress}%</strong>
                </div>
                <div className="tp-progress-track">
                  <div
                    className={`tp-progress-fill${
                      selectedProject.isDelayed
                        ? ' tp-progress-fill--delayed'
                        : ''
                    }`}
                    style={{ width: `${selectedProject.progress}%` }}
                  />
                </div>
              </div>

              {selectedProject.isDelayed && selectedProject.delayNote && (
                <div className="tp-delay-callout">
                  <strong>Delay Alert:</strong> {selectedProject.delayNote}
                </div>
              )}

              <div className="tp-milestones-section">
                <h3>Recorded Workflow Checkpoints</h3>
                <p className="tp-schema-note">
                  Detailed task and custom milestone tables are not in the current
                  database schema; checkpoints below reflect recorded database events.
                </p>
                <ul className="tp-milestones-list">
                  {selectedProject.milestones.map((milestone, index) => (
                    <li key={milestone.id} className="tp-milestone-item">
                      <div className="tp-milestone-index" aria-hidden="true">
                        {index + 1}
                      </div>
                      <div className="tp-milestone-info">
                        <p className="tp-milestone-title">{milestone.title}</p>
                        <p className="tp-milestone-meta">
                          Owner: {milestone.owner} • Date: {milestone.dueDate}
                        </p>
                      </div>
                      <span className={getMilestoneBadgeClass(milestone.status)}>
                        {milestone.status}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="tp-modal-footer">
              <button
                type="button"
                className="tp-primary-btn"
                onClick={() => setSelectedProject(null)}
              >
                Close Milestones
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TeamProgress;
