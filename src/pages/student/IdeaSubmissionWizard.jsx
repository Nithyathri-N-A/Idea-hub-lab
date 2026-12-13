import { useEffect, useState } from 'react';
import CustomSelect from '../../components/CustomSelect';
import {
  createDraftTeamAndIdea,
  inviteMemberToExistingTeam,
  lookupStudentByEmail,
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

function IdeaSubmissionWizard({
  userProfile,
  studentProfile,
  initialDraft = null,
  onCancel,
  onDraftSaved,
  onSubmitted,
}) {
  const [step, setStep] = useState(1);

  // Persisted draft IDs once Step 1 is saved
  const [ideaId, setIdeaId] = useState(initialDraft?.id || null);
  const [teamId, setTeamId] = useState(initialDraft?.teams?.id || null);

  // Step 1: Team Details
  const [teamName, setTeamName] = useState(initialDraft?.teams?.team_name || '');
  const [savedTeamName, setSavedTeamName] = useState(
    initialDraft?.teams?.team_name || ''
  );
  const [memberEmail, setMemberEmail] = useState('');
  // Pending-to-send members before Step 1 is first saved
  const [stagedMembers, setStagedMembers] = useState([]);
  // Already-sent invitations (once teamId exists)
  const [sentInvites, setSentInvites] = useState(
    initialDraft?.teams?.join_requests || []
  );
  const [acceptedMembers, setAcceptedMembers] = useState(
    initialDraft?.teams?.team_members || []
  );
  const [lookingUp, setLookingUp] = useState(false);

  // Step 2: Idea & Solution Info
  const initialTitle =
    initialDraft?.title && initialDraft.title !== 'Untitled Draft Idea'
      ? initialDraft.title
      : '';
  const [title, setTitle] = useState(initialTitle);
  const [domain, setDomain] = useState(initialDraft?.domain || '');
  const [problem, setProblem] = useState(initialDraft?.problem || '');
  const [description, setDescription] = useState(
    initialDraft?.description || ''
  );
  const [solution, setSolution] = useState(initialDraft?.solution || '');

  const [savedDetails, setSavedDetails] = useState({
    title: initialTitle,
    domain: initialDraft?.domain || '',
    problem: initialDraft?.problem || '',
    description: initialDraft?.description || '',
    solution: initialDraft?.solution || '',
  });

  // Step 3: Drive Links
  const initPpt =
    initialDraft?.idea_attachments?.find((a) => a.file_type === 'PPT_PDF')
      ?.file_url || '';
  const initVideo =
    initialDraft?.idea_attachments?.find(
      (a) => a.file_type === 'EXPLAINER_VIDEO'
    )?.file_url || '';

  const [pptDriveUrl, setPptDriveUrl] = useState(initPpt);
  const [videoDriveUrl, setVideoDriveUrl] = useState(initVideo);
  const [savedLinks, setSavedLinks] = useState({
    pptDriveUrl: initPpt,
    videoDriveUrl: initVideo,
  });

  const [error, setError] = useState('');
  const [inviteError, setInviteError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Sync realtime team changes if initialDraft updates from parent
  useEffect(() => {
    if (!initialDraft) return;
    setSentInvites(initialDraft.teams?.join_requests || []);
    setAcceptedMembers(initialDraft.teams?.team_members || []);
  }, [initialDraft]);

  const step1Dirty =
    teamName.trim() !== savedTeamName.trim() || stagedMembers.length > 0;

  const step2Dirty =
    title !== savedDetails.title ||
    domain !== savedDetails.domain ||
    problem !== savedDetails.problem ||
    description !== savedDetails.description ||
    solution !== savedDetails.solution;

  const step3Dirty =
    pptDriveUrl !== savedLinks.pptDriveUrl ||
    videoDriveUrl !== savedLinks.videoDriveUrl;

  const handleAddMember = async () => {
    setInviteError('');
    setError('');
    setNotice('');
    const trimmed = memberEmail.trim().toLowerCase();
    if (!trimmed) {
      setInviteError('Enter a teammate email address to add.');
      return;
    }

    if (trimmed === userProfile?.email?.toLowerCase()) {
      setInviteError('You are already included as the Team Lead.');
      return;
    }

    if (
      stagedMembers.some((m) => m.email.toLowerCase() === trimmed) ||
      sentInvites.some(
        (inv) => inv.students?.users?.email?.toLowerCase() === trimmed
      ) ||
      acceptedMembers.some(
        (m) => m.students?.users?.email?.toLowerCase() === trimmed
      )
    ) {
      setInviteError('This teammate is already added or invited.');
      return;
    }

    setLookingUp(true);
    try {
      const studentInfo = await lookupStudentByEmail(trimmed);
      setStagedMembers((prev) => [...prev, studentInfo]);
      setMemberEmail('');
    } catch (err) {
      setInviteError(err.message || 'Could not find student with that email.');
    } finally {
      setLookingUp(false);
    }
  };

  const handleRemoveStaged = (studentId) => {
    setStagedMembers((prev) => prev.filter((m) => m.studentId !== studentId));
  };

  const handleRemoveSentInvite = async (requestId) => {
    setError('');
    setNotice('');
    try {
      await removeTeamInvitation(requestId, studentProfile.id);
      setSentInvites((prev) => prev.filter((inv) => inv.id !== requestId));
      setNotice('Invitation removed.');
      if (onDraftSaved) await onDraftSaved();
    } catch (err) {
      setError(err.message || 'Could not remove invitation.');
    }
  };

  const handleSaveStep1 = async () => {
    setError('');
    setNotice('');
    if (!teamName.trim()) {
      setError('Team Name is required (even for individual submissions).');
      return false;
    }

    setSaving(true);
    try {
      let currentIdeaId = ideaId;
      if (!teamId || !ideaId) {
        const { team, idea } = await createDraftTeamAndIdea({
          teamName,
          members: stagedMembers,
          leadStudentId: studentProfile?.id,
        });
        currentIdeaId = idea.id;
        setTeamId(team.id);
        setIdeaId(idea.id);
        setSavedTeamName(teamName.trim());
        if (stagedMembers.length > 0) {
          setSentInvites((prev) => [
            ...prev,
            ...stagedMembers.map((m) => ({
              id: `temp-${m.studentId}`,
              student_id: m.studentId,
              status: 'PENDING',
              students: {
                id: m.studentId,
                usn: m.usn,
                users: { name: m.name, email: m.email },
              },
            })),
          ]);
        }
        setStagedMembers([]);
        setNotice(
          stagedMembers.length > 0
            ? 'Team saved and invitations sent to your teammates!'
            : 'Draft team saved!'
        );
      } else {
        if (teamName.trim() !== savedTeamName.trim()) {
          await updateTeamName({
            ideaId,
            teamId,
            teamName,
            leadStudentId: studentProfile?.id,
          });
          setSavedTeamName(teamName.trim());
        }
        for (const m of stagedMembers) {
          await inviteMemberToExistingTeam({
            teamId,
            email: m.email,
            leadStudentId: studentProfile?.id,
          });
        }
        if (stagedMembers.length > 0) {
          setSentInvites((prev) => [
            ...prev,
            ...stagedMembers.map((m) => ({
              id: `temp-${m.studentId}`,
              student_id: m.studentId,
              status: 'PENDING',
              students: {
                id: m.studentId,
                usn: m.usn,
                users: { name: m.name, email: m.email },
              },
            })),
          ]);
        }
        setStagedMembers([]);
        setNotice('Team changes saved and teammates notified!');
      }
      if (onDraftSaved) await onDraftSaved(currentIdeaId);
      return true;
    } catch (err) {
      setError(err.message || 'Failed to save team.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveStep2 = async () => {
    setError('');
    setNotice('');
    if (!ideaId) {
      setError('Please save Step 1 (Team Creation) first.');
      return false;
    }
    setSaving(true);
    try {
      await saveIdeaDetailsStep({
        ideaId,
        leadStudentId: studentProfile?.id,
        title,
        domain,
        problem,
        description,
        solution,
      });
      setSavedDetails({ title, domain, problem, description, solution });
      setNotice('Idea details saved as draft!');
      if (onDraftSaved) await onDraftSaved();
      return true;
    } catch (err) {
      setError(err.message || 'Failed to save idea details.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveStep3 = async () => {
    setError('');
    setNotice('');
    if (!ideaId) {
      setError('Please save Step 1 first.');
      return false;
    }
    if (pptDriveUrl.trim() && !isValidOptionalUrl(pptDriveUrl)) {
      setError('Please enter a valid URL for the PPT Slides Drive link.');
      return false;
    }
    if (videoDriveUrl.trim() && !isValidOptionalUrl(videoDriveUrl)) {
      setError('Please enter a valid URL for the Explainer Video Drive link.');
      return false;
    }

    setSaving(true);
    try {
      await saveIdeaAttachmentsStep({
        ideaId,
        leadStudentId: studentProfile?.id,
        pptDriveUrl,
        videoDriveUrl,
      });
      setSavedLinks({ pptDriveUrl, videoDriveUrl });
      setNotice('Drive links saved!');
      if (onDraftSaved) await onDraftSaved();
      return true;
    } catch (err) {
      setError(err.message || 'Failed to save Drive links.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleFinalSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!ideaId) {
      setError('Please save your team and idea steps before submitting.');
      return;
    }
    if (!title.trim() || !domain.trim() || !problem.trim() || !description.trim() || !solution.trim()) {
      setError('Please complete and save all fields in Step 2 before submitting.');
      return;
    }
    if (!pptDriveUrl.trim() || !isValidOptionalUrl(pptDriveUrl)) {
      setError('Please provide a valid Google Drive link for Pitch Slides (PDF).');
      return;
    }
    if (!videoDriveUrl.trim() || !isValidOptionalUrl(videoDriveUrl)) {
      setError('Please provide a valid Google Drive link for the Explainer Video.');
      return;
    }

    setSubmitting(true);
    try {
      if (step2Dirty) {
        await saveIdeaDetailsStep({
          ideaId,
          leadStudentId: studentProfile?.id,
          title,
          domain,
          problem,
          description,
          solution,
        });
      }
      if (step3Dirty) {
        await saveIdeaAttachmentsStep({
          ideaId,
          leadStudentId: studentProfile?.id,
          pptDriveUrl,
          videoDriveUrl,
        });
      }
      await submitDraftIdea({ ideaId, leadStudentId: studentProfile?.id });
      if (onSubmitted) await onSubmitted();
    } catch (err) {
      setError(err.message || 'Failed to submit idea.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDiscardStep1 = () => {
    setError('');
    setInviteError('');
    setNotice('');
    setTeamName(savedTeamName);
    setStagedMembers([]);
    setMemberEmail('');
  };

  const handleDiscardStep2 = () => {
    setError('');
    setNotice('');
    setTitle(savedDetails.title);
    setDomain(savedDetails.domain);
    setProblem(savedDetails.problem);
    setDescription(savedDetails.description);
    setSolution(savedDetails.solution);
  };

  const handleDiscardStep3 = () => {
    setError('');
    setNotice('');
    setPptDriveUrl(savedLinks.pptDriveUrl);
    setVideoDriveUrl(savedLinks.videoDriveUrl);
  };

  const handleStep1Next = () => {
    if (!teamId || step1Dirty) return;
    setError('');
    setNotice('');
    setStep(2);
    window.scrollTo(0, 0);
  };

  const handleStep2Next = () => {
    if (step2Dirty) return;
    setError('');
    setNotice('');
    setStep(3);
    window.scrollTo(0, 0);
  };

  const currentStepDirty =
    (step === 1 && step1Dirty) ||
    (step === 2 && step2Dirty) ||
    (step === 3 && step3Dirty);

  return (
    <div className="sideas-wizard-card">
      <div className="sideas-wizard-header">
        <div>
          <span className="sideas-eyebrow">
            {ideaId ? 'Draft Workspace' : 'New Submission'} • Step {step} of 3
          </span>
          <h2>
            {step === 1 && 'Step 1: Team Creation & Invitations'}
            {step === 2 && 'Step 2: Idea & Solution Details'}
            {step === 3 && 'Step 3: Pitch Deck, Video & Final Submit'}
          </h2>
        </div>

        <div className="sideas-wizard-header-actions">
          <button
            type="button"
            className="sideas-secondary-btn"
            onClick={onCancel}
            disabled={saving || submitting}
          >
            Back to Ideas
          </button>
        </div>
      </div>

      {/* Stepper Indicator */}
      <div className="sideas-stepper">
        <button
          type="button"
          className={`sideas-step-pill ${step === 1 ? 'is-active' : ''} ${
            step > 1 || teamId ? 'is-done' : ''
          }`}
          onClick={() => !currentStepDirty && setStep(1)}
          disabled={currentStepDirty && step !== 1}
        >
          <span>1</span> Team &amp; Members
        </button>
        <div className="sideas-step-line" />
        <button
          type="button"
          className={`sideas-step-pill ${step === 2 ? 'is-active' : ''} ${
            step > 2 ? 'is-done' : ''
          }`}
          onClick={() => ideaId && !currentStepDirty && setStep(2)}
          disabled={!ideaId || (currentStepDirty && step !== 2)}
        >
          <span>2</span> Idea &amp; Problem
        </button>
        <div className="sideas-step-line" />
        <button
          type="button"
          className={`sideas-step-pill ${step === 3 ? 'is-active' : ''}`}
          onClick={() => ideaId && !currentStepDirty && setStep(3)}
          disabled={!ideaId || (currentStepDirty && step !== 3)}
        >
          <span>3</span> Drive Links &amp; Submit
        </button>
      </div>

      <form onSubmit={handleFinalSubmit}>
        {step === 1 && (
          <div className="sideas-step-body">
            <div className="sideas-field">
              <label htmlFor="team-name">Team Name *</label>
              <input
                id="team-name"
                type="text"
                placeholder="e.g., Campus Innovators (required even for solo)"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
              />
            </div>

            <div className="sideas-field">
              <label>Team Lead (You)</label>
              <div className="sideas-member-chip sideas-member-chip--lead">
                <div>
                  <strong>{userProfile?.name || 'Student'}</strong>
                  <span>
                    {userProfile?.email} • {studentProfile?.usn || 'Profile linked'}
                  </span>
                </div>
                <span className="sideas-team-pill">Team Lead</span>
              </div>
            </div>

            <div className="sideas-field">
              <label htmlFor="member-email">Invite Team Members by Email</label>
              <p className="sideas-hint">
                Click <strong>Save Changes</strong> to create the draft and notify invited
                teammates. Draft ideas are visible to all accepted team members.
              </p>
              <div className="sideas-invite-row">
                <input
                  id="member-email"
                  type="email"
                  placeholder="teammate@college.edu"
                  value={memberEmail}
                  onChange={(e) => {
                    setMemberEmail(e.target.value);
                    if (inviteError) setInviteError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddMember();
                    }
                  }}
                />
                <button
                  type="button"
                  className="sideas-secondary-btn"
                  onClick={handleAddMember}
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
                        onClick={() => handleRemoveStaged(m.studentId)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {(acceptedMembers.filter((m) => m.student_id !== studentProfile?.id).length >
              0 ||
              sentInvites.filter((inv) => inv.status !== 'ACCEPTED').length > 0) && (
              <div className="sideas-members-list">
                <span className="sideas-list-subtitle">Team Status</span>
                {acceptedMembers
                  .filter((m) => m.student_id !== studentProfile?.id)
                  .map((m) => (
                    <div key={`acc-${m.id}`} className="sideas-member-chip">
                      <div>
                        <strong>{m.students?.users?.name || 'Member'}</strong>
                        <span>
                          {m.students?.users?.email} • {m.students?.usn}
                        </span>
                      </div>
                      <span className="sideas-status-pill sideas-status-pill--selected">
                        Member
                      </span>
                    </div>
                  ))}
                {sentInvites
                  .filter((inv) => inv.status !== 'ACCEPTED')
                  .map((inv) => (
                    <div key={`inv-${inv.id}`} className="sideas-member-chip">
                      <div>
                        <strong>{inv.students?.users?.name || 'Student'}</strong>
                        <span>
                          {inv.students?.users?.email} • {inv.students?.usn}
                        </span>
                      </div>
                      <div className="sideas-member-actions">
                        <span
                          className={`sideas-status-pill ${
                            inv.status === 'REJECTED'
                              ? 'sideas-status-pill--rejected'
                              : 'sideas-status-pill--pending'
                          }`}
                        >
                          {inv.status === 'REJECTED' ? 'Rejected' : 'Pending'}
                        </span>
                        <button
                          type="button"
                          className="sideas-remove-btn"
                          onClick={() => handleRemoveSentInvite(inv.id)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}

            <div className="sideas-footer-stack">
              {error && <div className="sideas-alert sideas-alert--error">{error}</div>}
              {notice && <div className="sideas-alert sideas-alert--success">{notice}</div>}
              <div className="sideas-wizard-footer">
                <div className="sideas-save-group">
                  {step1Dirty && (
                    <span className="sideas-unsaved-tag">
                      Unsaved changes — Save changes
                    </span>
                  )}
                  <div className="sideas-footer-right">
                    <button
                      type="button"
                      className="sideas-secondary-btn"
                      onClick={handleSaveStep1}
                      disabled={!step1Dirty || saving}
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                    {step1Dirty && (
                      <button
                        type="button"
                        className="sideas-remove-btn"
                        onClick={handleDiscardStep1}
                        disabled={saving}
                      >
                        Discard Changes
                      </button>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  className="sideas-primary-btn"
                  onClick={handleStep1Next}
                  disabled={!teamId || step1Dirty || saving}
                  title={
                    !teamId || step1Dirty
                      ? 'Save or discard changes before continuing'
                      : 'Proceed to Step 2'
                  }
                >
                  Next →
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="sideas-step-body">
            <div className="sideas-grid-2">
              <div className="sideas-field">
                <label htmlFor="idea-title">Idea Title *</label>
                <input
                  id="idea-title"
                  type="text"
                  placeholder="Short, memorable name for your idea"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="sideas-field">
                <label htmlFor="idea-domain">Domain *</label>
                <CustomSelect
                  id="idea-domain"
                  value={domain}
                  onChange={(val) => setDomain(val)}
                  placeholder="Select domain"
                  options={DOMAIN_OPTIONS.map((d) => ({ value: d, label: d }))}
                />
              </div>
            </div>

            <div className="sideas-field">
              <label htmlFor="idea-problem">Problem Statement *</label>
              <textarea
                id="idea-problem"
                rows={3}
                placeholder="State the core problem clearly in 1–3 sentences..."
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
              />
            </div>

            <div className="sideas-field">
              <label htmlFor="idea-description">
                Problem Statement Description *
              </label>
              <textarea
                id="idea-description"
                rows={4}
                placeholder="Provide context, who is affected, and why existing solutions fall short..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="sideas-field">
              <label htmlFor="idea-solution">Proposed Solution *</label>
              <textarea
                id="idea-solution"
                rows={4}
                placeholder="Describe how your solution works, tech stack, and expected impact..."
                value={solution}
                onChange={(e) => setSolution(e.target.value)}
              />
            </div>

            <div className="sideas-footer-stack">
              {error && <div className="sideas-alert sideas-alert--error">{error}</div>}
              {notice && <div className="sideas-alert sideas-alert--success">{notice}</div>}
              <div className="sideas-wizard-footer">
                <button
                  type="button"
                  className="sideas-secondary-btn"
                  onClick={() => {
                    setStep(1);
                    window.scrollTo(0, 0);
                  }}
                  disabled={step2Dirty || saving}
                  title={
                    step2Dirty ? 'Save or discard changes first' : 'Back to Step 1'
                  }
                >
                  ← Back to Team
                </button>
                <div className="sideas-save-group sideas-save-group--end">
                  {step2Dirty && (
                    <span className="sideas-unsaved-tag">
                      Unsaved changes — Save changes
                    </span>
                  )}
                  <div className="sideas-footer-right">
                    {step2Dirty && (
                      <button
                        type="button"
                        className="sideas-remove-btn"
                        onClick={handleDiscardStep2}
                        disabled={saving}
                      >
                        Discard Changes
                      </button>
                    )}
                    <button
                      type="button"
                      className="sideas-secondary-btn"
                      onClick={handleSaveStep2}
                      disabled={!step2Dirty || saving}
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      type="button"
                      className="sideas-primary-btn"
                      onClick={handleStep2Next}
                      disabled={step2Dirty || saving}
                      title={
                        step2Dirty
                          ? 'Save or discard changes before continuing'
                          : 'Proceed to Step 3'
                      }
                    >
                      Next →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="sideas-step-body">
            <div className="sideas-drive-notice">
              <strong>Google Drive Submission Guidelines</strong>
              <p>
                Upload your files to Google Drive, set sharing to{' '}
                <em>&ldquo;Anyone with the link can view&rdquo;</em>, and paste the links
                below.
              </p>
            </div>

            <div className="sideas-field">
              <label htmlFor="ppt-drive">
                Pitch Presentation (PPT converted to PDF, max 10 slides) — Drive Link *
              </label>
              <input
                id="ppt-drive"
                type="url"
                placeholder="https://drive.google.com/file/d/..."
                value={pptDriveUrl}
                onChange={(e) => setPptDriveUrl(e.target.value)}
              />
            </div>

            <div className="sideas-field">
              <label htmlFor="video-drive">
                Explainer Video (Problem Statement &amp; Solution) — Drive Link *
              </label>
              <input
                id="video-drive"
                type="url"
                placeholder="https://drive.google.com/file/d/..."
                value={videoDriveUrl}
                onChange={(e) => setVideoDriveUrl(e.target.value)}
              />
            </div>

            <div className="sideas-footer-stack">
              {error && <div className="sideas-alert sideas-alert--error">{error}</div>}
              {notice && <div className="sideas-alert sideas-alert--success">{notice}</div>}
              <div className="sideas-wizard-footer">
                <button
                  type="button"
                  className="sideas-secondary-btn"
                  onClick={() => {
                    setStep(2);
                    window.scrollTo(0, 0);
                  }}
                  disabled={step3Dirty || saving || submitting}
                  title={
                    step3Dirty ? 'Save or discard changes first' : 'Back to Step 2'
                  }
                >
                  ← Back to Idea Info
                </button>
                <div className="sideas-save-group sideas-save-group--end">
                  {step3Dirty && (
                    <span className="sideas-unsaved-tag">
                      Unsaved changes — Save changes
                    </span>
                  )}
                  <div className="sideas-footer-right">
                    {step3Dirty && (
                      <button
                        type="button"
                        className="sideas-remove-btn"
                        onClick={handleDiscardStep3}
                        disabled={saving || submitting}
                      >
                        Discard Changes
                      </button>
                    )}
                    <button
                      type="button"
                      className="sideas-secondary-btn"
                      onClick={handleSaveStep3}
                      disabled={!step3Dirty || saving || submitting}
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      type="submit"
                      className="sideas-primary-btn"
                      disabled={step3Dirty || saving || submitting}
                      title={
                        step3Dirty
                          ? 'Save or discard changes before submitting'
                          : 'Submit your idea for review'
                      }
                    >
                      {submitting ? 'Submitting Idea...' : 'Final Submit Idea'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}

export default IdeaSubmissionWizard;
