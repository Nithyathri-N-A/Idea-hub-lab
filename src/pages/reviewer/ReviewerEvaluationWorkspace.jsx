import { useEffect, useState } from 'react';
import CustomSelect from '../../components/CustomSelect';
import {
  assignMentorToIdea,
  fetchAvailableMentors,
  submitIdeaReview,
  toggleIdeaPublished,
} from '../../services/reviewerService';

function ReviewerEvaluationWorkspace({ idea, onUpdated, onBack }) {
  const [decision, setDecision] = useState('SELECTED');
  const [remarks, setRemarks] = useState('');
  const [publishToShowcase, setPublishToShowcase] = useState(true);

  const [mentors, setMentors] = useState([]);
  const [selectedMentorId, setSelectedMentorId] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [togglingPublish, setTogglingPublish] = useState(false);
  const [assigningMentor, setAssigningMentor] = useState(false);

  const [reviewError, setReviewError] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');
  const [mentorError, setMentorError] = useState('');
  const [mentorMsg, setMentorMsg] = useState('');

  const status = (idea.status || 'PENDING').toUpperCase();
  const isReviewed = Boolean(idea.is_reviewed);
  const isSelected = status === 'SELECTED';
  const teamName = idea.teams?.team_name || 'Team';
  const teamMembers = idea.teams?.team_members || [];
  const attachments = idea.idea_attachments || [];
  const reviews = idea.idea_reviews || [];
  const assignments = idea.mentor_assignments || [];

  const pptAttachment = attachments.find((a) => a.file_type === 'PPT_PDF');
  const videoAttachment = attachments.find(
    (a) => a.file_type === 'EXPLAINER_VIDEO'
  );

  useEffect(() => {
    if (!isSelected) return;
    fetchAvailableMentors()
      .then((list) => setMentors(list))
      .catch(() => {});
  }, [isSelected]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewError('');
    setReviewMsg('');
    if (!remarks.trim()) {
      setReviewError('Please enter evaluation remarks before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      await submitIdeaReview({
        ideaId: idea.id,
        decision,
        remarks,
        publishToShowcase: decision === 'SELECTED' ? publishToShowcase : false,
      });
      setRemarks('');
      if (onUpdated) await onUpdated();
      setReviewMsg(
        `Review completed (${decision}). Student editing is now locked.`
      );
    } catch (err) {
      setReviewError(err.message || 'Could not submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePublish = async () => {
    setReviewError('');
    setReviewMsg('');
    setTogglingPublish(true);
    try {
      await toggleIdeaPublished({
        ideaId: idea.id,
        isPublished: !idea.is_published,
      });
      if (onUpdated) await onUpdated();
      setReviewMsg(
        !idea.is_published
          ? 'Idea published to the public Startup Showcase!'
          : 'Idea removed from the public Startup Showcase.'
      );
    } catch (err) {
      setReviewError(err.message || 'Could not update publish status.');
    } finally {
      setTogglingPublish(false);
    }
  };

  const handleAssignMentor = async () => {
    setMentorError('');
    setMentorMsg('');
    if (!selectedMentorId) {
      setMentorError('Please choose a mentor first.');
      return;
    }
    setAssigningMentor(true);
    try {
      await assignMentorToIdea({
        ideaId: idea.id,
        mentorId: selectedMentorId,
      });
      setSelectedMentorId('');
      if (onUpdated) await onUpdated();
      setMentorMsg('Mentor assigned to this idea!');
    } catch (err) {
      setMentorError(err.message || 'Could not assign mentor.');
    } finally {
      setAssigningMentor(false);
    }
  };

  const statusPillClass = isSelected
    ? 'sideas-status-pill--selected'
    : status === 'REJECTED'
      ? 'sideas-status-pill--rejected'
      : 'sideas-status-pill--pending';

  return (
    <div className="sideas-workspace">
      <div className="sideas-workspace-topbar">
        <button
          type="button"
          className="sideas-secondary-btn"
          onClick={onBack}
        >
          ← Back to Review Queue
        </button>

        {isSelected && (
          <div className="sideas-topbar-actions">
            <button
              type="button"
              className={
                idea.is_published
                  ? 'sideas-secondary-btn'
                  : 'sideas-primary-btn'
              }
              onClick={handleTogglePublish}
              disabled={togglingPublish}
            >
              {togglingPublish
                ? 'Updating...'
                : idea.is_published
                  ? 'Unpublish from Showcase'
                  : 'Publish to Showcase'}
            </button>
          </div>
        )}
      </div>

      {/* Hero Header Card */}
      <div className="sideas-hero-card">
        <div className="sideas-hero-top">
          <div className="sideas-hero-badges">
            <span className="sideas-eyebrow">Reviewer Evaluation</span>
            {idea.domain && (
              <span className="sideas-domain-chip">{idea.domain}</span>
            )}
            {idea.is_published && (
              <span className="sideas-status-pill sideas-status-pill--selected">
                PUBLISHED TO SHOWCASE
              </span>
            )}
          </div>
          <span className={`sideas-status-pill ${statusPillClass}`}>
            {isReviewed ? `REVIEWED (${status})` : 'PENDING REVIEW'}
          </span>
        </div>

        <h1 className="sideas-hero-title">{idea.title}</h1>

        <div className="sideas-hero-meta-grid">
          <div className="sideas-meta-item">
            <span className="sideas-meta-label">Team</span>
            <strong className="sideas-meta-value">{teamName}</strong>
          </div>
          <div className="sideas-meta-item">
            <span className="sideas-meta-label">Members</span>
            <strong className="sideas-meta-value">{teamMembers.length}</strong>
          </div>
          <div className="sideas-meta-item">
            <span className="sideas-meta-label">Submitted / Created</span>
            <strong className="sideas-meta-value">
              {new Date(idea.created_at).toLocaleString([], {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </strong>
          </div>
          <div className="sideas-meta-item">
            <span className="sideas-meta-label">Last Edited</span>
            <strong className="sideas-meta-value">
              {new Date(idea.updated_at || idea.created_at).toLocaleString([], {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </strong>
          </div>
        </div>
      </div>

      <div className="sideas-sections-stack">
        {/* 1. Idea Blueprint */}
        <section className="sideas-section-card">
          <div className="sideas-section-header">
            <div>
              <span className="sideas-section-kicker">Idea Blueprint</span>
              <h3>Problem &amp; Proposed Solution</h3>
            </div>
          </div>
          <div className="sideas-blueprint-grid">
            <div className="sideas-info-panel">
              <span className="sideas-panel-label">Problem Statement</span>
              <p>{idea.problem || '—'}</p>
            </div>
            <div className="sideas-info-panel">
              <span className="sideas-panel-label">
                Problem Statement Description
              </span>
              <p>{idea.description || '—'}</p>
            </div>
            <div className="sideas-info-panel sideas-info-panel--full sideas-info-panel--accent">
              <span className="sideas-panel-label">Proposed Solution</span>
              <p>{idea.solution || '—'}</p>
            </div>
          </div>
        </section>

        {/* 2. Submitted Drive Links */}
        <section className="sideas-section-card">
          <div className="sideas-section-header">
            <div>
              <span className="sideas-section-kicker">Attachments</span>
              <h3>Presentation &amp; Explainer Video</h3>
            </div>
          </div>
          <div className="sideas-attachments-grid">
            <div className="sideas-drive-card">
              <div className="sideas-drive-card-body">
                <span className="sideas-drive-type">PITCH DECK (PDF)</span>
                <strong>Pitch Slides (Max 10 Slides)</strong>
                <span className="sideas-drive-url">
                  {pptAttachment?.file_url || 'No Drive link provided'}
                </span>
              </div>
              {pptAttachment?.file_url && (
                <a
                  href={pptAttachment.file_url}
                  target="_blank"
                  rel="noreferrer"
                  className="sideas-link-btn"
                >
                  Open Drive ↗
                </a>
              )}
            </div>

            <div className="sideas-drive-card">
              <div className="sideas-drive-card-body">
                <span className="sideas-drive-type">VIDEO PITCH</span>
                <strong>Explainer Video (PS &amp; Solution)</strong>
                <span className="sideas-drive-url">
                  {videoAttachment?.file_url || 'No Drive link provided'}
                </span>
              </div>
              {videoAttachment?.file_url && (
                <a
                  href={videoAttachment.file_url}
                  target="_blank"
                  rel="noreferrer"
                  className="sideas-link-btn"
                >
                  Watch Video ↗
                </a>
              )}
            </div>
          </div>
        </section>

        {/* 3. Team Roster */}
        <section className="sideas-section-card">
          <div className="sideas-section-header">
            <div>
              <span className="sideas-section-kicker">
                Team Roster ({teamMembers.length})
              </span>
              <h3>{teamName}</h3>
            </div>
          </div>
          <div className="sideas-members-list">
            {teamMembers.map((m) => {
              const isMemberLead =
                m.student_id === idea.teams?.lead_id ||
                m.member_role === 'Team Lead';
              return (
                <div key={m.id} className="sideas-member-chip">
                  <div>
                    <strong>{m.students?.users?.name || 'Student'}</strong>
                    <span>
                      {m.students?.users?.email} • {m.students?.usn}
                      {m.students?.branch ? ` • ${m.students.branch}` : ''}
                      {m.students?.college ? ` • ${m.students.college}` : ''}
                    </span>
                  </div>
                  <span
                    className={
                      isMemberLead
                        ? 'sideas-team-pill'
                        : 'sideas-status-pill sideas-status-pill--selected'
                    }
                  >
                    {isMemberLead ? 'Team Lead' : 'Member'}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. Review Decision & Remarks */}
        <section className="sideas-section-card">
          <div className="sideas-section-header">
            <div>
              <span className="sideas-section-kicker">Evaluation</span>
              <h3>Review Decision &amp; Remarks</h3>
            </div>
            <span className={`sideas-status-pill ${statusPillClass}`}>
              {isReviewed ? status : 'AWAITING DECISION'}
            </span>
          </div>

          {!isReviewed ? (
            <form className="sideas-edit-stack" onSubmit={handleSubmitReview}>
              <div className="sideas-grid-2">
                <div className="sideas-field">
                  <label>Final Decision *</label>
                  <CustomSelect
                    value={decision}
                    onChange={(val) => setDecision(val)}
                    options={[
                      { value: 'SELECTED', label: 'Select Idea (Approve)' },
                      { value: 'REJECTED', label: 'Reject Idea' },
                    ]}
                  />
                </div>
                {decision === 'SELECTED' && (
                  <div
                    className="sideas-field"
                    style={{ justifyContent: 'flex-end' }}
                  >
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.55rem',
                        cursor: 'pointer',
                        padding: '0.72rem 0.95rem',
                        borderRadius: 'var(--radius-md)',
                        border: '1.5px solid var(--color-border)',
                        background: '#f8fafc',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={publishToShowcase}
                        onChange={(e) =>
                          setPublishToShowcase(e.target.checked)
                        }
                        style={{ width: 'auto' }}
                      />
                      Publish to Public Showcase
                    </label>
                  </div>
                )}
              </div>

              <div className="sideas-field">
                <label htmlFor="reviewer-remarks">
                  Evaluation Remarks &amp; Feedback *
                </label>
                <textarea
                  id="reviewer-remarks"
                  rows={4}
                  placeholder="Provide constructive feedback, strengths, and reasons for your decision..."
                  value={remarks}
                  onChange={(e) => {
                    setRemarks(e.target.value);
                    if (reviewError) setReviewError('');
                  }}
                />
              </div>

              {reviewError && (
                <div className="sideas-alert sideas-alert--error">
                  {reviewError}
                </div>
              )}
              {reviewMsg && (
                <div className="sideas-alert sideas-alert--success">
                  {reviewMsg}
                </div>
              )}

              <div className="sideas-edit-actions">
                <span className="sideas-hint" style={{ margin: 0 }}>
                  Completing this review locks the idea from further student
                  edits.
                </span>
                <button
                  type="submit"
                  className="sideas-primary-btn"
                  disabled={submitting}
                >
                  {submitting
                    ? 'Submitting Review...'
                    : 'Complete Review & Lock Idea'}
                </button>
              </div>
            </form>
          ) : (
            <div className="sideas-edit-stack">
              {reviewError && (
                <div className="sideas-alert sideas-alert--error">
                  {reviewError}
                </div>
              )}
              {reviewMsg && (
                <div className="sideas-alert sideas-alert--success">
                  {reviewMsg}
                </div>
              )}

              <div className="sideas-lock-banner" style={{ marginTop: 0 }}>
                Review complete — student editing is locked.
              </div>

              <div className="sideas-reviews-list">
                {reviews.map((rev) => (
                  <div key={rev.id} className="sideas-review-card">
                    <div className="sideas-review-top">
                      <span
                        className={`sideas-status-pill sideas-status-pill--${(
                          rev.status || 'pending'
                        ).toLowerCase()}`}
                      >
                        {rev.status}
                      </span>
                      <small>
                        {new Date(rev.reviewed_at).toLocaleString([], {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </small>
                    </div>
                    <p>{rev.remarks || 'No remarks provided.'}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 5. Mentor Assignment (available once SELECTED) */}
        {isSelected && (
          <section className="sideas-section-card">
            <div className="sideas-section-header">
              <div>
                <span className="sideas-section-kicker">Mentorship</span>
                <h3>Assigned Mentors ({assignments.length})</h3>
              </div>
            </div>

            {assignments.length > 0 && (
              <div
                className="sideas-members-list"
                style={{ marginBottom: '1rem' }}
              >
                {assignments.map((a) => (
                  <div key={a.id} className="sideas-member-chip">
                    <div>
                      <strong>{a.mentors?.users?.name || 'Mentor'}</strong>
                      <span>
                        {a.mentors?.users?.email}
                        {a.mentors?.field
                          ? ` • ${a.mentors.field}`
                          : ''}
                        {a.mentors?.organization
                          ? ` • ${a.mentors.organization}`
                          : ''}
                      </span>
                    </div>
                    <span className="sideas-status-pill sideas-status-pill--selected">
                      Assigned
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="sideas-invite-inline" style={{ marginTop: 0, borderTop: 'none', paddingTop: 0 }}>
              <label>Assign a Mentor</label>
              <div className="sideas-invite-row">
                <div style={{ flex: 1 }}>
                  <CustomSelect
                    value={selectedMentorId}
                    onChange={(val) => {
                      setSelectedMentorId(val);
                      if (mentorError) setMentorError('');
                    }}
                    placeholder={
                      mentors.length === 0
                        ? 'No mentors registered yet'
                        : 'Select a mentor...'
                    }
                    options={mentors.map((m) => ({
                      value: String(m.id),
                      label: `${m.users?.name || 'Mentor'}${
                        m.field ? ` — ${m.field}` : ''
                      }${m.organization ? ` (${m.organization})` : ''}`,
                    }))}
                  />
                </div>
                <button
                  type="button"
                  className="sideas-primary-btn"
                  onClick={handleAssignMentor}
                  disabled={assigningMentor || mentors.length === 0}
                >
                  {assigningMentor ? 'Assigning...' : 'Assign Mentor'}
                </button>
              </div>
              {mentorError && (
                <span className="sideas-inline-error">{mentorError}</span>
              )}
              {mentorMsg && (
                <div
                  className="sideas-alert sideas-alert--success"
                  style={{ marginTop: '0.65rem', marginBottom: 0 }}
                >
                  {mentorMsg}
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default ReviewerEvaluationWorkspace;
