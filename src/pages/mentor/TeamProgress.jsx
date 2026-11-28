import { useEffect, useState } from 'react';
import {
  TEAM_PROGRESS_LIST,
  TEAM_STATUS_FILTERS,
} from '../../data/teamProgressData';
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

function TeamProgress() {
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedProject, setSelectedProject] = useState(null);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedProject(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const filteredTeams =
    selectedStatus === 'All'
      ? TEAM_PROGRESS_LIST
      : TEAM_PROGRESS_LIST.filter((team) => team.status === selectedStatus);

  const delayedCount = TEAM_PROGRESS_LIST.filter((team) => team.isDelayed).length;
  const onTrackCount = TEAM_PROGRESS_LIST.filter(
    (team) => team.status === 'On Track'
  ).length;
  const completedCount = TEAM_PROGRESS_LIST.filter(
    (team) => team.status === 'Completed'
  ).length;

  return (
    <div className="tp-page">
      <header className="tp-hero">
        <div className="tp-hero-inner">
          <span className="tp-eyebrow">
            <span className="tp-eyebrow-dot" aria-hidden="true" />
            Mentor Workspace • Idea Lab Hub
          </span>
          <h1 className="tp-title">Team Progress Monitoring</h1>
          <p className="tp-subtitle">
            Track sprint task completion, monitor upcoming project deadlines,
            identify delayed teams, and inspect milestone progress.
          </p>
        </div>
      </header>

      <main className="tp-main">
        <section className="tp-summary-card" aria-label="Progress overview and filters">
          <div className="tp-summary-top">
            <div className="tp-overview-pills">
              <span className="tp-overview-pill">
                Total Teams: <strong>{TEAM_PROGRESS_LIST.length}</strong>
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

        {filteredTeams.length === 0 ? (
          <section className="tp-empty-state" role="status">
            <h2>No teams match the "{selectedStatus}" filter</h2>
            <p>Select another status filter to view student team progress.</p>
            <button
              type="button"
              className="tp-primary-btn"
              onClick={() => setSelectedStatus('All')}
            >
              Show All Teams
            </button>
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
                      Team: <strong>{team.teamName}</strong>
                    </p>
                  </div>
                  <span className={getStatusBadgeClass(team.status)}>
                    {team.status}
                  </span>
                </div>

                <div className="tp-progress-section">
                  <div className="tp-progress-meta">
                    <span>Overall Progress</span>
                    <strong>{team.progress}%</strong>
                  </div>
                  <div
                    className="tp-progress-track"
                    role="progressbar"
                    aria-valuenow={team.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${team.projectTitle} completion percentage`}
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
                    {selectedProject.status}
                  </span>
                </div>
                <h2 id="tp-modal-title" className="tp-modal-title">
                  {selectedProject.projectTitle}
                </h2>
                <p className="tp-modal-subtitle">
                  Team Lead: <strong>{selectedProject.teamLead}</strong> •
                  Deadline: <strong>{selectedProject.deadline}</strong>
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
                    Progress ({selectedProject.completedTasks} completed,{' '}
                    {selectedProject.pendingTasks} pending)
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
                <h3>Project Milestones</h3>
                <ul className="tp-milestones-list">
                  {selectedProject.milestones.map((milestone, index) => (
                    <li key={milestone.id} className="tp-milestone-item">
                      <div className="tp-milestone-index" aria-hidden="true">
                        {index + 1}
                      </div>
                      <div className="tp-milestone-info">
                        <p className="tp-milestone-title">{milestone.title}</p>
                        <p className="tp-milestone-meta">
                          Owner: {milestone.owner} • Target: {milestone.dueDate}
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
