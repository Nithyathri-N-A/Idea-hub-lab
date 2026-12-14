import { getCached, setCached } from './cacheService';
import { invalidateIdeasCache } from './ideasService';
import { supabase } from './supabaseClient';

const REVIEWER_QUEUE_CACHE_KEY = 'reviewer_submitted_ideas';
const AVAILABLE_MENTORS_CACHE_KEY = 'reviewer_available_mentors';

export function getCachedSubmittedIdeasForReview() {
  return getCached(REVIEWER_QUEUE_CACHE_KEY);
}

export function getCachedAvailableMentors() {
  return getCached(AVAILABLE_MENTORS_CACHE_KEY);
}

/**
 * Ensure a row exists in public.reviewers for the signed-in reviewer user.
 */
export async function ensureReviewerProfile(userId) {
  if (!userId) return null;

  const { data: existing, error: fetchErr } = await supabase
    .from('reviewers')
    .select('id, user_id, created_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchErr) {
    throw new Error(fetchErr.message || 'Failed to load reviewer profile.');
  }
  if (existing) return existing;

  const { data: created, error: insErr } = await supabase
    .from('reviewers')
    .insert([{ user_id: userId }])
    .select()
    .single();

  if (insErr) {
    throw new Error(insErr.message || 'Failed to initialize reviewer profile.');
  }
  return created;
}

/**
 * Fetch all submitted student ideas (is_submitted = true) with team, members,
 * Drive attachments, review history, and mentor assignments.
 */
export async function fetchSubmittedIdeasForReview() {
  const { data, error } = await supabase
    .from('ideas')
    .select(`
      id,
      team_id,
      title,
      domain,
      problem,
      description,
      solution,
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
            branch,
            college,
            users (
              id,
              name,
              email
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
      mentor_assignments (
        id,
        mentor_id,
        assigned_at,
        mentors (
          id,
          designation,
          organization,
          field,
          users (
            id,
            name,
            email
          )
        )
      )
    `)
    .eq('is_submitted', true)
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Failed to load submitted ideas.');
  }
  const result = data || [];
  setCached(REVIEWER_QUEUE_CACHE_KEY, result);
  return result;
}

/**
 * Submit a final review decision (SELECTED or REJECTED) for a submitted idea.
 * Marks is_reviewed = true so students can no longer edit the idea.
 */
export async function submitIdeaReview({
  ideaId,
  decision,
  remarks,
}) {
  if (!ideaId) throw new Error('Idea ID is required.');
  const normalizedDecision = (decision || '').toUpperCase();
  if (normalizedDecision !== 'SELECTED' && normalizedDecision !== 'REJECTED') {
    throw new Error('Please choose SELECTED or REJECTED.');
  }
  if (!remarks?.trim()) {
    throw new Error('Please enter review remarks for the student team.');
  }

  const isSelected = normalizedDecision === 'SELECTED';

  const { error: revErr } = await supabase.from('idea_reviews').insert([
    {
      idea_id: ideaId,
      status: normalizedDecision,
      remarks: remarks.trim(),
      is_selected: isSelected,
    },
  ]);

  if (revErr) {
    throw new Error(revErr.message || 'Failed to save review record.');
  }

  const { data: updatedIdea, error: updErr } = await supabase
    .from('ideas')
    .update({
      status: normalizedDecision,
      is_reviewed: true,
      updated_at: new Date().toISOString(),
    })
    .eq('id', ideaId)
    .select()
    .single();

  if (updErr) {
    throw new Error(updErr.message || 'Failed to update idea status.');
  }

  invalidateIdeasCache();
  return updatedIdea;
}

/**
 * Toggle whether a SELECTED idea is published to the public Startup Showcase.
 */
export async function toggleIdeaPublished({ ideaId, isPublished }) {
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
 * Fetch registered mentors so reviewers can assign a mentor to selected ideas.
 */
export async function fetchAvailableMentors() {
  const { data, error } = await supabase
    .from('mentors')
    .select(`
      id,
      designation,
      organization,
      field,
      users (
        id,
        name,
        email
      )
    `)
    .order('id', { ascending: true });

  if (error) {
    throw new Error(error.message || 'Failed to load mentors.');
  }
  const result = data || [];
  setCached(AVAILABLE_MENTORS_CACHE_KEY, result);
  return result;
}

/**
 * Assign a mentor to a selected idea.
 */
export async function assignMentorToIdea({ ideaId, mentorId }) {
  if (!ideaId || !mentorId) {
    throw new Error('Please select a mentor to assign.');
  }

  const { error } = await supabase.from('mentor_assignments').insert([
    {
      idea_id: ideaId,
      mentor_id: Number(mentorId),
    },
  ]);

  if (error) {
    if (error.message?.toLowerCase().includes('duplicate')) {
      throw new Error('This mentor is already assigned to the idea.');
    }
    throw new Error(error.message || 'Failed to assign mentor.');
  }
}
