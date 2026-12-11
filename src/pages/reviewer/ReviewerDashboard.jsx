import { useState } from 'react';
import '../../styles/pages/RoleWorkspace.css';

const REVIEW_QUEUE = [
  {
    id: 1,
    title: 'AI Lab Safety Assistant',
    domain: 'AI & Automation',
    description: 'Computer vision alert system for hardware lab safety compliance.',
    status: 'PENDING',
  },
  {
    id: 2,
    title: 'Smart Campus Energy Grid',
    domain: 'CleanTech & IoT',
    description: 'Automated classroom energy monitoring with occupancy sensors.',
    status: 'SELECTED',
  },
];

function ReviewerDashboard() {
  const [items, setItems] = useState(REVIEW_QUEUE);

  const updateDecision = (id, status) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    );
  };

  return (
    <main className="workspace-page">
      <section className="workspace-banner">
        <div>
          <span className="workspace-eyebrow">Reviewing Team Portal</span>
          <h1>Idea Evaluation Queue</h1>
          <p>
            Evaluate submitted student ideas, mark them Selected or Rejected,
            and publish approved ideas for discovery.
          </p>
        </div>
      </section>

      <section className="workspace-grid">
        {items.map((idea) => (
          <article key={idea.id} className="workspace-card">
            <div className="workspace-card-top">
              <span className="workspace-domain-tag">{idea.domain}</span>
              <span
                className={`workspace-status-pill workspace-status-pill--${idea.status.toLowerCase()}`}
              >
                {idea.status}
              </span>
            </div>
            <h3>{idea.title}</h3>
            <p>{idea.description}</p>
            <div className="workspace-card-footer">
              <div className="workspace-actions-row">
                <button
                  type="button"
                  className="workspace-primary-btn"
                  onClick={() => updateDecision(idea.id, 'SELECTED')}
                >
                  Select
                </button>
                <button
                  type="button"
                  className="workspace-outline-btn"
                  onClick={() => updateDecision(idea.id, 'REJECTED')}
                >
                  Reject
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}

export default ReviewerDashboard;
