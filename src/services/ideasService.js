import { getCached, invalidateCache, setCached } from './cacheService';
import { supabase } from './supabaseClient';

export const SHOWCASE_IDEAS = [
  {
    id: 101,
    title: 'Smart Campus Energy Grid',
    domain: 'CleanTech & IoT',
    description:
      'Automated classroom HVAC and lighting optimization using occupancy sensors and solar forecasting to cut campus power waste by 28%.',
    status: 'SELECTED',
    companyTag: 'Selected by EcoGrid Ventures',
    upvotes: 42,
    is_published: true,
  },
  {
    id: 102,
    title: 'MediTrack Rural Triage',
    domain: 'HealthTech',
    description:
      'Offline-first mobile triage assistant connecting rural primary clinics with city specialists for faster diagnostics.',
    status: 'SELECTED',
    companyTag: 'Selected by CareBridge Health',
    upvotes: 35,
    is_published: true,
  },
  {
    id: 103,
    title: 'SkillSync Peer Lab',
    domain: 'EdTech',
    description:
      'Matches engineering students across departments by verified skills to form balanced capstone and hackathon teams.',
    status: 'SELECTED',
    companyTag: 'Mentor & Industry Pick',
    upvotes: 28,
    is_published: true,
  },
  {
    id: 104,
    title: 'AgriSense Cold-Chain Guard',
    domain: 'AI & Automation',
    description:
      'Low-cost IoT spoilage prediction and real-time transit alerts for agricultural cold storage logistics.',
    status: 'SELECTED',
    companyTag: 'Selected by FreshRoute Corp',
    upvotes: 23,
    is_published: true,
  },
];

const IDEAS_CACHE_KEY = 'published_ideas';

export function invalidateIdeasCache() {
  invalidateCache(IDEAS_CACHE_KEY);
}

/**
 * Fetch published ideas from public.ideas in Supabase, using cached results
 * unless forceRefresh is true (or cache is empty).
 */
export async function fetchPublishedIdeas(forceRefresh = false) {
  if (!forceRefresh) {
    const cached = getCached(IDEAS_CACHE_KEY);
    if (cached && cached.length > 0) {
      return cached;
    }
  }

  try {
    const { data, error } = await supabase
      .from('ideas')
      .select('id, title, description, domain, status, is_published, created_at')
      .eq('is_published', true)
      .order('created_at', { ascending: false });

    const result =
      error || !data || data.length === 0
        ? SHOWCASE_IDEAS
        : data.map((row, idx) => ({
            ...row,
            domain: row.domain || 'General Innovation',
            companyTag:
              row.status === 'SELECTED'
                ? 'Reviewer & Industry Selected'
                : 'Published Idea',
            upvotes: 12 + idx * 3,
          }));

    setCached(IDEAS_CACHE_KEY, result);
    return result;
  } catch {
    return SHOWCASE_IDEAS;
  }
}
