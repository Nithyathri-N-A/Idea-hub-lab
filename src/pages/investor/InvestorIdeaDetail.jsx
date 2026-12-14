import { useState } from 'react';
import CustomSelect from '../../components/CustomSelect';
import InlineChatBox from '../../components/InlineChatBox';
import {
  removeInvestorInterest,
  saveInvestorInterest,
} from '../../services/investorService';

function InvestorIdeaDetail({
  idea,
  userProfile,
  orgProfile,
  onCompleteProfile,
  onUpdated,
  onBack,
}) {
  const existingInterest = idea.myInterest;
  const [interestType, setInterestType] = useState(
    existingInterest?.interest_type || 'FUNDING_INTEREST'
  );
  const [message, setMessage] = useState(existingInterest?.message || '');
  const [busy, setBusy] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleCopyEmail = async (email) => {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(email);
      setTimeout(() => setCopiedEmail(''), 2200);
    } catch {
      // Fallback
      window.prompt('Copy email address:', email);
    }
  };

  const teamName = idea.teams?.team_name || 'Team';
  const teamMembers = idea.teams?.team_members || [];
  const attachments = idea.idea_attachments || [];
  const assignments = idea.mentor_assignments || [];

  const pptAttachment = attachments.find((a) => a.file_type === 'PPT_PDF');
  const videoAttachment = attachments.find(
    (a) => a.file_type === 'EXPLAINER_VIDEO'
  );

  const handleSaveInterest = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!orgProfile?.id) {
      setError('Complete your Company Profile first to select this idea.');
      return;
    }
    setBusy(true);
    try {
      await saveInvestorInterest({
        orgId: orgProfile.id,
        ideaId: idea.id,
        interestType,
        message,
      });
      if (onUpdated) await onUpdated();
      setNotice(
        existingInterest
          ? 'Your selection & message were updated!'
          : 'Idea selected! Your interest & message have been saved for the team and mentors.'
      );
    } catch (err) {
      setError(err.message || 'Could not save your interest.');
    } finally {
      setBusy(false);
    }
  };

  const handleWithdraw = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await removeInvestorInterest({
        orgId: orgProfile.id,
        ideaId: idea.id,
      });
      setMessage('');
      if (onUpdated) await onUpdated();
      setNotice('Selection removed.');
    } catch (err) {
      setError(err.message || 'Could not remove selection.');
    } finally {
      setBusy(false);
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
          ← Back to Published Ideas
        </button>

        {existingInterest && (
          <span className="sideas-status-pill sideas-status-pill--selected">
            SELECTED BY YOUR COMPANY
          </span>
        )}
      </div>

      {/* Hero Header Card */}
      <div className="sideas-hero-card">
        <div className="sideas-hero-top">
          <div className="sideas-hero-badges">
            <span className="sideas-eyebrow">Published Innovation</span>
            {idea.domain && (
              <span className="sideas-domain-chip">{idea.domain}</span>
            )}
          </div>
          <span className="sideas-status-pill sideas-status-pill--selected">
            PUBLISHED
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
            <span className="sideas-meta-label">Assigned Mentors</span>
            <strong className="sideas-meta-value">{assignments.length}</strong>
          </div>
          <div className="sideas-meta-item">
            <span className="sideas-meta-label">Published / Updated</span>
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

        {/* 2. Pitch Slides & Video */}
        <section className="sideas-section-card">
          <div className="sideas-section-header">
            <div>
              <span className="sideas-section-kicker">Deliverables</span>
              <h3>Pitch Deck &amp; Explainer Video</h3>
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

        {/* 3. Project Mentors & Team Lead Contact */}
        <section className="sideas-section-card">
          <div className="sideas-section-header">
            <div>
              <span className="sideas-section-kicker">
                Project Contacts • {assignments.length}{' '}
                {assignments.length === 1 ? 'Mentor' : 'Mentors'}
              </span>
              <h3>Connect with Project Mentors &amp; Team Lead</h3>
            </div>
          </div>

          <div className="sideas-sections-stack">
            <div>
              <span className="sideas-list-subtitle">Project Mentors</span>
              {assignments.length === 0 ? (
                <div
                  className="sideas-readonly-banner"
                  style={{ marginTop: '0.5rem' }}
                >
                  No mentor has been assigned to this project yet. You can
                  contact the Team Lead below or express interest.
                </div>
              ) : (
                <div
                  className="sideas-members-list"
                  style={{ marginTop: '0.5rem' }}
                >
                  {assignments.map((a) => {
                    const mentorUser = a.mentors?.users;
                    const emailSubject = encodeURIComponent(
                      `[Idea Lab Hub] ${orgProfile?.org_name || 'Company'} Interest in "${idea.title}"`
                    );
                    return (
                      <div key={a.id} className="sideas-member-chip">
                        <div>
                          <strong>{mentorUser?.name || 'Mentor'}</strong>
                          <span>
                            {a.mentors?.designation || 'Mentor'}
                            {a.mentors?.organization
                              ? ` • ${a.mentors.organization}`
                              : ''}
                            {a.mentors?.field ? ` • ${a.mentors.field}` : ''}
                          </span>
                          <span>
                            Email: {mentorUser?.email || 'Not shared'}
                            {mentorUser?.phone
                              ? ` • Phone: ${mentorUser.phone}`
                              : ''}
                          </span>
                        </div>
                        <div className="sideas-member-actions">
                          {a.mentors?.linkedin && (
                            <a
                              href={a.mentors.linkedin}
                              target="_blank"
                              rel="noreferrer"
                              className="sideas-secondary-btn sideas-btn-sm"
                              style={{ textDecoration: 'none' }}
                            >
                              LinkedIn ↗
                            </a>
                          )}
                          {mentorUser?.phone && (
                            <a
                              href={`tel:${mentorUser.phone}`}
                              className="sideas-secondary-btn sideas-btn-sm"
                              style={{ textDecoration: 'none' }}
                            >
                              Call Mentor
                            </a>
                          )}
                          {mentorUser?.email && (
                            <>
                              <button
                                type="button"
                                className="sideas-secondary-btn sideas-btn-sm"
                                onClick={() =>
                                  handleCopyEmail(mentorUser.email)
                                }
                              >
                                {copiedEmail === mentorUser.email
                                  ? 'Copied ✓'
                                  : 'Copy Email'}
                              </button>
                              <a
                                href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                                  mentorUser.email
                                )}&su=${emailSubject}`}
                                target="_blank"
                                rel="noreferrer"
                                className="sideas-link-btn"
                              >
                                Email Mentor ↗
                              </a>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <span className="sideas-list-subtitle">Team Lead Contact</span>
              <div
                className="sideas-members-list"
                style={{ marginTop: '0.5rem' }}
              >
                {teamMembers
                  .filter(
                    (m) =>
                      m.student_id === idea.teams?.lead_id ||
                      m.member_role === 'Team Lead'
                  )
                  .map((lead) => {
                    const leadUser = lead.students?.users;
                    const leadSubject = encodeURIComponent(
                      `[Idea Lab Hub] ${orgProfile?.org_name || 'Company'} Inquiry for "${idea.title}"`
                    );
                    return (
                      <div
                        key={`lead-${lead.id}`}
                        className="sideas-member-chip sideas-member-chip--lead"
                      >
                        <div>
                          <strong>{leadUser?.name || 'Team Lead'}</strong>
                          <span>
                            Team Lead • {teamName}
                            {lead.students?.branch
                              ? ` • ${lead.students.branch}`
                              : ''}
                            {lead.students?.college
                              ? ` • ${lead.students.college}`
                              : ''}
                          </span>
                          <span>
                            Email: {leadUser?.email || 'Not shared'}
                            {leadUser?.phone
                              ? ` • Phone: ${leadUser.phone}`
                              : ''}
                          </span>
                        </div>
                        <div className="sideas-member-actions">
                          {leadUser?.phone && (
                            <a
                              href={`tel:${leadUser.phone}`}
                              className="sideas-secondary-btn sideas-btn-sm"
                              style={{ textDecoration: 'none' }}
                            >
                              Call Lead
                            </a>
                          )}
                          {leadUser?.email && (
                            <>
                              <button
                                type="button"
                                className="sideas-secondary-btn sideas-btn-sm"
                                onClick={() => handleCopyEmail(leadUser.email)}
                              >
                                {copiedEmail === leadUser.email
                                  ? 'Copied ✓'
                                  : 'Copy Email'}
                              </button>
                              <a
                                href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                                  leadUser.email
                                )}&su=${leadSubject}`}
                                target="_blank"
                                rel="noreferrer"
                                className="sideas-link-btn"
                              >
                                Email Team Lead ↗
                              </a>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </section>

        {/* 4. Student Team Roster */}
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
                      {m.students?.branch ? `${m.students.branch} • ` : ''}
                      {m.students?.college || ''}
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

        {/* 5. Select Idea / Express Interest */}
        <section className="sideas-section-card">
          <div className="sideas-section-header">
            <div>
              <span className="sideas-section-kicker">Partnership</span>
              <h3>Select Idea &amp; Message Mentors / Team</h3>
            </div>
            {existingInterest && (
              <span className="sideas-status-pill sideas-status-pill--selected">
                {existingInterest.interest_type.replace('_', ' ')}
              </span>
            )}
          </div>

          {!orgProfile?.id ? (
            <div className="sideas-edit-stack">
              <div className="sideas-readonly-banner" style={{ marginTop: 0 }}>
                Complete your Investor / Company profile before selecting ideas
                or sending partnership messages.
              </div>
              {onCompleteProfile && (
                <div>
                  <button
                    type="button"
                    className="sideas-primary-btn"
                    onClick={onCompleteProfile}
                  >
                    Complete Company Profile →
                  </button>
                </div>
              )}
            </div>
          ) : (
            <form className="sideas-edit-stack" onSubmit={handleSaveInterest}>
              <div className="sideas-field">
                <label>Interest Type</label>
                <CustomSelect
                  value={interestType}
                  onChange={(val) => setInterestType(val)}
                  options={[
                    {
                      value: 'FUNDING_INTEREST',
                      label: 'Funding / Investment Interest',
                    },
                    {
                      value: 'COLLABORATION',
                      label: 'Industry Collaboration / Pilot',
                    },
                    {
                      value: 'MENTOR_CONTACT',
                      label: 'Request Mentor Discussion',
                    },
                  ]}
                />
              </div>

              <div className="sideas-field">
                <label htmlFor="investor-msg">
                  Message for Project Mentors &amp; Team (optional)
                </label>
                <textarea
                  id="investor-msg"
                  rows={3}
                  placeholder="Share what excites your company about this project, funding/pilot scope, or preferred meeting times..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>

              {error && (
                <div className="sideas-alert sideas-alert--error">{error}</div>
              )}
              {notice && (
                <div className="sideas-alert sideas-alert--success">
                  {notice}
                </div>
              )}

              <div className="sideas-edit-actions">
                {existingInterest ? (
                  <button
                    type="button"
                    className="sideas-remove-btn"
                    onClick={handleWithdraw}
                    disabled={busy}
                  >
                    Remove Selection
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  className="sideas-primary-btn"
                  disabled={busy}
                >
                  {busy
                    ? 'Saving...'
                    : existingInterest
                      ? 'Update Selection & Message'
                      : 'Select Idea & Send Interest'}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* 6. Real-Time Chat with Project Mentors */}
        {orgProfile?.id && assignments.length > 0 && (
          <section className="sideas-section-card">
            <div className="sideas-section-header">
              <div>
                <span className="sideas-section-kicker">Real-Time Messaging</span>
                <h3>Chat with Project Mentors</h3>
              </div>
            </div>
            <InlineChatBox
              ideaId={idea.id}
              channelType="INVESTOR_MENTOR"
              orgId={orgProfile.id}
              currentUserId={userProfile?.id}
              currentRole="investor"
              title={`${orgProfile.org_name} ↔ Project Mentors`}
              subtitle={`Discuss "${idea.title}" directly with assigned mentors`}
            />
          </section>
        )}
      </div>
    </div>
  );
}

export default InvestorIdeaDetail;
