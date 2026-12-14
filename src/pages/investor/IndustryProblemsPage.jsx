import { useCallback, useEffect, useState } from 'react';
import CustomSelect from '../../components/CustomSelect';
import GlobalLoader from '../../components/GlobalLoader';
import {
  createIndustryProblem,
  deleteIndustryProblem,
  fetchIndustryProblems,
  getCachedIndustryProblems,
} from '../../services/investorService';
import '../../styles/pages/StudentIdeas.css';

const DOMAIN_OPTIONS = [
  'AI & Automation',
  'CleanTech & IoT',
  'HealthTech',
  'EdTech',
  'FinTech',
  'AgriTech',
  'Smart Campus',
  'Supply Chain',
  'Social Impact',
  'Other',
];

function IndustryProblemsPage({ orgProfile, onCompleteProfile }) {
  const [problems, setProblems] = useState(
    () => getCachedIndustryProblems(orgProfile?.id) || []
  );
  const [loading, setLoading] = useState(
    () =>
      Boolean(orgProfile?.id) && !getCachedIndustryProblems(orgProfile?.id)
  );
  const [showForm, setShowForm] = useState(false);

  const [problemTitle, setProblemTitle] = useState('');
  const [domain, setDomain] = useState('');
  const [description, setDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadProblems = useCallback(async (showLoader = false) => {
    if (!orgProfile?.id) {
      setProblems([]);
      setLoading(false);
      return;
    }
    if (showLoader) setLoading(true);
    setError('');
    try {
      const list = await fetchIndustryProblems(orgProfile.id);
      setProblems(list);
    } catch (err) {
      setError(err.message || 'Could not load industry problem statements.');
    } finally {
      if (showLoader) setLoading(false);
    }
  }, [orgProfile?.id]);

  useEffect(() => {
    const cached = getCachedIndustryProblems(orgProfile?.id);
    if (cached) setProblems(cached);
    loadProblems(!cached);
  }, [orgProfile?.id, loadProblems]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      await createIndustryProblem({
        orgId: orgProfile?.id,
        problem: problemTitle,
        domain,
        description,
      });
      setProblemTitle('');
      setDomain('');
      setDescription('');
      setShowForm(false);
      await loadProblems();
      setNotice('Industry problem statement posted!');
    } catch (err) {
      setError(err.message || 'Could not post problem statement.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    setError('');
    setNotice('');
    setBusyId(id);
    try {
      await deleteIndustryProblem(id, orgProfile.id);
      await loadProblems();
      setNotice('Problem statement removed.');
    } catch (err) {
      setError(err.message || 'Could not delete problem statement.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="sideas-page">
      <section className="sideas-header-banner">
        <div>
          <span className="sideas-eyebrow">Industry Collaboration</span>
          <h1>Industry Problem Statements</h1>
          <p>
            Post real-world challenges from your organization so student teams
            can build targeted prototypes and solutions.
          </p>
        </div>

        {orgProfile?.id && (
          <button
            type="button"
            className="sideas-primary-btn"
            onClick={() => {
              setError('');
              setNotice('');
              setShowForm((prev) => !prev);
            }}
          >
            {showForm ? 'Cancel' : '+ Post Problem Statement'}
          </button>
        )}
      </section>

      {!orgProfile?.id ? (
        <section className="sideas-empty-card">
          <h2>Complete Your Company Profile First</h2>
          <p>
            Set up your organization profile to publish industry problem
            statements for student teams.
          </p>
          {onCompleteProfile && (
            <button
              type="button"
              className="sideas-primary-btn"
              onClick={onCompleteProfile}
            >
              Complete Company Profile →
            </button>
          )}
        </section>
      ) : (
        <>
          {showForm && (
            <section
              className="sideas-section-card"
              style={{ marginBottom: '1.5rem' }}
            >
              <div className="sideas-section-header">
                <div>
                  <span className="sideas-section-kicker">New Challenge</span>
                  <h3>Post an Industry Problem Statement</h3>
                </div>
              </div>

              <form className="sideas-edit-stack" onSubmit={handleCreate}>
                <div className="sideas-grid-2">
                  <div className="sideas-field">
                    <label htmlFor="ind-prob-title">Problem Title *</label>
                    <input
                      id="ind-prob-title"
                      type="text"
                      placeholder="e.g., Cold-Chain Spoilage Detection"
                      value={problemTitle}
                      onChange={(e) => setProblemTitle(e.target.value)}
                    />
                  </div>
                  <div className="sideas-field">
                    <label>Domain</label>
                    <CustomSelect
                      value={domain}
                      onChange={(val) => setDomain(val)}
                      placeholder="Select domain"
                      options={DOMAIN_OPTIONS.map((d) => ({
                        value: d,
                        label: d,
                      }))}
                    />
                  </div>
                </div>

                <div className="sideas-field">
                  <label htmlFor="ind-prob-desc">
                    Challenge Description &amp; Expected Impact *
                  </label>
                  <textarea
                    id="ind-prob-desc"
                    rows={4}
                    placeholder="Describe the operational challenge, constraints, and what a successful student prototype would achieve..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                {error && (
                  <div className="sideas-alert sideas-alert--error">{error}</div>
                )}

                <div className="sideas-edit-actions">
                  <span />
                  <button
                    type="submit"
                    className="sideas-primary-btn"
                    disabled={submitting}
                  >
                    {submitting ? 'Posting...' : 'Post Problem Statement'}
                  </button>
                </div>
              </form>
            </section>
          )}

          {notice && (
            <div className="sideas-alert sideas-alert--success">{notice}</div>
          )}
          {!showForm && error && (
            <div className="sideas-alert sideas-alert--error">{error}</div>
          )}

          {loading ? (
            <GlobalLoader
              message="Loading problem statements"
              fullScreen={false}
            />
          ) : problems.length === 0 ? (
            <section className="sideas-empty-card">
              <h2>No Industry Problems Posted Yet</h2>
              <p>
                Post a challenge above to invite student teams to propose
                solutions.
              </p>
            </section>
          ) : (
            <section className="sideas-grid">
              {problems.map((p) => (
                <article key={p.id} className="sideas-card">
                  <div className="sideas-card-top">
                    <span className="sideas-team-pill">
                      {p.domain || 'General'}
                    </span>
                    <span className="sideas-status-pill sideas-status-pill--selected">
                      OPEN
                    </span>
                  </div>
                  <h3>{p.problem}</h3>
                  <p className="sideas-card-problem">{p.description}</p>
                  <div className="sideas-card-footer">
                    <span>
                      Posted{' '}
                      {new Date(p.created_at).toLocaleDateString()}
                    </span>
                    <button
                      type="button"
                      className="sideas-remove-btn"
                      onClick={() => handleDelete(p.id)}
                      disabled={busyId === p.id}
                    >
                      {busyId === p.id ? 'Removing...' : 'Delete'}
                    </button>
                  </div>
                </article>
              ))}
            </section>
          )}
        </>
      )}
    </main>
  );
}

export default IndustryProblemsPage;
