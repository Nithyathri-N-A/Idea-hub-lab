import { useRef, useState } from 'react';
import InlineChatBox from '../../components/InlineChatBox';
import {
  closeAndDeleteMentorIdea,
  toggleMentorIdeaPublished,
} from '../../services/mentorService';

function MentorIdeaDetail({
  idea,
  userProfile,
  mentorId,
  onUpdated,
  onDeleted,
  onBack,
}) {
  const [copiedEmail, setCopiedEmail] = useState('');
  const [activeChatKey, setActiveChatKey] = useState('MENTOR_LEAD');
  const chatSectionRef = useRef(null);
  const [togglingPublish, setTogglingPublish] = useState(false);
  const [confirmCloseDelete, setConfirmCloseDelete] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);
  const [publishError, setPublishError] = useState('');
  const [publishMsg, setPublishMsg] = useState('');

  const handleTogglePublish = async () => {
    setPublishError('');
    setPublishMsg('');
    setTogglingPublish(true);
    try {
      await toggleMentorIdeaPublished({
        ideaId: idea.id,
        isPublished: !idea.is_published,
      });
      if (onUpdated) await onUpdated();
      setPublishMsg(
        !idea.is_published
          ? 'Idea published to Public Showcase & Investor Discovery!'
          : 'Idea unpublished from Public Showcase.'
      );
    } catch (err) {
      setPublishError(err.message || 'Could not update publish status.');
    } finally {
      setTogglingPublish(false);
    }
  };

  const teamName = idea.teams?.team_name || 'Team';
  const teamMembers = idea.teams?.team_members || [];
  const attachments = idea.idea_attachments || [];
  const reviews = idea.idea_reviews || [];
  const investorInterests = idea.investor_interests || [];
  const hasCompanySelection = investorInterests.length > 0;

  const handleCloseAndDelete = async () => {
    setPublishError('');
    setPublishMsg('');
    setDeletingProject(true);
    try {
      await closeAndDeleteMentorIdea({
        ideaId: idea.id,
        mentorId,
      });
      if (onDeleted) await onDeleted();
    } catch (err) {
      setPublishError(err.message || 'Could not close and delete project.');
      setConfirmCloseDelete(false);
    } finally {
      setDeletingProject(false);
    }
  };

  const pptAttachment = attachments.find((a) => a.file_type === 'PPT_PDF');
  const videoAttachment = attachments.find(
    (a) => a.file_type === 'EXPLAINER_VIDEO'
  );

  const handleCopyEmail = async (email) => {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(email);
      setTimeout(() => setCopiedEmail(''), 2200);
    } catch {
      window.prompt('Copy email address:', email);
    }
  };

  return (
    <div className="sideas-workspace">
      <div className="sideas-workspace-topbar">
        <button
          type="button"
          className="sideas-secondary-btn"
          onClick={onBack}
        >
          ← Back to Assigned Ideas
        </button>

        <div className="sideas-topbar-actions">
          <button
            type="button"
            className="sideas-secondary-btn"
            onClick={() => {
              setActiveChatKey('MENTOR_LEAD');
              chatSectionRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
              });
            }}
          >
            Chat with Team Lead ↓
          </button>
          {idea.is_published && (
            <span className="sideas-status-pill sideas-status-pill--selected">
              PUBLISHED TO SHOWCASE
            </span>
          )}
          <button
            type="button"
            className={
              idea.is_published ? 'sideas-secondary-btn' : 'sideas-primary-btn'
            }
            onClick={handleTogglePublish}
            disabled={togglingPublish || deletingProject}
          >
            {togglingPublish
              ? 'Updating...'
              : idea.is_published
                ? 'Unpublish from Showcase'
                : 'Publish to Showcase'}
          </button>
          {!hasCompanySelection && !confirmCloseDelete && (
            <button
              type="button"
              className="sideas-remove-btn"
              onClick={() => setConfirmCloseDelete(true)}
              disabled={togglingPublish || deletingProject}
            >
              Close &amp; Delete Project
            </button>
          )}
          {!hasCompanySelection && confirmCloseDelete && (
            <div className="sideas-confirm-inline">
              <span>Permanently close &amp; delete?</span>
              <button
                type="button"
                className="sideas-remove-btn"
                onClick={handleCloseAndDelete}
                disabled={deletingProject}
              >
                {deletingProject ? 'Deleting...' : 'Confirm Delete'}
              </button>
              <button
                type="button"
                className="sideas-secondary-btn sideas-btn-sm"
                onClick={() => setConfirmCloseDelete(false)}
                disabled={deletingProject}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {publishError && (
        <div className="sideas-alert sideas-alert--error">{publishError}</div>
      )}
      {publishMsg && (
        <div className="sideas-alert sideas-alert--success">{publishMsg}</div>
      )}

      {/* Hero Header Card */}
      <div className="sideas-hero-card">
        <div className="sideas-hero-top">
          <div className="sideas-hero-badges">
            <span className="sideas-eyebrow">Mentored Project Workspace</span>
            {idea.domain && (
              <span className="sideas-domain-chip">{idea.domain}</span>
            )}
          </div>
          <span className="sideas-status-pill sideas-status-pill--selected">
            {(idea.status || 'SELECTED').toUpperCase()}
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
            <span className="sideas-meta-label">Assigned On</span>
            <strong className="sideas-meta-value">
              {new Date(idea.assignedAt || idea.created_at).toLocaleString([], {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </strong>
          </div>
          <div className="sideas-meta-item">
            <span className="sideas-meta-label">Investor Interest</span>
            <strong className="sideas-meta-value">
              {investorInterests.length}{' '}
              {investorInterests.length === 1 ? 'Company' : 'Companies'}
            </strong>
          </div>
        </div>
      </div>

      <div className="sideas-sections-stack">
        {/* 1. Problem & Solution */}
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

        {/* 2. Drive Links */}
        <section className="sideas-section-card">
          <div className="sideas-section-header">
            <div>
              <span className="sideas-section-kicker">Deliverables</span>
              <h3>Presentation &amp; Explainer Video</h3>
            </div>
          </div>
          <div className="sideas-attachments-grid">
            <div className="sideas-drive-card">
              <div className="sideas-drive-card-body">
                <span className="sideas-drive-type">PITCH DECK (PDF)</span>
                <strong>Pitch Slides</strong>
                <span className="sideas-drive-url">
                  {pptAttachment?.file_url || 'No pitch deck link attached'}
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
                <strong>Explainer Video</strong>
                <span className="sideas-drive-url">
                  {videoAttachment?.file_url || 'No video link attached'}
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

        {/* 3. Team Members & Contact */}
        <section className="sideas-section-card">
          <div className="sideas-section-header">
            <div>
              <span className="sideas-section-kicker">
                Team Contacts ({teamMembers.length})
              </span>
              <h3>{teamName}</h3>
            </div>
          </div>
          <div className="sideas-members-list">
            {teamMembers.map((m) => {
              const isMemberLead =
                m.student_id === idea.teams?.lead_id ||
                m.member_role === 'Team Lead';
              const u = m.students?.users;
              const subject = encodeURIComponent(
                `[Idea Lab Hub] Mentor Guidance for "${idea.title}"`
              );
              return (
                <div
                  key={m.id}
                  className={`sideas-member-chip ${
                    isMemberLead ? 'sideas-member-chip--lead' : ''
                  }`}
                >
                  <div>
                    <strong>{u?.name || 'Student'}</strong>
                    <span>
                      {m.students?.usn ? `${m.students.usn}` : ''}
                      {m.students?.branch ? ` • ${m.students.branch}` : ''}
                      {m.students?.college ? ` • ${m.students.college}` : ''}
                    </span>
                    <span>
                      Email: {u?.email || 'Not shared'}
                      {u?.phone ? ` • Phone: ${u.phone}` : ''}
                    </span>
                  </div>
                  <div className="sideas-member-actions">
                    <span
                      className={
                        isMemberLead
                          ? 'sideas-team-pill'
                          : 'sideas-status-pill sideas-status-pill--selected'
                      }
                    >
                      {isMemberLead ? 'Team Lead' : 'Member'}
                    </span>
                    {u?.phone && (
                      <a
                        href={`tel:${u.phone}`}
                        className="sideas-secondary-btn sideas-btn-sm"
                        style={{ textDecoration: 'none' }}
                      >
                        Call
                      </a>
                    )}
                    {u?.email && (
                      <>
                        <button
                          type="button"
                          className="sideas-secondary-btn sideas-btn-sm"
                          onClick={() => handleCopyEmail(u.email)}
                        >
                          {copiedEmail === u.email ? 'Copied ✓' : 'Copy Email'}
                        </button>
                        <a
                          href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                            u.email
                          )}&su=${subject}`}
                          target="_blank"
                          rel="noreferrer"
                          className="sideas-link-btn"
                        >
                          Email ↗
                        </a>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. Reviewer Remarks */}
        {reviews.length > 0 && (
          <section className="sideas-section-card">
            <div className="sideas-section-header">
              <div>
                <span className="sideas-section-kicker">Evaluation</span>
                <h3>Reviewer Remarks</h3>
              </div>
            </div>
            <div className="sideas-reviews-list">
              {reviews.map((rev) => (
                <div key={rev.id} className="sideas-review-card">
                  <div className="sideas-review-top">
                    <span className="sideas-status-pill sideas-status-pill--selected">
                      {rev.status}
                    </span>
                    <small>
                      {new Date(rev.reviewed_at).toLocaleDateString()}
                    </small>
                  </div>
                  <p>{rev.remarks || 'No remarks provided.'}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 5. Investor Interest */}
        {investorInterests.length > 0 && (
          <section className="sideas-section-card">
            <div className="sideas-section-header">
              <div>
                <span className="sideas-section-kicker">
                  Industry &amp; Funding
                </span>
                <h3>Interested Companies ({investorInterests.length})</h3>
              </div>
            </div>
            <div className="sideas-members-list">
              {investorInterests.map((item) => (
                <div key={item.id} className="sideas-member-chip">
                  <div>
                    <strong>
                      {item.organizations?.org_name || 'Organization'}
                    </strong>
                    <span>
                      {item.organizations?.org_type || 'Company'}
                      {item.organizations?.industry
                        ? ` • ${item.organizations.industry}`
                        : ''}
                    </span>
                    {item.message && <span>Message: {item.message}</span>}
                    {item.organizations?.users?.email && (
                      <span>
                        Contact: {item.organizations.users.name} (
                        {item.organizations.users.email}
                        {item.organizations.users.phone
                          ? ` • ${item.organizations.users.phone}`
                          : ''}
                        )
                      </span>
                    )}
                  </div>
                  <span className="sideas-status-pill sideas-status-pill--selected">
                    {(item.interest_type || 'INTERESTED').replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 6. Real-Time Chat (Team Lead & Interested Companies) */}
        <section ref={chatSectionRef} className="sideas-section-card">
          <div className="sideas-section-header">
            <div>
              <span className="sideas-section-kicker">Real-Time Messaging</span>
              <h3>Message Team Lead &amp; Companies</h3>
            </div>
            {investorInterests.length > 0 && (
              <div className="sideas-phase-tabs" style={{ marginBottom: 0 }}>
                <button
                  type="button"
                  className={`sideas-phase-tab ${
                    activeChatKey === 'MENTOR_LEAD' ? 'is-active' : ''
                  }`}
                  onClick={() => setActiveChatKey('MENTOR_LEAD')}
                >
                  Team Lead Chat
                </button>
                {investorInterests.map((item) => {
                  const key = `ORG:${item.organizations?.id}`;
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`sideas-phase-tab ${
                        activeChatKey === key ? 'is-active' : ''
                      }`}
                      onClick={() => setActiveChatKey(key)}
                    >
                      {item.organizations?.org_name || 'Company'}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {activeChatKey === 'MENTOR_LEAD' ? (
            <InlineChatBox
              ideaId={idea.id}
              channelType="MENTOR_LEAD"
              currentUserId={userProfile?.id}
              currentRole="mentor"
              title="Mentor ↔ Team Lead Chat"
              subtitle={`Direct channel with ${teamName} Team Lead`}
            />
          ) : (
            (() => {
              const selectedOrgId = Number(activeChatKey.replace('ORG:', ''));
              const org = investorInterests.find(
                (i) => i.organizations?.id === selectedOrgId
              )?.organizations;
              return (
                <InlineChatBox
                  ideaId={idea.id}
                  channelType="INVESTOR_MENTOR"
                  orgId={selectedOrgId}
                  currentUserId={userProfile?.id}
                  currentRole="mentor"
                  title={`Company ↔ Mentor: ${org?.org_name || 'Company'}`}
                  subtitle={`Direct channel with ${org?.org_name || 'Company'}`}
                />
              );
            })()
          )}
        </section>
      </div>
    </div>
  );
}

export default MentorIdeaDetail;
