import { useEffect, useState, useCallback } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { isCampusEmail } from '../lib/auth/auth.config';
import { fetchUserProfileBundle } from '../lib/actions/profile.actions';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  nim?: string | null;
  faculty?: string | null;
  bio?: string | null;
  role: 'student' | 'staff' | 'admin' | 'public';
  roles: ('student' | 'staff' | 'admin')[];
  isCampusVerified: boolean;
}

/**
 * Hook autentikasi reaktif MAMORI dengan SecureStore session + sinkronisasi profil & roles DB.
 * Menjamin Zero Memory Leak dengan membersihkan listener onAuthStateChange saat unmount.
 */
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const resolveBaseProfile = useCallback((currentUser: User | null): UserProfile | null => {
    if (!currentUser) return null;

    const email = currentUser.email || '';
    const isCampusDomain = isCampusEmail(email);

    const meta = currentUser.user_metadata || {};
    const role: 'student' | 'staff' | 'admin' | 'public' =
      meta.role === 'admin' || meta.role === 'staff'
        ? meta.role
        : isCampusDomain
        ? 'student'
        : 'public';

    return {
      id: currentUser.id,
      name:
        meta.full_name ||
        meta.name ||
        email.split('@')[0] ||
        'Civitas Kampus',
      email,
      avatarUrl: meta.avatar_url || null,
      nim: meta.nim || null,
      faculty: meta.faculty || null,
      bio: null,
      role,
      roles: role === 'public' ? ['student'] : [role],
      isCampusVerified: isCampusDomain,
    };
  }, []);

  const hydrateFromDb = useCallback(async (currentUser: User | null, isStillMounted: () => boolean) => {
    if (!currentUser) return;
    const bundle = await fetchUserProfileBundle(currentUser.id);
    if (!bundle || !isStillMounted()) return;

    const email = bundle.profile.email || currentUser.email || '';
    const isCampusDomain = isCampusEmail(email);
    const primaryRole: 'student' | 'staff' | 'admin' = bundle.profile.roles.includes('admin')
      ? 'admin'
      : bundle.profile.roles.includes('staff')
      ? 'staff'
      : 'student';

    setProfile({
      id: bundle.profile.id,
      name: bundle.profile.name,
      email,
      avatarUrl: bundle.profile.avatarUrl,
      nim: bundle.profile.nim,
      faculty: bundle.profile.faculty,
      bio: bundle.profile.bio,
      role: primaryRole,
      roles: bundle.profile.roles,
      isCampusVerified: isCampusDomain || primaryRole !== 'student',
    });
  }, []);

  useEffect(() => {
    let isMounted = true;
    const checkMounted = () => isMounted;

    supabase.auth
      .getSession()
      .then(({ data: { session: initialSession } }) => {
        if (!isMounted) return;
        const nextUser = initialSession?.user ?? null;
        setSession(initialSession);
        setUser(nextUser);
        setProfile(resolveBaseProfile(nextUser));
        setIsLoading(false);
        void hydrateFromDb(nextUser, checkMounted);
      })
      .catch(() => {
        if (!isMounted) return;
        setIsLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      if (!isMounted) return;
      const nextUser = currentSession?.user ?? null;
      setSession(currentSession);
      setUser(nextUser);
      setProfile(resolveBaseProfile(nextUser));
      setIsLoading(false);
      void hydrateFromDb(nextUser, checkMounted);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [resolveBaseProfile, hydrateFromDb]);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    await hydrateFromDb(user, () => true);
  }, [user, hydrateFromDb]);

  const signOut = useCallback(async () => {
    setIsLoading(true);
    try {
      await supabase.auth.signOut();
    } catch {
      // Tetap bersihkan sesi lokal perangkat meskipun jaringan terputus saat keluar
    } finally {
      setUser(null);
      setSession(null);
      setProfile(null);
      setIsLoading(false);
    }
  }, []);

  return {
    user,
    session,
    profile,
    isAuthenticated: !!user,
    isLoading,
    refreshProfile,
    signOut,
  };
}
