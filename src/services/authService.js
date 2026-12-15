import { supabase } from './supabaseClient';

const AUTH_INTENT_KEY = 'idealab_auth_intent';
const PENDING_PROFILE_KEY = 'idealab_pending_profile';

/**
 * Look up a user record in public.users by email.
 */
export async function findUserByEmail(email) {
  const normalizedEmail = email.trim().toLowerCase();
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', normalizedEmail)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Failed to check user account.');
  }
  return data;
}

/**
 * Insert a new user record into public.users.
 * Note: role is intentionally omitted during auth and assigned in later steps.
 */
export async function createUserProfile({ name, email, phone }) {
  const normalizedEmail = email.trim().toLowerCase();

  // Check if user already exists to avoid duplicate key error
  const existing = await findUserByEmail(normalizedEmail);
  if (existing) {
    return existing;
  }

  const { data, error } = await supabase
    .from('users')
    .insert([
      {
        name: name.trim(),
        email: normalizedEmail,
        phone: phone.trim(),
      },
    ])
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to save user profile.');
  }
  return data;
}

/**
 * Sign in with email and password.
 */
export async function signInWithEmail(email, password) {
  const normalizedEmail = email.trim().toLowerCase();

  // First check if the user exists in public.users
  const existingUser = await findUserByEmail(normalizedEmail);
  if (!existingUser) {
    throw new Error('Account not found. Please sign up first.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (error) {
    if (error.message.toLowerCase().includes('invalid login credentials')) {
      throw new Error('Incorrect email or password. Please try again.');
    }
    throw new Error(error.message);
  }

  return { session: data.session, profile: existingUser };
}

/**
 * Send a 6-digit OTP verification code to the user's email.
 */
export async function sendEmailOtp(email) {
  const normalizedEmail = email.trim().toLowerCase();

  const { error } = await supabase.auth.signInWithOtp({
    email: normalizedEmail,
    options: {
      shouldCreateUser: true,
    },
  });

  if (error) {
    throw new Error(error.message || 'Failed to send verification code.');
  }
}

/**
 * Verify the 6-digit OTP code sent to the user's email.
 */
export async function verifyEmailOtp(email, token) {
  const normalizedEmail = email.trim().toLowerCase();

  const { data, error } = await supabase.auth.verifyOtp({
    email: normalizedEmail,
    token: token.trim(),
    type: 'email',
  });

  if (error) {
    throw new Error('Invalid or expired verification code. Please try again.');
  }

  return data;
}

/**
 * Finalize email signup: set user password and create profile in public.users.
 */
export async function completeEmailSignup({ name, phone, email, password }) {
  const { error: updateError } = await supabase.auth.updateUser({
    password,
  });

  if (updateError) {
    throw new Error(updateError.message || 'Failed to set password.');
  }

  const profile = await createUserProfile({ name, email, phone });
  return profile;
}

/**
 * Trigger Google OAuth login or signup.
 */
export async function signInWithGoogle(intent = 'login', pendingProfile = null) {
  localStorage.setItem(AUTH_INTENT_KEY, intent);
  if (pendingProfile) {
    localStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify(pendingProfile));
  } else {
    localStorage.removeItem(PENDING_PROFILE_KEY);
  }

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });

  if (error) {
    clearPendingAuthState();
    throw new Error(error.message || 'Failed to connect with Google.');
  }
}

export function getAuthIntent() {
  return localStorage.getItem(AUTH_INTENT_KEY);
}

export function getPendingProfile() {
  try {
    const raw = localStorage.getItem(PENDING_PROFILE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearPendingAuthState() {
  localStorage.removeItem(AUTH_INTENT_KEY);
  localStorage.removeItem(PENDING_PROFILE_KEY);
}

/**
 * Update the user's selected role in public.users.
 */
export async function updateUserRole(userId, role) {
  const { data, error } = await supabase
    .from('users')
    .update({ role })
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to save your role.');
  }
  return data;
}

/**
 * Sign out current user.
 */
export async function signOutUser() {
  clearPendingAuthState();
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message);
  }
}

/**
 * Check whether a user is still eligible to switch roles during onboarding
 * (only allowed before completing their role profile or creating any activity).
 */
export async function canUserChangeRole(userId, currentRole) {
  if (!userId) return { allowed: false, reason: 'User not found.' };
  const role = (currentRole || '').toLowerCase();

  if (role === 'student') {
    const { data: student } = await supabase
      .from('students')
      .select('id')
      .eq('user_id', userId)
      .maybeSingle();

    if (student?.id) {
      const [{ data: mem }, { data: lead }, { data: req }] = await Promise.all([
        supabase
          .from('team_members')
          .select('id')
          .eq('student_id', student.id)
          .limit(1),
        supabase
          .from('teams')
          .select('id')
          .eq('lead_id', student.id)
          .limit(1),
        supabase
          .from('join_requests')
          .select('id')
          .eq('student_id', student.id)
          .limit(1),
      ]);
      if ((mem?.length || 0) > 0 || (lead?.length || 0) > 0 || (req?.length || 0) > 0) {
        return {
          allowed: false,
          reason:
            'Role change is locked because you already belong to a team or invitation.',
        };
      }
    }
  } else if (role === 'mentor') {
    const { data: mentor } = await supabase
      .from('mentors')
      .select('id')
      .eq('user_id', userId)
      .maybeSingle();

    if (mentor?.id) {
      const { data: assigned } = await supabase
        .from('mentor_assignments')
        .select('id')
        .eq('mentor_id', mentor.id)
        .limit(1);
      if ((assigned?.length || 0) > 0) {
        return {
          allowed: false,
          reason:
            'Role change is locked because you already have assigned projects.',
        };
      }
    }
  } else if (role === 'investor') {
    const { data: org } = await supabase
      .from('organizations')
      .select('id')
      .eq('user_id', userId)
      .maybeSingle();

    if (org?.id) {
      const [{ data: probs }, { data: ints }] = await Promise.all([
        supabase
          .from('industry_problems')
          .select('id')
          .eq('org_id', org.id)
          .limit(1),
        supabase
          .from('investor_interests')
          .select('id')
          .eq('org_id', org.id)
          .limit(1),
      ]);
      if ((probs?.length || 0) > 0 || (ints?.length || 0) > 0) {
        return {
          allowed: false,
          reason:
            'Role change is locked because your organization already posted problems or selected ideas.',
        };
      }
    }
  }

  return { allowed: true, reason: '' };
}
