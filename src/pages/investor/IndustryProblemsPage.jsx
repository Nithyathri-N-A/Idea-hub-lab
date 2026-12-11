import '../../styles/pages/RoleWorkspace.css';

function IndustryProblemsPage() {
  return (
    <main className="workspace-page">
      <section className="workspace-banner">
        <div>
          <span className="workspace-eyebrow">Industry Collaboration</span>
          <h1>Industry Problem Statements</h1>
          <p>
            Post real-world challenges from your organization so student teams
            can build targeted solutions.
          </p>
        </div>
      </section>

      <section className="workspace-grid">
        <article className="workspace-card">
          <div className="workspace-card-top">
            <span className="workspace-domain-tag">Supply Chain</span>
            <span className="workspace-status-pill workspace-status-pill--selected">
              Open
            </span>
          </div>
          <h3>Cold-Chain Spoilage Detection</h3>
          <p>
            Looking for low-cost sensor alerts for agricultural cold storage
            transit.
          </p>
        </article>
      </section>
    </main>
  );
}

export default IndustryProblemsPage;
