import { useEffect, useState } from 'react';
import {
  ASSIGNED_PROJECTS_LIST,
  PROJECT_STATUS_OPTIONS,
} from '../../data/assignedProjectsData';
import '../../styles/pages/AssignedProjects.css';

const DOMAIN_OPTIONS = Array.from(
  new Set(ASSIGNED_PROJECTS_LIST.map((project) => project.domain))
);

function getStatusClassName(status) {
  if (status === 'Completed') {
    return 'ap-status-badge ap-status-badge--completed';
  }
  if (status === 'In Progress') {
    return 'ap-status-badge ap-status-badge--in-progress';
  }
  return 'ap-status-badge ap-status-badge--not-started';
}

function AssignedProjects() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDomain, setSelectedDomain] = useState('All');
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

  const filteredProjects = ASSIGNED_PROJECTS_LIST.filter((project) => {
    const matchesTitle = project.title
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase());
    const matchesDomain =
      selectedDomain === 'All' || project.domain === selectedDomain;
    const matchesStatus =
      selectedStatus === 'All' || project.status === selectedStatus;

    return matchesTitle && matchesDomain && matchesStatus;
  });

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedDomain !== 'All' ||
    selectedStatus !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedDomain('All');
    setSelectedStatus('All');
  };

  return (
    <div className="ap-page">
      <header className="ap-hero">
        <div className="ap-hero-inner">
          <span className="ap-eyebrow">
            <span className="ap-eyebrow-dot" aria-hidden="true" />
            Mentor Workspace • Idea Lab Hub
          </span>
          <h1 className="ap-title">Assigned Projects</h1>
          <p className="ap-subtitle">
            Review student innovation projects under your mentorship, filter by
            domain or status, and inspect team details.
          </p>
        </div>
      </header>

      <main className="ap-main">
        <section className="ap-toolbar-card" aria-label="Search and filter projects">
          <div className="ap-controls-grid">
            <div className="ap-control-group ap-control-group--search">
              <label className="ap-label" htmlFor="project-search">
                Search by Project Title
              </label>
              <div className="ap-search-wrap">
                <span className="ap-search-icon" aria-hidden="true">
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
                  id="project-search"
                  type="text"
                  className="ap-input ap-input--search"
                  placeholder="Search projects by title..."
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </div>
            </div>

            <div className="ap-control-group">
              <label className="ap-label" htmlFor="domain-filter">
                Filter by Domain
              </label>
              <select
                id="domain-filter"
                className="ap-select"
                value={selectedDomain}
                onChange={(event) => setSelectedDomain(event.target.value)}
              >
                <option value="All">All Domains</option>
                {DOMAIN_OPTIONS.map((domain) => (
                  <option key={domain} value={domain}>
                    {domain}
                  </option>
                ))}
              </select>
            </div>

            <div className="ap-control-group">
              <label className="ap-label" htmlFor="status-filter">
                Filter by Status
              </label>
              <select
                id="status-filter"
                className="ap-select"
                value={selectedStatus}
                onChange={(event) => setSelectedStatus(event.target.value)}
              >
                <option value="All">All Statuses</option>
                {PROJECT_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="ap-results-bar">
            <p className="ap-results-count">
              Showing <strong>{filteredProjects.length}</strong> of{' '}
              <strong>{ASSIGNED_PROJECTS_LIST.length}</strong> assigned projects
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                className="ap-clear-btn"
                onClick={resetFilters}
              >
                Clear Filters
              </button>
            )}
          </div>
        </section>

        {filteredProjects.length === 0 ? (
          <section className="ap-empty-state" role="status">
            <h2>No matching projects found</h2>
            <p>
              Try adjusting your search keywords or clearing the selected domain and
              status filters.
            </p>
            <button
              type="button"
              className="ap-primary-btn"
              onClick={resetFilters}
            >
              Reset Filters
            </button>
          </section>
        ) : (
          <section className="ap-projects-grid" aria-label="Assigned project cards">
            {filteredProjects.map((project) => (
              <article key={project.id} className="ap-project-card">
                <div className="ap-card-top">
                  <span className="ap-domain-pill">{project.domain}</span>
                  <span className={getStatusClassName(project.status)}>
                    {project.status}
                  </span>
                </div>

                <h2 className="ap-card-title">{project.title}</h2>
                <p className="ap-card-description">{project.description}</p>

                <div className="ap-team-box">
                  <div className="ap-team-item">
                    <span className="ap-team-label">Student Team</span>
                    <span className="ap-team-value">{project.teamName}</span>
                  </div>
                  <div className="ap-team-item">
                    <span className="ap-team-label">Team Members</span>
                    <span className="ap-team-value">
                      {project.teamMemberCount}{' '}
                      {project.teamMemberCount === 1 ? 'Member' : 'Members'}
                    </span>
                  </div>
                </div>

                <div className="ap-card-footer">
                  <button
                    type="button"
                    className="ap-primary-btn ap-primary-btn--full"
                    onClick={() => setSelectedProject(project)}
                  >
                    View Details
                  </button>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>

      {selectedProject && (
        <div
          className="ap-modal-backdrop"
          onClick={() => setSelectedProject(null)}
          role="presentation"
        >
          <div
            className="ap-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ap-modal-header">
              <div>
                <div className="ap-modal-badges">
                  <span className="ap-domain-pill">{selectedProject.domain}</span>
                  <span className={getStatusClassName(selectedProject.status)}>
                    {selectedProject.status}
                  </span>
                </div>
                <h2 id="project-modal-title" className="ap-modal-title">
                  {selectedProject.title}
                </h2>
              </div>
              <button
                type="button"
                className="ap-modal-close"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project details"
              >
                ✕
              </button>
            </div>

            <div className="ap-modal-body">
              <p className="ap-modal-description">{selectedProject.description}</p>

              <div className="ap-modal-meta-grid">
                <div className="ap-modal-meta-card">
                  <span className="ap-team-label">Student Team</span>
                  <strong>{selectedProject.teamName}</strong>
                </div>
                <div className="ap-modal-meta-card">
                  <span className="ap-team-label">Team Lead</span>
                  <strong>{selectedProject.teamLead}</strong>
                </div>
                <div className="ap-modal-meta-card">
                  <span className="ap-team-label">Team Size</span>
                  <strong>{selectedProject.teamMemberCount} Members</strong>
                </div>
                <div className="ap-modal-meta-card">
                  <span className="ap-team-label">Timeline</span>
                  <strong>
                    {selectedProject.startDate} – {selectedProject.targetDate}
                  </strong>
                </div>
              </div>

              <div className="ap-modal-section">
                <div className="ap-progress-header">
                  <span>Completion Progress</span>
                  <span>{selectedProject.progress}%</span>
                </div>
                <div className="ap-progress-track" aria-hidden="true">
                  <div
                    className="ap-progress-fill"
                    style={{ width: `${selectedProject.progress}%` }}
                  />
                </div>
              </div>

              <div className="ap-modal-section">
                <h3>Team Members</h3>
                <ul className="ap-detail-list">
                  {selectedProject.teamMembers.map((member) => (
                    <li key={member}>{member}</li>
                  ))}
                </ul>
              </div>

              <div className="ap-modal-section">
                <h3>Key Objectives</h3>
                <ul className="ap-detail-list">
                  {selectedProject.objectives.map((objective) => (
                    <li key={objective}>{objective}</li>
                  ))}
                </ul>
              </div>

              <div className="ap-modal-update">
                <span className="ap-team-label">Latest Update</span>
                <p>{selectedProject.latestUpdate}</p>
                <p className="ap-contact-line">
                  Team Contact:{' '}
                  <a
                    href={`mailto:${selectedProject.contactEmail}`}
                    className="ap-inline-link"
                  >
                    {selectedProject.contactEmail}
                  </a>
                </p>
              </div>
            </div>

            <div className="ap-modal-footer">
              <button
                type="button"
                className="ap-primary-btn"
                onClick={() => setSelectedProject(null)}
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AssignedProjects;
