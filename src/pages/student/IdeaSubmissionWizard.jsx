import { useState } from 'react';
import CustomSelect from '../../components/CustomSelect';
import {
  lookupStudentByEmail,
  submitNewIdeaWithTeam,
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
  onCancel,
  onSubmitted,
}) {
  const [step, setStep] = useState(1);

  // Step 1: Team Details
  const [teamName, setTeamName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [members, setMembers] = useState([]);
  const [lookingUp, setLookingUp] = useState(false);

  // Step 2: Idea & Solution Info
  const [title, setTitle] = useState('');
  const [domain, setDomain] = useState('');
  const [problem, setProblem] = useState('');
  const [description, setDescription] = useState('');
  const [solution, setSolution] = useState('');

  // Step 3: Drive Links (PPT PDF max 10 slides + Explainer Video)
  const [pptDriveUrl, setPptDriveUrl] = useState('');
  const [videoDriveUrl, setVideoDriveUrl] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleAddMember = async () => {
    setError('');
    const trimmed = memberEmail.trim().toLowerCase();
    if (!trimmed) {
      setError('Enter a teammate email address to add.');
      return;
    }

    if (trimmed === userProfile?.email?.toLowerCase()) {
      setError('You are already included as the Team Lead.');
      return;
    }

    if (members.some((m) => m.email.toLowerCase() === trimmed)) {
      setError('This teammate is already added to your team.');
      return;
    }

    setLookingUp(true);
    try {
      const studentInfo = await lookupStudentByEmail(trimmed);
      setMembers((prev) => [...prev, studentInfo]);
      setMemberEmail('');
    } catch (err) {
      setError(err.message || 'Could not find student with that email.');
    } finally {
      setLookingUp(false);
    }
  };

  const handleRemoveMember = (studentId) => {
    setMembers((prev) => prev.filter((m) => m.studentId !== studentId));
  };

  const handleStep1Next = () => {
    setError('');
    if (!teamName.trim()) {
      setError('Team Name is required (even for individual submissions).');
      return;
    }
    setStep(2);
    window.scrollTo(0, 0);
  };

  const handleStep2Next = () => {
    setError('');
    if (!title.trim()) {
      setError('Idea Title is required.');
      return;
    }
    if (!domain.trim()) {
      setError('Please select a Domain.');
      return;
    }
    if (!problem.trim()) {
      setError('Problem Statement is required.');
      return;
    }
    if (!description.trim()) {
      setError('Problem Statement Description is required.');
      return;
    }
    if (!solution.trim()) {
      setError('Proposed Solution is required.');
      return;
    }
    setStep(3);
    window.scrollTo(0, 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!pptDriveUrl.trim() || !isValidOptionalUrl(pptDriveUrl)) {
      setError(
        'Please provide a valid Google Drive URL for your Pitch Slides (PDF).'
      );
      return;
    }
    if (!videoDriveUrl.trim() || !isValidOptionalUrl(videoDriveUrl)) {
      setError(
        'Please provide a valid Google Drive URL for your Explainer Video.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const createdIdea = await submitNewIdeaWithTeam({
        leadStudentId: studentProfile?.id,
        teamName,
        members,
        title,
        domain,
        problem,
        description,
        solution,
        pptDriveUrl,
        videoDriveUrl,
      });
      if (onSubmitted) {
        onSubmitted(createdIdea);
      }
    } catch (err) {
      setError(err.message || 'Failed to submit idea. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="sideas-wizard-card">
      <button type="button" className="sideas-back-link" onClick={onCancel}>
        ← Back to My Ideas
      </button>

      <div className="sideas-stepper" aria-label="Submission steps">
        <div
          className={`sideas-step${
            step === 1 ? ' sideas-step--active' : ' sideas-step--done'
          }`}
        >
          <span className="sideas-step-num">{step > 1 ? '✓' : '1'}</span>
          <span>Team Details</span>
        </div>
        <div className="sideas-step-line" />
        <div
          className={`sideas-step${
            step === 2
              ? ' sideas-step--active'
              : step > 2
                ? ' sideas-step--done'
                : ''
          }`}
        >
          <span className="sideas-step-num">{step > 2 ? '✓' : '2'}</span>
          <span>Idea &amp; Solution</span>
        </div>
        <div className="sideas-step-line" />
        <div
          className={`sideas-step${step === 3 ? ' sideas-step--active' : ''}`}
        >
          <span className="sideas-step-num">3</span>
          <span>Drive Links</span>
        </div>
      </div>

      {error && (
        <div className="sideas-alert" role="alert" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {step === 1 && (
        <div className="sideas-form">
          <div className="sideas-field">
            <label htmlFor="wizard-team-name">
              Team Name * (required even for individual ideas)
            </label>
            <input
              id="wizard-team-name"
              type="text"
              placeholder="e.g. GreenPulse or Solo Innovator"
              value={teamName}
              onChange={(e) => {
                setTeamName(e.target.value);
                setError('');
              }}
            />
          </div>

          <div className="sideas-field">
            <label>Team Lead (You)</label>
            <div className="sideas-member-row">
              <div className="sideas-member-meta">
                <strong>{userProfile?.name}</strong>
                <span>
                  {userProfile?.email} • {studentProfile?.usn || 'Student'}
                </span>
              </div>
              <span className="sideas-team-pill">Team Lead</span>
            </div>
          </div>

          <div className="sideas-field">
            <label htmlFor="wizard-member-email">
              Add Team Members by Email (Optional)
            </label>
            <div className="sideas-inline-add">
              <input
                id="wizard-member-email"
                type="email"
                placeholder="teammate@example.com"
                value={memberEmail}
                onChange={(e) => {
                  setMemberEmail(e.target.value);
                  setError('');
                }}
                disabled={lookingUp}
              />
              <button
                type="button"
                className="sideas-secondary-btn"
                onClick={handleAddMember}
                disabled={lookingUp}
              >
                {lookingUp ? 'Checking...' : '+ Add Member'}
              </button>
            </div>
          </div>

          {members.length > 0 && (
            <div className="sideas-member-list">
              {members.map((m) => (
                <div key={m.studentId} className="sideas-member-row">
                  <div className="sideas-member-meta">
                    <strong>{m.name}</strong>
                    <span>
                      {m.email} • {m.usn}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="sideas-remove-btn"
                    onClick={() => handleRemoveMember(m.studentId)}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="sideas-wizard-actions">
            <button
              type="button"
              className="sideas-secondary-btn"
              onClick={onCancel}
            >
              Cancel
            </button>
            <button
              type="button"
              className="sideas-primary-btn"
              onClick={handleStep1Next}
            >
              Next: Idea &amp; Solution →
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="sideas-form">
          <div className="sideas-field">
            <label htmlFor="wizard-idea-title">Idea Title *</label>
            <input
              id="wizard-idea-title"
              type="text"
              placeholder="e.g. Smart Campus Energy Grid"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
            />
          </div>

          <div className="sideas-field">
            <label htmlFor="wizard-idea-domain">Domain / Category *</label>
            <CustomSelect
              id="wizard-idea-domain"
              value={domain}
              placeholder="Select domain"
              options={DOMAIN_OPTIONS}
              onChange={(val) => {
                setDomain(val);
                setError('');
              }}
            />
          </div>

          <div className="sideas-field">
            <label htmlFor="wizard-idea-problem">Problem Statement *</label>
            <input
              id="wizard-idea-problem"
              type="text"
              placeholder="Concise statement of the problem you are solving"
              value={problem}
              onChange={(e) => {
                setProblem(e.target.value);
                setError('');
              }}
            />
          </div>

          <div className="sideas-field">
            <label htmlFor="wizard-idea-desc">
              Problem Statement Description *
            </label>
            <textarea
              id="wizard-idea-desc"
              rows={4}
              placeholder="Describe the problem in detail, who faces it, and why it matters..."
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setError('');
              }}
            />
          </div>

          <div className="sideas-field">
            <label htmlFor="wizard-idea-solution">Proposed Solution *</label>
            <textarea
              id="wizard-idea-solution"
              rows={4}
              placeholder="Explain your proposed solution, architecture, or how it solves the problem..."
              value={solution}
              onChange={(e) => {
                setSolution(e.target.value);
                setError('');
              }}
            />
          </div>

          <div className="sideas-wizard-actions">
            <button
              type="button"
              className="sideas-secondary-btn"
              onClick={() => {
                setError('');
                setStep(1);
                window.scrollTo(0, 0);
              }}
            >
              ← Back to Team Details
            </button>
            <button
              type="button"
              className="sideas-primary-btn"
              onClick={handleStep2Next}
            >
              Next: Drive Links →
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <form className="sideas-form" onSubmit={handleSubmit} noValidate>
          <div className="sideas-field">
            <label htmlFor="wizard-ppt-url">
              Pitch Slides Link (PDF on Google Drive — Max 10 Slides) *
            </label>
            <input
              id="wizard-ppt-url"
              type="url"
              placeholder="https://drive.google.com/file/d/..."
              value={pptDriveUrl}
              onChange={(e) => {
                setPptDriveUrl(e.target.value);
                setError('');
              }}
              disabled={submitting}
            />
            <span className="auth-field-hint">
              Convert your PPT (max 10 slides) to PDF, upload to Google Drive
              with &ldquo;Anyone with the link can view&rdquo;, and paste the
              link here.
            </span>
          </div>

          <div className="sideas-field">
            <label htmlFor="wizard-video-url">
              Explainer Video Link (Google Drive — Problem &amp; Solution) *
            </label>
            <input
              id="wizard-video-url"
              type="url"
              placeholder="https://drive.google.com/file/d/..."
              value={videoDriveUrl}
              onChange={(e) => {
                setVideoDriveUrl(e.target.value);
                setError('');
              }}
              disabled={submitting}
            />
            <span className="auth-field-hint">
              Upload a short video explaining your Problem Statement and
              Proposed Solution to Google Drive and paste the shareable link.
            </span>
          </div>

          <div className="sideas-wizard-actions">
            <button
              type="button"
              className="sideas-secondary-btn"
              onClick={() => {
                setError('');
                setStep(2);
                window.scrollTo(0, 0);
              }}
              disabled={submitting}
            >
              ← Back to Idea &amp; Solution
            </button>
            <button
              type="submit"
              className="sideas-primary-btn"
              disabled={submitting}
            >
              {submitting ? 'Submitting Idea...' : 'Submit Idea'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default IdeaSubmissionWizard;
