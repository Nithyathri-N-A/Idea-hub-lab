import { getCached, setCached } from './cacheService';
import { supabase } from './supabaseClient';

export function getCachedChatRooms({ role, studentProfile, mentorProfile, orgProfile }) {
  const id =
    studentProfile?.id || mentorProfile?.id || orgProfile?.id || 'none';
  return getCached(`chat_rooms_${(role || '').toLowerCase()}_${id}`);
}

function chatCacheKey(ideaId, channelType, orgId) {
  return `ilh_chat_v1_${ideaId}_${channelType}_${orgId || 'none'}`;
}

export function getCachedChatMessages({ ideaId, channelType, orgId }) {
  try {
    const raw = localStorage.getItem(chatCacheKey(ideaId, channelType, orgId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setCachedChatMessages({ ideaId, channelType, orgId }, list) {
  try {
    localStorage.setItem(
      chatCacheKey(ideaId, channelType, orgId),
      JSON.stringify(list)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function appendCachedChatMessage(
  { ideaId, channelType, orgId },
  newMsg
) {
  const existing = getCachedChatMessages({ ideaId, channelType, orgId }) || [];
  if (existing.some((m) => m.id === newMsg.id)) return existing;
  const updated = [...existing, newMsg];
  setCachedChatMessages({ ideaId, channelType, orgId }, updated);
  return updated;
}

const senderNameCache = new Map();

export async function resolveChatSender(userId) {
  if (!userId) return null;
  if (senderNameCache.has(userId)) {
    return senderNameCache.get(userId);
  }
  const { data } = await supabase
    .from('users')
    .select('id, name, email')
    .eq('id', userId)
    .maybeSingle();
  if (data) {
    senderNameCache.set(userId, data);
  }
  return data || null;
}

/**
 * Discover all real-time chat rooms available to the current user based on role:
 * - Student: TEAM chat for every team they belong to + MENTOR_LEAD chat if Team Lead & mentor assigned
 * - Mentor: MENTOR_LEAD chat for every assigned idea + INVESTOR_MENTOR chat for companies on assigned ideas
 * - Investor: INVESTOR_MENTOR chat for published ideas that have assigned mentors
 */
export async function fetchChatRooms({
  role,
  studentProfile,
  mentorProfile,
  orgProfile,
}) {
  const normalized = (role || '').toLowerCase();
  const rooms = [];

  if (normalized === 'student' && studentProfile?.id) {
    const [{ data: memberships }, { data: ledTeams }] = await Promise.all([
      supabase
        .from('team_members')
        .select('team_id')
        .eq('student_id', studentProfile.id),
      supabase.from('teams').select('id').eq('lead_id', studentProfile.id),
    ]);

    const teamIds = Array.from(
      new Set(
        [
          ...(memberships || []).map((m) => m.team_id),
          ...(ledTeams || []).map((t) => t.id),
        ].filter(Boolean)
      )
    );

    if (teamIds.length > 0) {
      const { data: ideas, error } = await supabase
        .from('ideas')
        .select(`
          id,
          title,
          teams:team_id ( id, team_name, lead_id, team_members ( id ) ),
          mentor_assignments (
            id,
            mentors ( users ( name ) )
          )
        `)
        .in('team_id', teamIds)
        .order('updated_at', { ascending: false });

      if (error) throw new Error(error.message || 'Failed to load chat rooms.');

      for (const idea of ideas || []) {
        const teamName = idea.teams?.team_name || 'Team';
        const memberCount = idea.teams?.team_members?.length || 1;
        if (memberCount > 1) {
          rooms.push({
            key: `TEAM:${idea.id}`,
            ideaId: idea.id,
            channelType: 'TEAM',
            orgId: null,
            title: idea.title,
            subtitle: `Team: ${teamName}`,
            badge: 'Team Chat',
          });
        }

        const isLead = idea.teams?.lead_id === studentProfile.id;
        const mentors = idea.mentor_assignments || [];
        if (mentors.length > 0) {
          const mentorNames = mentors
            .map((m) => m.mentors?.users?.name)
            .filter(Boolean)
            .join(', ');
          rooms.push({
            key: `MENTOR_LEAD:${idea.id}`,
            ideaId: idea.id,
            channelType: 'MENTOR_LEAD',
            orgId: null,
            title: idea.title,
            subtitle: `Mentor: ${mentorNames || 'Assigned Mentor'}`,
            badge: 'Mentor ↔ Lead',
            readOnly: !isLead,
          });
        }
      }
    }
  }

  if (normalized === 'mentor' && mentorProfile?.id) {
    const { data: assignments, error } = await supabase
      .from('mentor_assignments')
      .select(`
        id,
        ideas:idea_id (
          id,
          title,
          teams:team_id (
            id,
            team_name,
            lead:lead_id ( users ( name ) )
          ),
          investor_interests (
            org_id,
            organizations:org_id ( id, org_name )
          )
        )
      `)
      .eq('mentor_id', mentorProfile.id)
      .order('assigned_at', { ascending: false });

    if (error) throw new Error(error.message || 'Failed to load mentor chats.');

    const assignedIdeas = (assignments || [])
      .map((a) => a.ideas)
      .filter(Boolean);

    const assignedIdeaIds = assignedIdeas.map((i) => i.id);
    let msgOrgsByIdea = {};
    if (assignedIdeaIds.length > 0) {
      const { data: existingCompanyMsgs } = await supabase
        .from('chat_messages')
        .select('idea_id, org_id, organizations:org_id ( id, org_name )')
        .in('idea_id', assignedIdeaIds)
        .eq('channel_type', 'INVESTOR_MENTOR')
        .not('org_id', 'is', null);

      for (const row of existingCompanyMsgs || []) {
        if (!msgOrgsByIdea[row.idea_id]) msgOrgsByIdea[row.idea_id] = [];
        if (
          row.organizations &&
          !msgOrgsByIdea[row.idea_id].some((o) => o.id === row.org_id)
        ) {
          msgOrgsByIdea[row.idea_id].push(row.organizations);
        }
      }
    }

    for (const idea of assignedIdeas) {
      const leadName = idea.teams?.lead?.users?.name || 'Team Lead';
      rooms.push({
        key: `MENTOR_LEAD:${idea.id}`,
        ideaId: idea.id,
        channelType: 'MENTOR_LEAD',
        orgId: null,
        title: idea.title,
        subtitle: `Team Lead: ${leadName} (${idea.teams?.team_name || 'Team'})`,
        badge: 'Mentor ↔ Lead',
      });

      const orgMap = new Map();
      for (const intr of idea.investor_interests || []) {
        if (intr.organizations) {
          orgMap.set(intr.organizations.id, intr.organizations);
        }
      }
      for (const org of msgOrgsByIdea[idea.id] || []) {
        orgMap.set(org.id, org);
      }

      for (const org of orgMap.values()) {
        rooms.push({
          key: `INVESTOR_MENTOR:${idea.id}:${org.id}`,
          ideaId: idea.id,
          channelType: 'INVESTOR_MENTOR',
          orgId: org.id,
          title: idea.title,
          subtitle: `Company: ${org.org_name}`,
          badge: 'Company ↔ Mentor',
        });
      }
    }
  }

  if (normalized === 'investor' && orgProfile?.id) {
    const { data: ideas, error } = await supabase
      .from('ideas')
      .select(`
        id,
        title,
        teams:team_id ( team_name ),
        mentor_assignments (
          id,
          mentors ( users ( name ) )
        )
      `)
      .eq('is_published', true)
      .order('updated_at', { ascending: false });

    if (error) throw new Error(error.message || 'Failed to load mentor chats.');

    for (const idea of ideas || []) {
      const mentors = idea.mentor_assignments || [];
      if (mentors.length === 0) continue;

      const mentorNames = mentors
        .map((m) => m.mentors?.users?.name)
        .filter(Boolean)
        .join(', ');

      rooms.push({
        key: `INVESTOR_MENTOR:${idea.id}:${orgProfile.id}`,
        ideaId: idea.id,
        channelType: 'INVESTOR_MENTOR',
        orgId: orgProfile.id,
        title: idea.title,
        subtitle: `Mentors: ${mentorNames || 'Assigned Mentor'}`,
        badge: 'Company ↔ Mentor',
      });
    }
  }

  const id =
    studentProfile?.id || mentorProfile?.id || orgProfile?.id || 'none';
  setCached(`chat_rooms_${normalized}_${id}`, rooms);
  return rooms;
}

/**
 * Fetch messages for a specific chat room using persistent localStorage cache.
 * If messages are already cached, only fetches newer messages (created_at > lastCachedAt).
 */
export async function fetchChatMessages({ ideaId, channelType, orgId }) {
  const cached = getCachedChatMessages({ ideaId, channelType, orgId }) || [];
  const lastCachedAt =
    cached.length > 0 ? cached[cached.length - 1].created_at : null;

  let query = supabase
    .from('chat_messages')
    .select(`
      id,
      idea_id,
      channel_type,
      org_id,
      sender_user_id,
      sender_role,
      message,
      created_at,
      sender:sender_user_id (
        id,
        name,
        email
      )
    `)
    .eq('idea_id', ideaId)
    .eq('channel_type', channelType)
    .order('created_at', { ascending: true });

  if (orgId) {
    query = query.eq('org_id', orgId);
  } else {
    query = query.is('org_id', null);
  }

  if (lastCachedAt) {
    query = query.gt('created_at', lastCachedAt);
  }

  const { data, error } = await query;
  if (error) {
    if (cached.length > 0) return cached;
    throw new Error(error.message || 'Failed to load messages.');
  }

  const incoming = data || [];
  for (const m of [...cached, ...incoming]) {
    if (m.sender?.id) senderNameCache.set(m.sender.id, m.sender);
  }

  if (incoming.length === 0 && cached.length > 0) {
    return cached;
  }

  const seenIds = new Set(cached.map((m) => m.id));
  const merged = [...cached, ...incoming.filter((m) => !seenIds.has(m.id))];
  setCachedChatMessages({ ideaId, channelType, orgId }, merged);
  return merged;
}

/**
 * Send a chat message into a specific room.
 */
export async function sendChatMessage({
  ideaId,
  channelType,
  orgId = null,
  senderUserId,
  senderRole,
  message,
}) {
  const trimmed = (message || '').trim();
  if (!trimmed) throw new Error('Message cannot be empty.');
  if (!ideaId || !channelType || !senderUserId) {
    throw new Error('Missing required chat parameters.');
  }

  const { data, error } = await supabase
    .from('chat_messages')
    .insert([
      {
        idea_id: ideaId,
        channel_type: channelType,
        org_id: orgId || null,
        sender_user_id: senderUserId,
        sender_role: senderRole,
        message: trimmed,
      },
    ])
    .select(`
      id,
      idea_id,
      channel_type,
      org_id,
      sender_user_id,
      sender_role,
      message,
      created_at,
      sender:sender_user_id (
        id,
        name,
        email
      )
    `)
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to send message.');
  }
  if (data.sender?.id) senderNameCache.set(data.sender.id, data.sender);
  appendCachedChatMessage({ ideaId, channelType, orgId }, data);
  return data;
}
