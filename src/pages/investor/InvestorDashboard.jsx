import { useCallback, useEffect, useMemo, useState } from 'react';
import CustomSelect from '../../components/CustomSelect';
import GlobalLoader from '../../components/GlobalLoader';
import {
  fetchPublishedIdeasForInvestor,
  getCachedPublishedIdeasForInvestor,
} from '../../services/investorService';
import { supabase } from '../../services/supabaseClient';
import InvestorIdeaDetail from './InvestorIdeaDetail';
import '../../styles/pages/StudentIdeas.css';

const FILTER_TABS = [
  { id: 'all', label: 'All Published' },
  { id: 'selected', label: 'My Selected Ideas' },
];

function InvestorDashboard({ userProfile, orgProfile, onCompleteProfile }) {
  const [ideas, setIdeas] = useState(
    () => getCachedPublishedIdeasForInvestor(orgProfile?.id) || []
  );
  const [selectedIdea, setSelectedIdea] = useState(null);
  const [loading, setLoading] = useState(
    () => !getCachedPublishedIdeasForInvestor(orgProfile?.id)
  );
  const [error, setError] = useState('');

  const [filterTab, setFilterTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState('All');

  const syncIdeas = useCallback(
    async ({ showLoader = false } = {}) => {
      if (showLoader) setLoading(true);
      setError('');
      try {
        const list = await fetchPublishedIdeasForInvestor(orgProfile?.id);
        setIdeas(list);
        setSelectedIdea((prev) =>
          prev ? list.find((item) => item.id === prev.id) || null : null
        );
      } catch (err) {
        setError(err.message || 'Could not load published ideas.');
      } finally {
        if (showLoader) setLoading(false);
      }
    },
    [orgProfile?.id]
  );

  useEffect(() => {
    const cached = getCachedPublishedIdeasForInvestor(orgProfile?.id);
    if (cached) setIdeas(cached);
    syncIdeas({ showLoader: !cached });
  }, [orgProfile?.id, syncIdeas]);

  useEffect(() => {
    const onFocus = () => syncIdeas({ showLoader: false });
    window.addEventListener('focus', onFocus);

    const channel = supabase
      .channel(`investor-published-rt-${orgProfile?.id || 'guest'}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ideas' },
        () => syncIdeas({ showLoader: false })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'investor_interests' },
        () => syncIdeas({ showLoader: false })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'mentor_assignments' },
        () => syncIdeas({ showLoader: false })
      )
      .subscribe();

    return () => {
      window.removeEventListener('focus', onFocus);
      supabase.removeChannel(channel);
    };
  }, [orgProfile?.id, syncIdeas]);

  const domains = useMemo(() => {
    const set = new Set(ideas.map((i) => i.domain).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [ideas]);

  const stats = useMemo(() => {
    const total = ideas.length;
    const selected = ideas.filter((i) => Boolean(i.myInterest)).length;
    const withMentors = ideas.filter(
      (i) => (i.mentor_assignments || []).length > 0
    ).length;
    return { total, selected, withMentors };
  }, [ideas]);

  const filteredIdeas = useMemo(() => {
    return ideas.filter((idea) => {
      if (filterTab === 'selected' && !idea.myInterest) return false;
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
        <InvestorIdeaDetail
          idea={selectedIdea}
          userProfile={userProfile}
          orgProfile={orgProfile}
          onCompleteProfile={onCompleteProfile}
          onUpdated={() => syncIdeas({ showLoader: false })}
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
          <span className="sideas-eyebrow">Investor / Company Portal</span>
          <h1>Published Student Innovations</h1>
          <p>
            Discover reviewer-approved, published student projects, connect with
            their project mentors, and select ideas for funding or pilots.
          </p>
        </div>

        {!orgProfile?.id && onCompleteProfile && (
          <button
            type="button"
            className="sideas-primary-btn"
            onClick={onCompleteProfile}
          >
            Complete Company Profile →
          </button>
        )}
      </section>

      {/* KPI Strip */}
      <div
        className="sideas-hero-meta-grid"
        style={{ marginTop: 0, marginBottom: '1.5rem' }}
      >
        <div className="sideas-meta-item">
          <span className="sideas-meta-label">Published Ideas</span>
          <strong className="sideas-meta-value">{stats.total}</strong>
        </div>
        <div className="sideas-meta-item">
          <span className="sideas-meta-label">Selected by You</span>
          <strong className="sideas-meta-value">{stats.selected}</strong>
        </div>
        <div className="sideas-meta-item">
          <span className="sideas-meta-label">With Assigned Mentors</span>
          <strong className="sideas-meta-value">{stats.withMentors}</strong>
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
            placeholder="Search published ideas..."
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
        <GlobalLoader message="Loading published ideas" fullScreen={false} />
      ) : filteredIdeas.length === 0 ? (
        <section className="sideas-empty-card">
          <h2>No Published Ideas Found</h2>
          <p>
            {ideas.length === 0
              ? 'Ideas will appear here once reviewers approve and publish them.'
              : 'No published ideas match your current filter or search.'}
          </p>
        </section>
      ) : (
        <section className="sideas-grid">
          {filteredIdeas.map((idea) => {
            const teamName = idea.teams?.team_name || 'Team';
            const mentorCount = (idea.mentor_assignments || []).length;
            const firstMentor =
              idea.mentor_assignments?.[0]?.mentors?.users?.name;
            const isSelectedByMe = Boolean(idea.myInterest);

            return (
              <article key={idea.id} className="sideas-card">
                <div className="sideas-card-top">
                  <span className="sideas-team-pill">{teamName}</span>
                  <span
                    className={`sideas-status-pill ${
                      isSelectedByMe
                        ? 'sideas-status-pill--selected'
                        : 'sideas-status-pill--draft'
                    }`}
                  >
                    {isSelectedByMe ? 'SELECTED' : 'PUBLISHED'}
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
                    <span>{idea.domain || 'General'}</span>
                    <span>
                      {mentorCount > 0
                        ? `Mentor: ${firstMentor}${
                            mentorCount > 1 ? ` +${mentorCount - 1}` : ''
                          }`
                        : 'Mentor: Pending assignment'}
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
                    Explore Idea →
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

export default InvestorDashboard;
