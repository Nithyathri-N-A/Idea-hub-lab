import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../services/supabaseClient';
import { clearAllCache, getCached, setCached } from '../services/cacheService';
import {
  clearPendingAuthState,
  createUserProfile,
  findUserByEmail,
  getAuthIntent,
  getPendingProfile,
  signOutUser,
  updateUserRole,
} from '../services/authService';
import { getStudentByUserId } from '../services/studentService';
import { getOrganizationByUserId } from '../services/investorService';
import { getMentorByUserId } from '../services/mentorService';
import { validateName, validatePhone } from '../utils/authValidation';

export function useAuth() {
  const cachedAuth = getCached('last_auth_snapshot');
  const [session, setSession] = useState(
    () => (cachedAuth?.userProfile ? { cached: true } : null)
  );
  const [userProfile, setUserProfile] = useState(
    () => cachedAuth?.userProfile || null
  );
  const [studentProfile, setStudentProfile] = useState(
    () => cachedAuth?.studentProfile || null
  );
  const [orgProfile, setOrgProfile] = useState(
    () => cachedAuth?.orgProfile || null
  );
  const [mentorProfile, setMentorProfile] = useState(
    () => cachedAuth?.mentorProfile || null
  );
  const [loading, setLoading] = useState(() => !cachedAuth?.userProfile);
  const [authError, setAuthError] = useState('');
  const [needsProfileCompletion, setNeedsProfileCompletion] = useState(false);

  const resolveSessionProfile = useCallback(async (currentSession) => {
    if (!currentSession?.user?.email) {
      setSession(null);
      setUserProfile(null);
      setNeedsProfileCompletion(false);
      setLoading(false);
      return;
    }

    const email = currentSession.user.email.toLowerCase();
    const intent = getAuthIntent();
    const pendingProfile = getPendingProfile();
    const userCacheKey = `user_${email}`;

    try {
      // Always fetch fresh user record on login/startup so direct DB role edits apply immediately
      const existingProfile = await findUserByEmail(email);
      if (existingProfile) {
        setCached(userCacheKey, existingProfile);
      }

      if (existingProfile) {
        clearPendingAuthState();
        setSession(currentSession);
        setUserProfile(existingProfile);
        if (existingProfile.role?.toLowerCase() === 'student') {
          const studentCacheKey = `student_${existingProfile.id}`;
          let studentRow = null;
          try {
            studentRow = await getStudentByUserId(existingProfile.id);
            if (studentRow) {
              setCached(studentCacheKey, studentRow);
            }
          } catch {
            studentRow = null;
          }
          setStudentProfile(studentRow);
        } else {
          setStudentProfile(null);
        }
        if (existingProfile.role?.toLowerCase() === 'investor') {
          let orgRow = null;
          try {
            orgRow = await getOrganizationByUserId(existingProfile.id);
          } catch {
            orgRow = null;
          }
          setOrgProfile(orgRow);
        } else {
          setOrgProfile(null);
        }
        if (existingProfile.role?.toLowerCase() === 'mentor') {
          let mentorRow = null;
          try {
            mentorRow = await getMentorByUserId(existingProfile.id);
          } catch {
            mentorRow = null;
          }
          setMentorProfile(mentorRow);
          setCached('last_auth_snapshot', {
            userProfile: existingProfile,
            studentProfile: null,
            orgProfile: null,
            mentorProfile: mentorRow,
          });
        } else {
          setMentorProfile(null);
          const roleLower = existingProfile.role?.toLowerCase();
          setCached('last_auth_snapshot', {
            userProfile: existingProfile,
            studentProfile:
              roleLower === 'student'
                ? getCached(`student_${existingProfile.id}`)
                : null,
            orgProfile:
              roleLower === 'investor'
                ? await getOrganizationByUserId(existingProfile.id).catch(
                    () => null
                  )
                : null,
            mentorProfile: null,
          });
        }
        setNeedsProfileCompletion(false);
        setAuthError('');
        setLoading(false);
        return;
      }

      // User does not exist in public.users yet
      const isGoogleProvider =
        currentSession?.user?.app_metadata?.provider === 'google';

      if (intent === 'login' || (isGoogleProvider && intent !== 'signup')) {
        // Came from Login page -> Continue with Google -> Account not found
        clearPendingAuthState();
        await supabase.auth.signOut();
        setSession(null);
        setUserProfile(null);
        setNeedsProfileCompletion(false);
        setAuthError('User not found. Try signing up if you are a new user.');
        setLoading(false);
        return;
      }

      // Came from Signup (Google OAuth) with valid pending Name & Phone
      if (
        pendingProfile &&
        !validateName(pendingProfile.name) &&
        !validatePhone(pendingProfile.phone)
      ) {
        const created = await createUserProfile({
          name: pendingProfile.name,
          email,
          phone: pendingProfile.phone,
        });
        clearPendingAuthState();
        setSession(currentSession);
        setUserProfile(created);
        setNeedsProfileCompletion(false);
        setAuthError('');
        setLoading(false);
        return;
      }

      // Otherwise, if signed in via Google on Signup without Name/Phone, ask to complete profile
      if (intent === 'signup') {
        setSession(currentSession);
        setUserProfile(null);
        setNeedsProfileCompletion(true);
        setLoading(false);
        return;
      }

      // If email/password OTP signup is mid-flow (before password/profile creation),
      // keep session null for main app until completeEmailSignup runs.
      setSession(null);
      setUserProfile(null);
      setNeedsProfileCompletion(false);
      setLoading(false);
    } catch (err) {
      setAuthError(err.message || 'Authentication error occurred.');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      if (mounted) {
        resolveSessionProfile(initialSession);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (mounted) {
        resolveSessionProfile(newSession);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [resolveSessionProfile]);

  const completeProfile = async ({ name, phone }) => {
    if (!session?.user?.email) return;
    const profile = await createUserProfile({
      name,
      email: session.user.email,
      phone,
    });
    clearPendingAuthState();
    setCached(`user_${session.user.email.toLowerCase()}`, profile);
    setUserProfile(profile);
    setNeedsProfileCompletion(false);
    setAuthError('');
  };

  const refreshProfile = async () => {
    const {
      data: { session: currentSession },
    } = await supabase.auth.getSession();
    if (currentSession?.user?.email) {
      const fresh = await findUserByEmail(currentSession.user.email);
      if (fresh) {
        setCached(`user_${fresh.email.toLowerCase()}`, fresh);
        setUserProfile(fresh);
      }
    }
  };

  const assignRole = async (role) => {
    if (!userProfile?.id) {
      throw new Error('User profile not found.');
    }
    const updated = await updateUserRole(userProfile.id, role);
    setCached(`user_${updated.email.toLowerCase()}`, updated);
    setUserProfile(updated);
    if (role === 'student') {
      const studentCacheKey = `student_${updated.id}`;
      let studentRow = null;
      try {
        studentRow = await getStudentByUserId(updated.id);
        if (studentRow) {
          setCached(studentCacheKey, studentRow);
        }
      } catch {
        studentRow = null;
      }
      setStudentProfile(studentRow);
    } else {
      setStudentProfile(null);
    }
    if (role === 'investor') {
      let orgRow = null;
      try {
        orgRow = await getOrganizationByUserId(updated.id);
      } catch {
        orgRow = null;
      }
      setOrgProfile(orgRow);
    } else {
      setOrgProfile(null);
    }
    if (role === 'mentor') {
      let mentorRow = null;
      try {
        mentorRow = await getMentorByUserId(updated.id);
      } catch {
        mentorRow = null;
      }
      setMentorProfile(mentorRow);
    } else {
      setMentorProfile(null);
    }
    return updated;
  };

  const refreshStudentProfile = async () => {
    if (!userProfile?.id) return null;
    const studentRow = await getStudentByUserId(userProfile.id);
    if (studentRow) {
      setCached(`student_${userProfile.id}`, studentRow);
    }
    setStudentProfile(studentRow);
    return studentRow;
  };

  const updateCachedStudent = (savedRow) => {
    if (savedRow && userProfile?.id) {
      setCached(`student_${userProfile.id}`, savedRow);
    }
    setStudentProfile(savedRow);
  };

  const logout = async () => {
    clearAllCache();
    await signOutUser();
    setSession(null);
    setUserProfile(null);
    setStudentProfile(null);
    setOrgProfile(null);
    setMentorProfile(null);
    setNeedsProfileCompletion(false);
    setAuthError('');
  };

  return {
    session,
    userProfile,
    studentProfile,
    setStudentProfile: updateCachedStudent,
    orgProfile,
    setOrgProfile,
    mentorProfile,
    setMentorProfile,
    loading,
    authError,
    setAuthError,
    needsProfileCompletion,
    completeProfile,
    assignRole,
    refreshProfile,
    refreshStudentProfile,
    logout,
  };
}
