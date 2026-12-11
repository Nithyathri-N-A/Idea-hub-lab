import '../../styles/pages/RoleWorkspace.css';

function StudentTeamsPage() {
  return (
    <main className="workspace-page">
      <section className="workspace-banner">
        <div>
          <span className="workspace-eyebrow">Student Collaboration</span>
          <h1>Teams &amp; Join Requests</h1>
          <p>
            Manage your project team members, review incoming join requests, or
            request to join selected ideas.
          </p>
        </div>
      </section>

      <section className="workspace-grid">
        <article className="workspace-card">
          <div className="workspace-card-top">
            <span className="workspace-domain-tag">Active Team</span>
            <span className="workspace-status-pill workspace-status-pill--selected">
              Team Lead
            </span>
          </div>
          <h3>GreenPulse</h3>
          <p>Working on Smart Campus Energy Grid. 3 members active.</p>
        </article>
      </section>
    </main>
  );
}

export default StudentTeamsPage;
