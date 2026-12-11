import '../../styles/pages/RoleWorkspace.css';

function SettingsPage({ userProfile, roleLabel, onLogout }) {
  return (
    <main className="workspace-page">
      <section className="workspace-banner">
        <div>
          <span className="workspace-eyebrow">Account Settings</span>
          <h1>Account &amp; Session</h1>
          <p>
            Manage your Idea Lab Hub account details and session preferences.
          </p>
        </div>
      </section>

      <section className="workspace-grid">
        <article className="workspace-card">
          <div className="workspace-card-top">
            <span className="workspace-domain-tag">{roleLabel}</span>
            <span className="workspace-status-pill workspace-status-pill--selected">
              Active
            </span>
          </div>
          <h3>{userProfile.name}</h3>
          <p>
            <strong>Email:</strong> {userProfile.email}
            <br />
            <strong>Phone:</strong> {userProfile.phone || 'Not provided'}
            <br />
            <strong>Role:</strong> {roleLabel}
          </p>
          <div className="workspace-card-footer">
            <span>Signed in to Idea Lab Hub</span>
            <button
              type="button"
              className="app-logout-btn"
              onClick={onLogout}
            >
              Logout
            </button>
          </div>
        </article>
      </section>
    </main>
  );
}

export default SettingsPage;
