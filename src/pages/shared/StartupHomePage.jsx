import { useEffect, useState } from 'react';
import BrandTitle from '../../components/BrandTitle';
import InteractiveLogo from '../../components/InteractiveLogo';
import {
  fetchCompanySelectedStories,
  fetchPublishedIdeas,
  getCachedCompanySelectedStories,
  getCachedPublishedIdeas,
  toggleIdeaUpvote,
} from '../../services/ideasService';
import { supabase } from '../../services/supabaseClient';
import '../../styles/pages/StartupHomePage.css';

const ROLE_SHOWCASES = [
  {
    id: 'students',
    eyebrow: '01 • FOR STUDENTS',
    title: 'Turn Raw Ideas Into Funded Prototypes',
    description:
      'Pitch your innovation solo or as a team, upload decks and prototypes, find skilled teammates across branches, and track every review milestone transparently.',
    highlights: [
      'Submit ideas with PPTs, docs & prototypes',
      'Discover teammates by complementary skills',
      'Live status tracking: Pending, Selected, Published',
    ],
    accent: 'cyan',
  },
  {
    id: 'mentors',
    eyebrow: '02 • FOR MENTORS',
    title: 'Guide Teams & Shape Real Products',
    description:
      'Faculty and industry mentors get assigned directly to selected student teams, monitor sprint-by-sprint progress, and share actionable feedback in one place.',
    highlights: [
      'Dedicated dashboard for assigned projects',
      'Track milestone updates in chronological order',
      'Direct student–mentor communication & reviews',
    ],
    accent: 'sky',
  },
  {
    id: 'companies',
    eyebrow: '03 • FOR COMPANIES & INVESTORS',
    title: 'Discover Vetted Talent & Post Real Challenges',
    description:
      'Browse reviewer-approved student innovations filtered by domain, express funding or collaboration interest, connect with mentors, and post industry problem statements.',
    highlights: [
      'Explore only vetted, published innovations',
      'Express interest & contact assigned mentors',
      'Post real-world industry problem statements',
    ],
    accent: 'ocean',
  },
];

const ROLE_WORKSPACE_LABELS = {
  student: 'Student Workspace',
  mentor: 'Mentor Dashboard',
  investor: 'Investor Portal',
  reviewer: 'Review Queue',
};

function StartupHomePage({
  isAuthenticated = false,
  userId = null,
  userRole = '',
  userName = '',
  onNavigateWithFade,
  onOpenLogin,
  onOpenSignup,
  onOpenDashboard,
}) {
  const [activeTab, setActiveTab] = useState(isAuthenticated ? 'ideas' : 'overview');
  const [scrolledPastHero, setScrolledPastHero] = useState(false);
  const [tabFadingOut, setTabFadingOut] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [activeTab]);

  const switchTab = (nextTab) => {
    if (nextTab === activeTab) return;
    setTabFadingOut(true);
    setTimeout(() => {
      setActiveTab(nextTab);
      setTabFadingOut(false);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }, 180);
  };

  const tabFadeClass = `page-fade-shell${tabFadingOut ? ' page-fade-shell--exiting' : ''}`;
  const [ideas, setIdeas] = useState(
    () => getCachedPublishedIdeas() || []
  );
  const [stories, setStories] = useState(
    () => getCachedCompanySelectedStories() || []
  );
  const [selectedDomain, setSelectedDomain] = useState('All');
  const [upvotedIds, setUpvotedIds] = useState([]);
  const [loginPromptIdeaId, setLoginPromptIdeaId] = useState(null);

  useEffect(() => {
    let active = true;
    const loadAll = () => {
      fetchPublishedIdeas(userId).then((list) => {
        if (active) {
          setIdeas(list || []);
          setUpvotedIds(
            (list || []).filter((i) => i.hasUpvoted).map((i) => i.id)
          );
        }
      });
      fetchCompanySelectedStories().then((list) => {
        if (active) setStories(list || []);
      });
    };

    loadAll();

    const onFocus = () => loadAll();
    window.addEventListener('focus', onFocus);

    const channel = supabase
      .channel('startup-showcase-rt')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ideas' },
        () => loadAll()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'investor_interests' },
        () => loadAll()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'idea_upvotes' },
        () => loadAll()
      )
      .subscribe();

    return () => {
      active = false;
      window.removeEventListener('focus', onFocus);
      supabase.removeChannel(channel);
    };
  }, [userId, activeTab]);

  // Track scroll position so top-left brand only appears after scrolling past the hero
  useEffect(() => {
    if (isAuthenticated) return;
    const onScroll = () => {
      setScrolledPastHero(window.scrollY > 360);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isAuthenticated]);

  // Scroll-reveal animation observer
  useEffect(() => {
    const elements = document.querySelectorAll('.reveal-on-scroll');
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          }
        });
      },
      { threshold: 0.14 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [activeTab]);

  const domains = [
    'All',
    ...Array.from(new Set(ideas.map((idea) => idea.domain).filter(Boolean))),
  ];

  const filteredIdeas =
    selectedDomain === 'All'
      ? ideas
      : ideas.filter((idea) => idea.domain === selectedDomain);

  const handleUpvote = async (ideaId) => {
    if (!isAuthenticated || !userId) {
      setLoginPromptIdeaId(ideaId);
      return;
    }

    setLoginPromptIdeaId(null);
    const currentlyUpvoted = upvotedIds.includes(ideaId);

    // Optimistic UI update
    setUpvotedIds((prev) =>
      currentlyUpvoted ? prev.filter((id) => id !== ideaId) : [...prev, ideaId]
    );
    setIdeas((prev) =>
      prev.map((item) =>
        item.id === ideaId
          ? {
              ...item,
              upvotes: Math.max(
                0,
                (item.upvotes || 0) + (currentlyUpvoted ? -1 : 1)
              ),
              hasUpvoted: !currentlyUpvoted,
            }
          : item
      )
    );

    try {
      await toggleIdeaUpvote({ ideaId, userId, currentlyUpvoted });
    } catch {
      const fresh = await fetchPublishedIdeas(userId);
      setIdeas(fresh || []);
      setUpvotedIds((fresh || []).filter((i) => i.hasUpvoted).map((i) => i.id));
    }
  };

  const showTopLeftBrand =
    !isAuthenticated && (activeTab !== 'overview' || scrolledPastHero);

  return (
    <div className={`startup-page${isAuthenticated ? ' startup-page--authed' : ''}`}>
      {/* Transparent Floating Top Navigation (Guests) */}
      {!isAuthenticated && (
        <header
          className={`startup-topbar${
            scrolledPastHero || activeTab !== 'overview'
              ? ' startup-topbar--scrolled'
              : ''
          }`}
        >
          <div className="startup-topbar-inner">
            <div
              className={`startup-topbar-brand${
                showTopLeftBrand ? ' startup-topbar-brand--visible' : ''
              }`}
              onClick={() => {
                setActiveTab('overview');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              role="button"
              tabIndex={showTopLeftBrand ? 0 : -1}
            >
              <InteractiveLogo size="sm" />
              <span className="startup-topbar-title">IDEA LAB HUB</span>
            </div>

            <nav className="startup-topbar-tabs" aria-label="Startup pages">
              <button
                type="button"
                className={`startup-tab-btn${
                  activeTab === 'overview' ? ' startup-tab-btn--active' : ''
                }`}
                onClick={() => switchTab('overview')}
              >
                What We Do
              </button>
              <button
                type="button"
                className={`startup-tab-btn${
                  activeTab === 'stories' ? ' startup-tab-btn--active' : ''
                }`}
                onClick={() => switchTab('stories')}
              >
                Success Stories
              </button>
              <button
                type="button"
                className={`startup-tab-btn${
                  activeTab === 'ideas' ? ' startup-tab-btn--active' : ''
                }`}
                onClick={() => switchTab('ideas')}
              >
                Ideas
              </button>
            </nav>

            <div className="startup-topbar-actions">
              <button
                type="button"
                className="startup-btn-ghost"
                onClick={onOpenLogin}
              >
                Login
              </button>
              <button
                type="button"
                className="startup-btn-primary"
                onClick={onOpenSignup}
              >
                Sign Up
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Authenticated Sub-Header */}
      {isAuthenticated && (
        <div className="startup-authed-bar">
          <div className="startup-welcome-banner">
            <div>
              <span className="startup-pill">Home • Idea Lab Hub</span>
              <h1>Welcome back, {userName}!</h1>
              <p>
                Explore published ideas, read success stories, or jump into your
                workspace.
              </p>
            </div>
            <div className="startup-authed-controls">
              <div className="startup-topbar-tabs">
                <button
                  type="button"
                  className={`startup-tab-btn${
                    activeTab === 'ideas' ? ' startup-tab-btn--active' : ''
                  }`}
                  onClick={() => switchTab('ideas')}
                >
                  Ideas
                </button>
                <button
                  type="button"
                  className={`startup-tab-btn${
                    activeTab === 'stories' ? ' startup-tab-btn--active' : ''
                  }`}
                  onClick={() => switchTab('stories')}
                >
                  Success Stories
                </button>
                <button
                  type="button"
                  className={`startup-tab-btn${
                    activeTab === 'overview' ? ' startup-tab-btn--active' : ''
                  }`}
                  onClick={() => switchTab('overview')}
                >
                  What We Do
                </button>
              </div>
              {onOpenDashboard && (
                <button
                  type="button"
                  className="startup-btn-primary"
                  onClick={onOpenDashboard}
                >
                  Open {ROLE_WORKSPACE_LABELS[userRole] || 'Workspace'} →
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PAGE 1: WHAT IDEA LAB HUB DOES */}
      {activeTab === 'overview' && (
        <main key="overview" className={`startup-main startup-tab-enter ${tabFadeClass}`}>
          {!isAuthenticated && (
            <section className="startup-hero-center">
              <div className="startup-hero-logo-wrap">
                <InteractiveLogo size="xl" />
              </div>
              <BrandTitle />
              <p className="startup-hero-big-sub">
                From raw student spark to mentored prototype and industry-backed
                innovation.
              </p>
              <div className="startup-hero-ctas">
                <button
                  type="button"
                  className="startup-btn-primary startup-btn-lg"
                  onClick={() => setActiveTab('ideas')}
                >
                  Explore Selected Ideas
                </button>
                <button
                  type="button"
                  className="startup-btn-outline startup-btn-lg"
                  onClick={onOpenSignup}
                >
                  Join Idea Lab Hub
                </button>
              </div>
              <div className="startup-scroll-cue" aria-hidden="true">
                <span>Scroll to see how it works</span>
                <span className="startup-scroll-arrow">↓</span>
              </div>
            </section>
          )}

          {/* Animated Scroll Sections: Students -> Mentors -> Companies */}
          <section className="startup-story-flow">
            {ROLE_SHOWCASES.map((item, idx) => (
              <article
                key={item.id}
                className={`startup-role-row reveal-on-scroll${
                  idx % 2 === 1 ? ' startup-role-row--reverse' : ''
                }`}
              >
                <div className="startup-role-copy">
                  <span className="startup-pill">{item.eyebrow}</span>
                  <h2 className="startup-display-h2">{item.title}</h2>
                  <p className="startup-display-p">{item.description}</p>
                </div>

                <div className={`startup-role-card startup-role-card--${item.accent}`}>
                  <ul>
                    {item.highlights.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </section>
        </main>
      )}

      {/* PAGE 2: SUCCESS STORIES */}
      {activeTab === 'stories' && (
        <main key="stories" className={`startup-main startup-tab-enter ${tabFadeClass}`}>
          <section className="startup-subpage-hero reveal-on-scroll is-visible">
            <span className="startup-pill">Impact &amp; Milestones</span>
            <h1 className="startup-display-h1">Success Stories</h1>
            <p className="startup-display-p">
              Student ideas that moved from campus pitches to real-world
              deployments and company partnerships.
            </p>
          </section>

          {stories.length === 0 ? (
            <div className="startup-login-prompt" role="status">
              <span>
                No company-selected success stories yet. Ideas selected by
                companies and investors will appear here automatically.
              </span>
            </div>
          ) : (
            <section className="startup-stories-grid">
              {stories.map((story, idx) => (
                <article
                  key={story.id}
                  className="startup-story-card reveal-on-scroll is-visible"
                  style={{ transitionDelay: `${idx * 0.1}s` }}
                >
                  <div className="startup-idea-top">
                    <span className="startup-domain-tag">{story.tag}</span>
                    <span className="startup-selected-tag">{story.partner}</span>
                  </div>
                  <h3>{story.title}</h3>
                  <p className="startup-story-team">{story.team}</p>
                  <p className="startup-story-text">{story.story}</p>
                  <div className="startup-story-impact">{story.impact}</div>
                </article>
              ))}
            </section>
          )}
        </main>
      )}

      {/* PAGE 3: IDEAS & UPVOTES */}
      {activeTab === 'ideas' && (
        <main key="ideas" className={`startup-main startup-tab-enter ${tabFadeClass}`}>
          <section className="startup-subpage-hero reveal-on-scroll is-visible">
            <span className="startup-pill">Reviewer Selected</span>
            <h1 className="startup-display-h1">
              Reviewer-Selected Student Ideas
            </h1>
            <p className="startup-display-p">
              Browse student innovations selected by our reviewing team and
              upvote the ideas you believe in.
            </p>
          </section>

          <div className="startup-filters" role="group" aria-label="Filter ideas by domain">
            {domains.map((domain) => (
              <button
                key={domain}
                type="button"
                className={`startup-filter-chip${
                  selectedDomain === domain ? ' startup-filter-chip--active' : ''
                }`}
                onClick={() => setSelectedDomain(domain)}
              >
                {domain}
              </button>
            ))}
          </div>

          {!isAuthenticated && loginPromptIdeaId !== null && (
            <div className="startup-login-prompt" role="status">
              <span>
                Please <strong>login</strong> to upvote ideas and count your
                vote.
              </span>
              <button
                type="button"
                className="startup-btn-primary startup-btn-sm"
                onClick={onOpenLogin}
              >
                Login to Upvote
              </button>
            </div>
          )}

          {filteredIdeas.length === 0 ? (
            <div className="startup-login-prompt" role="status">
              <span>
                No published ideas available yet. Once mentors publish approved
                projects, they will appear here in real time.
              </span>
            </div>
          ) : (
            <section className="startup-ideas-grid">
              {filteredIdeas.map((idea, idx) => {
              const isUpvoted = isAuthenticated && upvotedIds.includes(idea.id);
              const displayCount = idea.upvotes || 0;

              return (
                <article
                  key={idea.id}
                  className="startup-idea-card reveal-on-scroll is-visible"
                  style={{ transitionDelay: `${idx * 0.06}s` }}
                >
                  <div className="startup-idea-top">
                    <span className="startup-domain-tag">{idea.domain}</span>
                    <span className="startup-selected-tag">
                      {idea.companyTag || 'Selected'}
                    </span>
                  </div>

                  <h3>{idea.title}</h3>
                  <p>{idea.description}</p>

                  <div className="startup-idea-footer">
                    <span className="startup-idea-status">
                      {isAuthenticated
                        ? isUpvoted
                          ? 'Upvoted by you'
                          : 'Click to upvote'
                        : 'Login to upvote'}
                    </span>
                    <button
                      type="button"
                      className={`startup-upvote-btn${
                        isUpvoted ? ' startup-upvote-btn--active' : ''
                      }`}
                      onClick={() => handleUpvote(idea.id)}
                    >
                      <span>▲</span>
                      <span>{displayCount}</span>
                    </button>
                  </div>
                </article>
              );
              })}
            </section>
          )}
        </main>
      )}
    </div>
  );
}

export default StartupHomePage;
