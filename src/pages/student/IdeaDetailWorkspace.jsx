import { useEffect, useState } from 'react';
import CustomSelect from '../../components/CustomSelect';
import InlineChatBox from '../../components/InlineChatBox';
import {
  createDraftTeamAndIdea,
  deleteIdeaByLead,
  inviteMemberToExistingTeam,
  lookupStudentByEmail,
  reinviteTeamMember,
  removeAcceptedTeamMember,
  removeTeamInvitation,
  respondToJoinRequest,
  resubmitRejectedIdea,
  saveIdeaAttachmentsStep,
  saveIdeaDetailsStep,
  savePrototypeDeliverables,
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
  const [showChat, setShowChat] = useState(false);
  const [chatChannel, setChatChannel] = useState('TEAM');
  const [copiedEmail, setCopiedEmail] = useState('');

  const teamId = idea?.teams?.id || null;
  const teamName = idea?.teams?.team_name || '';
  const isLead = isNewDraft || idea?.teams?.lead_id === studentProfile?.id;
  const isSubmitted = Boolean(idea?.is_submitted);
  const isReviewed = Boolean(idea?.is_reviewed);
  const status = (
    idea?.status || (isSubmitted ? 'PENDING' : 'DRAFT')
  ).toUpperCase();
  const isSelected = status === 'SELECTED';
  const isRejected = status === 'REJECTED';
  const canEdit = isLead && (!isReviewed || isRejected);

  const teamMembers = idea?.teams?.team_members || [];
  const allJoinRequests = idea?.teams?.join_requests || [];
  const invitations = allJoinRequests.filter(
    (inv) => inv.request_type !== 'JOIN_REQUEST' && inv.status !== 'ACCEPTED'
  );
  const incomingJoinRequests = allJoinRequests.filter(
    (req) => req.request_type === 'JOIN_REQUEST' && req.status !== 'ACCEPTED'
  );
  const pendingJoinRequestCount = incomingJoinRequests.filter(
    (r) => r.status === 'PENDING'
  ).length;
  const reviews = idea?.idea_reviews || [];
  const attachments = idea?.idea_attachments || [];

  const pptAttachment = attachments.find((a) => a.file_type === 'PPT_PDF');
  const videoAttachment = attachments.find(
    (a) => a.file_type === 'EXPLAINER_VIDEO'
  );
  const protoDemoAttachment = attachments.find(
    (a) => a.file_type === 'PROTOTYPE_DEMO'
  );
  const protoRepoAttachment = attachments.find(
    (a) => a.file_type === 'PROTOTYPE_REPO'
  );
  const assignedMentors = idea?.mentor_assignments || [];
  const investorInterests = idea?.investor_interests || [];
  const hasTeamChat = teamMembers.length > 1;
  const hasMentorChat = assignedMentors.length > 0;
  const hasAnyChat = hasTeamChat || hasMentorChat;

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

  // Phase 5 Prototyping Deliverables edit state
  const [editingProto, setEditingProto] = useState(false);
  const [protoDemoDraft, setProtoDemoDraft] = useState(
    protoDemoAttachment?.file_url || ''
  );
  const [protoRepoDraft, setProtoRepoDraft] = useState(
    protoRepoAttachment?.file_url || ''
  );
  const [protoError, setProtoError] = useState('');
  const [protoMsg, setProtoMsg] = useState('');

  // Team invite input
  const [inviteEmail, setInviteEmail] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [viewingRequester, setViewingRequester] = useState(null);
  const [joinReqError, setJoinReqError] = useState('');
  const [joinReqMsg, setJoinReqMsg] = useState('');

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

  useEffect(() => {
    if (!editingProto) {
      setProtoDemoDraft(protoDemoAttachment?.file_url || '');
      setProtoRepoDraft(protoRepoAttachment?.file_url || '');
    }
  }, [
    protoDemoAttachment?.file_url,
    protoRepoAttachment?.file_url,
    editingProto,
  ]);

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

  const handleSavePrototype = async () => {
    setProtoError('');
    setProtoMsg('');
    if (protoDemoDraft.trim() && !isValidOptionalUrl(protoDemoDraft)) {
      setProtoError('Please enter a valid URL for Prototype Demo / Drive.');
      return;
    }
    if (protoRepoDraft.trim() && !isValidOptionalUrl(protoRepoDraft)) {
      setProtoError('Please enter a valid URL for Source Code Repository.');
      return;
    }
    setBusyId('save-proto');
    try {
      await savePrototypeDeliverables({
        ideaId: idea.id,
        leadStudentId: studentProfile?.id,
        demoUrl: protoDemoDraft,
        repoUrl: protoRepoDraft,
      });
      setEditingProto(false);
      if (onIdeaUpdated) await onIdeaUpdated(idea.id);
      setProtoMsg('Prototype deliverables saved!');
    } catch (err) {
      setProtoError(err.message || 'Failed to save deliverables.');
    } finally {
      setBusyId(null);
    }
  };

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

  const handleResubmitRejected = async () => {
    setTopbarError('');
    setTopbarMsg('');
    setBusyId('resubmit-idea');
    try {
      await resubmitRejectedIdea({
        ideaId: idea.id,
        leadStudentId: studentProfile?.id,
      });
      if (onIdeaUpdated) await onIdeaUpdated(idea.id);
      setTopbarMsg('Idea resubmitted for re-evaluation!');
    } catch (err) {
      setTopbarError(err.message || 'Could not resubmit idea.');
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
            {hasAnyChat && (
              <button
                type="button"
                className={
                  showChat ? 'sideas-primary-btn' : 'sideas-secondary-btn'
                }
                onClick={() => setShowChat((prev) => !prev)}
              >
                {showChat
                  ? 'Hide Chat'
                  : hasTeamChat && hasMentorChat
                    ? 'Team & Mentor Chat'
                    : hasTeamChat
                      ? 'Team Chat'
                      : 'Mentor ↔ Lead Chat'}
              </button>
            )}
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
            {isLead && isRejected && (
              <button
                type="button"
                className="sideas-primary-btn"
                onClick={handleResubmitRejected}
                disabled={busyId === 'resubmit-idea'}
              >
                {busyId === 'resubmit-idea'
                  ? 'Resubmitting...'
                  : 'Resubmit for Review'}
              </button>
            )}
            {canEdit && assignedMentors.length === 0 && !confirmDelete && (
              <button
                type="button"
                className="sideas-remove-btn"
                onClick={() => setConfirmDelete(true)}
                disabled={busyId === 'delete-idea'}
              >
                Delete Idea
              </button>
            )}
            {canEdit && assignedMentors.length === 0 && confirmDelete && (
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

      {showChat && !isNewDraft && hasAnyChat && (() => {
        const effectiveChannel =
          hasTeamChat && hasMentorChat
            ? chatChannel
            : hasMentorChat
              ? 'MENTOR_LEAD'
              : 'TEAM';
        const isMentorChannel = effectiveChannel === 'MENTOR_LEAD';

        return (
          <section
            className="sideas-section-card"
            style={{ marginBottom: '1.35rem' }}
          >
            <div className="sideas-section-header">
              <div>
                <span className="sideas-section-kicker">
                  Real-Time Messaging
                </span>
                <h3>
                  {hasTeamChat && hasMentorChat
                    ? 'Team & Mentor Chat'
                    : isMentorChannel
                      ? 'Mentor ↔ Team Lead Chat'
                      : 'Team Chat'}
                </h3>
              </div>
              {hasTeamChat && hasMentorChat && (
                <div className="sideas-phase-tabs" style={{ marginBottom: 0 }}>
                  <button
                    type="button"
                    className={`sideas-phase-tab ${
                      chatChannel === 'TEAM' ? 'is-active' : ''
                    }`}
                    onClick={() => setChatChannel('TEAM')}
                  >
                    Team Chat
                  </button>
                  <button
                    type="button"
                    className={`sideas-phase-tab ${
                      chatChannel === 'MENTOR_LEAD' ? 'is-active' : ''
                    }`}
                    onClick={() => setChatChannel('MENTOR_LEAD')}
                  >
                    Mentor ↔ Team Lead
                  </button>
                </div>
              )}
            </div>

            <InlineChatBox
              ideaId={idea.id}
              channelType={effectiveChannel}
              currentUserId={userProfile?.id}
              currentRole="student"
              readOnly={isMentorChannel && !isLead}
              title={
                isMentorChannel
                  ? 'Mentor ↔ Team Lead Chat'
                  : `${teamName} — Team Chat`
              }
              subtitle={
                isMentorChannel
                  ? isLead
                    ? 'Private channel between Team Lead and assigned mentor(s)'
                    : 'View-only for team members — only Team Lead and Mentor can send messages'
                  : `Visible to all accepted members of ${teamName}`
              }
            />
          </section>
        );
      })()}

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

        {isReviewed && isRejected && (
          <div className="sideas-alert sideas-alert--error" style={{ marginTop: '0.85rem', marginBottom: 0 }}>
            This idea was rejected by the reviewing team. You can update your
            team, idea details, and attachments, then click{' '}
            <strong>Resubmit for Review</strong>.
          </div>
        )}
        {isReviewed && !isRejected && (
          <div className="sideas-lock-banner">
            Review complete — this idea is locked and no further changes are
            allowed.
          </div>
        )}
        {(!isReviewed || isRejected) && !isLead && (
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
              {phase.id === 'team' && pendingJoinRequestCount > 0 && (
                <span className="sideas-tab-badge">
                  {pendingJoinRequestCount}
                </span>
              )}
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

              {!isNewDraft &&
                (idea?.is_published || incomingJoinRequests.length > 0) && (
                  <div className="sideas-join-requests-block">
                    <div className="sideas-join-requests-head">
                      <div>
                        <span className="sideas-section-kicker">
                          Student Applications ({incomingJoinRequests.length})
                        </span>
                        <h4>Incoming Join Requests</h4>
                      </div>
                      {!isLead && (
                        <span className="sideas-readonly-pill">
                          All members can view profiles • Team Lead decides
                        </span>
                      )}
                    </div>

                    {joinReqError && (
                      <div className="sideas-alert sideas-alert--error">
                        {joinReqError}
                      </div>
                    )}
                    {joinReqMsg && (
                      <div className="sideas-alert sideas-alert--success">
                        {joinReqMsg}
                      </div>
                    )}

                    {incomingJoinRequests.length === 0 ? (
                      <p className="sideas-empty-note">
                        No join requests yet. Students browsing published ideas
                        can request to join your team.
                      </p>
                    ) : (
                      <div className="sideas-members-list">
                        {incomingJoinRequests.map((req) => {
                          const reqStudent = req.students || {};
                          const reqUser = reqStudent.users || {};
                          const isRejected = req.status === 'REJECTED';
                          const metaParts = [
                            reqStudent.branch,
                            reqStudent.year_of_study
                              ? `Year ${reqStudent.year_of_study}`
                              : null,
                            reqStudent.college,
                          ].filter(Boolean);

                          return (
                            <div
                              key={`req-${req.id}`}
                              className="sideas-member-chip sideas-join-req-card"
                            >
                              <div className="sideas-join-req-info">
                                <strong>
                                  {reqUser.name || 'Student Applicant'}
                                </strong>
                                <span>
                                  {reqUser.email}
                                  {reqStudent.usn ? ` • ${reqStudent.usn}` : ''}
                                </span>
                                {metaParts.length > 0 && (
                                  <span className="sideas-join-req-meta">
                                    {metaParts.join(' • ')}
                                  </span>
                                )}
                                {req.message && (
                                  <p className="sideas-join-req-msg">
                                    “{req.message}”
                                  </p>
                                )}
                              </div>

                              <div className="sideas-member-actions">
                                <span
                                  className={`sideas-status-pill ${
                                    isRejected
                                      ? 'sideas-status-pill--rejected'
                                      : 'sideas-status-pill--pending'
                                  }`}
                                >
                                  {isRejected ? 'Rejected' : 'Pending'}
                                </span>

                                <button
                                  type="button"
                                  className="sideas-secondary-btn sideas-btn-sm"
                                  onClick={() => setViewingRequester(req)}
                                >
                                  View Profile
                                </button>

                                {isLead && !isRejected && (
                                  <>
                                    <button
                                      type="button"
                                      className="sideas-primary-btn sideas-btn-sm"
                                      disabled={busyId === `jr-${req.id}`}
                                      onClick={async () => {
                                        setJoinReqError('');
                                        setJoinReqMsg('');
                                        setBusyId(`jr-${req.id}`);
                                        try {
                                          await respondToJoinRequest({
                                            requestId: req.id,
                                            teamId,
                                            studentId: req.student_id,
                                            leadStudentId: studentProfile?.id,
                                            accept: true,
                                          });
                                          setJoinReqMsg(
                                            `${reqUser.name || 'Student'} has been added to your team!`
                                          );
                                          await onIdeaUpdated?.();
                                        } catch (err) {
                                          setJoinReqError(
                                            err.message ||
                                              'Could not accept request.'
                                          );
                                        } finally {
                                          setBusyId(null);
                                        }
                                      }}
                                    >
                                      {busyId === `jr-${req.id}`
                                        ? 'Accepting...'
                                        : 'Accept'}
                                    </button>
                                    <button
                                      type="button"
                                      className="sideas-remove-btn"
                                      disabled={busyId === `jr-${req.id}`}
                                      onClick={async () => {
                                        setJoinReqError('');
                                        setJoinReqMsg('');
                                        setBusyId(`jr-${req.id}`);
                                        try {
                                          await respondToJoinRequest({
                                            requestId: req.id,
                                            teamId,
                                            studentId: req.student_id,
                                            leadStudentId: studentProfile?.id,
                                            accept: false,
                                          });
                                          setJoinReqMsg(
                                            `Declined join request from ${reqUser.name || 'student'}.`
                                          );
                                          await onIdeaUpdated?.();
                                        } catch (err) {
                                          setJoinReqError(
                                            err.message ||
                                              'Could not reject request.'
                                          );
                                        } finally {
                                          setBusyId(null);
                                        }
                                      }}
                                    >
                                      Reject
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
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
        <div className="sideas-sections-stack">
          <section className="sideas-section-card">
            <div className="sideas-section-header">
              <div>
                <span className="sideas-section-kicker">
                  Phase 4 • Assigned Mentors ({assignedMentors.length})
                </span>
                <h3>Selection &amp; Mentor Guidance</h3>
              </div>
              <span className={`sideas-status-pill ${statusPillClass}`}>
                {statusLabel}
              </span>
            </div>

            {assignedMentors.length === 0 ? (
              <div className="sideas-phase-placeholder">
                <h4>
                  {isSelected
                    ? 'Awaiting Mentor Assignment'
                    : 'Selection Pending'}
                </h4>
                <p>
                  {isSelected
                    ? 'Your idea has been selected! A reviewer will assign an industry or faculty mentor to your team shortly.'
                    : 'Once your idea is selected by reviewers, an industry or faculty mentor will be assigned to guide your team.'}
                </p>
              </div>
            ) : (
              <div className="sideas-members-list">
                {assignedMentors.map((a) => {
                  const m = a.mentors;
                  const u = m?.users;
                  const emailSubject = encodeURIComponent(
                    `[Idea Lab Hub] ${teamName} — "${idea.title}"`
                  );
                  return (
                    <div
                      key={a.id}
                      className="sideas-member-chip sideas-member-chip--lead"
                    >
                      <div>
                        <strong>{u?.name || 'Assigned Mentor'}</strong>
                        <span>
                          {m?.designation || 'Mentor'}
                          {m?.organization ? ` • ${m.organization}` : ''}
                          {m?.field ? ` • ${m.field}` : ''}
                          {m?.experience ? ` • ${m.experience}` : ''}
                        </span>
                        <span>
                          Email: {u?.email || 'Not shared'}
                          {u?.phone ? ` • Phone: ${u.phone}` : ''}
                        </span>
                      </div>
                      <div className="sideas-member-actions">
                        {m?.linkedin && (
                          <a
                            href={m.linkedin}
                            target="_blank"
                            rel="noreferrer"
                            className="sideas-secondary-btn sideas-btn-sm"
                            style={{ textDecoration: 'none' }}
                          >
                            LinkedIn ↗
                          </a>
                        )}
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
                              {copiedEmail === u.email
                                ? 'Copied ✓'
                                : 'Copy Email'}
                            </button>
                            <a
                              href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                                u.email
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
          </section>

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
                        {item.organizations?.org_name || 'Company'}
                      </strong>
                      <span>
                        {item.organizations?.org_type || 'Organization'}
                        {item.organizations?.industry
                          ? ` • ${item.organizations.industry}`
                          : ''}
                      </span>
                      {item.message && <span>Note: {item.message}</span>}
                    </div>
                    <span className="sideas-status-pill sideas-status-pill--selected">
                      {(item.interest_type || 'INTERESTED').replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 5: PROTOTYPING & FILES */}
      {activePhase === 'prototyping' && !isNewDraft && (
        <section className="sideas-section-card">
          <div className="sideas-section-header">
            <div>
              <span className="sideas-section-kicker">Phase 5</span>
              <h3>Prototyping &amp; Iteration Deliverables</h3>
            </div>
            {isSelected && isLead && !editingProto && (
              <button
                type="button"
                className="sideas-secondary-btn sideas-btn-sm"
                onClick={() => {
                  setProtoError('');
                  setProtoMsg('');
                  setEditingProto(true);
                }}
              >
                {protoDemoAttachment || protoRepoAttachment
                  ? 'Update Deliverables'
                  : '+ Add Prototype Links'}
              </button>
            )}
          </div>

          {!isSelected ? (
            <div className="sideas-phase-placeholder">
              <h4>Prototyping Unlocks After Selection</h4>
              <p>
                Once your idea is selected by reviewers, your team can share
                prototype demo videos, Drive builds, and source repositories
                here.
              </p>
            </div>
          ) : editingProto ? (
            <div className="sideas-edit-stack">
              <div className="sideas-field">
                <label>Prototype Demo / Build Drive URL</label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/..."
                  value={protoDemoDraft}
                  onChange={(e) => setProtoDemoDraft(e.target.value)}
                />
              </div>
              <div className="sideas-field">
                <label>Source Code / GitHub Repository URL</label>
                <input
                  type="url"
                  placeholder="https://github.com/..."
                  value={protoRepoDraft}
                  onChange={(e) => setProtoRepoDraft(e.target.value)}
                />
              </div>
              {protoError && (
                <div className="sideas-alert sideas-alert--error">
                  {protoError}
                </div>
              )}
              <div className="sideas-edit-actions">
                <button
                  type="button"
                  className="sideas-secondary-btn"
                  onClick={() => setEditingProto(false)}
                  disabled={busyId === 'save-proto'}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="sideas-primary-btn"
                  onClick={handleSavePrototype}
                  disabled={busyId === 'save-proto'}
                >
                  {busyId === 'save-proto' ? 'Saving...' : 'Save Deliverables'}
                </button>
              </div>
            </div>
          ) : (
            <>
              {protoMsg && (
                <div className="sideas-alert sideas-alert--success">
                  {protoMsg}
                </div>
              )}
              <div className="sideas-attachments-grid">
                <div className="sideas-drive-card">
                  <div className="sideas-drive-card-body">
                    <span className="sideas-drive-type">PROTOTYPE DEMO</span>
                    <strong>Working Demo / Drive Build</strong>
                    <span className="sideas-drive-url">
                      {protoDemoAttachment?.file_url ||
                        'No prototype demo link added yet'}
                    </span>
                  </div>
                  {protoDemoAttachment?.file_url && (
                    <a
                      href={protoDemoAttachment.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="sideas-link-btn"
                    >
                      Open Demo ↗
                    </a>
                  )}
                </div>

                <div className="sideas-drive-card">
                  <div className="sideas-drive-card-body">
                    <span className="sideas-drive-type">SOURCE CODE</span>
                    <strong>GitHub / Repository Link</strong>
                    <span className="sideas-drive-url">
                      {protoRepoAttachment?.file_url ||
                        'No repository link added yet'}
                    </span>
                  </div>
                  {protoRepoAttachment?.file_url && (
                    <a
                      href={protoRepoAttachment.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="sideas-link-btn"
                    >
                      Open Repo ↗
                    </a>
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {viewingRequester && (() => {
        const reqStudent = viewingRequester.students || {};
        const reqUser = reqStudent.users || {};
        const skillsList = (reqStudent.skills || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const interestsList = (reqStudent.interest || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const initials = (reqUser.name || 'S')
          .split(' ')
          .map((p) => p[0])
          .join('')
          .slice(0, 2)
          .toUpperCase();

        return (
          <div
            className="sideas-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="requester-profile-title"
            onClick={() => setViewingRequester(null)}
          >
            <div
              className="sideas-modal-card"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sideas-modal-head">
                <div className="sideas-modal-identity">
                  {reqUser.avatar_url ? (
                    <img
                      src={reqUser.avatar_url}
                      alt={reqUser.name}
                      className="sideas-modal-avatar"
                    />
                  ) : (
                    <div className="sideas-modal-avatar sideas-modal-avatar--fallback">
                      {initials}
                    </div>
                  )}
                  <div>
                    <span className="sideas-section-kicker">
                      Applicant Profile
                    </span>
                    <h3 id="requester-profile-title">
                      {reqUser.name || 'Student Applicant'}
                    </h3>
                    <p className="sideas-modal-email">
                      {reqUser.email}
                      {reqUser.phone ? ` • ${reqUser.phone}` : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="sideas-modal-close"
                  onClick={() => setViewingRequester(null)}
                  aria-label="Close profile"
                >
                  ×
                </button>
              </div>

              {viewingRequester.message && (
                <div className="sideas-modal-note">
                  <strong>Message to Team:</strong>
                  <p>“{viewingRequester.message}”</p>
                </div>
              )}

              <div className="sideas-modal-grid">
                <div>
                  <span className="sideas-meta-label">USN</span>
                  <strong>{reqStudent.usn || 'Not provided'}</strong>
                </div>
                <div>
                  <span className="sideas-meta-label">College</span>
                  <strong>{reqStudent.college || 'Not provided'}</strong>
                </div>
                <div>
                  <span className="sideas-meta-label">Branch</span>
                  <strong>{reqStudent.branch || 'Not provided'}</strong>
                </div>
                <div>
                  <span className="sideas-meta-label">Year of Study</span>
                  <strong>
                    {reqStudent.year_of_study
                      ? `Year ${reqStudent.year_of_study}`
                      : 'Not provided'}
                  </strong>
                </div>
                <div>
                  <span className="sideas-meta-label">City</span>
                  <strong>{reqStudent.city || 'Not provided'}</strong>
                </div>
              </div>

              <div className="sideas-modal-tags-section">
                <span className="sideas-meta-label">Skills</span>
                {skillsList.length > 0 ? (
                  <div className="sideas-modal-tags">
                    {skillsList.map((skill) => (
                      <span key={skill} className="sideas-modal-tag">
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="sideas-empty-note">No skills listed.</p>
                )}
              </div>

              <div className="sideas-modal-tags-section">
                <span className="sideas-meta-label">Interests</span>
                {interestsList.length > 0 ? (
                  <div className="sideas-modal-tags">
                    {interestsList.map((item) => (
                      <span
                        key={item}
                        className="sideas-modal-tag sideas-modal-tag--alt"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="sideas-empty-note">No interests listed.</p>
                )}
              </div>

              {(reqStudent.github ||
                reqStudent.linkedin ||
                reqStudent.portfolio) && (
                <div className="sideas-modal-links">
                  {reqStudent.github && (
                    <a
                      href={reqStudent.github}
                      target="_blank"
                      rel="noreferrer"
                      className="sideas-link-btn"
                    >
                      GitHub ↗
                    </a>
                  )}
                  {reqStudent.linkedin && (
                    <a
                      href={reqStudent.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="sideas-link-btn"
                    >
                      LinkedIn ↗
                    </a>
                  )}
                  {reqStudent.portfolio && (
                    <a
                      href={reqStudent.portfolio}
                      target="_blank"
                      rel="noreferrer"
                      className="sideas-link-btn"
                    >
                      Portfolio ↗
                    </a>
                  )}
                </div>
              )}

              <div className="sideas-modal-footer">
                <button
                  type="button"
                  className="sideas-secondary-btn"
                  onClick={() => setViewingRequester(null)}
                >
                  Close
                </button>
                {isLead && viewingRequester.status === 'PENDING' && (
                  <div className="sideas-member-actions">
                    <button
                      type="button"
                      className="sideas-remove-btn"
                      disabled={busyId === `jr-${viewingRequester.id}`}
                      onClick={async () => {
                        setBusyId(`jr-${viewingRequester.id}`);
                        try {
                          await respondToJoinRequest({
                            requestId: viewingRequester.id,
                            teamId,
                            studentId: viewingRequester.student_id,
                            leadStudentId: studentProfile?.id,
                            accept: false,
                          });
                          setJoinReqMsg(
                            `Declined join request from ${reqUser.name || 'student'}.`
                          );
                          setViewingRequester(null);
                          await onIdeaUpdated?.();
                        } catch (err) {
                          setJoinReqError(
                            err.message || 'Could not reject request.'
                          );
                        } finally {
                          setBusyId(null);
                        }
                      }}
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      className="sideas-primary-btn"
                      disabled={busyId === `jr-${viewingRequester.id}`}
                      onClick={async () => {
                        setBusyId(`jr-${viewingRequester.id}`);
                        try {
                          await respondToJoinRequest({
                            requestId: viewingRequester.id,
                            teamId,
                            studentId: viewingRequester.student_id,
                            leadStudentId: studentProfile?.id,
                            accept: true,
                          });
                          setJoinReqMsg(
                            `${reqUser.name || 'Student'} has been added to your team!`
                          );
                          setViewingRequester(null);
                          await onIdeaUpdated?.();
                        } catch (err) {
                          setJoinReqError(
                            err.message || 'Could not accept request.'
                          );
                        } finally {
                          setBusyId(null);
                        }
                      }}
                    >
                      {busyId === `jr-${viewingRequester.id}`
                        ? 'Accepting...'
                        : 'Accept to Team'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export default IdeaDetailWorkspace;
