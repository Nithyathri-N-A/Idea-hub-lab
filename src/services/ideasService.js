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

/**
 * Fetch published ideas from public.ideas in Supabase and update the session cache.
 */
/**
 * Fetch ideas selected by the reviewing team (status = 'SELECTED') from Supabase.
 */
export async function fetchPublishedIdeas(currentUserId = null) {
  try {
    const { data, error } = await supabase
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
        teams:team_id ( team_name ),
        idea_upvotes ( id, user_id )
      `)
      .eq('status', 'SELECTED')
      .order('created_at', { ascending: false });

    if (error || !data) {
      return [];
    }

    const result = data.map((row) => {
      const upvoteRows = row.idea_upvotes || [];
      return {
        ...row,
        description: row.problem || row.description,
        domain: row.domain || 'General Innovation',
        companyTag: row.is_published
          ? `${row.teams?.team_name ? `${row.teams.team_name} • ` : ''}Published`
          : `${row.teams?.team_name ? `${row.teams.team_name} • ` : ''}Reviewer Selected`,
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
    const { data, error } = await supabase
      .from('investor_interests')
      .select(`
        id,
        interest_type,
        message,
        created_at,
        organizations:org_id (
          id,
          org_name,
          org_type,
          industry
        ),
        ideas:idea_id (
          id,
          title,
          domain,
          problem,
          description,
          solution,
          teams:team_id ( team_name )
        )
      `)
      .order('created_at', { ascending: false });

    if (error || !data) {
      return [];
    }

    const typeLabels = {
      FUNDING_INTEREST: 'Funding Interest',
      COLLABORATION: 'Industry Partnership',
      MENTOR_CONTACT: 'Mentor Discussion',
      INTERESTED: 'Company Selected',
    };

    const result = data
      .filter((row) => row.ideas && row.organizations)
      .map((row) => ({
        id: row.id,
        tag: typeLabels[row.interest_type] || 'Company Selected',
        partner: row.organizations.org_name,
        title: row.ideas.title,
        team: row.ideas.teams?.team_name
          ? `${row.ideas.teams.team_name} • ${row.ideas.domain || 'Innovation'}`
          : row.ideas.domain || 'Student Team',
        story: row.ideas.problem || row.ideas.description,
        impact:
          row.message?.trim() ||
          row.ideas.solution ||
          `Selected by ${row.organizations.org_name}`,
      }));
    setCached(STORIES_CACHE_KEY, result);
    return result;
  } catch {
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
