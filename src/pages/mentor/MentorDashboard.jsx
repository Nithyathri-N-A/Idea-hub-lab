import { useCallback, useEffect, useState } from 'react';
import {
  INITIAL_FEEDBACK_ITEMS,
  SIDEBAR_ITEMS,
} from '../../data/mentorDashboardData';
import { getMentorDashboardData } from '../../services/mentorService';
import '../../styles/pages/MentorDashboard.css';

function NavIcon({ id }) {
  switch (id) {
    case 'dashboard':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="3" width="7" height="9" rx="2" stroke="currentColor" strokeWidth="2" />
          <rect x="14" y="3" width="7" height="5" rx="2" stroke="currentColor" strokeWidth="2" />
          <rect x="14" y="12" width="7" height="9" rx="2" stroke="currentColor" strokeWidth="2" />
          <rect x="3" y="16" width="7" height="5" rx="2" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    case 'assigned-projects':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path
            d="M3 7C3 5.89543 3.89543 5 5 5H9L11 7H19C20.1046 7 21 7.89543 21 9V18C21 19.1046 20.1046 20 19 20H5C3.89543 20 3 19.1046 3 18V7Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'team-progress':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path
            d="M4 19V13M10 19V9M16 19V5M22 19H2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'feedback':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path
            d="M21 15C21 15.5304 20.7893 16.0391 20.4142 16.4142C20.0391 16.7893 19.5304 17 19 17H7L3 21V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H19C19.5304 3 20.0391 3.21071 20.4142 3.58579C20.7893 3.96086 21 4.46957 21 5V15Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'contact-teams':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path
            d="M17 21V19C17 16.7909 15.2091 15 13 15H5C2.79086 15 1 16.7909 1 19V21"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth="2" />
          <path
            d="M23 21V19C22.9986 17.1771 21.765 15.5857 20 15.13M16 3.13C17.7699 3.58317 19.0078 5.17799 19.0078 7.005C19.0078 8.83201 17.7699 10.4268 16 10.88"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'logout':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path
            d="M9 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H9M16 17L21 12M21 12L16 7M21 12H9"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    default:
      return null;
  }
}

function SummaryCard({ label, value, helper, icon }) {
  return (
    <article className="mentor-dash-stat-card">
      <div className="mentor-dash-stat-top">
        <span className="mentor-dash-stat-icon" aria-hidden="true">
          {icon}
        </span>
        <span className="mentor-dash-stat-value">{value}</span>
      </div>
      <h2 className="mentor-dash-stat-label">{label}</h2>
      <p className="mentor-dash-stat-helper">{helper}</p>
    </article>
  );
}

function ProjectCard({ project, onOpenProgress, onOpenFeedback }) {
  const isCompleted = project.status === 'Completed';

  return (
    <article className="mentor-dash-project-card">
      <div className="mentor-dash-project-header">
        <span className="mentor-dash-domain-tag">{project.domain}</span>
        <span
          className={`mentor-dash-status-badge ${
            isCompleted
              ? 'mentor-dash-status-badge--completed'
              : 'mentor-dash-status-badge--active'
          }`}
        >
          {project.status}
        </span>
      </div>

      <h3 className="mentor-dash-project-title">{project.title}</h3>
      <p className="mentor-dash-project-team">
        Team: <strong>{project.teamName}</strong>
      </p>
      <p className="mentor-dash-project-summary">{project.summary}</p>

      <div className="mentor-dash-progress-block">
        <div className="mentor-dash-progress-meta">
          <span>Milestone Progress</span>
          <span>{project.progress}%</span>
        </div>
        <div className="mentor-dash-progress-track" aria-hidden="true">
          <div
            className="mentor-dash-progress-fill"
            style={{ width: `${project.progress}%` }}
          />
        </div>
      </div>

      <div className="mentor-dash-project-actions">
        <button
          type="button"
          className="mentor-dash-link-btn"
          onClick={onOpenProgress}
        >
          View Progress
        </button>
        {!isCompleted && (
          <button
            type="button"
            className="mentor-dash-outline-btn"
            onClick={onOpenFeedback}
          >
            Give Feedback
          </button>
        )}
      </div>
    </article>
  );
}

function MentorDashboard({ userProfile = null }) {
  const [activeNav, setActiveNav] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [projectFilter, setProjectFilter] = useState('All');
  const [feedbackItems, setFeedbackItems] = useState(INITIAL_FEEDBACK_ITEMS);
  const [draftComments, setDraftComments] = useState({});
  const [notice, setNotice] = useState('');
  const [loggedOut, setLoggedOut] = useState(false);

  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [dashboardState, setDashboardState] = useState({
    status: 'ready',
    user: null,
    mentor: null,
    assignedProjects: [],
    recentActivity: [],
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const result = await getMentorDashboardData(userProfile?.id ?? null);
      setDashboardState(result);
    } catch (err) {
      setFetchError(
        err.message || 'Unable to load mentor dashboard data from Supabase.'
      );
    } finally {
      setLoading(false);
    }
  }, [userProfile?.id]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const assignedProjects = dashboardState.assignedProjects;
  const recentActivity = dashboardState.recentActivity;
  const currentMentor = dashboardState.mentor;
  const currentUser = dashboardState.user || userProfile;

  const totalProjects = assignedProjects.length;
  const activeProjects = assignedProjects.filter((p) => p.status === 'Active').length;
  const completedProjects = assignedProjects.filter(
    (p) => p.status === 'Completed'
  ).length;
  const pendingFeedbackCount = feedbackItems.filter(
    (item) => item.status === 'Pending'
  ).length;

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSelectNav = (id) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
    setLoggedOut(false);
    setNotice('');
  };

  const handleLogout = () => {
    setMobileMenuOpen(false);
    setLoggedOut(true);
    setNotice('');
  };

  const handleFeedbackSubmit = (event, itemId) => {
    event.preventDefault();
    const comment = (draftComments[itemId] || '').trim();
    if (!comment) {
      setNotice('Please enter feedback notes before submitting.');
      return;
    }

    setFeedbackItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, status: 'Reviewed', comment } : item
      )
    );
    setDraftComments((prev) => ({ ...prev, [itemId]: '' }));
    setNotice('Feedback saved for the student team.');
  };

  const filteredProjects =
    projectFilter === 'All'
      ? assignedProjects
      : assignedProjects.filter((project) => project.status === projectFilter);

  const summaryStats = [
    {
      label: 'Total Assigned Projects',
      value: totalProjects,
      helper:
        totalProjects === 1
          ? '1 student project assigned'
          : `Across ${totalProjects} assigned projects`,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path
            d="M3 7C3 5.89543 3.89543 5 5 5H9L11 7H19C20.1046 7 21 7.89543 21 9V18C21 19.1046 20.1046 20 19 20H5C3.89543 20 3 19.1046 3 18V7Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      label: 'Active Projects',
      value: activeProjects,
      helper: 'Currently in active sprint cycle',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path
            d="M13 2L3 14H12L11 22L21 10H12L13 2Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      label: 'Completed Projects',
      value: completedProjects,
      helper: 'Successfully showcased & archived',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
          <path
            d="M8.5 12.5L11 15L15.5 9.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      label: 'Pending Feedback',
      value: pendingFeedbackCount,
      helper: 'Milestones awaiting mentor review',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path
            d="M21 15C21 16.1046 20.1046 17 19 17H7L3 21V5C3 3.89543 3.89543 3 5 3H19C20.1046 3 21 3.89543 21 5V15Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
  ];

  return (
    <div className="mentor-dash-layout">
      {mobileMenuOpen && (
        <div
          className="mentor-dash-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        id="mentor-sidebar"
        className={`mentor-dash-sidebar${
          mobileMenuOpen ? ' mentor-dash-sidebar--open' : ''
        }`}
        aria-label="Mentor Dashboard Sidebar"
      >
        <div className="mentor-dash-sidebar-top">
          <div className="mentor-dash-brand">
            <div>
              <span className="mentor-dash-brand-role">Mentor Menu</span>
            </div>
          </div>

          <button
            type="button"
            className="mentor-dash-close-btn"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
          >
            ✕
          </button>
        </div>

        <nav className="mentor-dash-nav">
          {SIDEBAR_ITEMS.map((item) => {
            const isActive = !loggedOut && activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`mentor-dash-nav-item${
                  isActive ? ' mentor-dash-nav-item--active' : ''
                }`}
                onClick={() => handleSelectNav(item.id)}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="mentor-dash-nav-icon" aria-hidden="true">
                  <NavIcon id={item.id} />
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mentor-dash-sidebar-footer">
          <button
            type="button"
            className="mentor-dash-nav-item mentor-dash-nav-item--logout"
            onClick={handleLogout}
          >
            <span className="mentor-dash-nav-icon" aria-hidden="true">
              <NavIcon id="logout" />
            </span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="mentor-dash-shell">
        <header className="mentor-dash-mobile-bar">
          <button
            type="button"
            className="mentor-dash-menu-btn"
            onClick={() => setMobileMenuOpen(true)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mentor-sidebar"
            aria-label="Open navigation menu"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 6H20M4 12H20M4 18H20"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </button>
          <span className="mentor-dash-mobile-title">Idea Lab Hub • Mentor</span>
        </header>

        <main className="mentor-dash-main">
          {loggedOut ? (
            <section className="mentor-dash-panel mentor-dash-logout-card">
              <span className="mentor-dash-eyebrow">
                <span className="mentor-dash-eyebrow-dot" aria-hidden="true" />
                Session Preview
              </span>
              <h1>You have logged out of the Mentor Dashboard</h1>
              <p>
                This is a frontend-only preview with sample data. Return to your
                dashboard anytime to continue reviewing assigned student teams.
              </p>
              <button
                type="button"
                className="mentor-dash-primary-btn"
                onClick={() => handleSelectNav('dashboard')}
              >
                Return to Dashboard
              </button>
            </section>
          ) : (
            <>
              <header className="mentor-dash-header">
                <div>
                  <span className="mentor-dash-eyebrow">
                    <span className="mentor-dash-eyebrow-dot" aria-hidden="true" />
                    {currentMentor
                      ? `${currentMentor.designation || 'Mentor'}${
                          currentMentor.organization
                            ? ` • ${currentMentor.organization}`
                            : ''
                        }`
                      : 'Mentor Workspace • Idea Lab Hub'}
                  </span>
                  <h1 className="mentor-dash-welcome">
                    {currentUser?.name
                      ? `Welcome, ${currentUser.name}!`
                      : 'Welcome, Mentor!'}
                  </h1>
                  <p className="mentor-dash-subtitle">
                    {currentMentor?.field
                      ? `Domain: ${currentMentor.field}${
                          currentMentor.department
                            ? ` • ${currentMentor.department}`
                            : ''
                        }`
                      : 'Guide student innovation teams, monitor milestone progress, and share timely feedback.'}
                  </p>
                </div>

                <div className="mentor-dash-header-actions">
                  <button
                    type="button"
                    className="mentor-dash-secondary-btn"
                    onClick={() => handleSelectNav('contact-teams')}
                  >
                    Contact Teams
                  </button>
                  <button
                    type="button"
                    className="mentor-dash-primary-btn"
                    onClick={() => handleSelectNav('feedback')}
                  >
                    Review Feedback ({pendingFeedbackCount})
                  </button>
                </div>
              </header>

              {notice && (
                <div className="mentor-dash-notice" role="status" aria-live="polite">
                  <span>{notice}</span>
                  <button
                    type="button"
                    className="mentor-dash-notice-close"
                    onClick={() => setNotice('')}
                    aria-label="Dismiss message"
                  >
                    ✕
                  </button>
                </div>
              )}

              {fetchError && (
                <div className="mentor-dash-error" role="alert">
                  <div>
                    <strong>Unable to load dashboard data</strong>
                    <p>{fetchError}</p>
                  </div>
                  <button
                    type="button"
                    className="mentor-dash-secondary-btn"
                    onClick={loadDashboard}
                  >
                    Retry
                  </button>
                </div>
              )}

              {!loading &&
                !fetchError &&
                dashboardState.status === 'unauthenticated' && (
                  <div className="mentor-dash-notice" role="status">
                    <span>
                      No active mentor login session found. Please sign in with a
                      mentor account to view your assigned projects.
                    </span>
                  </div>
                )}

              {!loading &&
                !fetchError &&
                dashboardState.status === 'not_mentor' && (
                  <div className="mentor-dash-notice" role="status">
                    <span>
                      The signed-in account does not have the mentor role. Switch to a
                      mentor account to view mentor assignments.
                    </span>
                  </div>
                )}

              {!loading &&
                !fetchError &&
                dashboardState.status === 'profile_incomplete' && (
                  <div className="mentor-dash-notice" role="status">
                    <span>
                      Your mentor profile is not completed yet. Submit the Mentor
                      Registration form so admins can assign student teams to you.
                    </span>
                  </div>
                )}

              {loading ? (
                <section
                  className="mentor-dash-panel mentor-dash-loading"
                  role="status"
                  aria-live="polite"
                >
                  <span className="mentor-dash-spinner" aria-hidden="true" />
                  <p>Loading your Mentor Dashboard from Supabase...</p>
                </section>
              ) : (
                <>
              <section
                className="mentor-dash-stats-grid"
                aria-label="Mentor summary statistics"
              >
                {summaryStats.map((stat) => (
                  <SummaryCard
                    key={stat.label}
                    label={stat.label}
                    value={stat.value}
                    helper={stat.helper}
                    icon={stat.icon}
                  />
                ))}
              </section>

              {(activeNav === 'dashboard' || activeNav === 'assigned-projects') && (
                <div
                  className={
                    activeNav === 'dashboard'
                      ? 'mentor-dash-content-grid'
                      : 'mentor-dash-single-col'
                  }
                >
                  <section
                    className="mentor-dash-panel"
                    aria-labelledby="assigned-projects-heading"
                  >
                    <div className="mentor-dash-panel-header">
                      <div>
                        <h2
                          id="assigned-projects-heading"
                          className="mentor-dash-panel-title"
                        >
                          My Assigned Projects
                        </h2>
                        <p className="mentor-dash-panel-subtitle">
                          Student innovation teams currently mentored under your profile.
                        </p>
                      </div>

                      <div
                        className="mentor-dash-filter-group"
                        role="group"
                        aria-label="Filter projects by status"
                      >
                        {['All', 'Active', 'Completed'].map((filter) => (
                          <button
                            key={filter}
                            type="button"
                            className={`mentor-dash-filter-pill${
                              projectFilter === filter
                                ? ' mentor-dash-filter-pill--active'
                                : ''
                            }`}
                            onClick={() => setProjectFilter(filter)}
                          >
                            {filter}
                          </button>
                        ))}
                      </div>
                    </div>

                    {filteredProjects.length === 0 ? (
                      <div className="mentor-dash-empty">
                        <p>
                          {assignedProjects.length === 0
                            ? 'No projects are assigned to your mentor profile yet.'
                            : `No ${projectFilter.toLowerCase()} projects found.`}
                        </p>
                      </div>
                    ) : (
                      <div className="mentor-dash-projects-grid">
                        {filteredProjects.map((project) => (
                          <ProjectCard
                            key={project.id}
                            project={project}
                            onOpenProgress={() => handleSelectNav('team-progress')}
                            onOpenFeedback={() => handleSelectNav('feedback')}
                          />
                        ))}
                      </div>
                    )}
                  </section>

                  {activeNav === 'dashboard' && (
                    <section
                      className="mentor-dash-panel"
                      aria-labelledby="recent-activity-heading"
                    >
                      <div className="mentor-dash-panel-header">
                        <div>
                          <h2
                            id="recent-activity-heading"
                            className="mentor-dash-panel-title"
                          >
                            Recent Activity
                          </h2>
                          <p className="mentor-dash-panel-subtitle">
                            Latest updates from your mentored teams.
                          </p>
                        </div>
                      </div>

                      {recentActivity.length === 0 ? (
                        <div className="mentor-dash-empty">
                          <p>No recent activity recorded for your assignments yet.</p>
                        </div>
                      ) : (
                        <ul className="mentor-dash-activity-list">
                          {recentActivity.map((activity) => (
                            <li key={activity.id} className="mentor-dash-activity-item">
                              <span
                                className="mentor-dash-activity-dot"
                                aria-hidden="true"
                              />
                              <div>
                                <p className="mentor-dash-activity-title">
                                  {activity.title}
                                </p>
                                <p className="mentor-dash-activity-meta">
                                  {activity.meta}
                                </p>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  )}
                </div>
              )}

              {activeNav === 'team-progress' && (
                <section
                  className="mentor-dash-panel"
                  aria-labelledby="team-progress-heading"
                >
                  <div className="mentor-dash-panel-header">
                    <div>
                      <h2
                        id="team-progress-heading"
                        className="mentor-dash-panel-title"
                      >
                        Team Progress
                      </h2>
                      <p className="mentor-dash-panel-subtitle">
                        Current milestone completion and upcoming deliverable dates.
                      </p>
                    </div>
                  </div>

                  <div className="mentor-dash-progress-list">
                    {assignedProjects.length === 0 ? (
                      <div className="mentor-dash-empty">
                        <p>No assigned projects to track progress for yet.</p>
                      </div>
                    ) : (
                      assignedProjects.map((project) => (
                        <div key={project.id} className="mentor-dash-progress-row">
                          <div className="mentor-dash-progress-row-info">
                            <h3>{project.title}</h3>
                            <p>
                              <strong>{project.teamName}</strong> • {project.domain} •{' '}
                              {project.nextMilestone} ({project.dueDate})
                            </p>
                          </div>
                          <div className="mentor-dash-progress-row-bar">
                            <div className="mentor-dash-progress-meta">
                              <span>{project.status}</span>
                              <span>{project.progress}%</span>
                            </div>
                            <div className="mentor-dash-progress-track">
                              <div
                                className="mentor-dash-progress-fill"
                                style={{ width: `${project.progress}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              )}

              {activeNav === 'feedback' && (
                <section
                  className="mentor-dash-panel"
                  aria-labelledby="mentor-feedback-heading"
                >
                  <div className="mentor-dash-panel-header">
                    <div>
                      <h2
                        id="mentor-feedback-heading"
                        className="mentor-dash-panel-title"
                      >
                        Feedback
                      </h2>
                      <p className="mentor-dash-panel-subtitle">
                        Review pending team submissions and record mentor remarks.
                      </p>
                    </div>
                  </div>

                  <div className="mentor-dash-feedback-list">
                    {feedbackItems.map((item) => (
                      <article key={item.id} className="mentor-dash-feedback-card">
                        <div className="mentor-dash-project-header">
                          <span className="mentor-dash-domain-tag">
                            {item.teamName}
                          </span>
                          <span
                            className={`mentor-dash-status-badge ${
                              item.status === 'Reviewed'
                                ? 'mentor-dash-status-badge--completed'
                                : 'mentor-dash-status-badge--active'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                        <h3 className="mentor-dash-project-title">
                          {item.projectTitle}
                        </h3>
                        <p className="mentor-dash-project-team">
                          Milestone: <strong>{item.milestone}</strong> •{' '}
                          {item.submittedAt}
                        </p>

                        {item.status === 'Reviewed' ? (
                          <p className="mentor-dash-feedback-saved">
                            <strong>Mentor Note:</strong> {item.comment}
                          </p>
                        ) : (
                          <form
                            className="mentor-dash-feedback-form"
                            onSubmit={(event) => handleFeedbackSubmit(event, item.id)}
                          >
                            <input
                              type="text"
                              className="mentor-dash-input"
                              placeholder="Write constructive mentor feedback..."
                              value={draftComments[item.id] || ''}
                              onChange={(event) =>
                                setDraftComments((prev) => ({
                                  ...prev,
                                  [item.id]: event.target.value,
                                }))
                              }
                              aria-label={`Feedback for ${item.projectTitle}`}
                            />
                            <button type="submit" className="mentor-dash-primary-btn">
                              Submit Feedback
                            </button>
                          </form>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {activeNav === 'contact-teams' && (
                <section
                  className="mentor-dash-panel"
                  aria-labelledby="contact-teams-heading"
                >
                  <div className="mentor-dash-panel-header">
                    <div>
                      <h2
                        id="contact-teams-heading"
                        className="mentor-dash-panel-title"
                      >
                        Contact Teams
                      </h2>
                      <p className="mentor-dash-panel-subtitle">
                        Reach out to student team leads for check-ins and reviews.
                      </p>
                    </div>
                  </div>

                  {assignedProjects.length === 0 ? (
                    <div className="mentor-dash-empty">
                      <p>No assigned teams available to contact yet.</p>
                    </div>
                  ) : (
                    <div className="mentor-dash-projects-grid">
                      {assignedProjects.map((project) => (
                        <article key={project.id} className="mentor-dash-project-card">
                          <div className="mentor-dash-project-header">
                            <span className="mentor-dash-domain-tag">
                              {project.teamName}
                            </span>
                            <span className="mentor-dash-status-badge mentor-dash-status-badge--active">
                              Lead: {project.lead}
                            </span>
                          </div>
                          <h3 className="mentor-dash-project-title">{project.title}</h3>
                          <p className="mentor-dash-project-team">
                            Email:{' '}
                            {project.contactEmail ? (
                              <a
                                href={`mailto:${project.contactEmail}`}
                                className="mentor-dash-inline-link"
                              >
                                {project.contactEmail}
                              </a>
                            ) : (
                              <span>Not available</span>
                            )}
                          </p>
                          <div className="mentor-dash-project-actions">
                            <button
                              type="button"
                              className="mentor-dash-primary-btn"
                              onClick={() =>
                                setNotice(
                                  `Check-in invite prepared for ${project.teamName} (${project.lead}).`
                                )
                              }
                            >
                              Schedule Check-In
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              )}
                </>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default MentorDashboard;
