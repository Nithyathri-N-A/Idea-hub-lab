import { getCached, invalidateCache, setCached } from './cacheService';
import { invalidateIdeasCache } from './ideasService';
import { supabase } from './supabaseClient';

function ideasCacheKey(studentId) {
  return `student_ideas_${studentId}`;
}

export function getCachedStudentIdeas(studentId) {
  return studentId ? getCached(ideasCacheKey(studentId)) : null;
}

export function invalidateStudentIdeasCache(studentId) {
  if (studentId) {
    invalidateCache(ideasCacheKey(studentId));
  }
}

/**
 * Look up a registered student by email for team invitations.
 */
export async function lookupStudentByEmail(email) {
  const normalized = email.trim().toLowerCase();
  if (!normalized) {
    throw new Error('Please enter an email address.');
  }

  const { data: userRow, error: userErr } = await supabase
    .from('users')
    .select('id, name, email, role')
    .eq('email', normalized)
    .maybeSingle();

  if (userErr) {
    throw new Error(userErr.message || 'Failed to look up user.');
  }
  if (!userRow) {
    throw new Error('No user found with this email.');
  }
  if (userRow.role && userRow.role.toLowerCase() !== 'student') {
    throw new Error('This user is not registered as a student.');
  }

  const { data: studentRow, error: studentErr } = await supabase
    .from('students')
    .select('id, usn, branch, college')
    .eq('user_id', userRow.id)
    .maybeSingle();

  if (studentErr) {
    throw new Error(studentErr.message || 'Failed to fetch student details.');
  }
  if (!studentRow) {
    throw new Error(
      'This student has not completed their student registration yet.'
    );
  }

  return {
    userId: userRow.id,
    studentId: studentRow.id,
    name: userRow.name,
    email: userRow.email,
    usn: studentRow.usn || 'USN not set',
    branch: studentRow.branch || '',
  };
}

/**
 * Fetch all ideas where the student is an accepted member or lead of the idea's team.
 */
export async function fetchStudentIdeas(studentId) {
  if (!studentId) return [];

  const cacheKey = ideasCacheKey(studentId);

  const [
    { data: memberships, error: memErr },
    { data: ledTeams, error: leadErr },
  ] = await Promise.all([
    supabase
      .from('team_members')
      .select('team_id, member_role')
      .eq('student_id', studentId),
    supabase.from('teams').select('id').eq('lead_id', studentId),
  ]);

  if (memErr) {
    throw new Error(memErr.message || 'Failed to load your team memberships.');
  }
  if (leadErr) {
    throw new Error(leadErr.message || 'Failed to load your led teams.');
  }

  const teamIds = Array.from(
    new Set(
      [
        ...(memberships || []).map((m) => m.team_id),
        ...(ledTeams || []).map((t) => t.id),
      ].filter(Boolean)
    )
  );

  if (teamIds.length === 0) {
    setCached(cacheKey, []);
    return [];
  }

  const { data: ideas, error: ideasErr } = await supabase
    .from('ideas')
    .select(`
      id,
      team_id,
      title,
      description,
      problem,
      solution,
      domain,
      status,
      is_submitted,
      is_reviewed,
      is_published,
      created_at,
      updated_at,
      teams:team_id (
        id,
        team_name,
        lead_id,
        team_members (
          id,
          student_id,
          member_role,
          students (
            id,
            usn,
            users (
              id,
              name,
              email
            )
          )
        ),
        join_requests (
          id,
          student_id,
          request_type,
          message,
          status,
          is_accepted,
          created_at,
          students (
            id,
            usn,
            college,
            branch,
            year_of_study,
            skills,
            interest,
            github,
            portfolio,
            linkedin,
            city,
            users (
              id,
              name,
              email,
              phone,
              avatar_url
            )
          )
        )
      ),
      idea_reviews (
        id,
        status,
        remarks,
        is_selected,
        reviewed_at
      ),
      idea_attachments (
        id,
        file_url,
        file_type,
        uploaded_at
      ),
      mentor_assignments (
        id,
        assigned_at,
        mentors (
          id,
          designation,
          organization,
          department,
          field,
          experience,
          linkedin,
          users (
            id,
            name,
            email,
            phone
          )
        )
      ),
      investor_interests (
        id,
        interest_type,
        message,
        created_at,
        organizations:org_id (
          id,
          org_name,
          org_type,
          industry
        )
      )
    `)
    .in('team_id', teamIds)
    .order('created_at', { ascending: false });

  if (ideasErr) {
    throw new Error(ideasErr.message || 'Failed to load your ideas.');
  }

  const result = ideas || [];
  setCached(cacheKey, result);
  return result;
}

/**
 * Create a team (with lead in team_members), send invitations to other members
 * via join_requests (PENDING), create the idea, and save Drive links.
 */
export async function submitNewIdeaWithTeam({
  leadStudentId,
  teamName,
  members = [],
  title,
  domain,
  problem,
  description,
  solution,
  pptDriveUrl,
  videoDriveUrl,
}) {
  if (!leadStudentId) {
    throw new Error('Please complete your student profile before submitting.');
  }

  // 1. Create team
  const { data: teamRow, error: teamErr } = await supabase
    .from('teams')
    .insert([
      {
        team_name: teamName.trim(),
        lead_id: leadStudentId,
      },
    ])
    .select()
    .single();

  if (teamErr) {
    throw new Error(teamErr.message || 'Failed to create team.');
  }

  // 2. Insert ONLY Team Lead into team_members immediately
  const { error: leadMemberErr } = await supabase
    .from('team_members')
    .insert([
      {
        team_id: teamRow.id,
        student_id: leadStudentId,
        member_role: 'Team Lead',
      },
    ]);

  if (leadMemberErr) {
    throw new Error(leadMemberErr.message || 'Failed to register team lead.');
  }

  // 3. Send invitations to additional members via join_requests (PENDING)
  const invitedRows = members
    .filter((m) => m.studentId !== leadStudentId)
    .map((m) => ({
      team_id: teamRow.id,
      student_id: m.studentId,
      status: 'PENDING',
      is_accepted: false,
    }));

  if (invitedRows.length > 0) {
    const { error: inviteErr } = await supabase
      .from('join_requests')
      .insert(invitedRows);

    if (inviteErr) {
      throw new Error(inviteErr.message || 'Failed to send team invitations.');
    }
  }

  // 4. Insert idea
  const { data: ideaRow, error: ideaErr } = await supabase
    .from('ideas')
    .insert([
      {
        team_id: teamRow.id,
        title: title.trim(),
        domain: domain.trim(),
        problem: problem.trim(),
        description: description.trim(),
        solution: solution.trim(),
        status: 'PENDING',
        is_published: false,
      },
    ])
    .select()
    .single();

  if (ideaErr) {
    throw new Error(ideaErr.message || 'Failed to save idea.');
  }

  // 5. Save Drive links into idea_attachments
  const attachmentRows = [];
  if (pptDriveUrl?.trim()) {
    attachmentRows.push({
      idea_id: ideaRow.id,
      file_url: pptDriveUrl.trim(),
      file_type: 'PPT_PDF',
    });
  }
  if (videoDriveUrl?.trim()) {
    attachmentRows.push({
      idea_id: ideaRow.id,
      file_url: videoDriveUrl.trim(),
      file_type: 'EXPLAINER_VIDEO',
    });
  }

  if (attachmentRows.length > 0) {
    const { error: attachErr } = await supabase
      .from('idea_attachments')
      .insert(attachmentRows);

    if (attachErr) {
      throw new Error(
        attachErr.message || 'Idea saved, but failed to attach Drive links.'
      );
    }
  }

  // 6. Link teams.idea_id -> ideaRow.id
  await supabase
    .from('teams')
    .update({ idea_id: ideaRow.id })
    .eq('id', teamRow.id);

  invalidateStudentIdeasCache(leadStudentId);
  return ideaRow;
}

/**
 * Fetch pending invitations and active teams for a student (StudentTeamsPage).
 */
export function getCachedStudentTeamsAndInvites(studentId) {
  return studentId ? getCached(`student_teams_${studentId}`) : null;
}

export async function fetchStudentTeamsAndInvites(studentId) {
  if (!studentId) return { invitations: [], sentRequests: [], teams: [] };

  const [
    { data: invites, error: invErr },
    { data: sentReqs, error: sentErr },
    { data: memberships, error: memErr },
  ] = await Promise.all([
    supabase
      .from('join_requests')
      .select(`
        id,
        team_id,
        status,
        is_accepted,
        created_at,
        teams:team_id (
          id,
          team_name,
          lead_id,
          ideas:idea_id (
            id,
            title,
            domain,
            problem
          ),
          lead:lead_id (
            id,
            usn,
            users (
              id,
              name,
              email
            )
          )
        )
      `)
      .eq('student_id', studentId)
      .eq('request_type', 'INVITE')
      .eq('status', 'PENDING')
      .order('created_at', { ascending: false }),
    supabase
      .from('join_requests')
      .select(`
        id,
        team_id,
        status,
        is_accepted,
        message,
        created_at,
        teams:team_id (
          id,
          team_name,
          lead_id,
          ideas:idea_id (
            id,
            title,
            domain,
            problem
          ),
          lead:lead_id (
            id,
            usn,
            users (
              id,
              name,
              email
            )
          )
        )
      `)
      .eq('student_id', studentId)
      .eq('request_type', 'JOIN_REQUEST')
      .order('created_at', { ascending: false }),
    supabase
      .from('team_members')
      .select(`
        id,
        member_role,
        joined_at,
        teams:team_id (
          id,
          team_name,
          ideas:idea_id (
            id,
            title,
            domain,
            status
          )
        )
      `)
      .eq('student_id', studentId)
      .order('joined_at', { ascending: false }),
  ]);

  if (invErr) throw new Error(invErr.message || 'Failed to load invitations.');
  if (sentErr) throw new Error(sentErr.message || 'Failed to load sent join requests.');
  if (memErr) throw new Error(memErr.message || 'Failed to load your teams.');

  const result = {
    invitations: invites || [],
    sentRequests: sentReqs || [],
    teams: memberships || [],
  };
  setCached(`student_teams_${studentId}`, result);
  return result;
}

/**
 * Accept or reject a team invitation.
 * Accepting marks join_requests ACCEPTED and inserts the student into team_members.
 */
export async function respondToTeamInvitation({
  requestId,
  teamId,
  studentId,
  accept,
}) {
  if (accept) {
    const { error: updErr } = await supabase
      .from('join_requests')
      .update({ status: 'ACCEPTED', is_accepted: true })
      .eq('id', requestId);

    if (updErr) throw new Error(updErr.message || 'Failed to accept invitation.');

    const { error: memErr } = await supabase
      .from('team_members')
      .insert([
        {
          team_id: teamId,
          student_id: studentId,
          member_role: 'Member',
        },
      ]);

    // Ignore duplicate key if already a member
    if (memErr && !memErr.message?.toLowerCase().includes('duplicate')) {
      throw new Error(memErr.message || 'Failed to add you to the team.');
    }

    invalidateStudentIdeasCache(studentId);
  } else {
    const { error: rejErr } = await supabase
      .from('join_requests')
      .update({ status: 'REJECTED', is_accepted: false })
      .eq('id', requestId);

    if (rejErr) throw new Error(rejErr.message || 'Failed to reject invitation.');
    invalidateStudentIdeasCache(studentId);
  }
}

/**
 * Reinvite a student whose invitation was rejected.
 */
export async function reinviteTeamMember(requestId, leadStudentId) {
  const { error } = await supabase
    .from('join_requests')
    .update({ status: 'PENDING', is_accepted: false })
    .eq('id', requestId);

  if (error) throw new Error(error.message || 'Failed to reinvite member.');
  invalidateStudentIdeasCache(leadStudentId);
}

/**
 * Remove a pending or rejected invitation from a team.
 */
export async function removeTeamInvitation(requestId, leadStudentId) {
  const { error } = await supabase
    .from('join_requests')
    .delete()
    .eq('id', requestId);

  if (error) throw new Error(error.message || 'Failed to remove invitation.');
  invalidateStudentIdeasCache(leadStudentId);
}

/**
 * Send a student-initiated join request to a published, reviewer-selected idea's team.
 */
export async function sendTeamJoinRequest({ teamId, studentId, message = '' }) {
  if (!teamId || !studentId) {
    throw new Error('Complete your student profile before sending a join request.');
  }

  // Verify not already a team member
  const { data: existingMember } = await supabase
    .from('team_members')
    .select('id')
    .eq('team_id', teamId)
    .eq('student_id', studentId)
    .maybeSingle();

  if (existingMember) {
    throw new Error('You are already a member of this team.');
  }

  // Check if a request or invitation already exists for this student & team
  const { data: existingReq } = await supabase
    .from('join_requests')
    .select('id, status, request_type')
    .eq('team_id', teamId)
    .eq('student_id', studentId)
    .maybeSingle();

  if (existingReq) {
    if (existingReq.status === 'PENDING') {
      throw new Error(
        existingReq.request_type === 'INVITE'
          ? 'This team has already invited you! Check your Teams page to accept.'
          : 'You already have a pending join request for this team.'
      );
    }
    if (existingReq.status === 'ACCEPTED') {
      throw new Error('You are already a member of this team.');
    }
    if (existingReq.status === 'REJECTED') {
      throw new Error('Your previous request to this team was declined.');
    }
  }

  const { error } = await supabase.from('join_requests').insert([
    {
      team_id: teamId,
      student_id: studentId,
      request_type: 'JOIN_REQUEST',
      message: message?.trim() || null,
      status: 'PENDING',
      is_accepted: false,
    },
  ]);

  if (error) {
    throw new Error(error.message || 'Failed to send join request.');
  }

  invalidateIdeasCache();
  invalidateStudentIdeasCache(studentId);
  invalidateCache(`student_teams_${studentId}`);
}

/**
 * Team Lead accepts or rejects an incoming student join request.
 */
export async function respondToJoinRequest({
  requestId,
  teamId,
  studentId,
  leadStudentId,
  accept,
}) {
  if (accept) {
    const { error: updErr } = await supabase
      .from('join_requests')
      .update({ status: 'ACCEPTED', is_accepted: true })
      .eq('id', requestId);

    if (updErr) throw new Error(updErr.message || 'Failed to accept join request.');

    const { error: memErr } = await supabase.from('team_members').insert([
      {
        team_id: teamId,
        student_id: studentId,
        member_role: 'Member',
      },
    ]);

    if (memErr && !memErr.message?.toLowerCase().includes('duplicate')) {
      throw new Error(memErr.message || 'Failed to add student to the team.');
    }
  } else {
    const { error: rejErr } = await supabase
      .from('join_requests')
      .update({ status: 'REJECTED', is_accepted: false })
      .eq('id', requestId);

    if (rejErr) throw new Error(rejErr.message || 'Failed to reject join request.');
  }

  invalidateStudentIdeasCache(leadStudentId);
  invalidateStudentIdeasCache(studentId);
  invalidateCache(`student_teams_${studentId}`);
  invalidateIdeasCache();
}

/**
 * Invite a new member by email to an existing team.
 */
export async function inviteMemberToExistingTeam({
  teamId,
  email,
  leadStudentId,
}) {
  const studentInfo = await lookupStudentByEmail(email);

  if (studentInfo.studentId === leadStudentId) {
    throw new Error('You are already the Team Lead.');
  }

  const { data: existingMember } = await supabase
    .from('team_members')
    .select('id')
    .eq('team_id', teamId)
    .eq('student_id', studentInfo.studentId)
    .maybeSingle();

  if (existingMember) {
    throw new Error('This student is already an accepted member of your team.');
  }

  const { data: existingInvite } = await supabase
    .from('join_requests')
    .select('id, status')
    .eq('team_id', teamId)
    .eq('student_id', studentInfo.studentId)
    .maybeSingle();

  if (existingInvite) {
    if (existingInvite.status === 'PENDING') {
      throw new Error('An invitation is already pending for this student.');
    }
    const { error: updErr } = await supabase
      .from('join_requests')
      .update({ status: 'PENDING', is_accepted: false })
      .eq('id', existingInvite.id);
    if (updErr) throw new Error(updErr.message);
  } else {
    const { error: insErr } = await supabase.from('join_requests').insert([
      {
        team_id: teamId,
        student_id: studentInfo.studentId,
        status: 'PENDING',
        is_accepted: false,
      },
    ]);
    if (insErr) throw new Error(insErr.message || 'Failed to send invitation.');
  }

  invalidateStudentIdeasCache(leadStudentId);
  return studentInfo;
}

/**
 * Verify that the idea is not yet reviewed (locked) and that the caller is Team Lead.
 */
async function assertEditableByLead(ideaId, leadStudentId) {
  const { data: ideaRow, error: ideaErr } = await supabase
    .from('ideas')
    .select('id, team_id, status, is_reviewed, teams:team_id ( id, lead_id )')
    .eq('id', ideaId)
    .maybeSingle();

  if (ideaErr) {
    throw new Error(ideaErr.message || 'Failed to verify idea permissions.');
  }
  if (!ideaRow) {
    throw new Error('Idea not found.');
  }
  if (
    ideaRow.is_reviewed &&
    (ideaRow.status || '').toUpperCase() !== 'REJECTED'
  ) {
    throw new Error('This idea has already been reviewed and cannot be edited.');
  }
  if (ideaRow.teams?.lead_id && ideaRow.teams.lead_id !== leadStudentId) {
    throw new Error('Only the Team Lead can edit or submit this idea.');
  }
  return ideaRow;
}

/**
 * Step 1 Save: Create a new team, register Team Lead, send invitations via join_requests,
 * and create an initial DRAFT idea row so all team members can access it.
 */
export async function createDraftTeamAndIdea({
  teamName,
  members = [],
  leadStudentId,
}) {
  if (!leadStudentId) {
    throw new Error('Please complete your student profile before creating a team.');
  }
  if (!teamName?.trim()) {
    throw new Error('Team Name is required.');
  }

  const { data: teamRow, error: teamErr } = await supabase
    .from('teams')
    .insert([{ team_name: teamName.trim(), lead_id: leadStudentId }])
    .select()
    .single();

  if (teamErr) {
    throw new Error(teamErr.message || 'Failed to create team.');
  }

  const { error: leadMemberErr } = await supabase.from('team_members').insert([
    {
      team_id: teamRow.id,
      student_id: leadStudentId,
      member_role: 'Team Lead',
    },
  ]);

  if (leadMemberErr) {
    throw new Error(leadMemberErr.message || 'Failed to register team lead.');
  }

  const invitedRows = members
    .filter((m) => m.studentId !== leadStudentId)
    .map((m) => ({
      team_id: teamRow.id,
      student_id: m.studentId,
      status: 'PENDING',
      is_accepted: false,
    }));

  if (invitedRows.length > 0) {
    const { error: inviteErr } = await supabase
      .from('join_requests')
      .insert(invitedRows);
    if (inviteErr) {
      throw new Error(inviteErr.message || 'Failed to send team invitations.');
    }
  }

  const { data: ideaRow, error: ideaErr } = await supabase
    .from('ideas')
    .insert([
      {
        team_id: teamRow.id,
        title: 'Untitled Draft Idea',
        domain: '',
        problem: '',
        description: '',
        solution: '',
        status: 'DRAFT',
        is_submitted: false,
        is_reviewed: false,
        is_published: false,
      },
    ])
    .select()
    .single();

  if (ideaErr) {
    throw new Error(ideaErr.message || 'Failed to create draft idea.');
  }

  await supabase
    .from('teams')
    .update({ idea_id: ideaRow.id })
    .eq('id', teamRow.id);

  invalidateStudentIdeasCache(leadStudentId);
  return { team: teamRow, idea: ideaRow };
}

/**
 * Update team name (Team Lead only, before review is complete).
 */
export async function updateTeamName({
  ideaId,
  teamId,
  teamName,
  leadStudentId,
}) {
  if (!teamName?.trim()) {
    throw new Error('Team Name cannot be empty.');
  }
  await assertEditableByLead(ideaId, leadStudentId);

  const { error } = await supabase
    .from('teams')
    .update({ team_name: teamName.trim() })
    .eq('id', teamId);

  if (error) {
    throw new Error(error.message || 'Failed to update team name.');
  }
  await supabase
    .from('ideas')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', ideaId);
  invalidateStudentIdeasCache(leadStudentId);
}

/**
 * Remove an accepted member from a team (Team Lead only, before review is complete).
 */
export async function removeAcceptedTeamMember({
  ideaId,
  teamId,
  memberStudentId,
  leadStudentId,
}) {
  if (memberStudentId === leadStudentId) {
    throw new Error('Team Lead cannot be removed from the team.');
  }
  await assertEditableByLead(ideaId, leadStudentId);

  const { error: memErr } = await supabase
    .from('team_members')
    .delete()
    .eq('team_id', teamId)
    .eq('student_id', memberStudentId);

  if (memErr) {
    throw new Error(memErr.message || 'Failed to remove team member.');
  }

  await supabase
    .from('join_requests')
    .delete()
    .eq('team_id', teamId)
    .eq('student_id', memberStudentId);

  invalidateStudentIdeasCache(leadStudentId);
}

/**
 * Step 2 Save: Update idea title, domain, problem, description, and solution.
 */
export async function saveIdeaDetailsStep({
  ideaId,
  leadStudentId,
  title,
  domain,
  problem,
  description,
  solution,
}) {
  await assertEditableByLead(ideaId, leadStudentId);

  const { data, error } = await supabase
    .from('ideas')
    .update({
      title: (title || '').trim() || 'Untitled Draft Idea',
      domain: (domain || '').trim(),
      problem: (problem || '').trim(),
      description: (description || '').trim(),
      solution: (solution || '').trim(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', ideaId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to save idea details.');
  }
  invalidateStudentIdeasCache(leadStudentId);
  return data;
}

/**
 * Step 3 Save: Upsert/replace Drive links in idea_attachments for an idea.
 */
export async function saveIdeaAttachmentsStep({
  ideaId,
  leadStudentId,
  pptDriveUrl,
  videoDriveUrl,
}) {
  await assertEditableByLead(ideaId, leadStudentId);

  const syncAttachment = async (fileType, url) => {
    const trimmed = (url || '').trim();
    await supabase
      .from('idea_attachments')
      .delete()
      .eq('idea_id', ideaId)
      .eq('file_type', fileType);

    if (trimmed) {
      const { error } = await supabase.from('idea_attachments').insert([
        {
          idea_id: ideaId,
          file_url: trimmed,
          file_type: fileType,
        },
      ]);
      if (error) {
        throw new Error(error.message || `Failed to save ${fileType} link.`);
      }
    }
  };

  await syncAttachment('PPT_PDF', pptDriveUrl);
  await syncAttachment('EXPLAINER_VIDEO', videoDriveUrl);
  await supabase
    .from('ideas')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', ideaId);
  invalidateStudentIdeasCache(leadStudentId);
}

/**
 * Final Submit: Marks the draft idea as submitted (is_submitted = true, status = 'PENDING')
 * so reviewers can fetch it. Only allowed for Team Lead before review is complete.
 */
export async function submitDraftIdea({ ideaId, leadStudentId }) {
  await assertEditableByLead(ideaId, leadStudentId);

  const { data: ideaRow, error: fetchErr } = await supabase
    .from('ideas')
    .select(`
      id,
      title,
      domain,
      problem,
      description,
      solution,
      is_reviewed,
      teams:team_id ( team_name ),
      idea_attachments ( file_type, file_url )
    `)
    .eq('id', ideaId)
    .single();

  if (fetchErr || !ideaRow) {
    throw new Error(fetchErr?.message || 'Could not load idea for submission.');
  }
  if (!ideaRow.teams?.team_name?.trim()) {
    throw new Error('Team Name is required before submitting.');
  }
  if (!ideaRow.title?.trim() || ideaRow.title === 'Untitled Draft Idea') {
    throw new Error('Please enter a proper Idea Title before submitting.');
  }
  if (!ideaRow.domain?.trim()) {
    throw new Error('Please select a Domain before submitting.');
  }
  if (!ideaRow.problem?.trim()) {
    throw new Error('Problem Statement is required before submitting.');
  }
  if (!ideaRow.description?.trim()) {
    throw new Error('Problem Statement Description is required before submitting.');
  }
  if (!ideaRow.solution?.trim()) {
    throw new Error('Proposed Solution is required before submitting.');
  }

  const attachments = ideaRow.idea_attachments || [];
  const hasPpt = attachments.some((a) => a.file_type === 'PPT_PDF' && a.file_url);
  const hasVideo = attachments.some(
    (a) => a.file_type === 'EXPLAINER_VIDEO' && a.file_url
  );
  if (!hasPpt) {
    throw new Error('Please save your Pitch Slides (PDF) Drive link before submitting.');
  }
  if (!hasVideo) {
    throw new Error('Please save your Explainer Video Drive link before submitting.');
  }

  const { data, error } = await supabase
    .from('ideas')
    .update({
      is_submitted: true,
      status: 'PENDING',
      updated_at: new Date().toISOString(),
    })
    .eq('id', ideaId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to submit idea.');
  }

  invalidateStudentIdeasCache(leadStudentId);
  return data;
}

/**
 * Resubmit a REJECTED idea after making changes so reviewers can re-evaluate it.
 */
export async function resubmitRejectedIdea({ ideaId, leadStudentId }) {
  const { data: ideaRow, error: fetchErr } = await supabase
    .from('ideas')
    .select('id, title, problem, solution, description, status, teams:team_id ( lead_id )')
    .eq('id', ideaId)
    .maybeSingle();

  if (fetchErr || !ideaRow) {
    throw new Error(fetchErr?.message || 'Idea not found.');
  }
  if (ideaRow.teams?.lead_id !== leadStudentId) {
    throw new Error('Only the Team Lead can resubmit this idea.');
  }
  if ((ideaRow.status || '').toUpperCase() !== 'REJECTED') {
    throw new Error('Only rejected ideas can be resubmitted.');
  }
  if (
    !ideaRow.title?.trim() ||
    !ideaRow.problem?.trim() ||
    !ideaRow.solution?.trim() ||
    !ideaRow.description?.trim()
  ) {
    throw new Error(
      'Please complete Idea Title, Problem Statement, Problem Description, and Proposed Solution before resubmitting.'
    );
  }

  const { data: updated, error: updErr } = await supabase
    .from('ideas')
    .update({
      status: 'PENDING',
      is_submitted: true,
      is_reviewed: false,
      is_published: false,
      updated_at: new Date().toISOString(),
    })
    .eq('id', ideaId)
    .select()
    .single();

  if (updErr) {
    throw new Error(updErr.message || 'Failed to resubmit idea.');
  }

  invalidateStudentIdeasCache(leadStudentId);
  return updated;
}

/**
 * Delete a draft or unreviewed idea (Team Lead only, before review is complete).
 * Relies on ON DELETE CASCADE in Supabase to remove attachments, team, and members.
 */
export async function deleteIdeaByLead({ ideaId, leadStudentId }) {
  await assertEditableByLead(ideaId, leadStudentId);

  const { data: mentorRows } = await supabase
    .from('mentor_assignments')
    .select('id')
    .eq('idea_id', ideaId)
    .limit(1);

  if (mentorRows && mentorRows.length > 0) {
    throw new Error(
      'This project has an assigned mentor and cannot be deleted by the team. Only the assigned mentor can close and delete it.'
    );
  }

  const { error } = await supabase
    .from('ideas')
    .delete()
    .eq('id', ideaId);

  if (error) {
    throw new Error(error.message || 'Failed to delete idea.');
  }

  invalidateStudentIdeasCache(leadStudentId);
}

/**
 * Save or update prototype deliverables (Demo Drive URL / Source Repo URL) in Phase 5
 * for a SELECTED idea (Team Lead only).
 */
export async function savePrototypeDeliverables({
  ideaId,
  leadStudentId,
  demoUrl,
  repoUrl,
}) {
  const { data: ideaRow, error: ideaErr } = await supabase
    .from('ideas')
    .select('id, status, teams:team_id ( lead_id )')
    .eq('id', ideaId)
    .maybeSingle();

  if (ideaErr || !ideaRow) {
    throw new Error(ideaErr?.message || 'Idea not found.');
  }
  if (ideaRow.teams?.lead_id !== leadStudentId) {
    throw new Error('Only the Team Lead can update prototype deliverables.');
  }
  if ((ideaRow.status || '').toUpperCase() !== 'SELECTED') {
    throw new Error('Prototyping deliverables unlock once the idea is Selected.');
  }

  const syncAttachment = async (fileType, url) => {
    const trimmed = (url || '').trim();
    await supabase
      .from('idea_attachments')
      .delete()
      .eq('idea_id', ideaId)
      .eq('file_type', fileType);

    if (trimmed) {
      const { error } = await supabase.from('idea_attachments').insert([
        { idea_id: ideaId, file_url: trimmed, file_type: fileType },
      ]);
      if (error) throw new Error(error.message || `Failed to save ${fileType}.`);
    }
  };

  await syncAttachment('PROTOTYPE_DEMO', demoUrl);
  await syncAttachment('PROTOTYPE_REPO', repoUrl);

  await supabase
    .from('ideas')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', ideaId);

  invalidateStudentIdeasCache(leadStudentId);
}
