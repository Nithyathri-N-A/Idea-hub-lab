
import { useCallback, useEffect, useState } from 'react';
import { getMyIdeaReviews } from '../../services/ideasService';
import '../../styles/pages/StudentIdeasPage.css';

const getStatus = (status) => {
    const value = String(status || 'PENDING').toUpperCase();

    if (value === 'SELECTED') return 'SELECTED';
    if (value === 'REJECTED') return 'REJECTED';

    return 'PENDING';
};

function StudentIdeasPage() {
    const [ideas, setIdeas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const loadIdeas = useCallback(async () => {
        try {
            setLoading(true);
            setError('');

            const data = await getMyIdeaReviews();
            setIdeas(data || []);
        } catch (err) {
            console.error('Unable to load ideas:', err);
            setError(err.message || 'Unable to load your ideas. Please try again.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadIdeas();
    }, [loadIdeas]);

    const selectedCount = ideas.filter(
        (idea) => getStatus(idea.review_status) === 'SELECTED'
    ).length;

    const pendingCount = ideas.filter(
        (idea) => getStatus(idea.review_status) === 'PENDING'
    ).length;

    const rejectedCount = ideas.filter(
        (idea) => getStatus(idea.review_status) === 'REJECTED'
    ).length;

    return (
        <main className="student-ideas-page">
            <header className="ideas-page-header">
                <div>
                    <span className="ideas-eyebrow">STUDENT WORKSPACE</span>
                    <h1>My Idea Reviews</h1>
                    <p>
                        Track the progress and review decisions of ideas submitted
                        by your teams.
                    </p>
                </div>

                <button
                    className="ideas-refresh-button"
                    onClick={loadIdeas}
                    disabled={loading}
                >
                    {loading ? 'Refreshing...' : '↻ Refresh'}
                </button>
            </header>

            <section className="ideas-summary">
                <div className="ideas-summary-card">
                    <span>Total Ideas</span>
                    <strong>{ideas.length}</strong>
                </div>

                <div className="ideas-summary-card pending-card">
                    <span>Pending</span>
                    <strong>{pendingCount}</strong>
                </div>

                <div className="ideas-summary-card selected-card">
                    <span>Selected</span>
                    <strong>{selectedCount}</strong>
                </div>

                <div className="ideas-summary-card rejected-card">
                    <span>Rejected</span>
                    <strong>{rejectedCount}</strong>
                </div>
            </section>

            <section className="ideas-list-section">
                <div className="ideas-list-heading">
                    <h2>Submitted Ideas</h2>
                    <span>{ideas.length} idea(s)</span>
                </div>

                {loading && (
                    <div className="ideas-message">
                        Loading your submitted ideas...
                    </div>
                )}

                {!loading && error && (
                    <div className="ideas-error">
                        <p>{error}</p>
                        <button onClick={loadIdeas}>Try Again</button>
                    </div>
                )}

                {!loading && !error && ideas.length === 0 && (
                    <div className="ideas-empty-state">
                        <div className="ideas-empty-icon">💡</div>
                        <h3>No submitted ideas yet</h3>
                        <p>
                            Ideas submitted by your teams will appear here along
                            with their review status and reviewer feedback.
                        </p>
                    </div>
                )}

                {!loading && !error && ideas.length > 0 && (
                    <div className="ideas-list">
                        {ideas.map((idea) => {
                            const status = getStatus(idea.review_status);

                            return (
                                <article className="idea-review-card" key={idea.id}>
                                    <div className="idea-card-top">
                                        <div>
                                            <span className="idea-team-name">
                                                {idea.team_name}
                                            </span>

                                            <h3>{idea.title}</h3>
                                        </div>

                                        <span className={`idea-status ${status.toLowerCase()}`}>
                                            {status}
                                        </span>
                                    </div>

                                    {idea.domain && (
                                        <span className="idea-domain">{idea.domain}</span>
                                    )}

                                    {idea.description && (
                                        <p className="idea-description">
                                            {idea.description}
                                        </p>
                                    )}

                                    <div className="idea-review-details">
                                        <div>
                                            <span className="detail-label">Review Status</span>
                                            <strong>{status}</strong>
                                        </div>

                                        <div>
                                            <span className="detail-label">Submitted On</span>
                                            <strong>
                                                {idea.created_at
                                                    ? new Date(idea.created_at).toLocaleDateString()
                                                    : 'Not available'}
                                            </strong>
                                        </div>

                                        <div>
                                            <span className="detail-label">Reviewed On</span>
                                            <strong>
                                                {idea.reviewed_at
                                                    ? new Date(idea.reviewed_at).toLocaleDateString()
                                                    : 'Awaiting review'}
                                            </strong>
                                        </div>
                                    </div>

                                    <div className="idea-remarks">
                                        <h4>Reviewer Remarks</h4>
                                        <p>
                                            {idea.remarks ||
                                                (status === 'PENDING'
                                                    ? 'Your idea is waiting for review.'
                                                    : 'No remarks have been provided.')}
                                        </p>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>
        </main>
    );
}

export default StudentIdeasPage;
