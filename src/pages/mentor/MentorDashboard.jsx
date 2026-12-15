import { useCallback, useEffect, useMemo, useState } from 'react';
import CustomSelect from '../../components/CustomSelect';
import GlobalLoader from '../../components/GlobalLoader';
import {
  fetchAssignedIdeasForMentor,
  getCachedAssignedIdeasForMentor,
} from '../../services/mentorService';
import { supabase } from '../../services/supabaseClient';
import MentorIdeaDetail from './MentorIdeaDetail';
import '../../styles/pages/StudentIdeas.css';

function MentorDashboard({ userProfile, mentorProfile, onCompleteProfile }) {
  const [ideas, setIdeas] = useState(
    () => getCachedAssignedIdeasForMentor(mentorProfile?.id) || []
  );
  const [selectedIdea, setSelectedIdea] = useState(null);
  const [loading, setLoading] = useState(
    () =>
      Boolean(mentorProfile?.id) &&
      !getCachedAssignedIdeasForMentor(mentorProfile?.id)
  );
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState('All');

  const syncAssigned = useCallback(
    async ({ showLoader = false } = {}) => {
      if (!mentorProfile?.id) {
        setIdeas([]);
        setLoading(false);
        return;
      }
      if (showLoader) setLoading(true);
      setError('');
      try {
        const list = await fetchAssignedIdeasForMentor(mentorProfile.id);
        setIdeas(list);
        setSelectedIdea((prev) =>
          prev ? list.find((item) => item.id === prev.id) || null : null
        );
      } catch (err) {
        setError(err.message || 'Could not load your assigned ideas.');
      } finally {
        if (showLoader) setLoading(false);
      }
    },
    [mentorProfile?.id]
  );

  useEffect(() => {
    const cached = getCachedAssignedIdeasForMentor(mentorProfile?.id);
    if (cached) setIdeas(cached);
    syncAssigned({ showLoader: !cached });
  }, [mentorProfile?.id, syncAssigned]);

  useEffect(() => {
    if (!mentorProfile?.id) return undefined;

    const onFocus = () => syncAssigned({ showLoader: false });
    window.addEventListener('focus', onFocus);

    const channel = supabase
      .channel(`mentor-assigned-rt-${mentorProfile.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'mentor_assignments' },
        () => syncAssigned({ showLoader: false })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ideas' },
        () => syncAssigned({ showLoader: false })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'idea_attachments' },
        () => syncAssigned({ showLoader: false })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'team_members' },
        () => syncAssigned({ showLoader: false })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'investor_interests' },
        () => syncAssigned({ showLoader: false })
      )
      .subscribe();

    return () => {
      window.removeEventListener('focus', onFocus);
      supabase.removeChannel(channel);
    };
  }, [mentorProfile?.id, syncAssigned]);

  const domains = useMemo(() => {
    const set = new Set(ideas.map((i) => i.domain).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [ideas]);

  const stats = useMemo(() => {
    const total = ideas.length;
    const published = ideas.filter((i) => i.is_published).length;
    const withInvestors = ideas.filter(
      (i) => (i.investor_interests || []).length > 0
    ).length;
    return { total, published, withInvestors };
  }, [ideas]);

  const filteredIdeas = useMemo(() => {
    return ideas.filter((idea) => {
      if (domainFilter !== 'All' && idea.domain !== domainFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = [
          idea.title,
          idea.problem,
          idea.domain,
          idea.teams?.team_name,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [ideas, domainFilter, searchQuery]);

  if (selectedIdea) {
    return (
      <main className="sideas-page">
        <MentorIdeaDetail
          idea={selectedIdea}
          userProfile={userProfile}
          mentorId={mentorProfile?.id}
          onUpdated={() => syncAssigned({ showLoader: false })}
          onDeleted={async () => {
            setSelectedIdea(null);
            await syncAssigned({ showLoader: false });
            window.scrollTo(0, 0);
          }}
          onBack={() => {
            setSelectedIdea(null);
            window.scrollTo(0, 0);
          }}
        />
      </main>
    );
  }

  return (
    <main className="sideas-page">
      <section className="sideas-header-banner">
        <div>
          <span className="sideas-eyebrow">Mentor Workspace</span>
          <h1>Assigned Student Ideas</h1>
          <p>
            View student innovation teams assigned to you by reviewers, inspect
            pitch decks, guide teams, and track investor interest.
          </p>
        </div>

        {!mentorProfile?.id && onCompleteProfile && (
          <button
            type="button"
            className="sideas-primary-btn"
            onClick={onCompleteProfile}
          >
            Complete Mentor Profile →
          </button>
        )}
      </section>

      {!mentorProfile?.id ? (
        <section className="sideas-empty-card">
          <h2>Complete Your Mentor Profile First</h2>
          <p>
            Finish setting up your mentor profile so reviewers can assign
            student teams to you.
          </p>
          {onCompleteProfile && (
            <button
              type="button"
              className="sideas-primary-btn"
              onClick={onCompleteProfile}
            >
              Complete Mentor Profile →
            </button>
          )}
        </section>
      ) : (
        <>
          <div
            className="sideas-hero-meta-grid"
            style={{ marginTop: 0, marginBottom: '1.5rem' }}
          >
            <div className="sideas-meta-item">
              <span className="sideas-meta-label">Assigned Ideas</span>
              <strong className="sideas-meta-value">{stats.total}</strong>
            </div>
            <div className="sideas-meta-item">
              <span className="sideas-meta-label">Published to Showcase</span>
              <strong className="sideas-meta-value">{stats.published}</strong>
            </div>
            <div className="sideas-meta-item">
              <span className="sideas-meta-label">With Investor Interest</span>
              <strong className="sideas-meta-value">
                {stats.withInvestors}
              </strong>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.65rem',
              flexWrap: 'wrap',
              alignItems: 'center',
              marginBottom: '1.35rem',
            }}
          >
            <input
              type="search"
              placeholder="Search assigned ideas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                padding: '0.6rem 0.9rem',
                borderRadius: 'var(--radius-md)',
                border: '1.5px solid var(--color-border)',
                fontFamily: 'inherit',
                fontSize: '0.88rem',
                minWidth: '220px',
              }}
            />
            <div style={{ minWidth: '170px' }}>
              <CustomSelect
                value={domainFilter}
                onChange={(val) => setDomainFilter(val)}
                options={domains.map((d) => ({ value: d, label: d }))}
              />
            </div>
          </div>

          {error && (
            <div className="sideas-alert sideas-alert--error">{error}</div>
          )}

          {loading ? (
            <GlobalLoader message="Loading assigned ideas" fullScreen={false} />
          ) : filteredIdeas.length === 0 ? (
            <section className="sideas-empty-card">
              <h2>No Ideas Assigned Yet</h2>
              <p>
                {ideas.length === 0
                  ? 'Once a reviewer assigns a selected student idea to you, it will appear here automatically.'
                  : 'No assigned ideas match your current search or domain filter.'}
              </p>
            </section>
          ) : (
            <section className="sideas-grid">
              {filteredIdeas.map((idea) => {
                const teamName = idea.teams?.team_name || 'Team';
                const memberCount = idea.teams?.team_members?.length || 1;
                const interestCount = (idea.investor_interests || []).length;

                return (
                  <article key={idea.id} className="sideas-card">
                    <div className="sideas-card-top">
                      <span className="sideas-team-pill">{teamName}</span>
                      <span className="sideas-status-pill sideas-status-pill--selected">
                        {idea.is_published ? 'PUBLISHED' : 'ASSIGNED'}
                      </span>
                    </div>

                    <h3>{idea.title}</h3>
                    <p className="sideas-card-problem">
                      {idea.problem || idea.description}
                    </p>

                    <div className="sideas-card-footer">
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.15rem',
                        }}
                      >
                        <span>
                          {memberCount}{' '}
                          {memberCount === 1 ? 'Member' : 'Members'}
                        </span>
                        <span>
                          {interestCount > 0
                            ? `${interestCount} Investor ${interestCount === 1 ? 'Interest' : 'Interests'
                            }`
                            : idea.domain || 'Mentorship Active'}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="sideas-open-btn"
                        onClick={() => {
                          setSelectedIdea(idea);
                          window.scrollTo(0, 0);
                        }}
                      >
                        Open Project →
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </>
      )}
    </main>
  );
}

export default MentorDashboard;
