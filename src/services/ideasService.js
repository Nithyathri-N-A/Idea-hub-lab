
import { supabase } from './supabaseClient';

export async function getMyIdeaReviews() {
    try {
        // Get the currently logged-in user
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user?.email) throw new Error('No logged-in user found.');

        // Find the corresponding public.users record
        const { data: userRow, error: userError } = await supabase
            .from('users')
            .select('id')
            .eq('email', user.email)
            .single();

        if (userError) throw userError;

        // Find the student's profile
        const { data: student, error: studentError } = await supabase
            .from('students')
            .select('id')
            .eq('user_id', userRow.id)
            .single();

        if (studentError) throw studentError;

        // Find the teams this student belongs to
        const { data: memberships, error: membershipError } = await supabase
            .from('team_members')
            .select('team_id')
            .eq('student_id', student.id);

        if (membershipError) throw membershipError;

        if (!memberships?.length) return [];

        const teamIds = [...new Set(memberships.map((item) => item.team_id))];

        // Find those teams
        const { data: teams, error: teamsError } = await supabase
            .from('teams')
            .select('id, team_name')
            .in('id', teamIds);

        if (teamsError) throw teamsError;

        // Find ideas submitted by those teams
        const { data: ideas, error: ideasError } = await supabase
            .from('ideas')
            .select('id, team_id, title, description, domain, status, created_at')
            .in('team_id', teamIds)
            .order('created_at', { ascending: false });

        if (ideasError) throw ideasError;

        if (!ideas?.length) return [];

        // Fetch review details for these ideas
        const ideaIds = ideas.map((idea) => idea.id);

        const { data: reviews, error: reviewsError } = await supabase
            .from('idea_reviews')
            .select('idea_id, status, remarks, is_selected, reviewed_at')
            .in('idea_id', ideaIds)
            .order('reviewed_at', { ascending: false });

        if (reviewsError) throw reviewsError;

        // Use the latest review for each idea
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
    } catch (error) {
        console.error('Error fetching student idea reviews:', error);
        throw error;
    }
}
