import { useCallback, useEffect, useMemo, useState } from 'react';
import CustomSelect from '../../components/CustomSelect';
import GlobalLoader from '../../components/GlobalLoader';
import {
  ensureReviewerProfile,
  fetchSubmittedIdeasForReview,
  getCachedSubmittedIdeasForReview,
} from '../../services/reviewerService';
import { supabase } from '../../services/supabaseClient';
import ReviewerEvaluationWorkspace from './ReviewerEvaluationWorkspace';
import '../../styles/pages/RoleWorkspace.css';
import '../../styles/pages/StudentIdeas.css';

const FILTER_TABS = [
  { id: 'all', label: 'All Submitted' },
  { id: 'pending', label: 'Pending Review' },
  { id: 'reviewed', label: 'Reviewed' },
  { id: 'selected', label: 'Selected' },
  { id: 'rejected', label: 'Rejected' },
];

function ReviewerDashboard({ userProfile }) {
  const [ideas, setIdeas] = useState(
    () => getCachedSubmittedIdeasForReview() || []
  );
  const [selectedIdea, setSelectedIdea] = useState(null);
  const [loading, setLoading] = useState(
    () => !getCachedSubmittedIdeasForReview()
  );
  const [error, setError] = useState('');

  const [filterTab, setFilterTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState('All');

  const syncQueue = useCallback(async ({ showLoader = false } = {}) => {
    if (showLoader) setLoading(true);
    setError('');
    try {
      const list = await fetchSubmittedIdeasForReview();
      setIdeas(list);
      setSelectedIdea((prev) =>
        prev ? list.find((item) => item.id === prev.id) || null : null
      );
    } catch (err) {
      setError(err.message || 'Could not load submitted ideas.');
    } finally {
      if (showLoader) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (userProfile?.id) {
      ensureReviewerProfile(userProfile.id).catch(() => {});
    }
  }, [userProfile?.id]);

  useEffect(() => {
    const cached = getCachedSubmittedIdeasForReview();
    if (cached) setIdeas(cached);
    syncQueue({ showLoader: !cached });
  }, [syncQueue]);

  useEffect(() => {
    const onFocus = () => syncQueue({ showLoader: false });
    window.addEventListener('focus', onFocus);

    const channel = supabase
      .channel('reviewer-queue-rt')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ideas' },
        () => syncQueue({ showLoader: false })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'idea_reviews' },
        () => syncQueue({ showLoader: false })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'idea_attachments' },
        () => syncQueue({ showLoader: false })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'mentor_assignments' },
        () => syncQueue({ showLoader: false })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'team_members' },
        () => syncQueue({ showLoader: false })
      )
      .subscribe();

    return () => {
      window.removeEventListener('focus', onFocus);
      supabase.removeChannel(channel);
    };
  }, [syncQueue]);

  const domains = useMemo(() => {
    const set = new Set(ideas.map((i) => i.domain).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [ideas]);

  const stats = useMemo(() => {
    const total = ideas.length;
    const pending = ideas.filter((i) => !i.is_reviewed).length;
    const selected = ideas.filter(
      (i) => (i.status || '').toUpperCase() === 'SELECTED'
    ).length;
    const rejected = ideas.filter(
      (i) => (i.status || '').toUpperCase() === 'REJECTED'
    ).length;
    const published = ideas.filter((i) => i.is_published).length;
    return { total, pending, selected, rejected, published };
  }, [ideas]);

  const filteredIdeas = useMemo(() => {
    return ideas.filter((idea) => {
      const st = (idea.status || 'PENDING').toUpperCase();
      if (filterTab === 'pending' && idea.is_reviewed) return false;
      if (filterTab === 'reviewed' && !idea.is_reviewed) return false;
      if (filterTab === 'selected' && st !== 'SELECTED') return false;
      if (filterTab === 'rejected' && st !== 'REJECTED') return false;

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
  }, [ideas, filterTab, domainFilter, searchQuery]);

  if (selectedIdea) {
    return (
      <main className="sideas-page">
        <ReviewerEvaluationWorkspace
          idea={selectedIdea}
          onUpdated={() => syncQueue({ showLoader: false })}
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
          <span className="sideas-eyebrow">Reviewing Team Portal</span>
          <h1>Idea Evaluation Queue</h1>
          <p>
            Review submitted student ideas, inspect Drive pitch decks and
            videos, provide feedback, publish approved ideas, and assign
            mentors.
          </p>
        </div>
      </section>

      {/* KPI Strip */}
      <div
        className="sideas-hero-meta-grid"
        style={{ marginTop: 0, marginBottom: '1.5rem' }}
      >
        <div className="sideas-meta-item">
          <span className="sideas-meta-label">Total Submitted</span>
          <strong className="sideas-meta-value">{stats.total}</strong>
        </div>
        <div className="sideas-meta-item">
          <span className="sideas-meta-label">Pending Review</span>
          <strong className="sideas-meta-value">{stats.pending}</strong>
        </div>
        <div className="sideas-meta-item">
          <span className="sideas-meta-label">Selected</span>
          <strong className="sideas-meta-value">{stats.selected}</strong>
        </div>
        <div className="sideas-meta-item">
          <span className="sideas-meta-label">Rejected</span>
          <strong className="sideas-meta-value">{stats.rejected}</strong>
        </div>
        <div className="sideas-meta-item">
          <span className="sideas-meta-label">Published</span>
          <strong className="sideas-meta-value">{stats.published}</strong>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '1.35rem',
        }}
      >
        <div className="sideas-phase-tabs" style={{ marginBottom: 0 }}>
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`sideas-phase-tab ${
                filterTab === tab.id ? 'is-active' : ''
              }`}
              onClick={() => setFilterTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          style={{
            display: 'flex',
            gap: '0.65rem',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <input
            type="search"
            placeholder="Search title, team, problem..."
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
      </div>

      {error && <div className="sideas-alert sideas-alert--error">{error}</div>}

      {loading ? (
        <GlobalLoader message="Loading submitted ideas" fullScreen={false} />
      ) : filteredIdeas.length === 0 ? (
        <section className="sideas-empty-card">
          <h2>No Submitted Ideas Found</h2>
          <p>
            {ideas.length === 0
              ? 'Submitted student ideas will appear here as soon as teams submit them.'
              : 'No ideas match your current filter or search query.'}
          </p>
        </section>
      ) : (
        <section className="sideas-grid">
          {filteredIdeas.map((idea) => {
            const st = (idea.status || 'PENDING').toUpperCase();
            const isReviewed = Boolean(idea.is_reviewed);
            const pillClass =
              st === 'SELECTED'
                ? 'sideas-status-pill--selected'
                : st === 'REJECTED'
                  ? 'sideas-status-pill--rejected'
                  : 'sideas-status-pill--pending';
            const pillLabel = isReviewed ? st : 'PENDING REVIEW';
            const teamName = idea.teams?.team_name || 'Team';
            const memberCount = idea.teams?.team_members?.length || 1;

            return (
              <article key={idea.id} className="sideas-card">
                <div className="sideas-card-top">
                  <span className="sideas-team-pill">{teamName}</span>
                  <span className={`sideas-status-pill ${pillClass}`}>
                    {pillLabel}
                  </span>
                </div>

                <h3>{idea.title}</h3>
                <p className="sideas-card-problem">
                  {idea.problem || idea.description}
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
                    {idea.domain && <span>{idea.domain}</span>}
                  </div>
                  <button
                    type="button"
                    className="sideas-open-btn"
                    onClick={() => {
                      setSelectedIdea(idea);
                      window.scrollTo(0, 0);
                    }}
                  >
                    {isReviewed ? 'View Review →' : 'Evaluate Idea →'}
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

export default ReviewerDashboard;
