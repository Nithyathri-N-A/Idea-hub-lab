import { getCached, setCached } from './cacheService';
import { invalidateIdeasCache, invalidateStoriesCache } from './ideasService';
import { supabase } from './supabaseClient';

/**
 * Fetch the organization/investor profile linked to a user_id.
 */
export async function getOrganizationByUserId(userId) {
  if (!userId) return null;

  const { data, error } = await supabase
    .from('organizations')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Failed to load organization profile.');
  }
  return data || null;
}

/**
 * Compute completion percentage for an organization/investor profile.
 */
export function getInvestorProfileCompletion(orgProfile) {
  const required = [
    { key: 'org_name', label: 'Organization Name' },
    { key: 'org_type', label: 'Organization Type' },
    { key: 'industry', label: 'Industry' },
    { key: 'description', label: 'Description' },
  ];

  if (!orgProfile) {
    return {
      isComplete: false,
      percent: 0,
      missingFields: required.map((f) => f.label),
    };
  }

  const missingFields = required
    .filter((f) => !String(orgProfile[f.key] || '').trim())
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
 * Create or update the investor's organization profile in public.organizations.
 */
export async function upsertOrganizationProfile(userId, payload) {
  if (!userId) throw new Error('User ID is required.');
  if (!payload.org_name?.trim()) {
    throw new Error('Organization / Company Name is required.');
  }

  const existing = await getOrganizationByUserId(userId);
  const rowPayload = {
    user_id: userId,
    org_name: payload.org_name.trim(),
    org_type: (payload.org_type || '').trim(),
    industry: (payload.industry || '').trim(),
    description: (payload.description || '').trim(),
    focus_fields: (payload.focus_fields || '').trim(),
    website: (payload.website || '').trim(),
    linkedin: (payload.linkedin || '').trim(),
  };

  if (existing?.id) {
    const { data, error } = await supabase
      .from('organizations')
      .update(rowPayload)
      .eq('id', existing.id)
      .select()
      .single();
    if (error) throw new Error(error.message || 'Failed to update profile.');
    return data;
  }

  const { data, error } = await supabase
    .from('organizations')
    .insert([rowPayload])
    .select()
    .single();
  if (error) throw new Error(error.message || 'Failed to save profile.');
  return data;
}

/**
 * Fetch ONLY published ideas (is_published = true) for investors, including
 * team members, Drive links, assigned mentors, and this investor's interest record.
 */
export function getCachedPublishedIdeasForInvestor(orgId) {
  return getCached(`investor_published_${orgId || 'guest'}`);
}

export async function fetchPublishedIdeasForInvestor(orgId) {
  const { data: ideas, error: ideasErr } = await supabase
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
      mentor_assignments (
        id,
        mentor_id,
        assigned_at,
        mentors (
          id,
          designation,
          organization,
          department,
          field,
          linkedin,
          users (
            id,
            name,
            email,
            phone
          )
        )
      )
    `)
    .eq('is_published', true)
    .order('updated_at', { ascending: false });

  if (ideasErr) {
    throw new Error(ideasErr.message || 'Failed to load published ideas.');
  }

  let interestsByIdea = {};
  if (orgId) {
    const { data: interests, error: intErr } = await supabase
      .from('investor_interests')
      .select('*')
      .eq('org_id', orgId);

    if (!intErr && interests) {
      interestsByIdea = interests.reduce((acc, row) => {
        acc[row.idea_id] = row;
        return acc;
      }, {});
    }
  }

  const result = (ideas || []).map((idea) => ({
    ...idea,
    myInterest: interestsByIdea[idea.id] || null,
  }));
  setCached(`investor_published_${orgId || 'guest'}`, result);
  return result;
}

/**
 * Express interest / select a published idea or send a mentor contact note.
 */
export async function saveInvestorInterest({
  orgId,
  ideaId,
  interestType = 'INTERESTED',
  message = '',
}) {
  if (!orgId) {
    throw new Error(
      'Please complete your Company / Investor profile before selecting an idea.'
    );
  }
  if (!ideaId) throw new Error('Idea ID is required.');

  const { data, error } = await supabase
    .from('investor_interests')
    .upsert(
      [
        {
          org_id: orgId,
          idea_id: ideaId,
          interest_type: interestType,
          message: message.trim(),
          status: 'SENT',
          updated_at: new Date().toISOString(),
        },
      ],
      { onConflict: 'org_id,idea_id' }
    )
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to save your interest.');
  }
  invalidateIdeasCache();
  invalidateStoriesCache();
  return data;
}

/**
 * Remove investor interest / selection for an idea.
 */
export async function removeInvestorInterest({ orgId, ideaId }) {
  if (!orgId || !ideaId) return;

  const { error } = await supabase
    .from('investor_interests')
    .delete()
    .eq('org_id', orgId)
    .eq('idea_id', ideaId);

  if (error) {
    throw new Error(error.message || 'Failed to remove selection.');
  }
  invalidateIdeasCache();
  invalidateStoriesCache();
}

/**
 * Fetch industry problem statements posted by this organization (or all if orgId omitted).
 */
export function getCachedIndustryProblems(orgId) {
  return getCached(`industry_problems_${orgId || 'all'}`);
}

export async function fetchIndustryProblems(orgId) {
  let query = supabase
    .from('industry_problems')
    .select(`
      id,
      org_id,
      problem,
      description,
      domain,
      created_at,
      organizations:org_id (
        id,
        org_name,
        industry
      )
    `)
    .order('created_at', { ascending: false });

  if (orgId) {
    query = query.eq('org_id', orgId);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message || 'Failed to load industry problems.');
  }
  const result = data || [];
  setCached(`industry_problems_${orgId || 'all'}`, result);
  return result;
}

/**
 * Create a new industry problem statement for the organization.
 */
export async function createIndustryProblem({
  orgId,
  problem,
  domain,
  description,
}) {
  if (!orgId) {
    throw new Error(
      'Please complete your Company / Investor profile before posting a problem statement.'
    );
  }
  if (!problem?.trim()) throw new Error('Problem title is required.');
  if (!description?.trim()) throw new Error('Problem description is required.');

  const { data, error } = await supabase
    .from('industry_problems')
    .insert([
      {
        org_id: orgId,
        problem: problem.trim(),
        domain: (domain || '').trim(),
        description: description.trim(),
      },
    ])
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to post problem statement.');
  }
  return data;
}

/**
 * Delete an industry problem statement owned by the organization.
 */
export async function deleteIndustryProblem(problemId, orgId) {
  const { error } = await supabase
    .from('industry_problems')
    .delete()
    .eq('id', problemId)
    .eq('org_id', orgId);

  if (error) {
    throw new Error(error.message || 'Failed to delete problem statement.');
  }
}
