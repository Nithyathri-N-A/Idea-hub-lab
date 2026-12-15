import { useCallback, useEffect, useState } from 'react';
import GlobalLoader from '../../components/GlobalLoader';
import {
  fetchStudentTeamsAndInvites,
  getCachedStudentTeamsAndInvites,
  respondToTeamInvitation,
} from '../../services/studentIdeasService';
import { supabase } from '../../services/supabaseClient';
import '../../styles/pages/RoleWorkspace.css';

function StudentTeamsPage({ studentProfile, onCompleteProfile, onOpenIdeas }) {
  const initialCache = getCachedStudentTeamsAndInvites(studentProfile?.id);
  const [invitations, setInvitations] = useState(
    initialCache?.invitations || []
  );
  const [sentRequests, setSentRequests] = useState(
    initialCache?.sentRequests || []
  );
  const [teams, setTeams] = useState(initialCache?.teams || []);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = useCallback(async (showLoader = false) => {
    if (!studentProfile?.id) return;
    if (showLoader) setLoading(true);
    setError('');
    try {
      const data = await fetchStudentTeamsAndInvites(studentProfile.id);
      setInvitations(data.invitations || []);
      setSentRequests(data.sentRequests || []);
      setTeams(data.teams || []);
    } catch (err) {
      setError(err.message || 'Could not load teams and invitations.');
    } finally {
      if (showLoader) setLoading(false);
    }
  }, [studentProfile?.id]);

  useEffect(() => {
    const cached = getCachedStudentTeamsAndInvites(studentProfile?.id);
    if (cached) {
      setInvitations(cached.invitations || []);
      setSentRequests(cached.sentRequests || []);
      setTeams(cached.teams || []);
    }
    loadData(!cached);
  }, [studentProfile?.id, loadData]);

  useEffect(() => {
    if (!studentProfile?.id) return undefined;
    const channel = supabase
      .channel(`student-teams-rt-${studentProfile.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'join_requests' },
        () => loadData(false)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'team_members' },
        () => loadData(false)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [studentProfile?.id, loadData]);

  const handleRespond = async (inv, accept) => {
    setError('');
    setNotice('');
    setBusyId(inv.id);
    try {
      await respondToTeamInvitation({
        requestId: inv.id,
        teamId: inv.team_id,
        studentId: studentProfile.id,
        accept,
      });
      await loadData();
      setNotice(
        accept
          ? `You joined team "${inv.teams?.team_name}"! You can now view the idea under My Ideas.`
          : `You declined the invitation from "${inv.teams?.team_name}".`
      );
    } catch (err) {
      setError(err.message || 'Could not update invitation.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="workspace-page">
      <section className="workspace-banner">
        <div>
          <span className="workspace-eyebrow">Student Collaboration</span>
          <h1>Teams &amp; Invitations</h1>
          <p>
            Accept or reject team invitations from peers, and view all active
            project teams you belong to.
          </p>
        </div>
        {onOpenIdeas && (
          <button
            type="button"
            className="workspace-primary-btn"
            onClick={onOpenIdeas}
          >
            Go to My Ideas →
          </button>
        )}
      </section>

      {error && (
        <div className="sideas-alert" role="alert" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {notice && (
        <div className="dashboard-notice" role="status" style={{ marginBottom: '1rem' }}>
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')}>
            ×
          </button>
        </div>
      )}

      {!studentProfile?.id ? (
        <section className="sideas-empty-card">
          <h2>Complete Your Student Profile First</h2>
          <p>
            Complete your student profile so peers can invite you to their teams
            by email.
          </p>
          {onCompleteProfile && (
            <button
              type="button"
              className="workspace-primary-btn"
              onClick={onCompleteProfile}
            >
              Complete Profile →
            </button>
          )}
        </section>
      ) : loading ? (
        <GlobalLoader message="Loading your teams" fullScreen={false} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Pending Invitations Section */}
          <section>
            <h2 style={{ fontSize: '1.15rem', marginBottom: '0.85rem', color: 'var(--color-text-main)' }}>
              Pending Team Invitations ({invitations.length})
            </h2>
            {invitations.length === 0 ? (
              <div className="workspace-card">
                <p>No pending team invitations right now.</p>
              </div>
            ) : (
              <div className="workspace-grid">
                {invitations.map((inv) => {
                  const team = inv.teams || {};
                  const idea = team.ideas || {};
                  const leadName = team.lead?.users?.name || 'Team Lead';
                  const isBusy = busyId === inv.id;

                  return (
                    <article key={inv.id} className="workspace-card">
                      <div className="workspace-card-top">
                        <span className="workspace-domain-tag">
                          {team.team_name || 'Team Invite'}
                        </span>
                        <span className="workspace-status-pill workspace-status-pill--pending">
                          PENDING
                        </span>
                      </div>
                      <h3>{idea.title || 'New Innovation Project'}</h3>
                      <p>
                        Invited by <strong>{leadName}</strong>
                        {idea.problem ? ` — ${idea.problem}` : ''}
                      </p>
                      <div className="workspace-card-footer">
                        <div className="workspace-actions-row">
                          <button
                            type="button"
                            className="workspace-primary-btn"
                            onClick={() => handleRespond(inv, true)}
                            disabled={isBusy}
                          >
                            {isBusy ? 'Processing...' : 'Accept'}
                          </button>
                          <button
                            type="button"
                            className="workspace-outline-btn"
                            onClick={() => handleRespond(inv, false)}
                            disabled={isBusy}
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Sent Join Requests Section */}
          <section>
            <h2 style={{ fontSize: '1.15rem', marginBottom: '0.85rem', color: 'var(--color-text-main)' }}>
              Sent Join Requests ({sentRequests.length})
            </h2>
            {sentRequests.length === 0 ? (
              <div className="workspace-card">
                <p>
                  You haven&apos;t sent any join requests yet. Browse published
                  ideas on Home to request joining a team.
                </p>
              </div>
            ) : (
              <div className="workspace-grid">
                {sentRequests.map((req) => {
                  const team = req.teams || {};
                  const idea = team.ideas || {};
                  const leadName = team.lead?.users?.name || 'Team Lead';
                  const reqStatus = (req.status || 'PENDING').toUpperCase();
                  const pillClass =
                    reqStatus === 'ACCEPTED'
                      ? 'workspace-status-pill--selected'
                      : reqStatus === 'REJECTED'
                        ? 'workspace-status-pill--rejected'
                        : 'workspace-status-pill--pending';

                  return (
                    <article key={req.id} className="workspace-card">
                      <div className="workspace-card-top">
                        <span className="workspace-domain-tag">
                          {team.team_name || 'Team'}
                        </span>
                        <span className={`workspace-status-pill ${pillClass}`}>
                          {reqStatus}
                        </span>
                      </div>
                      <h3>{idea.title || 'Published Idea'}</h3>
                      <p>
                        Team Lead: <strong>{leadName}</strong>
                        {idea.domain ? ` • ${idea.domain}` : ''}
                      </p>
                      {req.message && (
                        <p style={{ fontStyle: 'italic', marginTop: '0.35rem' }}>
                          “{req.message}”
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Active Teams Section */}
          <section>
            <h2 style={{ fontSize: '1.15rem', marginBottom: '0.85rem', color: 'var(--color-text-main)' }}>
              My Active Teams ({teams.length})
            </h2>
            {teams.length === 0 ? (
              <div className="workspace-card">
                <p>
                  You haven&apos;t joined any teams yet. Submit an idea or
                  accept an invitation above.
                </p>
              </div>
            ) : (
              <div className="workspace-grid">
                {teams.map((tm) => (
                  <article key={tm.id} className="workspace-card">
                    <div className="workspace-card-top">
                      <span className="workspace-domain-tag">
                        {tm.teams?.ideas?.domain || 'Innovation'}
                      </span>
                      <span className="workspace-status-pill workspace-status-pill--selected">
                        {tm.member_role || 'Member'}
                      </span>
                    </div>
                    <h3>{tm.teams?.team_name || 'Team'}</h3>
                    <p>
                      Project:{' '}
                      <strong>
                        {tm.teams?.ideas?.title || 'Submitted Idea'}
                      </strong>{' '}
                      ({tm.teams?.ideas?.status || 'PENDING'})
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

export default StudentTeamsPage;
