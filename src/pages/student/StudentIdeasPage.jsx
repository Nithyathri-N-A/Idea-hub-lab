import { useState } from 'react';
import '../../styles/pages/RoleWorkspace.css';

const INITIAL_IDEAS = [
  {
    id: 1,
    title: 'Smart Campus Energy Grid',
    domain: 'CleanTech & IoT',
    description: 'Automated classroom energy monitoring with occupancy sensors.',
    status: 'SELECTED',
  },
  {
    id: 2,
    title: 'AI Lab Safety Assistant',
    domain: 'AI & Automation',
    description: 'Computer vision alert system for hardware lab safety compliance.',
    status: 'PENDING',
  },
];

function StudentIdeasPage() {
  const [ideas] = useState(INITIAL_IDEAS);

  return (
    <main className="workspace-page">
      <section className="workspace-banner">
        <div>
          <span className="workspace-eyebrow">Student Workspace</span>
          <h1>My Submitted Ideas</h1>
          <p>
            Track review status (Pending, Selected, Rejected) and manage your
            idea submissions.
          </p>
        </div>
      </section>

      <section className="workspace-grid">
        {ideas.map((idea) => (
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
          </article>
        ))}
      </section>
    </main>
  );
}

export default StudentIdeasPage;
