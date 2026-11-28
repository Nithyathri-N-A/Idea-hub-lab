/**
 * Temporary sample data and navigation configuration for the Student Profile page.
 * Structured to map cleanly to a future Supabase `student_profiles` table.
 */

export const INITIAL_STUDENT_PROFILE = {
  id: 'stu-001',
  studentId: 'ILH-2026-0418',
  fullName: 'Ananya Rao',
  avatarUrl: '',
  city: 'Bengaluru',
  college: 'R.V. College of Engineering',
  branch: 'Computer Science & Engineering',
  yearOfStudy: '3rd Year',
  usn: '1RV23CS042',
  interests: [
    'AI & Machine Learning',
    'EdTech',
    'Clean Energy',
    'Product Design',
  ],
  skills: ['React', 'JavaScript', 'Python', 'UI/UX Prototyping', 'Figma'],
  links: {
    linkedin: 'https://www.linkedin.com/in/ananya-rao-dev',
    github: 'https://github.com/ananya-rao',
    portfolio: 'https://ananyarao.dev',
  },
};

export const YEAR_OF_STUDY_OPTIONS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Postgraduate',
];

export const SIDEBAR_NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'profile', label: 'My Profile', icon: 'profile' },
  { id: 'ideas', label: 'My Ideas', icon: 'ideas' },
  { id: 'teams', label: 'My Teams', icon: 'teams' },
  { id: 'messages', label: 'Messages', icon: 'messages' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];
