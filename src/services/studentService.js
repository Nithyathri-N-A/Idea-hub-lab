import { supabase } from './supabaseClient';

const REQUIRED_STUDENT_FIELDS = [
  { key: 'usn', label: 'USN' },
  { key: 'college', label: 'College' },
  { key: 'branch', label: 'Branch' },
  { key: 'year_of_study', label: 'Year of Study' },
  { key: 'city', label: 'City' },
  { key: 'skills', label: 'Skills' },
  { key: 'interest', label: 'Interests' },
];

export function getStudentProfileCompletion(studentRow) {
  if (!studentRow) {
    return {
      isComplete: false,
      percent: 0,
      missingFields: REQUIRED_STUDENT_FIELDS.map((f) => f.label),
    };
  }

  const missingFields = REQUIRED_STUDENT_FIELDS.filter(({ key }) => {
    const val = studentRow[key];
    return val === null || val === undefined || String(val).trim() === '';
  }).map((f) => f.label);

  const completedCount = REQUIRED_STUDENT_FIELDS.length - missingFields.length;
  const percent = Math.round(
    (completedCount / REQUIRED_STUDENT_FIELDS.length) * 100
  );

  return {
    isComplete: missingFields.length === 0,
    percent,
    missingFields,
  };
}

export async function getStudentByUserId(userId) {
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Failed to load student profile.');
  }
  return data;
}

export async function saveStudentRegistration(userId, formData) {
  const payload = {
    user_id: userId,
    usn: formData.usn?.trim().toUpperCase() || null,
    college: formData.college?.trim() || null,
    branch: formData.branch?.trim() || null,
    year_of_study: formData.year_of_study ? Number(formData.year_of_study) : null,
    city: formData.city?.trim() || null,
    skills: formData.skills?.trim() || null,
    interest: formData.interest?.trim() || null,
    github: formData.github?.trim() || null,
    linkedin: formData.linkedin?.trim() || null,
    portfolio: formData.portfolio?.trim() || null,
  };

  const existing = await getStudentByUserId(userId);

  if (existing) {
    const { data, error } = await supabase
      .from('students')
      .update(payload)
      .eq('id', existing.id)
      .select()
      .single();

    if (error) {
      if (error.message?.toLowerCase().includes('usn')) {
        throw new Error('This USN is already registered to another student.');
      }
      throw new Error(error.message || 'Failed to update student profile.');
    }
    return data;
  }

  const { data, error } = await supabase
    .from('students')
    .insert([payload])
    .select()
    .single();

  if (error) {
    if (error.message?.toLowerCase().includes('usn')) {
      throw new Error('This USN is already registered to another student.');
    }
    throw new Error(error.message || 'Failed to save student registration.');
  }
  return data;
}
