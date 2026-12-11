import { useState } from 'react';
import '../../styles/pages/RoleWorkspace.css';

const INVESTOR_IDEAS = [
  {
    id: 1,
    title: 'Smart Campus Energy Grid',
    domain: 'CleanTech & IoT',
    description: 'Scalable IoT sensor mesh reducing institutional power waste by 28%.',
    mentor: 'Dr. Anita Rao',
  },
  {
    id: 2,
    title: 'MediTrack Rural Triage',
    domain: 'HealthTech',
    description: 'Low-bandwidth triage platform for primary healthcare centers.',
    mentor: 'Prof. Vikram Kulkarni',
  },
];

function InvestorDashboard() {
  const [interestedIds, setInterestedIds] = useState([]);

  const toggleInterest = (id) => {
    setInterestedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <main className="workspace-page">
      <section className="workspace-banner">
        <div>
          <span className="workspace-eyebrow">Investor / Company Portal</span>
          <h1>Vetted Student Innovations</h1>
          <p>
            Explore reviewer-selected student projects, express interest, and
            connect with assigned mentors for funding or collaboration.
          </p>
        </div>
      </section>

      <section className="workspace-grid">
        {INVESTOR_IDEAS.map((idea) => {
          const expressed = interestedIds.includes(idea.id);
          return (
            <article key={idea.id} className="workspace-card">
              <div className="workspace-card-top">
                <span className="workspace-domain-tag">{idea.domain}</span>
                <span className="workspace-status-pill workspace-status-pill--selected">
                  Selected
                </span>
              </div>
              <h3>{idea.title}</h3>
              <p>{idea.description}</p>
              <div className="workspace-card-footer">
                <span>Mentor: {idea.mentor}</span>
                <button
                  type="button"
                  className={
                    expressed ? 'workspace-upvote-btn workspace-upvote-btn--active' : 'workspace-primary-btn'
                  }
                  onClick={() => toggleInterest(idea.id)}
                >
                  {expressed ? 'Interest Sent ✓' : 'Express Interest'}
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}

export default InvestorDashboard;
