import { useCallback, useEffect, useState } from 'react';
import { PROJECT_STATUS_OPTIONS } from '../../data/assignedProjectsData';
import { getMentorAssignedProjects } from '../../services/mentorService';
import '../../styles/pages/AssignedProjects.css';

function getStatusClassName(status) {
  if (status === 'Completed') {
    return 'ap-status-badge ap-status-badge--completed';
  }
  if (status === 'In Progress') {
    return 'ap-status-badge ap-status-badge--in-progress';
  }
  return 'ap-status-badge ap-status-badge--not-started';
}

function AssignedProjects({ userProfile = null }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDomain, setSelectedDomain] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedProject, setSelectedProject] = useState(null);

  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [pageState, setPageState] = useState({
    status: 'ready',
    user: null,
    mentor: null,
    projects: [],
  });

  const loadAssignedProjects = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const result = await getMentorAssignedProjects(userProfile?.id ?? null);
      setPageState(result);
    } catch (err) {
      setFetchError(
        err.message || 'Unable to load assigned projects from Supabase.'
      );
    } finally {
      setLoading(false);
    }
  }, [userProfile?.id]);

  useEffect(() => {
    loadAssignedProjects();
  }, [loadAssignedProjects]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedProject(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const projectsList = pageState.projects;

  const domainOptions = Array.from(
    new Set(projectsList.map((project) => project.domain).filter(Boolean))
  );

  const filteredProjects = projectsList.filter((project) => {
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
            {pageState.mentor
              ? `${pageState.mentor.designation || 'Mentor'}${
                  pageState.mentor.organization
                    ? ` • ${pageState.mentor.organization}`
                    : ''
                }`
              : 'Mentor Workspace • Idea Lab Hub'}
          </span>
          <h1 className="ap-title">Assigned Projects</h1>
          <p className="ap-subtitle">
            Review student innovation projects under your mentorship, filter by
            domain or status, and inspect team details.
          </p>
        </div>
      </header>

      <main className="ap-main">
        {fetchError && (
          <section className="ap-error" role="alert">
            <div>
              <strong>Unable to load assigned projects</strong>
              <p>{fetchError}</p>
            </div>
            <button
              type="button"
              className="ap-clear-btn"
              onClick={loadAssignedProjects}
            >
              Retry
            </button>
          </section>
        )}

        {!loading && !fetchError && pageState.status === 'unauthenticated' && (
          <section className="ap-notice" role="status">
            <p>
              No active mentor login session found. Please sign in with a mentor
              account to view projects assigned to you.
            </p>
          </section>
        )}

        {!loading && !fetchError && pageState.status === 'not_mentor' && (
          <section className="ap-notice" role="status">
            <p>
              The signed-in account does not have the mentor role. Switch to a
              mentor account to view assigned projects.
            </p>
          </section>
        )}

        {!loading && !fetchError && pageState.status === 'profile_incomplete' && (
          <section className="ap-notice" role="status">
            <p>
              Your mentor profile is not completed yet. Complete Mentor
              Registration so student projects can be assigned to you.
            </p>
          </section>
        )}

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
                  disabled={loading}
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
                disabled={loading}
              >
                <option value="All">All Domains</option>
                {domainOptions.map((domain) => (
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
                disabled={loading}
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
              <strong>{projectsList.length}</strong> assigned projects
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

        {loading ? (
          <section className="ap-loading" role="status" aria-live="polite">
            <span className="ap-spinner" aria-hidden="true" />
            <p>Loading your assigned projects from Supabase...</p>
          </section>
        ) : filteredProjects.length === 0 ? (
          <section className="ap-empty-state" role="status">
            <h2>
              {projectsList.length === 0
                ? 'No assigned projects yet'
                : 'No matching projects found'}
            </h2>
            <p>
              {projectsList.length === 0
                ? 'Projects linked to your mentor profile in mentor_assignments will appear here.'
                : 'Try adjusting your search keywords or clearing the selected domain and status filters.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                className="ap-primary-btn"
                onClick={resetFilters}
              >
                Reset Filters
              </button>
            )}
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
                  <div className="ap-team-item">
                    <span className="ap-team-label">Team Lead</span>
                    <span className="ap-team-value">{project.teamLead}</span>
                  </div>
                  <div className="ap-team-item">
                    <span className="ap-team-label">Assigned On</span>
                    <span className="ap-team-value">{project.assignedDate}</span>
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
                    {selectedProject.status} ({selectedProject.rawStatus})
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
                  <strong>
                    {selectedProject.teamMemberCount}{' '}
                    {selectedProject.teamMemberCount === 1 ? 'Member' : 'Members'}
                  </strong>
                </div>
                <div className="ap-modal-meta-card">
                  <span className="ap-team-label">Timeline</span>
                  <strong>
                    Created {selectedProject.startDate} • Assigned{' '}
                    {selectedProject.assignedDate}
                  </strong>
                </div>
              </div>

              <div className="ap-modal-section">
                <div className="ap-progress-header">
                  <span>Completion Progress (Status Placeholder)</span>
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
                {selectedProject.teamMembers.length === 0 ? (
                  <p className="ap-modal-placeholder">
                    No members listed in team_members for this team yet.
                  </p>
                ) : (
                  <ul className="ap-detail-list">
                    {selectedProject.teamMembers.map((member) => (
                      <li key={member}>{member}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="ap-modal-section">
                <h3>Problem &amp; Solution Overview</h3>
                {selectedProject.objectives.length === 0 ? (
                  <p className="ap-modal-placeholder">
                    Problem statement and solution details have not been added yet.
                  </p>
                ) : (
                  <ul className="ap-detail-list">
                    {selectedProject.objectives.map((objective) => (
                      <li key={objective}>{objective}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="ap-modal-update">
                <span className="ap-team-label">Latest Update</span>
                <p>{selectedProject.latestUpdate}</p>
                <p className="ap-contact-line">
                  Team Contact:{' '}
                  {selectedProject.contactEmail ? (
                    <a
                      href={`mailto:${selectedProject.contactEmail}`}
                      className="ap-inline-link"
                    >
                      {selectedProject.contactEmail}
                    </a>
                  ) : (
                    <span>Not available</span>
                  )}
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
