import { useState } from 'react';

const PHASES = [
  { id: 'submitted', label: '1. Submitted & Team' },
  { id: 'review', label: '2. Review Status' },
  { id: 'mentorship', label: '3. Selection & Mentors' },
  { id: 'prototyping', label: '4. Prototyping & Files' },
];

function IdeaDetailWorkspace({ idea, onBack }) {
  const [activePhase, setActivePhase] = useState('submitted');

  const teamName = idea.teams?.team_name || 'Team';
  const teamMembers = idea.teams?.team_members || [];
  const reviews = idea.idea_reviews || [];
  const attachments = idea.idea_attachments || [];
  const status = (idea.status || 'PENDING').toUpperCase();
  const isSelected = status === 'SELECTED';

  const pptAttachment = attachments.find((a) => a.file_type === 'PPT_PDF');
  const videoAttachment = attachments.find(
    (a) => a.file_type === 'EXPLAINER_VIDEO'
  );

  return (
    <div>
      <button type="button" className="sideas-back-link" onClick={onBack}>
        ← Back to My Ideas
      </button>

      <section className="sideas-header-banner">
        <div>
          <span className="sideas-eyebrow">Idea Lifecycle Workspace</span>
          <h1>{idea.title}</h1>
          <p>
            Team: <strong>{teamName}</strong> • Status:{' '}
            <strong>{status}</strong>
          </p>
        </div>
        <span
          className={`sideas-status-pill sideas-status-pill--${status.toLowerCase()}`}
        >
          {status}
        </span>
      </section>

      <div className="sideas-phase-tabs" role="tablist" aria-label="Idea phases">
        {PHASES.map((phase) => (
          <button
            key={phase.id}
            type="button"
            role="tab"
            aria-selected={activePhase === phase.id}
            className={`sideas-phase-tab${
              activePhase === phase.id ? ' sideas-phase-tab--active' : ''
            }`}
            onClick={() => setActivePhase(phase.id)}
          >
            {phase.label}
          </button>
        ))}
      </div>

      {activePhase === 'submitted' && (
        <div className="sideas-detail-card">
          <div className="sideas-detail-block">
            <h4>Domain</h4>
            <p>{idea.domain || 'General Innovation'}</p>
          </div>
          <div className="sideas-detail-block">
            <h4>Problem Statement</h4>
            <p>{idea.problem || 'Not provided'}</p>
          </div>
          <div className="sideas-detail-block">
            <h4>Problem Statement Description</h4>
            <p>{idea.description}</p>
          </div>
          <div className="sideas-detail-block">
            <h4>Proposed Solution</h4>
            <p>{idea.solution || 'Not provided'}</p>
          </div>
          <div className="sideas-detail-block">
            <h4>Submitted Drive Links</h4>
            <div className="sideas-member-list">
              <div className="sideas-member-row">
                <div className="sideas-member-meta">
                  <strong>Pitch Slides (PDF — Max 10 Slides)</strong>
                  <span>{pptAttachment ? pptAttachment.file_url : 'Not attached'}</span>
                </div>
                {pptAttachment && (
                  <a
                    href={pptAttachment.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="sideas-open-btn"
                    style={{ textDecoration: 'none' }}
                  >
                    Open Drive ↗
                  </a>
                )}
              </div>
              <div className="sideas-member-row">
                <div className="sideas-member-meta">
                  <strong>Explainer Video (PS &amp; Solution)</strong>
                  <span>
                    {videoAttachment ? videoAttachment.file_url : 'Not attached'}
                  </span>
                </div>
                {videoAttachment && (
                  <a
                    href={videoAttachment.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="sideas-open-btn"
                    style={{ textDecoration: 'none' }}
                  >
                    Watch Video ↗
                  </a>
                )}
              </div>
            </div>
          </div>
          <div className="sideas-detail-block">
            <h4>Team Members ({teamMembers.length})</h4>
            <div className="sideas-member-list">
              {teamMembers.map((tm) => (
                <div key={tm.id} className="sideas-member-row">
                  <div className="sideas-member-meta">
                    <strong>{tm.students?.users?.name || 'Student'}</strong>
                    <span>
                      {tm.students?.users?.email || ''} •{' '}
                      {tm.students?.usn || ''}
                    </span>
                  </div>
                  <span className="sideas-team-pill">
                    {tm.member_role || 'Member'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activePhase === 'review' && (
        <div className="sideas-detail-card">
          <div className="sideas-detail-block">
            <h4>Evaluation Status</h4>
            <p>Current status: <strong>{status}</strong></p>
          </div>
          {reviews.length > 0 ? (
            reviews.map((rev) => (
              <div key={rev.id} className="sideas-detail-block">
                <h4>Reviewer Remarks ({rev.status})</h4>
                <p>{rev.remarks || 'No remarks provided.'}</p>
              </div>
            ))
          ) : (
            <div className="sideas-detail-block">
              <h4>Pending Review</h4>
              <p>
                Your idea is in the review queue. Reviewer feedback and decision
                will appear here once evaluated.
              </p>
            </div>
          )}
        </div>
      )}

      {activePhase === 'mentorship' && (
        <div className="sideas-detail-card">
          <div className="sideas-detail-block">
            <h4>Selection &amp; Mentor Allocation</h4>
            <p>
              {isSelected
                ? 'Your idea has been selected! Assigned mentors and mentorship guidance will appear here.'
                : 'This phase unlocks once your idea is marked SELECTED by the Reviewing Team.'}
            </p>
          </div>
        </div>
      )}

      {activePhase === 'prototyping' && (
        <div className="sideas-detail-card">
          <div className="sideas-detail-block">
            <h4>Prototyping, Drive Links &amp; Progress</h4>
            <p>
              {isSelected
                ? 'Add your Google Drive links for PPTs, documents, and prototype demos, and log sprint progress updates.'
                : 'This phase unlocks after selection and mentor assignment.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default IdeaDetailWorkspace;
