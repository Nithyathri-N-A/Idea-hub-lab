import { useState } from 'react';
import '../../styles/pages/RoleWorkspace.css';

const SAMPLE_PUBLISHED_IDEAS = [
  {
    id: 1,
    title: 'Smart Campus Energy Grid',
    domain: 'CleanTech & IoT',
    description:
      'Automated classroom HVAC and lighting optimization using occupancy sensors and solar forecasting.',
    teamName: 'GreenPulse',
    upvotes: 24,
  },
  {
    id: 2,
    title: 'MediTrack Rural Triage',
    domain: 'HealthTech',
    description:
      'Offline-first mobile triage assistant connecting rural clinics with city specialists.',
    teamName: 'CareBridge',
    upvotes: 19,
  },
  {
    id: 3,
    title: 'SkillSync Peer Lab',
    domain: 'EdTech',
    description:
      'Matches engineering students across departments for interdisciplinary capstone projects.',
    teamName: 'CampusForge',
    upvotes: 15,
  },
];

const DOMAINS = ['All', 'CleanTech & IoT', 'HealthTech', 'EdTech'];

function DiscoverIdeasPage({ userRole, userName, onOpenDashboard }) {
  const [selectedDomain, setSelectedDomain] = useState('All');
  const [upvotedIds, setUpvotedIds] = useState([]);

  const toggleUpvote = (id) => {
    setUpvotedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredIdeas =
    selectedDomain === 'All'
      ? SAMPLE_PUBLISHED_IDEAS
      : SAMPLE_PUBLISHED_IDEAS.filter((idea) => idea.domain === selectedDomain);

  return (
    <main className="workspace-page">
      <section className="workspace-banner">
        <div>
          <span className="workspace-eyebrow">Community Idea Feed</span>
          <h1>Discover &amp; Upvote Innovations</h1>
          <p>
            Welcome{userName ? `, ${userName}` : ''}! Explore published student
            innovations across domains and upvote promising ideas.
          </p>
        </div>
        {onOpenDashboard && (
          <button
            type="button"
            className="workspace-primary-btn"
            onClick={onOpenDashboard}
          >
            Open {userRole === 'investor' ? 'Investor' : userRole === 'reviewer' ? 'Reviewer' : userRole === 'mentor' ? 'Mentor' : 'Student'} Workspace →
          </button>
        )}
      </section>

      <div className="workspace-filters" role="group" aria-label="Filter by domain">
        {DOMAINS.map((domain) => (
          <button
            key={domain}
            type="button"
            className={`workspace-filter-chip${
              selectedDomain === domain ? ' workspace-filter-chip--active' : ''
            }`}
            onClick={() => setSelectedDomain(domain)}
          >
            {domain}
          </button>
        ))}
      </div>

      <section className="workspace-grid">
        {filteredIdeas.map((idea) => {
          const isUpvoted = upvotedIds.includes(idea.id);
          const count = idea.upvotes + (isUpvoted ? 1 : 0);
          return (
            <article key={idea.id} className="workspace-card">
              <div className="workspace-card-top">
                <span className="workspace-domain-tag">{idea.domain}</span>
                <span className="workspace-status-pill workspace-status-pill--selected">
                  Published
                </span>
              </div>
              <h3>{idea.title}</h3>
              <p>{idea.description}</p>
              <div className="workspace-card-footer">
                <span>Team: {idea.teamName}</span>
                <button
                  type="button"
                  className={`workspace-upvote-btn${
                    isUpvoted ? ' workspace-upvote-btn--active' : ''
                  }`}
                  onClick={() => toggleUpvote(idea.id)}
                >
                  ▲ {count}
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}

export default DiscoverIdeasPage;
