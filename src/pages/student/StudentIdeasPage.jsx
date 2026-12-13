import { useEffect, useState } from 'react';
import GlobalLoader from '../../components/GlobalLoader';
import { fetchStudentIdeas } from '../../services/studentIdeasService';
import IdeaDetailWorkspace from './IdeaDetailWorkspace';
import IdeaSubmissionWizard from './IdeaSubmissionWizard';
import '../../styles/pages/StudentIdeas.css';

function StudentIdeasPage({ userProfile, studentProfile, onCompleteProfile }) {
  const [view, setView] = useState('list'); // 'list' | 'create' | 'detail'
  const [ideas, setIdeas] = useState([]);
  const [selectedIdea, setSelectedIdea] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      if (!studentProfile?.id) {
        setIdeas([]);
        return;
      }

      setLoading(true);
      setError('');
      try {
        const list = await fetchStudentIdeas(studentProfile.id);
        if (active) setIdeas(list);
      } catch (err) {
        if (active) setError(err.message || 'Could not load your ideas.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [studentProfile?.id]);

  const handleIdeaSubmitted = async () => {
    if (studentProfile?.id) {
      const updated = await fetchStudentIdeas(studentProfile.id, true);
      setIdeas(updated);
    }
    setView('list');
    window.scrollTo(0, 0);
  };

  if (view === 'create') {
    return (
      <main className="sideas-page">
        <IdeaSubmissionWizard
          userProfile={userProfile}
          studentProfile={studentProfile}
          onCancel={() => setView('list')}
          onSubmitted={handleIdeaSubmitted}
        />
      </main>
    );
  }

  if (view === 'detail' && selectedIdea) {
    return (
      <main className="sideas-page">
        <IdeaDetailWorkspace
          idea={selectedIdea}
          onBack={() => {
            setSelectedIdea(null);
            setView('list');
          }}
        />
      </main>
    );
  }

  return (
    <main className="sideas-page">
      <section className="sideas-header-banner">
        <div>
          <span className="sideas-eyebrow">Student Workspace</span>
          <h1>My Ideas</h1>
          <p>
            View every idea you submitted as a team lead or member, or pitch a
            new innovation.
          </p>
        </div>

        <button
          type="button"
          className="sideas-primary-btn"
          onClick={() => setView('create')}
          disabled={!studentProfile?.id}
          title={
            studentProfile?.id
              ? 'Submit a new idea'
              : 'Complete your student profile first'
          }
        >
          + Submit a New Idea
        </button>
      </section>

      {error && (
        <div className="sideas-alert" role="alert" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {!studentProfile?.id ? (
        <section className="sideas-empty-card">
          <h2>Complete Your Student Profile First</h2>
          <p>
            You need a student profile (USN &amp; academic details) before
            creating a team and submitting ideas.
          </p>
          {onCompleteProfile && (
            <button
              type="button"
              className="sideas-primary-btn"
              onClick={onCompleteProfile}
            >
              Complete Profile →
            </button>
          )}
        </section>
      ) : loading ? (
        <GlobalLoader message="Loading your ideas" fullScreen={false} />
      ) : ideas.length === 0 ? (
        <section className="sideas-empty-card">
          <h2>No Ideas Submitted Yet</h2>
          <p>
            Start by forming a team (even for solo projects) and pitching your
            first problem statement.
          </p>
          <button
            type="button"
            className="sideas-primary-btn"
            onClick={() => setView('create')}
          >
            + Submit Your First Idea
          </button>
        </section>
      ) : (
        <section className="sideas-grid">
          {ideas.map((idea) => {
            const status = (idea.status || 'PENDING').toUpperCase();
            const teamName = idea.teams?.team_name || 'Team';
            const memberCount = idea.teams?.team_members?.length || 1;

            return (
              <article key={idea.id} className="sideas-card">
                <div className="sideas-card-top">
                  <span className="sideas-team-pill">{teamName}</span>
                  <span
                    className={`sideas-status-pill sideas-status-pill--${status.toLowerCase()}`}
                  >
                    {status}
                  </span>
                </div>

                <h3>{idea.title}</h3>
                <p className="sideas-card-problem">
                  {idea.problem || idea.description}
                </p>

                <div className="sideas-card-footer">
                  <span>
                    {memberCount} {memberCount === 1 ? 'Member' : 'Members'}
                  </span>
                  <button
                    type="button"
                    className="sideas-open-btn"
                    onClick={() => {
                      setSelectedIdea(idea);
                      setView('detail');
                      window.scrollTo(0, 0);
                    }}
                  >
                    Open Phases →
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}

export default StudentIdeasPage;
