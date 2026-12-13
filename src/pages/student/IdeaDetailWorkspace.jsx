import { useEffect, useState } from 'react';
import CustomSelect from '../../components/CustomSelect';
import {
  createDraftTeamAndIdea,
  deleteIdeaByLead,
  inviteMemberToExistingTeam,
  lookupStudentByEmail,
  reinviteTeamMember,
  removeAcceptedTeamMember,
  removeTeamInvitation,
  saveIdeaAttachmentsStep,
  saveIdeaDetailsStep,
  submitDraftIdea,
  updateTeamName,
} from '../../services/studentIdeasService';
import { isValidOptionalUrl } from '../../utils/profileValidation';

const DOMAIN_OPTIONS = [
  'AI & Automation',
  'CleanTech & IoT',
  'HealthTech',
  'EdTech',
  'FinTech',
  'AgriTech',
  'Smart Campus',
  'Social Impact',
  'Other',
];

const PHASES = [
  { id: 'team', label: '1. Team & Invitations' },
  { id: 'overview', label: '2. Idea Overview & Files' },
  { id: 'review', label: '3. Review Status' },
  { id: 'mentorship', label: '4. Selection & Mentors' },
  { id: 'prototyping', label: '5. Prototyping & Files' },
];

function IdeaDetailWorkspace({
  idea,
  userProfile,
  studentProfile,
  onIdeaCreated,
  onIdeaUpdated,
  onIdeaDeleted,
  onBack,
}) {
  const isNewDraft = !idea?.id;
  const [activePhase, setActivePhase] = useState(isNewDraft ? 'team' : 'overview');

  const teamId = idea?.teams?.id || null;
  const teamName = idea?.teams?.team_name || '';
  const isLead = isNewDraft || idea?.teams?.lead_id === studentProfile?.id;
  const isSubmitted = Boolean(idea?.is_submitted);
  const isReviewed = Boolean(idea?.is_reviewed);
  const canEdit = isLead && !isReviewed;

  const teamMembers = idea?.teams?.team_members || [];
  const invitations = (idea?.teams?.join_requests || []).filter(
    (inv) => inv.status !== 'ACCEPTED'
  );
  const reviews = idea?.idea_reviews || [];
  const attachments = idea?.idea_attachments || [];
  const status = (
    idea?.status || (isSubmitted ? 'PENDING' : 'DRAFT')
  ).toUpperCase();
  const isSelected = status === 'SELECTED';

  const pptAttachment = attachments.find((a) => a.file_type === 'PPT_PDF');
  const videoAttachment = attachments.find(
    (a) => a.file_type === 'EXPLAINER_VIDEO'
  );

  // Team creation / rename / staged invites (for new draft)
  const [editingTeam, setEditingTeam] = useState(isNewDraft);
  const [teamNameDraft, setTeamNameDraft] = useState(teamName);
  const [stagedMembers, setStagedMembers] = useState([]);
  const [lookingUp, setLookingUp] = useState(false);

  // Idea Details edit state
  const [editingDetails, setEditingDetails] = useState(false);
  const [titleDraft, setTitleDraft] = useState(
    idea?.title && idea.title !== 'Untitled Draft Idea' ? idea.title : ''
  );
  const [domainDraft, setDomainDraft] = useState(idea?.domain || '');
  const [problemDraft, setProblemDraft] = useState(idea?.problem || '');
  const [descriptionDraft, setDescriptionDraft] = useState(
    idea?.description || ''
  );
  const [solutionDraft, setSolutionDraft] = useState(idea?.solution || '');

  // Drive Links edit state
  const [editingLinks, setEditingLinks] = useState(false);
  const [pptDraft, setPptDraft] = useState(pptAttachment?.file_url || '');
  const [videoDraft, setVideoDraft] = useState(
    videoAttachment?.file_url || ''
  );

  // Team invite input
  const [inviteEmail, setInviteEmail] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busyId, setBusyId] = useState(null);

  // Contextual per-section alerts
  const [topbarError, setTopbarError] = useState('');
  const [topbarMsg, setTopbarMsg] = useState('');
  const [detailsError, setDetailsError] = useState('');
  const [detailsMsg, setDetailsMsg] = useState('');
  const [linksError, setLinksError] = useState('');
  const [linksMsg, setLinksMsg] = useState('');
  const [teamError, setTeamError] = useState('');
  const [teamMsg, setTeamMsg] = useState('');
  const [inviteError, setInviteError] = useState('');

  // Sync draft inputs when idea updates via Realtime
  useEffect(() => {
    if (!idea?.id) return;
    if (!editingTeam) setTeamNameDraft(idea.teams?.team_name || '');
  }, [idea?.id, idea?.teams?.team_name, editingTeam]);

  useEffect(() => {
    if (!editingDetails && idea) {
      setTitleDraft(
        idea.title && idea.title !== 'Untitled Draft Idea' ? idea.title : ''
      );
      setDomainDraft(idea.domain || '');
      setProblemDraft(idea.problem || '');
      setDescriptionDraft(idea.description || '');
      setSolutionDraft(idea.solution || '');
    }
  }, [idea, editingDetails]);

  useEffect(() => {
    if (!editingLinks) {
      setPptDraft(pptAttachment?.file_url || '');
      setVideoDraft(videoAttachment?.file_url || '');
    }
  }, [pptAttachment?.file_url, videoAttachment?.file_url, editingLinks]);

  const detailsDirty =
    editingDetails &&
    (titleDraft !==
      (idea?.title && idea.title !== 'Untitled Draft Idea' ? idea.title : '') ||
      domainDraft !== (idea?.domain || '') ||
      problemDraft !== (idea?.problem || '') ||
      descriptionDraft !== (idea?.description || '') ||
      solutionDraft !== (idea?.solution || ''));

  const linksDirty =
    editingLinks &&
    (pptDraft !== (pptAttachment?.file_url || '') ||
      videoDraft !== (videoAttachment?.file_url || ''));

  const teamDirty = isNewDraft
    ? teamNameDraft.trim().length > 0 || stagedMembers.length > 0
    : editingTeam && teamNameDraft.trim() !== (teamName || '').trim();

  const handleAddStagedOrInvite = async () => {
    setInviteError('');
    setTeamMsg('');
    const trimmed = inviteEmail.trim().toLowerCase();
    if (!trimmed) {
      setInviteError('Enter a teammate email address.');
      return;
    }
    if (trimmed === userProfile?.email?.toLowerCase()) {
      setInviteError('You are already included as the Team Lead.');
      return;
    }

    if (isNewDraft) {
      if (stagedMembers.some((m) => m.email.toLowerCase() === trimmed)) {
        setInviteError('This teammate is already added.');
        return;
      }
      setLookingUp(true);
      try {
        const studentInfo = await lookupStudentByEmail(trimmed);
        setStagedMembers((prev) => [...prev, studentInfo]);
        setInviteEmail('');
      } catch (err) {
        setInviteError(err.message || 'Could not find student with that email.');
      } finally {
        setLookingUp(false);
      }
      return;
    }

    setBusyId('new-invite');
    try {
      const invited = await inviteMemberToExistingTeam({
        teamId,
        email: inviteEmail,
        leadStudentId: studentProfile?.id,
      });
      setInviteEmail('');
      if (onIdeaUpdated) await onIdeaUpdated(idea.id);
      setTeamMsg(`Invitation sent to ${invited.name}!`);
    } catch (err) {
      setInviteError(err.message || 'Could not send invitation.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveNewTeamAndDraft = async () => {
    setTeamError('');
    setTeamMsg('');
    if (!teamNameDraft.trim()) {
      setTeamError('Team Name is required (even for solo submissions).');
      return;
    }
    setBusyId('save-team');
    try {
      const { idea: createdIdea } = await createDraftTeamAndIdea({
        teamName: teamNameDraft,
        members: stagedMembers,
        leadStudentId: studentProfile?.id,
      });
      const savedName = teamNameDraft.trim();
      const hadInvites = stagedMembers.length > 0;
      if (onIdeaCreated) await onIdeaCreated(createdIdea.id);
      setStagedMembers([]);
      setTeamNameDraft(savedName);
      setEditingTeam(false);
      setTeamMsg(
        hadInvites
          ? 'Team saved and invitations sent to your teammates!'
          : 'Draft team saved! You can now fill in Idea Overview.'
      );
    } catch (err) {
      setTeamError(err.message || 'Failed to save team.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveTeamName = async () => {
    setTeamError('');
    setTeamMsg('');
    setBusyId('save-team');
    try {
      await updateTeamName({
        ideaId: idea.id,
        teamId,
        teamName: teamNameDraft,
        leadStudentId: studentProfile?.id,
      });
      setEditingTeam(false);
      if (onIdeaUpdated) await onIdeaUpdated(idea.id);
      setTeamMsg('Team name updated!');
    } catch (err) {
      setTeamError(err.message || 'Failed to update team name.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveDetails = async () => {
    setDetailsError('');
    setDetailsMsg('');
    setBusyId('save-details');
    try {
      await saveIdeaDetailsStep({
        ideaId: idea.id,
        leadStudentId: studentProfile?.id,
        title: titleDraft,
        domain: domainDraft,
        problem: problemDraft,
        description: descriptionDraft,
        solution: solutionDraft,
      });
      setEditingDetails(false);
      if (onIdeaUpdated) await onIdeaUpdated(idea.id);
      setDetailsMsg('Idea details saved!');
    } catch (err) {
      setDetailsError(err.message || 'Failed to save idea details.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveLinks = async () => {
    setLinksError('');
    setLinksMsg('');
    if (pptDraft.trim() && !isValidOptionalUrl(pptDraft)) {
      setLinksError('Please enter a valid URL for Pitch Slides.');
      return;
    }
    if (videoDraft.trim() && !isValidOptionalUrl(videoDraft)) {
      setLinksError('Please enter a valid URL for Explainer Video.');
      return;
    }
    setBusyId('save-links');
    try {
      await saveIdeaAttachmentsStep({
        ideaId: idea.id,
        leadStudentId: studentProfile?.id,
        pptDriveUrl: pptDraft,
        videoDriveUrl: videoDraft,
      });
      setEditingLinks(false);
      if (onIdeaUpdated) await onIdeaUpdated(idea.id);
      setLinksMsg('Drive links updated!');
    } catch (err) {
      setLinksError(err.message || 'Failed to save Drive links.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitDraft = async () => {
    setTopbarError('');
    setTopbarMsg('');
    setBusyId('submit-draft');
    try {
      await submitDraftIdea({
        ideaId: idea.id,
        leadStudentId: studentProfile?.id,
      });
      if (onIdeaUpdated) await onIdeaUpdated(idea.id);
      setTopbarMsg('Idea submitted for review!');
    } catch (err) {
      setTopbarError(err.message || 'Could not submit idea.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteIdea = async () => {
    setTopbarError('');
    setTopbarMsg('');
    setBusyId('delete-idea');
    try {
      await deleteIdeaByLead({
        ideaId: idea.id,
        leadStudentId: studentProfile?.id,
      });
      if (onIdeaDeleted) {
        await onIdeaDeleted(idea.id);
      } else if (onBack) {
        onBack();
      }
    } catch (err) {
      setTopbarError(err.message || 'Could not delete idea.');
      setConfirmDelete(false);
    } finally {
      setBusyId(null);
    }
  };

  const handleReinvite = async (requestId) => {
    setTeamError('');
    setTeamMsg('');
    setBusyId(requestId);
    try {
      await reinviteTeamMember(requestId, studentProfile?.id);
      if (onIdeaUpdated) await onIdeaUpdated(idea.id);
      setTeamMsg('Invitation re-sent!');
    } catch (err) {
      setTeamError(err.message || 'Failed to reinvite.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveInvite = async (requestId) => {
    setTeamError('');
    setTeamMsg('');
    setBusyId(requestId);
    try {
      await removeTeamInvitation(requestId, studentProfile?.id);
      if (onIdeaUpdated) await onIdeaUpdated(idea.id);
      setTeamMsg('Invitation removed.');
    } catch (err) {
      setTeamError(err.message || 'Failed to remove invitation.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveAcceptedMember = async (memberStudentId) => {
    setTeamError('');
    setTeamMsg('');
    setBusyId(`mem-${memberStudentId}`);
    try {
      await removeAcceptedTeamMember({
        ideaId: idea.id,
        teamId,
        memberStudentId,
        leadStudentId: studentProfile?.id,
      });
      if (onIdeaUpdated) await onIdeaUpdated(idea.id);
      setTeamMsg('Team member removed.');
    } catch (err) {
      setTeamError(err.message || 'Failed to remove member.');
    } finally {
      setBusyId(null);
    }
  };

  const statusPillClass = isReviewed
    ? 'sideas-status-pill--selected'
    : !isSubmitted
      ? 'sideas-status-pill--draft'
      : `sideas-status-pill--${status.toLowerCase()}`;

  const statusLabel = isNewDraft
    ? 'NEW DRAFT'
    : isReviewed
      ? `REVIEWED (${status})`
      : !isSubmitted
        ? 'DRAFT (NOT SUBMITTED)'
        : status;

  return (
    <div className="sideas-workspace">
      <div className="sideas-workspace-topbar">
        <button
          type="button"
          className="sideas-secondary-btn"
          onClick={onBack}
        >
          ← Back to My Ideas
        </button>

        {!isNewDraft && (
          <div className="sideas-topbar-actions">
            {!isSubmitted && canEdit && (
              <button
                type="button"
                className="sideas-primary-btn"
                onClick={handleSubmitDraft}
                disabled={busyId === 'submit-draft'}
              >
                {busyId === 'submit-draft' ? 'Submitting...' : 'Submit Idea'}
              </button>
            )}
            {canEdit && !confirmDelete && (
              <button
                type="button"
                className="sideas-remove-btn"
                onClick={() => setConfirmDelete(true)}
                disabled={busyId === 'delete-idea'}
              >
                Delete Idea
              </button>
            )}
            {canEdit && confirmDelete && (
              <>
                <button
                  type="button"
                  className="sideas-remove-btn"
                  onClick={handleDeleteIdea}
                  disabled={busyId === 'delete-idea'}
                >
                  {busyId === 'delete-idea' ? 'Deleting...' : 'Confirm Delete'}
                </button>
                <button
                  type="button"
                  className="sideas-secondary-btn sideas-btn-sm"
                  onClick={() => setConfirmDelete(false)}
                  disabled={busyId === 'delete-idea'}
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {topbarError && (
        <div className="sideas-alert sideas-alert--error">{topbarError}</div>
      )}
      {topbarMsg && (
        <div className="sideas-alert sideas-alert--success">{topbarMsg}</div>
      )}

      {/* Hero Header Card */}
      <div className="sideas-hero-card">
        <div className="sideas-hero-top">
          <div className="sideas-hero-badges">
            <span className="sideas-eyebrow">
              {isNewDraft
                ? 'New Idea Workspace'
                : isSubmitted
                  ? 'Submitted Idea Workspace'
                  : 'Draft Idea Workspace'}
            </span>
            {idea?.domain && (
              <span className="sideas-domain-chip">{idea.domain}</span>
            )}
          </div>
          <span className={`sideas-status-pill ${statusPillClass}`}>
            {statusLabel}
          </span>
        </div>

        <h1 className="sideas-hero-title">
          {idea?.title || 'Create Your Team & Idea'}
        </h1>
        <div className="sideas-hero-meta-grid">
          <div className="sideas-meta-item">
            <span className="sideas-meta-label">Team</span>
            <strong className="sideas-meta-value">
              {teamName || 'Not saved yet'}
            </strong>
          </div>
          {!isNewDraft && (
            <>
              <div className="sideas-meta-item">
                <span className="sideas-meta-label">Members</span>
                <strong className="sideas-meta-value">
                  {teamMembers.length}
                </strong>
              </div>
              <div className="sideas-meta-item">
                <span className="sideas-meta-label">Created</span>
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
                  {new Date(
                    idea.updated_at || idea.created_at
                  ).toLocaleString([], {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </strong>
              </div>
            </>
          )}
        </div>

        {isReviewed && (
          <div className="sideas-lock-banner">
            Review complete — this idea is locked and no further changes are
            allowed.
          </div>
        )}
        {!isReviewed && !isLead && (
          <div className="sideas-readonly-banner">
            View Only — Only the Team Lead can edit, invite/remove members, or
            submit this idea.
          </div>
        )}
      </div>

      {/* Separate Team & Idea Overview Tabs */}
      <div className="sideas-phase-tabs">
        {PHASES.map((phase) => {
          const lockedUntilTeamSaved = isNewDraft && phase.id !== 'team';
          return (
            <button
              key={phase.id}
              type="button"
              className={`sideas-phase-tab ${activePhase === phase.id ? 'is-active' : ''
                }`}
              disabled={lockedUntilTeamSaved}
              title={
                lockedUntilTeamSaved
                  ? 'Save your team first to unlock this tab'
                  : phase.label
              }
              onClick={() => setActivePhase(phase.id)}
            >
              {phase.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: TEAM & INVITATIONS */}
      {activePhase === 'team' && (
        <section className="sideas-section-card">
          <div className="sideas-section-header">
            <div>
              <span className="sideas-section-kicker">
                {isNewDraft
                  ? 'Step 1 • Create Team'
                  : `Real-Time Team Roster (${teamMembers.length + invitations.length})`}
              </span>
              <h3>{isNewDraft ? 'Team Creation & Invitations' : teamName}</h3>
            </div>
            <div className="sideas-section-actions">
              {!isNewDraft && canEdit && !editingTeam && (
                <button
                  type="button"
                  className="sideas-secondary-btn sideas-btn-sm"
                  onClick={() => {
                    setTeamMsg('');
                    setTeamError('');
                    setEditingTeam(true);
                  }}
                >
                  Rename Team
                </button>
              )}
            </div>
          </div>

          {isNewDraft ? (
            <div className="sideas-step-body">
              <div className="sideas-field">
                <label htmlFor="new-team-name">Team Name *</label>
                <input
                  id="new-team-name"
                  type="text"
                  placeholder="e.g., Campus Innovators (required even for solo)"
                  value={teamNameDraft}
                  onChange={(e) => {
                    setTeamNameDraft(e.target.value);
                    if (teamError) setTeamError('');
                  }}
                />
              </div>

              <div className="sideas-field">
                <label>Team Lead (You)</label>
                <div className="sideas-member-chip sideas-member-chip--lead">
                  <div>
                    <strong>{userProfile?.name || 'Student'}</strong>
                    <span>
                      {userProfile?.email} •{' '}
                      {studentProfile?.usn || 'Profile linked'}
                    </span>
                  </div>
                  <span className="sideas-team-pill">Team Lead</span>
                </div>
              </div>

              <div className="sideas-field">
                <label htmlFor="new-member-email">
                  Invite Team Members by Email
                </label>
                <p className="sideas-hint">
                  Click <strong>Save Changes</strong> to create your draft and
                  notify invited teammates. Accepted teammates can view the
                  draft immediately.
                </p>
                <div className="sideas-invite-row">
                  <input
                    id="new-member-email"
                    type="email"
                    placeholder="teammate@college.edu"
                    value={inviteEmail}
                    onChange={(e) => {
                      setInviteEmail(e.target.value);
                      if (inviteError) setInviteError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddStagedOrInvite();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="sideas-secondary-btn"
                    onClick={handleAddStagedOrInvite}
                    disabled={lookingUp}
                  >
                    {lookingUp ? 'Checking...' : '+ Add'}
                  </button>
                </div>
                {inviteError && (
                  <span className="sideas-inline-error">{inviteError}</span>
                )}
              </div>

              {stagedMembers.length > 0 && (
                <div className="sideas-members-list">
                  <span className="sideas-list-subtitle">
                    Ready to notify on Save Changes ({stagedMembers.length})
                  </span>
                  {stagedMembers.map((m) => (
                    <div key={m.studentId} className="sideas-member-chip">
                      <div>
                        <strong>{m.name}</strong>
                        <span>
                          {m.email} • {m.usn}
                        </span>
                      </div>
                      <div className="sideas-member-actions">
                        <span className="sideas-status-pill sideas-status-pill--draft">
                          Unsaved Invite
                        </span>
                        <button
                          type="button"
                          className="sideas-remove-btn"
                          onClick={() =>
                            setStagedMembers((prev) =>
                              prev.filter((x) => x.studentId !== m.studentId)
                            )
                          }
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="sideas-footer-stack">
                {teamError && (
                  <div className="sideas-alert sideas-alert--error">
                    {teamError}
                  </div>
                )}
                {teamMsg && (
                  <div className="sideas-alert sideas-alert--success">
                    {teamMsg}
                  </div>
                )}
                <div className="sideas-wizard-footer">
                  <div className="sideas-save-group">
                    {teamDirty && (
                      <span className="sideas-unsaved-tag">
                        Unsaved changes — Save changes
                      </span>
                    )}
                    <button
                      type="button"
                      className="sideas-primary-btn"
                      onClick={handleSaveNewTeamAndDraft}
                      disabled={busyId === 'save-team'}
                    >
                      {busyId === 'save-team' ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {editingTeam && (
                <div
                  className="sideas-save-group"
                  style={{ marginBottom: '1rem' }}
                >
                  {teamDirty && (
                    <span className="sideas-unsaved-tag">
                      Unsaved changes — Save changes
                    </span>
                  )}
                  <div className="sideas-invite-row" style={{ width: '100%' }}>
                    <input
                      type="text"
                      value={teamNameDraft}
                      onChange={(e) => setTeamNameDraft(e.target.value)}
                    />
                    <button
                      type="button"
                      className="sideas-secondary-btn"
                      onClick={() => {
                        setTeamError('');
                        setEditingTeam(false);
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="sideas-primary-btn"
                      onClick={handleSaveTeamName}
                      disabled={busyId === 'save-team'}
                    >
                      {busyId === 'save-team' ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              )}

              {teamError && (
                <div className="sideas-alert sideas-alert--error">
                  {teamError}
                </div>
              )}
              {teamMsg && (
                <div className="sideas-alert sideas-alert--success">
                  {teamMsg}
                </div>
              )}

              <div className="sideas-members-list">
                {teamMembers.map((m) => {
                  const isMemberLead =
                    m.student_id === idea.teams?.lead_id ||
                    m.member_role === 'Team Lead';
                  return (
                    <div key={m.id} className="sideas-member-chip">
                      <div>
                        <strong>
                          {m.students?.users?.name || 'Team Member'}
                        </strong>
                        <span>
                          {m.students?.users?.email} • {m.students?.usn}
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
                        {canEdit && !isMemberLead && (
                          <button
                            type="button"
                            className="sideas-remove-btn"
                            onClick={() =>
                              handleRemoveAcceptedMember(m.student_id)
                            }
                            disabled={busyId === `mem-${m.student_id}`}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {invitations.map((inv) => {
                  const isRejected = inv.status === 'REJECTED';
                  return (
                    <div key={`inv-${inv.id}`} className="sideas-member-chip">
                      <div>
                        <strong>
                          {inv.students?.users?.name || 'Invited Student'}
                        </strong>
                        <span>
                          {inv.students?.users?.email} • {inv.students?.usn}
                        </span>
                      </div>
                      <div className="sideas-member-actions">
                        <span
                          className={`sideas-status-pill ${isRejected
                              ? 'sideas-status-pill--rejected'
                              : 'sideas-status-pill--pending'
                            }`}
                        >
                          {isRejected ? 'Rejected' : 'Pending'}
                        </span>
                        {canEdit && isRejected && (
                          <button
                            type="button"
                            className="sideas-secondary-btn sideas-btn-sm"
                            onClick={() => handleReinvite(inv.id)}
                            disabled={busyId === inv.id}
                          >
                            {busyId === inv.id ? 'Sending...' : 'Reinvite'}
                          </button>
                        )}
                        {canEdit && (
                          <button
                            type="button"
                            className="sideas-remove-btn"
                            onClick={() => handleRemoveInvite(inv.id)}
                            disabled={busyId === inv.id}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {canEdit && (
                <div className="sideas-invite-inline">
                  <label>Invite Additional Team Member</label>
                  <div className="sideas-invite-row">
                    <input
                      type="email"
                      placeholder="teammate@college.edu"
                      value={inviteEmail}
                      onChange={(e) => {
                        setInviteEmail(e.target.value);
                        if (inviteError) setInviteError('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddStagedOrInvite();
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="sideas-primary-btn"
                      onClick={handleAddStagedOrInvite}
                      disabled={busyId === 'new-invite'}
                    >
                      {busyId === 'new-invite' ? 'Inviting...' : 'Send Invite'}
                    </button>
                  </div>
                  {inviteError && (
                    <span className="sideas-inline-error">{inviteError}</span>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* TAB 2: IDEA OVERVIEW & FILES */}
      {activePhase === 'overview' && !isNewDraft && (
        <div className="sideas-sections-stack">
          <section className="sideas-section-card">
            <div className="sideas-section-header">
              <div>
                <span className="sideas-section-kicker">Idea Blueprint</span>
                <h3>Problem &amp; Proposed Solution</h3>
              </div>
              <div className="sideas-section-actions">
                {canEdit && !editingDetails && (
                  <button
                    type="button"
                    className="sideas-secondary-btn sideas-btn-sm"
                    onClick={() => {
                      setDetailsMsg('');
                      setDetailsError('');
                      setEditingDetails(true);
                    }}
                  >
                    Edit Idea Details
                  </button>
                )}
              </div>
            </div>

            {editingDetails ? (
              <div className="sideas-edit-stack">
                <div className="sideas-grid-2">
                  <div className="sideas-field">
                    <label>Idea Title</label>
                    <input
                      type="text"
                      placeholder="Short, memorable name for your idea"
                      value={titleDraft}
                      onChange={(e) => setTitleDraft(e.target.value)}
                    />
                  </div>
                  <div className="sideas-field">
                    <label>Domain</label>
                    <CustomSelect
                      value={domainDraft}
                      onChange={(val) => setDomainDraft(val)}
                      placeholder="Select domain"
                      options={DOMAIN_OPTIONS.map((d) => ({
                        value: d,
                        label: d,
                      }))}
                    />
                  </div>
                </div>
                <div className="sideas-field">
                  <label>Problem Statement</label>
                  <textarea
                    rows={3}
                    placeholder="State the core problem clearly in 1–3 sentences..."
                    value={problemDraft}
                    onChange={(e) => setProblemDraft(e.target.value)}
                  />
                </div>
                <div className="sideas-field">
                  <label>Problem Statement Description</label>
                  <textarea
                    rows={4}
                    placeholder="Provide context, who is affected, and why existing solutions fall short..."
                    value={descriptionDraft}
                    onChange={(e) => setDescriptionDraft(e.target.value)}
                  />
                </div>
                <div className="sideas-field">
                  <label>Proposed Solution</label>
                  <textarea
                    rows={4}
                    placeholder="Describe how your solution works, tech stack, and expected impact..."
                    value={solutionDraft}
                    onChange={(e) => setSolutionDraft(e.target.value)}
                  />
                </div>
                <div className="sideas-edit-actions">
                  <button
                    type="button"
                    className="sideas-secondary-btn"
                    onClick={() => {
                      setDetailsError('');
                      setEditingDetails(false);
                    }}
                    disabled={busyId === 'save-details'}
                  >
                    Cancel
                  </button>
                  <div className="sideas-save-group sideas-save-group--end">
                    {detailsDirty && (
                      <span className="sideas-unsaved-tag">
                        Unsaved changes — Save changes
                      </span>
                    )}
                    <button
                      type="button"
                      className="sideas-primary-btn"
                      onClick={handleSaveDetails}
                      disabled={busyId === 'save-details'}
                    >
                      {busyId === 'save-details' ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
                {detailsError && (
                  <span className="sideas-inline-error">{detailsError}</span>
                )}
              </div>
            ) : (
              <>
                {detailsMsg && (
                  <div className="sideas-alert sideas-alert--success">
                    {detailsMsg}
                  </div>
                )}
                <div className="sideas-blueprint-grid">
                  <div className="sideas-info-panel">
                    <span className="sideas-panel-label">Problem Statement</span>
                    <p>
                      {idea.problem?.trim() ||
                        'Not added yet. Team Lead can add this from Edit Idea Details.'}
                    </p>
                  </div>

                  <div className="sideas-info-panel">
                    <span className="sideas-panel-label">
                      Problem Statement Description
                    </span>
                    <p>
                      {idea.description?.trim() ||
                        'Not added yet. Team Lead can add this from Edit Idea Details.'}
                    </p>
                  </div>

                  <div className="sideas-info-panel sideas-info-panel--full sideas-info-panel--accent">
                    <span className="sideas-panel-label">
                      Proposed Solution
                    </span>
                    <p>
                      {idea.solution?.trim() ||
                        'Not added yet. Team Lead can add this from Edit Idea Details.'}
                    </p>
                  </div>
                </div>
              </>
            )}
          </section>

          <section className="sideas-section-card">
            <div className="sideas-section-header">
              <div>
                <span className="sideas-section-kicker">Attachments</span>
                <h3>Presentation &amp; Explainer Video</h3>
              </div>
              <div className="sideas-section-actions">
                {canEdit && !editingLinks && (
                  <button
                    type="button"
                    className="sideas-secondary-btn sideas-btn-sm"
                    onClick={() => {
                      setLinksMsg('');
                      setLinksError('');
                      setEditingLinks(true);
                    }}
                  >
                    Edit Links
                  </button>
                )}
              </div>
            </div>

            {editingLinks ? (
              <div className="sideas-edit-stack">
                <div className="sideas-field">
                  <label>Pitch Slides (PDF — Max 10 Slides) Drive URL</label>
                  <input
                    type="url"
                    placeholder="https://drive.google.com/..."
                    value={pptDraft}
                    onChange={(e) => setPptDraft(e.target.value)}
                  />
                </div>
                <div className="sideas-field">
                  <label>Explainer Video (PS &amp; Solution) Drive URL</label>
                  <input
                    type="url"
                    placeholder="https://drive.google.com/..."
                    value={videoDraft}
                    onChange={(e) => setVideoDraft(e.target.value)}
                  />
                </div>
                <div className="sideas-edit-actions">
                  <button
                    type="button"
                    className="sideas-secondary-btn"
                    onClick={() => {
                      setLinksError('');
                      setEditingLinks(false);
                    }}
                    disabled={busyId === 'save-links'}
                  >
                    Cancel
                  </button>
                  <div className="sideas-save-group sideas-save-group--end">
                    {linksDirty && (
                      <span className="sideas-unsaved-tag">
                        Unsaved changes — Save changes
                      </span>
                    )}
                    <button
                      type="button"
                      className="sideas-primary-btn"
                      onClick={handleSaveLinks}
                      disabled={busyId === 'save-links'}
                    >
                      {busyId === 'save-links' ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
                {linksError && (
                  <span className="sideas-inline-error">{linksError}</span>
                )}
              </div>
            ) : (
              <>
                {linksMsg && (
                  <div className="sideas-alert sideas-alert--success">
                    {linksMsg}
                  </div>
                )}
                <div className="sideas-attachments-grid">
                  <div className="sideas-drive-card">
                    <div className="sideas-drive-card-body">
                      <span className="sideas-drive-type">PITCH DECK (PDF)</span>
                      <strong>Pitch Slides (Max 10 Slides)</strong>
                      <span className="sideas-drive-url">
                        {pptAttachment?.file_url ||
                          'No Drive link attached yet'}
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
                        {videoAttachment?.file_url ||
                          'No Drive link attached yet'}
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
              </>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: REVIEW STATUS */}
      {activePhase === 'review' && !isNewDraft && (
        <section className="sideas-section-card">
          <div className="sideas-section-header">
            <div>
              <span className="sideas-section-kicker">Evaluation</span>
              <h3>Reviewer Evaluation &amp; Remarks</h3>
            </div>
            <span className={`sideas-status-pill ${statusPillClass}`}>
              {statusLabel}
            </span>
          </div>

          {!isSubmitted ? (
            <div className="sideas-phase-placeholder">
              <h4>Idea is Still in Draft</h4>
              <p>
                Submit your idea when your team is ready so reviewers can
                evaluate it.
              </p>
            </div>
          ) : reviews.length === 0 ? (
            <div className="sideas-phase-placeholder">
              <h4>Awaiting Reviewer Feedback</h4>
              <p>
                Your idea is submitted and queued for evaluation. You can still
                edit details until a reviewer completes the review.
              </p>
            </div>
          ) : (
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
                      {new Date(rev.reviewed_at).toLocaleDateString()}
                    </small>
                  </div>
                  <p>{rev.remarks || 'No remarks provided.'}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: SELECTION & MENTORS */}
      {activePhase === 'mentorship' && !isNewDraft && (
        <section className="sideas-section-card">
          <div className="sideas-phase-placeholder">
            <span className="sideas-eyebrow">Phase 4</span>
            <h3>Selection &amp; Mentor Guidance</h3>
            <p>
              {isSelected
                ? 'Congratulations! Your idea has been selected. Mentor assignments and sprint milestones will appear here.'
                : 'Once your idea is selected by reviewers, an industry or faculty mentor will be assigned to guide your team.'}
            </p>
          </div>
        </section>
      )}

      {/* TAB 5: PROTOTYPING & FILES */}
      {activePhase === 'prototyping' && !isNewDraft && (
        <section className="sideas-section-card">
          <div className="sideas-phase-placeholder">
            <span className="sideas-eyebrow">Phase 5</span>
            <h3>Prototyping &amp; Iteration Logs</h3>
            <p>
              {isSelected
                ? 'Prototype progress logs, Drive deliverables, and milestone updates will be managed from this workspace.'
                : 'Prototyping workspace unlocks once your idea moves into the Selected phase.'}
            </p>
          </div>
        </section>
      )}
    </div>
  );
}

export default IdeaDetailWorkspace;
