import { useCallback, useEffect, useState } from 'react';
import GlobalLoader from '../../components/GlobalLoader';
import {
  fetchStudentIdeas,
  getCachedStudentIdeas,
} from '../../services/studentIdeasService';
import { supabase } from '../../services/supabaseClient';
import IdeaDetailWorkspace from './IdeaDetailWorkspace';
import '../../styles/pages/StudentIdeas.css';

function StudentIdeasPage({ userProfile, studentProfile, onCompleteProfile }) {
  const [view, setView] = useState('list'); // 'list' | 'detail'
  const [ideas, setIdeas] = useState(
    () => getCachedStudentIdeas(studentProfile?.id) || []
  );
  const [selectedIdea, setSelectedIdea] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const syncIdeas = useCallback(
    async ({ showLoader = false } = {}) => {
      if (!studentProfile?.id) {
        setIdeas([]);
        return [];
      }

      if (showLoader) setLoading(true);
      setError('');
      try {
        const list = await fetchStudentIdeas(studentProfile.id);
        setIdeas(list);
        setSelectedIdea((prev) =>
          prev ? list.find((item) => item.id === prev.id) || prev : null
        );
        return list;
      } catch (err) {
        setError(err.message || 'Could not load your ideas.');
        return [];
      } finally {
        if (showLoader) setLoading(false);
      }
    },
    [studentProfile?.id]
  );

  useEffect(() => {
    const cached = getCachedStudentIdeas(studentProfile?.id);
    if (cached) {
      setIdeas(cached);
    }
    syncIdeas({ showLoader: !cached });
  }, [studentProfile?.id, syncIdeas]);

  // Real-time updates when teammates accept/reject invites or ideas/reviews change
  useEffect(() => {
    if (!studentProfile?.id) return undefined;

    const onFocus = () => {
      syncIdeas({ showLoader: false });
    };
    window.addEventListener('focus', onFocus);

    const channel = supabase
      .channel(`student-ideas-rt-${studentProfile.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'join_requests' },
        () => syncIdeas({ showLoader: false })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'team_members' },
        () => syncIdeas({ showLoader: false })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ideas' },
        () => syncIdeas({ showLoader: false })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'idea_attachments' },
        () => syncIdeas({ showLoader: false })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'idea_reviews' },
        () => syncIdeas({ showLoader: false })
      )
      .subscribe();

    return () => {
      window.removeEventListener('focus', onFocus);
      supabase.removeChannel(channel);
    };
  }, [studentProfile?.id, syncIdeas]);

  const handleIdeaCreated = async (createdIdeaId) => {
    const list = await syncIdeas({ showLoader: false });
    if (createdIdeaId) {
      const found = list.find((item) => item.id === createdIdeaId);
      if (found) setSelectedIdea(found);
    }
  };

  const handleIdeaUpdated = async () => {
    await syncIdeas({ showLoader: false });
  };

  if (view === 'detail') {
    return (
      <main className="sideas-page">
        <IdeaDetailWorkspace
          idea={selectedIdea}
          userProfile={userProfile}
          studentProfile={studentProfile}
          onIdeaCreated={handleIdeaCreated}
          onIdeaUpdated={handleIdeaUpdated}
          onIdeaDeleted={async () => {
            setSelectedIdea(null);
            setView('list');
            await syncIdeas({ showLoader: false });
            window.scrollTo(0, 0);
          }}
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
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '1.25rem',
        }}
      >
        <p
          style={{
            margin: 0,
            fontSize: '1.05rem',
            fontWeight: 600,
            color: 'var(--color-text-muted)',
          }}
        >
          View your ideas here
        </p>
        <button
          type="button"
          className="sideas-primary-btn"
          onClick={() => {
            setSelectedIdea(null);
            setView('detail');
            window.scrollTo(0, 0);
          }}
          disabled={!studentProfile?.id}
          title={
            studentProfile?.id
              ? 'Submit a new idea'
              : 'Complete your student profile first'
          }
        >
          + Submit a New Idea
        </button>
      </div>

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
            onClick={() => {
            setSelectedIdea(null);
            setView('detail');
            window.scrollTo(0, 0);
          }}
          >
            + Submit Your First Idea
          </button>
        </section>
      ) : (
        <section className="sideas-grid">
          {ideas.map((idea) => {
            const isSubmitted = Boolean(idea.is_submitted);
            const isReviewed = Boolean(idea.is_reviewed);
            const status = (
              idea.status || (isSubmitted ? 'PENDING' : 'DRAFT')
            ).toUpperCase();
            const pillClass = isReviewed
              ? 'sideas-status-pill--selected'
              : !isSubmitted
                ? 'sideas-status-pill--draft'
                : `sideas-status-pill--${status.toLowerCase()}`;
            const pillLabel = isReviewed
              ? `REVIEWED (${status})`
              : !isSubmitted
                ? 'DRAFT'
                : status;
            const teamName = idea.teams?.team_name || 'Team';
            const memberCount = idea.teams?.team_members?.length || 1;
            const isLead = idea.teams?.lead_id === studentProfile?.id;
            const pendingJoinCount = (idea.teams?.join_requests || []).filter(
              (r) => r.request_type === 'JOIN_REQUEST' && r.status === 'PENDING'
            ).length;

            return (
              <article key={idea.id} className="sideas-card">
                <div className="sideas-card-top">
                  <span className="sideas-team-pill">{teamName}</span>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    {pendingJoinCount > 0 && (
                      <span className="sideas-status-pill sideas-status-pill--pending">
                        {pendingJoinCount} Join {pendingJoinCount === 1 ? 'Request' : 'Requests'}
                      </span>
                    )}
                    <span className={`sideas-status-pill ${pillClass}`}>
                      {pillLabel}
                    </span>
                  </div>
                </div>

                <h3>{idea.title}</h3>
                <p className="sideas-card-problem">
                  {idea.problem ||
                    idea.description ||
                    'Draft in progress — open to view or continue editing.'}
                </p>

                <div
                  style={{
                    fontSize: '0.76rem',
                    color: 'var(--color-text-dim)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.15rem',
                  }}
                >
                  <span>
                    Created:{' '}
                    {new Date(idea.created_at).toLocaleString([], {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                  <span>
                    Last Edited:{' '}
                    {new Date(
                      idea.updated_at || idea.created_at
                    ).toLocaleString([], {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                </div>

                <div className="sideas-card-footer">
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.15rem',
                    }}
                  >
                    <span>
                      {memberCount} {memberCount === 1 ? 'Member' : 'Members'}
                    </span>
                    <span>
                      Role: {isLead ? 'Team Lead' : 'Member'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="sideas-open-btn"
                    onClick={() => {
                      setSelectedIdea(idea);
                      setView('detail');
                      window.scrollTo(0, 0);
                    }}
                  >
                    {!isSubmitted && isLead ? 'Continue Draft →' : 'Open Workspace →'}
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
