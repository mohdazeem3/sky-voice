import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { AdminUser } from '../types/lead';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  adminUser: AdminUser | null;
  loading: boolean;
  authError: string | null;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function verifyServerAdmin(userId: string): Promise<{
  authorized: boolean;
  adminRecord: AdminUser | null;
  errorMessage?: string;
}> {
  if (!supabase) {
    return {
      authorized: false,
      adminRecord: null,
      errorMessage: 'Supabase environment variables are not configured.',
    };
  }

  // Server-side verification via PostgreSQL SECURITY DEFINER function `public.is_admin()`
  const { data: isAdminFlag, error: rpcError } = await supabase.rpc('is_admin');

  if (rpcError) {
    return {
      authorized: false,
      adminRecord: null,
      errorMessage: `Unable to verify admin authorization: ${rpcError.message}`,
    };
  }

  if (!isAdminFlag) {
    return {
      authorized: false,
      adminRecord: null,
      errorMessage: 'Access denied. Your account is not authorized to access the admin dashboard.',
    };
  }

  const { data: adminRow, error: rowError } = await supabase
    .from('admin_users')
    .select('user_id, email, full_name, created_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (rowError || !adminRow) {
    return {
      authorized: false,
      adminRecord: null,
      errorMessage: 'Access denied. Admin profile could not be verified on the server.',
    };
  }

  return {
    authorized: true,
    adminRecord: adminRow as AdminUser,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleSessionChange = useCallback(async (nextSession: Session | null) => {
    if (!nextSession?.user) {
      setSession(null);
      setAdminUser(null);
      setLoading(false);
      return;
    }

    const verification = await verifyServerAdmin(nextSession.user.id);
    if (!verification.authorized || !verification.adminRecord) {
      if (supabase) {
        await supabase.auth.signOut();
      }
      setSession(null);
      setAdminUser(null);
      setAuthError(
        verification.errorMessage ||
          'Access denied. This account is not authorized for admin access.'
      );
      setLoading(false);
      return;
    }

    setSession(nextSession);
    setAdminUser(verification.adminRecord);
    setAuthError(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setAuthError(error.message);
          setSession(null);
          setAdminUser(null);
          setLoading(false);
          return;
        }
        void handleSessionChange(data.session);
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        setAuthError(err instanceof Error ? err.message : 'Authentication check failed.');
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, updatedSession) => {
      if (!mounted) return;
      void handleSessionChange(updatedSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [handleSessionChange]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      const msg =
        'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable login.';
      setAuthError(msg);
      return { ok: false, error: msg };
    }

    setAuthError(null);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.session?.user) {
      const message = error?.message || 'Invalid email or password.';
      setAuthError(message);
      return { ok: false, error: message };
    }

    const verification = await verifyServerAdmin(data.session.user.id);
    if (!verification.authorized || !verification.adminRecord) {
      await supabase.auth.signOut();
      const message =
        verification.errorMessage ||
        'Access denied. This account is not authorized for admin access.';
      setSession(null);
      setAdminUser(null);
      setAuthError(message);
      return { ok: false, error: message };
    }

    setSession(data.session);
    setAdminUser(verification.adminRecord);
    return { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setAdminUser(null);
    setAuthError(null);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      adminUser,
      loading,
      authError,
      isConfigured: isSupabaseConfigured,
      signIn,
      signOut,
      clearAuthError,
    }),
    [session, adminUser, loading, authError, signIn, signOut, clearAuthError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
