import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';
import { isSupabaseConfigured, supabase } from '../utils/supabase.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const verifySession = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData?.session) {
        setUser(null);
        setAuthError(null);
        setLoading(false);
        return;
      }

      const res = await apiRequest('/auth/me');
      setUser(res.data.user);
      setAuthError(null);
    } catch (err) {
      setUser(null);
      setAuthError(err.message || 'Session verification failed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    verifySession();
    if (!supabase) return undefined;

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setUser(null);
        setLoading(false);
      } else {
        verifySession();
      }
    });

    return () => listener?.subscription?.unsubscribe();
  }, [verifySession]);

  const signIn = async (email, password, { requireAdmin = false, requireStaff = false } = {}) => {
    if (!supabase) throw new Error('Supabase client is not configured');
    setAuthError(null);

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    if (!data?.session) throw new Error('No active session returned');

    const res = await apiRequest('/auth/me');
    const profile = res.data.user;

    if (requireAdmin && profile.role !== 'admin') {
      await supabase.auth.signOut();
      setUser(null);
      throw new Error('Administrator access is required for this portal.');
    }

    if (requireStaff && profile.role !== 'staff') {
      await supabase.auth.signOut();
      setUser(null);
      throw new Error('Staff account access is required for the Staff Panel.');
    }

    if (profile.role === 'staff') {
      apiRequest('/staff/login-audit', { method: 'POST' }).catch(() => {});
    }

    setUser(profile);
    return profile;
  };

  const signUp = async ({ email, password, fullName }) => {
    if (!supabase) throw new Error('Supabase client is not configured');
    setAuthError(null);

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });
    if (error) throw new Error(error.message);

    if (data?.session) {
      const res = await apiRequest('/auth/me');
      setUser(res.data.user);
      return { user: res.data.user, needsEmailVerification: false };
    }

    return { user: null, needsEmailVerification: true };
  };

  const signOut = async () => {
    if (user?.role === 'staff') {
      await apiRequest('/staff/logout-audit', { method: 'POST' }).catch(() => {});
    }
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
  };

  const sendPasswordReset = async (email, redirectPath = '/reset-password') => {
    if (!supabase) throw new Error('Supabase client is not configured');
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}${redirectPath}`,
    });
    if (error) throw new Error(error.message);
  };

  const updatePassword = async (newPassword) => {
    if (!supabase) throw new Error('Supabase client is not configured');
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
  };

  const permissionsList = user?.permissions || [];
  const hasPermission = useCallback(
    (key) => permissionsList.includes(key),
    [permissionsList]
  );
  const hasAnyPermission = useCallback(
    (...keys) => keys.some((k) => permissionsList.includes(k)),
    [permissionsList]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authError,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        isStaff: user?.role === 'staff' && user?.staff_profile?.status === 'active',
        permissions: permissionsList,
        hasPermission,
        hasAnyPermission,
        signIn,
        signUp,
        signOut,
        sendPasswordReset,
        updatePassword,
        refreshProfile: verifySession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
