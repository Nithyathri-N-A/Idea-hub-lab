import { getCached, invalidateCache, setCached } from './cacheService';
import { supabase } from './supabaseClient';

function ideasCacheKey(studentId) {
  return `student_ideas_${studentId}`;
}

export function invalidateStudentIdeasCache(studentId) {
  if (studentId) {
    invalidateCache(ideasCacheKey(studentId));
  }
}

/**
 * Look up a registered student by email for adding as a team member.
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
 * Fetch all ideas where the student is a member or lead of the idea's team.
 */
export async function fetchStudentIdeas(studentId, forceRefresh = false) {
  if (!studentId) return [];

  const cacheKey = ideasCacheKey(studentId);
  if (!forceRefresh) {
    const cached = getCached(cacheKey);
    if (cached) return cached;
  }

  const { data: memberships, error: memErr } = await supabase
    .from('team_members')
    .select('team_id, member_role')
    .eq('student_id', studentId);

  if (memErr) {
    throw new Error(memErr.message || 'Failed to load your team memberships.');
  }

  const teamIds = Array.from(
    new Set((memberships || []).map((m) => m.team_id).filter(Boolean))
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
      is_published,
      created_at,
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
 * Create a team, attach lead + members, create the idea, and link teams.idea_id.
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

  // 2. Insert lead + additional members into team_members
  const memberRows = [
    {
      team_id: teamRow.id,
      student_id: leadStudentId,
      member_role: 'Team Lead',
    },
    ...members
      .filter((m) => m.studentId !== leadStudentId)
      .map((m) => ({
        team_id: teamRow.id,
        student_id: m.studentId,
        member_role: 'Member',
      })),
  ];

  const { error: membersErr } = await supabase
    .from('team_members')
    .insert(memberRows);

  if (membersErr) {
    throw new Error(membersErr.message || 'Failed to add team members.');
  }

  // 3. Insert idea with all required fields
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

  // 4. Save Drive links into idea_attachments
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

  // 5. Link teams.idea_id -> ideaRow.id
  await supabase
    .from('teams')
    .update({ idea_id: ideaRow.id })
    .eq('id', teamRow.id);

  // Invalidate cache for lead & members
  invalidateStudentIdeasCache(leadStudentId);
  members.forEach((m) => invalidateStudentIdeasCache(m.studentId));

  return ideaRow;
}
