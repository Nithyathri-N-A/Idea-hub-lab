import { supabase } from './supabaseClient';

function isUniqueViolation(error) {
  return (
    error?.code === '23505' ||
    error?.message?.toLowerCase().includes('duplicate key') ||
    error?.message?.toLowerCase().includes('unique')
  );
}

function isRlsError(error) {
  return (
    error?.code === '42501' ||
    error?.message?.toLowerCase().includes('row-level security')
  );
}

/**
 * Registers a mentor across `public.users` and `public.mentors`.
 * Rolls back the newly created `public.users` row if mentor insertion fails.
 */
export async function registerMentor(formData) {
  if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
    throw new Error(
      'Supabase configuration is missing. Please verify VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.'
    );
  }

  const normalizedEmail = formData.email.trim().toLowerCase();
  const cleanName = formData.fullName.trim();
  const cleanPhone = formData.phone.trim();

  // Check if a user already exists for this email
  const { data: existingUser, error: lookupError } = await supabase
    .from('users')
    .select('id, role, email, name, phone')
    .eq('email', normalizedEmail)
    .maybeSingle();

  if (lookupError) {
    throw new Error(lookupError.message || 'Unable to verify existing user account.');
  }

  let userRecord = existingUser;
  let createdNewUser = false;

  if (existingUser) {
    if (existingUser.role && existingUser.role !== 'mentor') {
      throw new Error(
        'This email is already registered under another role. Please use a different email.'
      );
    }

    const { data: existingMentor, error: mentorLookupError } = await supabase
      .from('mentors')
      .select('id')
      .eq('user_id', existingUser.id)
      .maybeSingle();

    if (mentorLookupError && !isRlsError(mentorLookupError)) {
      throw new Error(
        mentorLookupError.message || 'Unable to check existing mentor profile.'
      );
    }

    if (existingMentor) {
      throw new Error('A mentor with this email address is already registered.');
    }

    const { data: updatedUser, error: updateUserError } = await supabase
      .from('users')
      .update({
        name: cleanName,
        phone: cleanPhone,
        role: 'mentor',
      })
      .eq('id', existingUser.id)
      .select('id, role, email, name, phone')
      .single();

    if (updateUserError) {
      throw new Error(updateUserError.message || 'Failed to update user record.');
    }

    userRecord = updatedUser;
  } else {
    const { data: insertedUser, error: userInsertError } = await supabase
      .from('users')
      .insert([
        {
          name: cleanName,
          email: normalizedEmail,
          phone: cleanPhone,
          role: 'mentor',
        },
      ])
      .select('id, role, email, name, phone')
      .single();

    if (userInsertError) {
      if (isUniqueViolation(userInsertError)) {
        throw new Error('An account with this email address already exists.');
      }
      if (isRlsError(userInsertError)) {
        throw new Error(
          'Database permission denied when creating user account. Check RLS policies for public.users.'
        );
      }
      throw new Error(userInsertError.message || 'Failed to create mentor user account.');
    }

    userRecord = insertedUser;
    createdNewUser = true;
  }

  const mentorPayload = {
    user_id: userRecord.id,
    designation: formData.designation.trim(),
    organization: formData.organization.trim(),
    department: formData.department.trim(),
    qualification: formData.qualification.trim(),
    experience: formData.experience.trim(),
    field: formData.expertise.trim(),
    linkedin: formData.linkedinUrl.trim() || null,
    github: formData.githubUrl.trim() || null,
    portfolio: formData.portfolioUrl.trim() || null,
  };

  const { data: insertedMentor, error: mentorInsertError } = await supabase
    .from('mentors')
    .insert([mentorPayload])
    .select()
    .single();

  if (mentorInsertError) {
    // Prevent leaving an incomplete newly-created user record if mentor profile insertion fails
    if (createdNewUser && userRecord?.id) {
      try {
        await supabase.from('users').delete().eq('id', userRecord.id);
      } catch {
        // Ignore rollback cleanup failure so the primary database error is preserved
      }
    }

    if (isUniqueViolation(mentorInsertError)) {
      throw new Error('A mentor profile is already registered for this account.');
    }
    if (isRlsError(mentorInsertError)) {
      throw new Error(
        'Database permission denied when saving mentor details. Check RLS policies for public.mentors.'
      );
    }
    throw new Error(
      mentorInsertError.message || 'Failed to save mentor profile details.'
    );
  }

  return {
    user: userRecord,
    mentor: insertedMentor,
  };
}

function formatShortDate(isoValue) {
  if (!isoValue) return 'Date unavailable';
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return 'Date unavailable';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatRelativeOrDate(isoValue) {
  if (!isoValue) return 'Recently';
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return 'Recently';

  const diffMs = Date.now() - parsed.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;
  return formatShortDate(isoValue);
}

async function resolveAuthenticatedMentor(optionalUserId = null) {
  if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
    throw new Error(
      'Supabase configuration is missing. Please check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.'
    );
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    throw new Error(sessionError.message || 'Failed to check authentication session.');
  }

  const sessionEmail = session?.user?.email?.trim().toLowerCase();
  if (!sessionEmail && !optionalUserId) {
    return { status: 'unauthenticated', user: null, mentor: null };
  }

  let userQuery = supabase
    .from('users')
    .select('id, role, email, name, phone, created_at');

  userQuery = sessionEmail
    ? userQuery.eq('email', sessionEmail)
    : userQuery.eq('id', optionalUserId);

  const { data: user, error: userError } = await userQuery.maybeSingle();

  if (userError) {
    throw new Error(userError.message || 'Failed to load user profile.');
  }

  if (!user) {
    return { status: 'unauthenticated', user: null, mentor: null };
  }

  if (user.role?.toLowerCase() !== 'mentor') {
    return { status: 'not_mentor', user, mentor: null };
  }

  const { data: mentor, error: mentorError } = await supabase
    .from('mentors')
    .select(
      'id, user_id, designation, organization, department, qualification, experience, field, github, portfolio, linkedin, created_at'
    )
    .eq('user_id', user.id)
    .maybeSingle();

  if (mentorError) {
    if (isRlsError(mentorError)) {
      throw new Error(
        'Database permission denied when reading your mentor profile. Ensure a SELECT RLS policy exists on public.mentors.'
      );
    }
    throw new Error(mentorError.message || 'Failed to load mentor profile.');
  }

  if (!mentor) {
    return { status: 'profile_incomplete', user, mentor: null };
  }

  return { status: 'ready', user, mentor };
}

async function fetchMentorAssignmentsBundle(mentorId) {
  const { data: assignments, error: assignError } = await supabase
    .from('mentor_assignments')
    .select(
      `
      id,
      idea_id,
      assigned_at,
      ideas (
        id,
        team_id,
        title,
        description,
        problem,
        solution,
        domain,
        status,
        is_published,
        created_at
      )
    `
    )
    .eq('mentor_id', mentorId)
    .order('assigned_at', { ascending: false });

  if (assignError) {
    if (isRlsError(assignError)) {
      throw new Error(
        'Database permission denied when reading assigned projects. Ensure SELECT RLS policies exist on public.mentor_assignments and public.ideas.'
      );
    }
    throw new Error(assignError.message || 'Failed to load assigned projects.');
  }

  const rows = assignments || [];
  if (rows.length === 0) {
    return {
      rows,
      teamMapById: new Map(),
      teamMapByIdeaId: new Map(),
      userByStudentId: new Map(),
      membersByTeamId: new Map(),
      reviewsByIdeaId: new Map(),
    };
  }

  const ideaIds = [...new Set(rows.map((r) => r.idea_id).filter(Boolean))];
  const ideaTeamIds = [
    ...new Set(rows.map((r) => r.ideas?.team_id).filter(Boolean)),
  ];

  // Fetch teams linked via ideas.team_id or teams.idea_id (graceful if RLS restricts)
  const teamMapById = new Map();
  const teamMapByIdeaId = new Map();

  if (ideaTeamIds.length > 0 || ideaIds.length > 0) {
    const orParts = [];
    if (ideaTeamIds.length > 0) orParts.push(`id.in.(${ideaTeamIds.join(',')})`);
    if (ideaIds.length > 0) orParts.push(`idea_id.in.(${ideaIds.join(',')})`);

    const { data: teamsData } = await supabase
      .from('teams')
      .select('id, idea_id, team_name, lead_id, created_at')
      .or(orParts.join(','));

    if (teamsData) {
      for (const team of teamsData) {
        teamMapById.set(team.id, team);
        if (team.idea_id) {
          teamMapByIdeaId.set(team.idea_id, team);
        }
      }
    }
  }

  const allTeamIds = [...new Set([...teamMapById.keys()])];

  // Fetch team_members rows for resolved teams
  const membersByTeamId = new Map();
  const memberStudentIds = [];

  if (allTeamIds.length > 0) {
    const { data: teamMembersData } = await supabase
      .from('team_members')
      .select('id, team_id, student_id, member_role, joined_at')
      .in('team_id', allTeamIds);

    if (teamMembersData) {
      for (const member of teamMembersData) {
        if (!membersByTeamId.has(member.team_id)) {
          membersByTeamId.set(member.team_id, []);
        }
        membersByTeamId.get(member.team_id).push(member);
        if (member.student_id) {
          memberStudentIds.push(member.student_id);
        }
      }
    }
  }

  // Resolve student -> user records for both team leads and team members
  const allLeadIds = [...teamMapById.values()]
    .map((t) => t.lead_id)
    .filter(Boolean);
  const allStudentIds = [...new Set([...allLeadIds, ...memberStudentIds])];

  const userByStudentId = new Map();
  if (allStudentIds.length > 0) {
    const { data: studentsData } = await supabase
      .from('students')
      .select('id, user_id')
      .in('id', allStudentIds);

    if (studentsData && studentsData.length > 0) {
      const userIds = [
        ...new Set(studentsData.map((s) => s.user_id).filter(Boolean)),
      ];
      if (userIds.length > 0) {
        const { data: usersData } = await supabase
          .from('users')
          .select('id, name, email')
          .in('id', userIds);

        const userById = new Map((usersData || []).map((u) => [u.id, u]));
        for (const student of studentsData) {
          const matchedUser = userById.get(student.user_id);
          if (matchedUser) {
            userByStudentId.set(student.id, matchedUser);
          }
        }
      }
    }
  }

  // Fetch idea_reviews for assigned ideas (optional/graceful)
  const reviewsByIdeaId = new Map();
  if (ideaIds.length > 0) {
    const { data: reviews } = await supabase
      .from('idea_reviews')
      .select('id, idea_id, status, remarks, is_selected, reviewed_at')
      .in('idea_id', ideaIds)
      .order('reviewed_at', { ascending: false });

    if (reviews) {
      for (const review of reviews) {
        if (!reviewsByIdeaId.has(review.idea_id)) {
          reviewsByIdeaId.set(review.idea_id, []);
        }
        reviewsByIdeaId.get(review.idea_id).push(review);
      }
    }
  }

  return {
    rows,
    teamMapById,
    teamMapByIdeaId,
    userByStudentId,
    membersByTeamId,
    reviewsByIdeaId,
  };
}

/**
 * Fetches the currently authenticated mentor's profile, assigned ideas,
 * related student teams, and activity from Supabase.
 */
export async function getMentorDashboardData(optionalUserId = null) {
  const auth = await resolveAuthenticatedMentor(optionalUserId);
  if (auth.status !== 'ready') {
    return {
      ...auth,
      assignedProjects: [],
      recentActivity: [],
    };
  }

  const { user, mentor } = auth;
  const {
    rows,
    teamMapById,
    teamMapByIdeaId,
    userByStudentId,
    reviewsByIdeaId,
  } = await fetchMentorAssignmentsBundle(mentor.id);

  if (rows.length === 0) {
    return {
      status: 'ready',
      user,
      mentor,
      assignedProjects: [],
      recentActivity: [],
    };
  }

  const assignedProjects = rows.map((row) => {
    const idea = row.ideas;
    const team =
      (idea?.team_id ? teamMapById.get(idea.team_id) : null) ||
      teamMapByIdeaId.get(row.idea_id) ||
      null;
    const leadUser = team?.lead_id
      ? userByStudentId.get(team.lead_id) || null
      : null;

    const rawStatus = (idea?.status || 'PENDING').toUpperCase();
    const isCompleted = rawStatus === 'COMPLETED';

    return {
      id: idea?.id ?? row.id,
      assignmentId: row.id,
      title: idea?.title || 'Untitled Project',
      domain: idea?.domain || 'General Innovation',
      teamName: team?.team_name || 'Unassigned Team',
      status: isCompleted ? 'Completed' : 'Active',
      rawStatus,
      progress: isCompleted ? 100 : 0,
      summary: idea?.description || 'No project description provided yet.',
      lead: leadUser?.name || 'Team Lead Not Assigned',
      contactEmail: leadUser?.email || '',
      nextMilestone: isCompleted
        ? 'Completed'
        : `Idea Status: ${rawStatus} (milestones not in DB)`,
      dueDate: `Assigned ${formatShortDate(row.assigned_at)}`,
      assignedAt: row.assigned_at,
    };
  });

  const projectByIdeaId = new Map(
    assignedProjects.map((proj) => [proj.id, proj])
  );

  const allReviews = [...reviewsByIdeaId.values()].flat();

  const activityEntries = [
    ...rows.map((row) => {
      const proj = projectByIdeaId.get(row.idea_id);
      return {
        id: `assign-${row.id}`,
        timestamp: row.assigned_at ? new Date(row.assigned_at).getTime() : 0,
        title: `${proj?.teamName || 'Student team'} assigned to you`,
        meta: `${proj?.title || 'Project'} • ${formatRelativeOrDate(row.assigned_at)}`,
      };
    }),
    ...allReviews.map((rev) => {
      const proj = projectByIdeaId.get(rev.idea_id);
      return {
        id: `review-${rev.id}`,
        timestamp: rev.reviewed_at ? new Date(rev.reviewed_at).getTime() : 0,
        title: `Idea review status updated to ${rev.status}`,
        meta: `${proj?.title || 'Assigned Project'} • ${formatRelativeOrDate(rev.reviewed_at)}`,
      };
    }),
  ]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 6);

  return {
    status: 'ready',
    user,
    mentor,
    assignedProjects,
    recentActivity: activityEntries,
  };
}

function mapIdeaStatusToAssignedLabel(rawStatus) {
  const normalized = (rawStatus || 'PENDING').toUpperCase();
  if (normalized === 'COMPLETED') {
    return 'Completed';
  }
  if (normalized === 'PENDING' || normalized === 'NOT_STARTED' || normalized === 'NOT STARTED') {
    return 'Not Started';
  }
  return 'In Progress';
}

/**
 * Fetches assigned projects and related team/member details for the
 * currently authenticated mentor from Supabase.
 */
export async function getMentorAssignedProjects(optionalUserId = null) {
  const auth = await resolveAuthenticatedMentor(optionalUserId);
  if (auth.status !== 'ready') {
    return {
      ...auth,
      projects: [],
    };
  }

  const { user, mentor } = auth;
  const {
    rows,
    teamMapById,
    teamMapByIdeaId,
    userByStudentId,
    membersByTeamId,
    reviewsByIdeaId,
  } = await fetchMentorAssignmentsBundle(mentor.id);

  const projects = rows.map((row) => {
    const idea = row.ideas;
    const team =
      (idea?.team_id ? teamMapById.get(idea.team_id) : null) ||
      teamMapByIdeaId.get(row.idea_id) ||
      null;

    const leadUser = team?.lead_id
      ? userByStudentId.get(team.lead_id) || null
      : null;

    const rawMembers = team ? membersByTeamId.get(team.id) || [] : [];
    const memberLabels = rawMembers.map((member) => {
      const memberUser = userByStudentId.get(member.student_id);
      const displayName = memberUser?.name || `Student #${member.student_id}`;
      return member.member_role
        ? `${displayName} (${member.member_role})`
        : displayName;
    });

    // Include team lead in member list if not already present in team_members
    if (team?.lead_id && rawMembers.every((m) => m.student_id !== team.lead_id)) {
      const leadLabel = leadUser?.name
        ? `${leadUser.name} (Team Lead)`
        : `Student #${team.lead_id} (Team Lead)`;
      memberLabels.unshift(leadLabel);
    }

    const rawStatus = (idea?.status || 'PENDING').toUpperCase();
    const uiStatus = mapIdeaStatusToAssignedLabel(rawStatus);
    const assignedDate = formatShortDate(row.assigned_at);
    const createdDate = formatShortDate(idea?.created_at);

    const ideaReviews = reviewsByIdeaId.get(row.idea_id) || [];
    const latestReview = ideaReviews[0];

    const objectives = [];
    if (idea?.problem) {
      objectives.push(`Problem Statement: ${idea.problem}`);
    }
    if (idea?.solution) {
      objectives.push(`Proposed Solution: ${idea.solution}`);
    }

    return {
      id: idea?.id ?? row.id,
      assignmentId: row.id,
      title: idea?.title || 'Untitled Project',
      description: idea?.description || 'No project description provided yet.',
      domain: idea?.domain || 'General Innovation',
      teamName: team?.team_name || 'Unassigned Team',
      teamMemberCount: memberLabels.length,
      teamLead: leadUser?.name || 'Team Lead Not Assigned',
      contactEmail: leadUser?.email || '',
      status: uiStatus,
      rawStatus,
      progress: uiStatus === 'Completed' ? 100 : 0,
      assignedDate,
      startDate: createdDate,
      targetDate: `Assigned ${assignedDate}`,
      teamMembers: memberLabels,
      objectives,
      latestUpdate: latestReview
        ? `Review Status: ${latestReview.status}${
            latestReview.remarks ? ` — ${latestReview.remarks}` : ''
          } (${formatShortDate(latestReview.reviewed_at)})`
        : `Assigned to you on ${assignedDate}.`,
    };
  });

  return {
    status: 'ready',
    user,
    mentor,
    projects,
  };
}

function mapIdeaStatusToProgressState(rawStatus) {
  const normalized = (rawStatus || 'PENDING').toUpperCase();
  if (normalized === 'COMPLETED') {
    return { status: 'Completed', progress: 100, isDelayed: false };
  }
  if (normalized === 'DELAYED') {
    return { status: 'Delayed', progress: 50, isDelayed: true };
  }
  if (normalized === 'PENDING' || normalized === 'NOT_STARTED' || normalized === 'NOT STARTED') {
    return { status: 'Not Started', progress: 0, isDelayed: false };
  }
  return { status: 'On Track', progress: 50, isDelayed: false };
}

/**
 * Fetches team progress monitoring data for the currently authenticated mentor.
 * Derives progress strictly from existing schema fields (no fabricated tasks/milestones).
 */
export async function getMentorTeamProgress(optionalUserId = null) {
  const auth = await resolveAuthenticatedMentor(optionalUserId);
  if (auth.status !== 'ready') {
    return {
      ...auth,
      teams: [],
    };
  }

  const { user, mentor } = auth;
  const {
    rows,
    teamMapById,
    teamMapByIdeaId,
    userByStudentId,
    reviewsByIdeaId,
  } = await fetchMentorAssignmentsBundle(mentor.id);

  const teams = rows.map((row) => {
    const idea = row.ideas;
    const team =
      (idea?.team_id ? teamMapById.get(idea.team_id) : null) ||
      teamMapByIdeaId.get(row.idea_id) ||
      null;
    const leadUser = team?.lead_id
      ? userByStudentId.get(team.lead_id) || null
      : null;

    const rawStatus = (idea?.status || 'PENDING').toUpperCase();
    const { status, progress, isDelayed } = mapIdeaStatusToProgressState(rawStatus);
    const assignedDate = formatShortDate(row.assigned_at);
    const createdDate = formatShortDate(idea?.created_at);

    const ideaReviews = reviewsByIdeaId.get(row.idea_id) || [];
    const latestReview = ideaReviews[0];

    const milestones = [
      {
        id: `idea-created-${row.id}`,
        title: 'Idea Submitted to Idea Lab Hub',
        dueDate: createdDate,
        status: 'Completed',
        owner: team?.team_name || 'Student Team',
      },
      {
        id: `mentor-assigned-${row.id}`,
        title: 'Mentor Assigned to Project',
        dueDate: assignedDate,
        status: 'Completed',
        owner: user.name || 'Mentor',
      },
      ...(latestReview
        ? [
            {
              id: `review-${latestReview.id}`,
              title: `Idea Evaluation (${latestReview.status})`,
              dueDate: formatShortDate(latestReview.reviewed_at),
              status: latestReview.is_selected ? 'Completed' : 'In Progress',
              owner: 'Reviewer Committee',
            },
          ]
        : [
            {
              id: `review-pending-${row.id}`,
              title: 'Idea Evaluation Review',
              dueDate: 'Not recorded',
              status: 'Pending',
              owner: 'Reviewer Committee',
            },
          ]),
      {
        id: `project-completion-${row.id}`,
        title: 'Final Project Completion',
        dueDate: 'No deadline in DB',
        status:
          status === 'Completed'
            ? 'Completed'
            : isDelayed
              ? 'Delayed'
              : status === 'On Track'
                ? 'In Progress'
                : 'Pending',
        owner: leadUser?.name || team?.team_name || 'Student Team',
      },
    ];

    return {
      id: idea?.id ?? row.id,
      assignmentId: row.id,
      projectTitle: idea?.title || 'Untitled Project',
      description: idea?.description || 'No project description provided yet.',
      teamName: team?.team_name || 'Unassigned Team',
      domain: idea?.domain || 'General Innovation',
      progress,
      completedTasks: 'N/A',
      pendingTasks: 'N/A',
      deadline: 'Not set in DB',
      assignedDate,
      status,
      rawStatus,
      isDelayed,
      delayNote: isDelayed
        ? 'Marked as DELAYED in ideas.status.'
        : '',
      teamLead: leadUser?.name || 'Team Lead Not Assigned',
      teamLeadEmail: leadUser?.email || '',
      milestones,
    };
  });

  return {
    status: 'ready',
    user,
    mentor,
    teams,
  };
}

/**
 * Fetches assigned projects and any recorded idea_reviews for the
 * currently authenticated mentor from Supabase.
 */
export async function getMentorFeedbackData(optionalUserId = null) {
  const auth = await resolveAuthenticatedMentor(optionalUserId);
  if (auth.status !== 'ready') {
    return {
      ...auth,
      projects: [],
      recordedReviews: [],
    };
  }

  const { user, mentor } = auth;
  const {
    rows,
    teamMapById,
    teamMapByIdeaId,
    reviewsByIdeaId,
  } = await fetchMentorAssignmentsBundle(mentor.id);

  const projects = rows.map((row) => {
    const idea = row.ideas;
    const team =
      (idea?.team_id ? teamMapById.get(idea.team_id) : null) ||
      teamMapByIdeaId.get(row.idea_id) ||
      null;

    return {
      id: String(idea?.id ?? row.id),
      ideaId: idea?.id ?? null,
      title: idea?.title || 'Untitled Project',
      teamName: team?.team_name || 'Unassigned Team',
      domain: idea?.domain || 'General Innovation',
    };
  });

  const projectByIdeaId = new Map(
    projects.filter((p) => p.ideaId != null).map((p) => [p.ideaId, p])
  );

  const recordedReviews = [...reviewsByIdeaId.values()]
    .flat()
    .sort((a, b) => {
      const timeA = a.reviewed_at ? new Date(a.reviewed_at).getTime() : 0;
      const timeB = b.reviewed_at ? new Date(b.reviewed_at).getTime() : 0;
      return timeB - timeA;
    })
    .map((rev) => {
      const proj = projectByIdeaId.get(rev.idea_id);
      return {
        id: rev.id,
        projectId: String(rev.idea_id),
        projectTitle: proj?.title || 'Assigned Project',
        teamName: proj?.teamName || 'Unassigned Team',
        domain: proj?.domain || 'General Innovation',
        reviewStatus: rev.status || 'PENDING',
        isSelected: Boolean(rev.is_selected),
        remarks: rev.remarks || 'No remarks recorded.',
        reviewedDate: formatShortDate(rev.reviewed_at),
      };
    });

  return {
    status: 'ready',
    user,
    mentor,
    projects,
    recordedReviews,
  };
}

/**
 * Fetches assigned student teams and contact details for the
 * currently authenticated mentor from Supabase.
 */
export async function getMentorContactTeams(optionalUserId = null) {
  const auth = await resolveAuthenticatedMentor(optionalUserId);
  if (auth.status !== 'ready') {
    return {
      ...auth,
      teams: [],
    };
  }

  const { user, mentor } = auth;
  const {
    rows,
    teamMapById,
    teamMapByIdeaId,
    userByStudentId,
    membersByTeamId,
  } = await fetchMentorAssignmentsBundle(mentor.id);

  const teams = rows.map((row) => {
    const idea = row.ideas;
    const team =
      (idea?.team_id ? teamMapById.get(idea.team_id) : null) ||
      teamMapByIdeaId.get(row.idea_id) ||
      null;

    const leadUser = team?.lead_id
      ? userByStudentId.get(team.lead_id) || null
      : null;

    const rawMembers = team ? membersByTeamId.get(team.id) || [] : [];
    const memberNames = rawMembers.map((member) => {
      const memberUser = userByStudentId.get(member.student_id);
      const displayName = memberUser?.name || `Student #${member.student_id}`;
      return member.member_role
        ? `${displayName} (${member.member_role})`
        : displayName;
    });

    if (team?.lead_id && rawMembers.every((m) => m.student_id !== team.lead_id)) {
      const leadLabel = leadUser?.name
        ? `${leadUser.name} (Team Lead)`
        : `Student #${team.lead_id} (Team Lead)`;
      memberNames.unshift(leadLabel);
    }

    const rawStatus = (idea?.status || 'PENDING').toUpperCase();

    return {
      id: String(row.id),
      ideaId: idea?.id ?? null,
      teamName: team?.team_name || 'Unassigned Team',
      projectTitle: idea?.title || 'Untitled Project',
      leaderName: leadUser?.name || 'Not assigned',
      members: memberNames,
      contactEmail: leadUser?.email || '',
      projectStatus: mapIdeaStatusToAssignedLabel(rawStatus),
      rawStatus,
    };
  });

  return {
    status: 'ready',
    user,
    mentor,
    teams,
  };
}
