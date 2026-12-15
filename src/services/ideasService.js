import { getCached, invalidateCache, setCached } from './cacheService';
import { supabase } from './supabaseClient';

const IDEAS_CACHE_KEY = 'published_ideas';
const STORIES_CACHE_KEY = 'company_selected_stories';

export function getCachedPublishedIdeas() {
  return getCached(IDEAS_CACHE_KEY);
}

export function getCachedCompanySelectedStories() {
  return getCached(STORIES_CACHE_KEY);
}

export function invalidateIdeasCache() {
  invalidateCache(IDEAS_CACHE_KEY);
}

export function invalidateStoriesCache() {
  invalidateCache(STORIES_CACHE_KEY);
}

/**
 * Fetch published ideas from public.ideas in Supabase and update the session cache.
 */
/**
 * Fetch ideas selected by the reviewing team (status = 'SELECTED') from Supabase.
 */
/**
 * Fetch ideas selected by the reviewing team (status = 'SELECTED') that have NOT
 * yet been selected by any company (those appear in Success Stories instead).
 */
export async function fetchPublishedIdeas(currentUserId = null) {
  try {
    const [{ data, error }, { data: companySelectedRows }] = await Promise.all([
      supabase
        .from('ideas')
        .select(`
          id,
          title,
          problem,
          description,
          domain,
          status,
          is_published,
          created_at,
          teams:team_id (
            id,
            team_name,
            lead_id,
            lead:lead_id (
              id,
              users ( name )
            ),
            team_members ( student_id ),
            join_requests ( id, student_id, status, request_type )
          ),
          idea_upvotes ( id, user_id )
        `)
        .eq('status', 'SELECTED')
        .order('created_at', { ascending: false }),
      supabase.from('investor_interests').select('idea_id'),
    ]);

    if (error || !data) {
      return [];
    }

    const companySelectedIds = new Set(
      (companySelectedRows || []).map((r) => r.idea_id)
    );

    const result = data
      .filter((row) => !companySelectedIds.has(row.id))
      .map((row) => {
        const upvoteRows = row.idea_upvotes || [];
        return {
          ...row,
          description: row.problem || row.description,
          domain: row.domain || 'General Innovation',
          teamName: row.teams?.team_name || '',
          leadName: row.teams?.lead?.users?.name || '',
          upvotes: upvoteRows.length,
          hasUpvoted: Boolean(
            currentUserId &&
              upvoteRows.some((u) => u.user_id === currentUserId)
          ),
        };
      });

    setCached(IDEAS_CACHE_KEY, result);
    return result;
  } catch {
    return [];
  }
}

/**
 * Toggle upvote for a user on an idea in public.idea_upvotes.
 */
export async function toggleIdeaUpvote({ ideaId, userId, currentlyUpvoted }) {
  if (!userId) throw new Error('Please sign in to upvote ideas.');
  if (!ideaId) throw new Error('Idea ID is required.');

  if (currentlyUpvoted) {
    const { error } = await supabase
      .from('idea_upvotes')
      .delete()
      .eq('idea_id', ideaId)
      .eq('user_id', userId);
    if (error) throw new Error(error.message || 'Failed to remove upvote.');
  } else {
    const { error } = await supabase
      .from('idea_upvotes')
      .insert([{ idea_id: ideaId, user_id: userId }]);
    if (error && !error.message?.toLowerCase().includes('duplicate')) {
      throw new Error(error.message || 'Failed to upvote idea.');
    }
  }

  invalidateIdeasCache();
}

/**
 * Fetch success stories: only ideas selected by companies/investors (public.investor_interests).
 */
export async function fetchCompanySelectedStories() {
  try {
    const { data: interests, error: intErr } = await supabase
      .from('investor_interests')
      .select('id, org_id, idea_id, interest_type, message, created_at')
      .order('created_at', { ascending: false });

    if (intErr) {
      console.error('fetchCompanySelectedStories interests error:', intErr);
      return [];
    }
    if (!interests || interests.length === 0) {
      return [];
    }

    const ideaIds = Array.from(new Set(interests.map((r) => r.idea_id).filter(Boolean)));
    const orgIds = Array.from(new Set(interests.map((r) => r.org_id).filter(Boolean)));

    const [{ data: ideaRows }, { data: orgRows }] = await Promise.all([
      ideaIds.length > 0
        ? supabase
            .from('ideas')
            .select(`
              id,
              title,
              domain,
              problem,
              description,
              solution,
              teams:team_id (
                team_name,
                lead:lead_id (
                  users ( name )
                )
              )
            `)
            .in('id', ideaIds)
        : Promise.resolve({ data: [] }),
      orgIds.length > 0
        ? supabase
            .from('organizations')
            .select('id, org_name, org_type, industry')
            .in('id', orgIds)
        : Promise.resolve({ data: [] }),
    ]);

    const ideasMap = new Map((ideaRows || []).map((i) => [i.id, i]));
    const orgsMap = new Map((orgRows || []).map((o) => [o.id, o]));

    const typeLabels = {
      FUNDING_INTEREST: 'Funding Interest',
      COLLABORATION: 'Industry Partnership',
      MENTOR_CONTACT: 'Mentor Discussion',
      INTERESTED: 'Company Selected',
    };

    const result = interests
      .map((row) => {
        const idea = ideasMap.get(row.idea_id);
        if (!idea) return null;
        const org = orgsMap.get(row.org_id);
        const partnerName = org?.org_name || 'Industry Partner';
        return {
          id: row.id,
          tag: typeLabels[row.interest_type] || 'Company Selected',
          partner: partnerName,
          title: idea.title,
          team: idea.domain || 'Student Innovation',
          teamName: idea.teams?.team_name || '',
          leadName: idea.teams?.lead?.users?.name || '',
          story: idea.problem || idea.description,
          impact:
            row.message?.trim() ||
            idea.solution ||
            `Selected by ${partnerName}`,
        };
      })
      .filter(Boolean);

    setCached(STORIES_CACHE_KEY, result);
    return result;
  } catch (err) {
    console.error('fetchCompanySelectedStories exception:', err);
    return [];
  }
}

export async function getMyIdeaReviews() {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user?.email) throw new Error('No logged-in user found.');

  const { data: userRow, error: userError } = await supabase
    .from('users')
    .select('id')
    .eq('email', user.email)
    .single();
  if (userError) throw userError;

  const { data: student, error: studentError } = await supabase
    .from('students')
    .select('id')
    .eq('user_id', userRow.id)
    .single();
  if (studentError) throw studentError;

  const { data: memberships, error: membershipError } = await supabase
    .from('team_members')
    .select('team_id')
    .eq('student_id', student.id);
  if (membershipError) throw membershipError;
  if (!memberships?.length) return [];

  const teamIds = [...new Set(memberships.map((item) => item.team_id))];

  const { data: teams, error: teamsError } = await supabase
    .from('teams')
    .select('id, team_name')
    .in('id', teamIds);
  if (teamsError) throw teamsError;

  const { data: ideas, error: ideasError } = await supabase
    .from('ideas')
    .select('id, team_id, title, description, domain, status, created_at')
    .in('team_id', teamIds)
    .order('created_at', { ascending: false });
  if (ideasError) throw ideasError;
  if (!ideas?.length) return [];

  const ideaIds = ideas.map((idea) => idea.id);
  const { data: reviews, error: reviewsError } = await supabase
    .from('idea_reviews')
    .select('idea_id, status, remarks, is_selected, reviewed_at')
    .in('idea_id', ideaIds)
    .order('reviewed_at', { ascending: false });
  if (reviewsError) throw reviewsError;

  const latestReviews = new Map();
  for (const review of reviews || []) {
    if (!latestReviews.has(review.idea_id)) {
      latestReviews.set(review.idea_id, review);
    }
  }

  const teamNames = new Map(
    (teams || []).map((team) => [team.id, team.team_name])
  );

  return ideas.map((idea) => {
    const review = latestReviews.get(idea.id);
    return {
      ...idea,
      team_name: teamNames.get(idea.team_id) || 'Team',
      review_status: review?.status || idea.status || 'PENDING',
      remarks: review?.remarks || '',
      reviewed_at: review?.reviewed_at || null,
    };
  });
}
