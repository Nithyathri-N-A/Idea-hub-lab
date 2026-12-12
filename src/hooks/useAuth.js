import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../services/supabaseClient';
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
import { validateName, validatePhone } from '../utils/authValidation';

export function useAuth() {
  const [session, setSession] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [studentProfile, setStudentProfile] = useState(null);
  const [loading, setLoading] = useState(true);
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

    const email = currentSession.user.email;
    const intent = getAuthIntent();
    const pendingProfile = getPendingProfile();

    try {
      const existingProfile = await findUserByEmail(email);

      if (existingProfile) {
        clearPendingAuthState();
        setSession(currentSession);
        setUserProfile(existingProfile);
        if (existingProfile.role?.toLowerCase() === 'student') {
          try {
            const studentRow = await getStudentByUserId(existingProfile.id);
            setStudentProfile(studentRow);
          } catch {
            setStudentProfile(null);
          }
        } else {
          setStudentProfile(null);
        }
        setNeedsProfileCompletion(false);
        setAuthError('');
        setLoading(false);
        return;
      }

      // User does not exist in public.users yet
      if (intent === 'login') {
        // Came from Login page -> Continue with Google -> Account not found
        clearPendingAuthState();
        await supabase.auth.signOut();
        setSession(null);
        setUserProfile(null);
        setNeedsProfileCompletion(false);
        setAuthError('Account not found. Please try signing up.');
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
    setUserProfile(profile);
    setNeedsProfileCompletion(false);
    setAuthError('');
  };

  const refreshProfile = async () => {
    const {
      data: { session: currentSession },
    } = await supabase.auth.getSession();
    await resolveSessionProfile(currentSession);
  };

  const assignRole = async (role) => {
    if (!userProfile?.id) {
      throw new Error('User profile not found.');
    }
    const updated = await updateUserRole(userProfile.id, role);
    setUserProfile(updated);
    if (role === 'student') {
      try {
        const studentRow = await getStudentByUserId(updated.id);
        setStudentProfile(studentRow);
      } catch {
        setStudentProfile(null);
      }
    } else {
      setStudentProfile(null);
    }
    return updated;
  };

  const refreshStudentProfile = async () => {
    if (!userProfile?.id) return null;
    const studentRow = await getStudentByUserId(userProfile.id);
    setStudentProfile(studentRow);
    return studentRow;
  };

  const logout = async () => {
    await signOutUser();
    setSession(null);
    setUserProfile(null);
    setStudentProfile(null);
    setNeedsProfileCompletion(false);
    setAuthError('');
  };

  return {
    session,
    userProfile,
    studentProfile,
    setStudentProfile,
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
