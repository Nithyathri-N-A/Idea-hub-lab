import { getCached, invalidateCache, setCached } from './cacheService';
import { invalidateIdeasCache } from './ideasService';
import { supabase } from './supabaseClient';

/**
 * Fetch the mentor profile row from public.mentors for a given user_id.
 */
export async function getMentorByUserId(userId) {
  if (!userId) return null;

  const { data, error } = await supabase
    .from('mentors')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Failed to load mentor profile.');
  }
  return data || null;
}

/**
 * Compute completion percentage for a mentor profile.
 */
export function getMentorProfileCompletion(mentorProfile) {
  const required = [
    { key: 'designation', label: 'Designation' },
    { key: 'organization', label: 'Organization' },
    { key: 'field', label: 'Domain / Field' },
    { key: 'experience', label: 'Experience' },
  ];

  if (!mentorProfile) {
    return {
      isComplete: false,
      percent: 0,
      missingFields: required.map((f) => f.label),
    };
  }

  const missingFields = required
    .filter((f) => !String(mentorProfile[f.key] || '').trim())
    .map((f) => f.label);

  const filled = required.length - missingFields.length;
  const percent = Math.round((filled / required.length) * 100);

  return {
    isComplete: missingFields.length === 0,
    percent,
    missingFields,
  };
}

/**
 * Create or update the mentor's profile in public.mentors.
 */
export async function upsertMentorProfile(userId, payload) {
  if (!userId) throw new Error('User ID is required.');
  if (!payload.designation?.trim()) {
    throw new Error('Designation is required.');
  }

  const existing = await getMentorByUserId(userId);
  const rowPayload = {
    user_id: userId,
    designation: (payload.designation || '').trim(),
    organization: (payload.organization || '').trim(),
    department: (payload.department || '').trim(),
    qualification: (payload.qualification || '').trim(),
    experience: (payload.experience || '').trim(),
    field: (payload.field || '').trim(),
    github: (payload.github || '').trim(),
    portfolio: (payload.portfolio || '').trim(),
    linkedin: (payload.linkedin || '').trim(),
  };

  if (existing?.id) {
    const { data, error } = await supabase
      .from('mentors')
      .update(rowPayload)
      .eq('id', existing.id)
      .select()
      .single();
    if (error) throw new Error(error.message || 'Failed to update mentor profile.');
    return data;
  }

  const { data, error } = await supabase
    .from('mentors')
    .insert([rowPayload])
    .select()
    .single();
  if (error) throw new Error(error.message || 'Failed to save mentor profile.');
  return data;
}

/**
 * Fetch all ideas assigned to this mentor (via public.mentor_assignments),
 * including team members, Drive attachments, review remarks, and investor interests.
 */
export function getCachedAssignedIdeasForMentor(mentorId) {
  return mentorId ? getCached(`mentor_assigned_${mentorId}`) : null;
}

export async function fetchAssignedIdeasForMentor(mentorId) {
  if (!mentorId) return [];

  const { data, error } = await supabase
    .from('mentor_assignments')
    .select(`
      id,
      assigned_at,
      ideas:idea_id (
        id,
        team_id,
        title,
        domain,
        problem,
        description,
        solution,
        status,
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
              branch,
              college,
              users (
                id,
                name,
                email,
                phone
              )
            )
          )
        ),
        idea_attachments (
          id,
          file_url,
          file_type,
          uploaded_at
        ),
        idea_reviews (
          id,
          status,
          remarks,
          is_selected,
          reviewed_at
        ),
        investor_interests (
          id,
          interest_type,
          message,
          status,
          created_at,
          organizations:org_id (
            id,
            org_name,
            org_type,
            industry,
            users (
              name,
              email,
              phone
            )
          )
        )
      )
    `)
    .eq('mentor_id', mentorId)
    .order('assigned_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Failed to load assigned ideas.');
  }

  const result = (data || [])
    .filter((row) => row.ideas)
    .map((row) => ({
      ...row.ideas,
      assignmentId: row.id,
      assignedAt: row.assigned_at,
    }));
  setCached(`mentor_assigned_${mentorId}`, result);
  return result;
}

/**
 * Toggle whether an assigned idea is published to the public Startup Showcase & Investor Discovery.
 */
export async function toggleMentorIdeaPublished({ ideaId, isPublished }) {
  const { data, error } = await supabase
    .from('ideas')
    .update({
      is_published: Boolean(isPublished),
      updated_at: new Date().toISOString(),
    })
    .eq('id', ideaId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to update publish status.');
  }
  invalidateIdeasCache();
  return data;
}

/**
 * Close and delete an assigned project (Mentor only, and only if not yet selected by any company).
 */
export async function closeAndDeleteMentorIdea({ ideaId, mentorId }) {
  if (!ideaId || !mentorId) {
    throw new Error('Missing project or mentor identifier.');
  }

  const { data: assignment } = await supabase
    .from('mentor_assignments')
    .select('id')
    .eq('idea_id', ideaId)
    .eq('mentor_id', mentorId)
    .maybeSingle();

  if (!assignment) {
    throw new Error('You are not assigned as a mentor for this project.');
  }

  const { data: companyInterests } = await supabase
    .from('investor_interests')
    .select('id')
    .eq('idea_id', ideaId)
    .limit(1);

  if (companyInterests && companyInterests.length > 0) {
    throw new Error(
      'This project has already been selected by a company and cannot be closed or deleted.'
    );
  }

  const { error } = await supabase.from('ideas').delete().eq('id', ideaId);
  if (error) {
    throw new Error(error.message || 'Failed to close and delete project.');
  }

  invalidateCache(`mentor_assigned_${mentorId}`);
  invalidateIdeasCache();
}
