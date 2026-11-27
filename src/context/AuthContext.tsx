import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { User as SupabaseAuthUser } from '@supabase/supabase-js';
import { DEMO_PROFILES } from '../data/demoOpportunities';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { upsertPreviewProfileRecord } from '../services/dataService';
import type { UserProfile, UserRole } from '../types';

const PREVIEW_SESSION_KEY = 'sor_preview_active_profile_v1';

interface RegisterParams {
  fullName: string;
  email: string;
  password: string;
  role: 'Student' | 'Organization';
}

interface LoginParams {
  email: string;
  password: string;
}

interface AdminAuthStatus {
  adminEmail: string;
  configured: boolean;
  requiresSetup: boolean;
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isPreviewMode: boolean;
  adminStatus: AdminAuthStatus | null;
  login: (params: LoginParams) => Promise<{ error?: string; role?: UserRole }>;
  bootstrapAdmin: (email: string, password: string) => Promise<{ error?: string }>;
  register: (
    params: RegisterParams
  ) => Promise<{ error?: string; needsEmailConfirmation?: boolean; role?: UserRole }>;
  logout: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<{ error?: string }>;
  updatePassword: (newPassword: string) => Promise<{ error?: string }>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<{ error?: string }>;
  enterPreviewRole: (role: 'Student' | 'Organization') => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = error.code || '';
  const msg = (error.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  );
}

function loadStoredPreviewProfile(): UserProfile | null {
  try {
    const raw = sessionStorage.getItem(PREVIEW_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserProfile;
    // Never restore an Admin session from browser storage
    if (parsed.role === 'Admin') return null;
    return parsed;
  } catch {
    return null;
  }
}

function buildAdminProfile(email: string): UserProfile {
  const now = new Date().toISOString();
  return {
    id: 'user-admin-verified',
    full_name: 'Platform Review Admin',
    email,
    role: 'Admin',
    phone: '',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    academic_stage: '',
    student_class: '',
    stream: '',
    percentage: null,
    category: '',
    gender: '',
    family_income: null,
    career_goal: '',
    preferred_field: '',
    created_at: now,
    updated_at: now,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [adminStatus, setAdminStatus] = useState<AdminAuthStatus | null>(null);
  // Server-issued Admin Bearer token kept strictly in JS/React memory (never localStorage/sessionStorage)
  const adminTokenRef = useRef<string | null>(null);
  const isPreviewMode = !isSupabaseConfigured;

  const fetchAdminAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/auth/status');
      if (res.ok) {
        const data = (await res.json()) as AdminAuthStatus;
        setAdminStatus(data);
        return data;
      }
    } catch {
      // Backend status route unavailable
    }
    return null;
  }, []);

  /**
   * Loads the user's profile from Supabase `profiles` table.
   * If the user exists in Supabase Auth (e.g., created before running schema.sql)
   * but has no row in `profiles` yet, attempts to create their non-admin profile row safely.
   */
  const loadOrCreateSupabaseProfile = useCallback(
    async (
      authUser: SupabaseAuthUser
    ): Promise<{ profile: UserProfile | null; error?: string }> => {
      if (!supabase) return { profile: null };

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      if (error) {
        if (isMissingTableError(error)) {
          return {
            profile: null,
            error:
              'Supabase tables are not initialized yet. Run supabase/schema.sql in your Supabase SQL Editor, then sign in again.',
          };
        }
        return {
          profile: null,
          error: error.message || 'Unable to load your user profile.',
        };
      }

      if (data) {
        return { profile: data as UserProfile };
      }

      // Row missing (e.g. account existed in Auth before trigger was created) -> create Student/Organization profile
      const metaRole = authUser.user_metadata?.role;
      const safeRole: 'Student' | 'Organization' =
        metaRole === 'Organization' ? 'Organization' : 'Student';
      const metaName =
        typeof authUser.user_metadata?.full_name === 'string'
          ? authUser.user_metadata.full_name
          : '';

      const { data: inserted, error: insertError } = await supabase
        .from('profiles')
        .upsert(
          {
            id: authUser.id,
            full_name: metaName,
            email: authUser.email || '',
            role: safeRole,
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single();

      if (insertError || !inserted) {
        return {
          profile: null,
          error:
            insertError?.message ||
            'Your account profile could not be initialized. Please verify supabase/schema.sql was executed.',
        };
      }

      return { profile: inserted as UserProfile };
    },
    []
  );

  const refreshProfile = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const authUser = sessionData.session?.user;
      if (!authUser) {
        setUser(null);
        return;
      }
      const { profile } = await loadOrCreateSupabaseProfile(authUser);
      setUser(profile);
    } else if (adminTokenRef.current) {
      const res = await fetch('/api/admin/auth/session', {
        headers: { Authorization: `Bearer ${adminTokenRef.current}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { admin: { email: string } };
        setUser(buildAdminProfile(data.admin.email));
      } else {
        adminTokenRef.current = null;
        setUser(null);
      }
    } else {
      setUser(loadStoredPreviewProfile());
    }
  }, [loadOrCreateSupabaseProfile]);

  useEffect(() => {
    let active = true;

    async function initAuth() {
      await fetchAdminAuthStatus();
      if (!active) return;

      if (isSupabaseConfigured && supabase) {
        try {
          const { data } = await supabase.auth.getSession();
          if (active && data.session?.user) {
            const { profile } = await loadOrCreateSupabaseProfile(data.session.user);
            if (active) setUser(profile);
          }
        } catch {
          if (active) setUser(null);
        } finally {
          if (active) setLoading(false);
        }
      } else {
        if (active) {
          setUser(loadStoredPreviewProfile());
          setLoading(false);
        }
      }
    }

    initAuth();

    if (isSupabaseConfigured && supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (!active) return;
        if (session?.user) {
          const { profile } = await loadOrCreateSupabaseProfile(session.user);
          if (active) setUser(profile);
        } else {
          if (active) setUser(null);
        }
      });

      return () => {
        active = false;
        listener.subscription.unsubscribe();
      };
    }

    return () => {
      active = false;
    };
  }, [fetchAdminAuthStatus, loadOrCreateSupabaseProfile]);

  const bootstrapAdmin = useCallback(
    async (email: string, password: string): Promise<{ error?: string }> => {
      try {
        const res = await fetch('/api/admin/auth/bootstrap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
        });
        const data = (await res.json()) as {
          token?: string;
          admin?: { email: string };
          error?: string;
        };
        if (!res.ok || !data.token || !data.admin) {
          return { error: data.error || 'Unable to complete admin setup.' };
        }
        adminTokenRef.current = data.token;
        sessionStorage.removeItem(PREVIEW_SESSION_KEY);
        const adminProfile = buildAdminProfile(data.admin.email);
        upsertPreviewProfileRecord(adminProfile);
        setUser(adminProfile);
        await fetchAdminAuthStatus();
        return {};
      } catch {
        return { error: 'Unable to reach authentication server. Please try again.' };
      }
    },
    [fetchAdminAuthStatus]
  );

  const login = useCallback(
    async ({ email, password }: LoginParams): Promise<{ error?: string; role?: UserRole }> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        return { error: 'Please enter both your email address and password.' };
      }

      const designatedAdmin = (adminStatus?.adminEmail || 'srujands87@gmail.com').toLowerCase();

      // In Local Preview Mode (when Supabase is not configured), authenticate designated Admin via Express server
      if (!isSupabaseConfigured && cleanEmail === designatedAdmin) {
        try {
          const res = await fetch('/api/admin/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: cleanEmail, password }),
          });
          const data = (await res.json()) as {
            token?: string;
            admin?: { email: string };
            error?: string;
          };
          if (!res.ok || !data.token || !data.admin) {
            return { error: data.error || 'Invalid admin email or password.' };
          }
          adminTokenRef.current = data.token;
          sessionStorage.removeItem(PREVIEW_SESSION_KEY);
          const adminProfile = buildAdminProfile(data.admin.email);
          upsertPreviewProfileRecord(adminProfile);
          setUser(adminProfile);
          return { role: 'Admin' };
        } catch {
          return { error: 'Unable to verify admin credentials right now. Please try again.' };
        }
      }

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          const msg = error.message || 'Invalid email or password. Please try again.';
          const lower = msg.toLowerCase();
          if (lower.includes('invalid path')) {
            return {
              error:
                'Supabase URL is misconfigured. Set VITE_SUPABASE_URL to https://<your-project-ref>.supabase.co (from Supabase Project Settings → API).',
            };
          }
          if (lower.includes('email not confirmed')) {
            return {
              error:
                'Please confirm your email address via the link sent to your inbox, or disable Confirm Email in Supabase → Authentication → Providers → Email for development.',
            };
          }
          if (lower.includes('invalid login credentials') && cleanEmail === designatedAdmin) {
            return {
              error: `Supabase rejected the password for ${designatedAdmin}. If this user already appears in Supabase → Authentication → Users, it was either added via "Send invitation" (no password set) or created with a different password. Use "Forgot / Reset Password" below, or delete and recreate the user in Supabase via Add user → Create new user (with Auto Confirm User checked).`,
            };
          }
          if (lower.includes('invalid login credentials')) {
            return {
              error:
                'Invalid email or password. Double-check your password (use the eye icon to verify) or use "Forgot / Reset Password" below.',
            };
          }
          return { error: msg };
        }

        if (data.user) {
          const { profile, error: profileError } = await loadOrCreateSupabaseProfile(data.user);
          if (!profile) {
            return {
              error:
                profileError ||
                'Signed in, but your profile could not be loaded. Verify supabase/schema.sql was run in Supabase SQL Editor.',
            };
          }
          setUser(profile);
          return { role: profile.role };
        }
        return { error: 'Sign-in did not return an active user session.' };
      }

      // Local Preview Mode for non-admin Student/Organization testing
      const now = new Date().toISOString();
      const matchedDemo = DEMO_PROFILES.find(
        (p) => p.email.toLowerCase() === cleanEmail && p.role !== 'Admin'
      );
      const previewUser: UserProfile = matchedDemo || {
        ...DEMO_PROFILES[0],
        id: `preview-${cleanEmail}`,
        full_name: cleanEmail.split('@')[0].replace(/[._-]/g, ' '),
        email: cleanEmail,
        role: 'Student',
        updated_at: now,
      };
      adminTokenRef.current = null;
      sessionStorage.setItem(PREVIEW_SESSION_KEY, JSON.stringify(previewUser));
      upsertPreviewProfileRecord(previewUser);
      setUser(previewUser);
      return { role: previewUser.role };
    },
    [adminStatus?.adminEmail, loadOrCreateSupabaseProfile]
  );

  const register = useCallback(
    async ({
      fullName,
      email,
      password,
      role,
    }: RegisterParams): Promise<{
      error?: string;
      needsEmailConfirmation?: boolean;
      role?: UserRole;
    }> => {
      // Strictly disallow public Admin self-registration
      const safeRole: 'Student' | 'Organization' =
        role === 'Organization' ? 'Organization' : 'Student';

      const cleanEmail = email.trim().toLowerCase();
      const cleanName = fullName.trim();

      if (!cleanName || !cleanEmail || password.length < 6) {
        return {
          error:
            'Please enter your full name, a valid email, and a password of at least 6 characters.',
        };
      }

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: cleanName,
              role: safeRole,
            },
          },
        });

        if (error) {
          const msg = error.message || 'Registration failed. Please try again.';
          if (msg.toLowerCase().includes('invalid path')) {
            return {
              error:
                'Supabase URL is misconfigured. Set VITE_SUPABASE_URL to https://<your-project-ref>.supabase.co (from Supabase Project Settings → API).',
            };
          }
          if (msg.toLowerCase().includes('database error saving new user')) {
            return {
              error:
                'Account could not be saved in the database. Make sure supabase/schema.sql has been executed in your Supabase SQL Editor.',
            };
          }
          if (msg.toLowerCase().includes('rate limit')) {
            return {
              error:
                'Supabase Auth email rate limit reached (default built-in SMTP allows 2 emails/hour). Disable "Confirm email" in Supabase → Authentication → Providers → Email for testing, or configure Custom SMTP and raise the limit in Authentication → Rate Limits.',
            };
          }
          return { error: msg };
        }

        if (data.user && data.session) {
          const { profile, error: profileError } = await loadOrCreateSupabaseProfile(data.user);
          if (!profile) {
            return {
              error:
                profileError ||
                'Account created, but your profile table could not be loaded. Run supabase/schema.sql in Supabase SQL Editor.',
            };
          }
          setUser(profile);
          return { role: profile.role };
        }

        return { needsEmailConfirmation: true };
      }

      const now = new Date().toISOString();
      const newProfile: UserProfile = {
        id: `preview-${Date.now()}`,
        full_name: cleanName,
        email: cleanEmail,
        role: safeRole,
        phone: '',
        state: 'Karnataka',
        district: '',
        academic_stage: safeRole === 'Student' ? 'Class 11' : '',
        student_class: '',
        stream: '',
        percentage: null,
        category: '',
        gender: '',
        family_income: null,
        career_goal: safeRole === 'Student' ? 'Engineering' : '',
        preferred_field: '',
        created_at: now,
        updated_at: now,
      };
      adminTokenRef.current = null;
      sessionStorage.setItem(PREVIEW_SESSION_KEY, JSON.stringify(newProfile));
      upsertPreviewProfileRecord(newProfile);
      setUser(newProfile);
      return { role: newProfile.role };
    },
    [loadOrCreateSupabaseProfile]
  );

  const logout = useCallback(async () => {
    if (adminTokenRef.current) {
      const token = adminTokenRef.current;
      adminTokenRef.current = null;
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    } else {
      sessionStorage.removeItem(PREVIEW_SESSION_KEY);
    }
    setUser(null);
  }, []);

  const sendPasswordReset = useCallback(async (email: string): Promise<{ error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { error: 'Please enter a valid email address first.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Password reset emails are available once Supabase is connected.' };
    }
    const redirectTo = `${window.location.origin}/reset-password`;
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo });
    if (error) {
      const msg = error.message || 'Unable to send password reset email. Please try again.';
      if (msg.toLowerCase().includes('rate limit')) {
        return {
          error:
            'Supabase Auth email rate limit reached (default built-in SMTP allows 2 emails/hour). Configure Custom SMTP in Supabase → Project Settings → Authentication and raise the email limit in Authentication → Rate Limits, or recreate the user directly in Authentication → Users.',
        };
      }
      return { error: msg };
    }
    return {};
  }, []);

  const updatePassword = useCallback(async (newPassword: string): Promise<{ error?: string }> => {
    if (newPassword.length < 6) {
      return { error: 'Password must be at least 6 characters long.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Password updates require an active Supabase connection.' };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      return { error: error.message || 'Unable to update password. Please request a new reset link.' };
    }
    return {};
  }, []);

  const updateProfile = useCallback(
    async (updates: Partial<UserProfile>): Promise<{ error?: string }> => {
      if (!user) return { error: 'You must be logged in to update your profile.' };

      const { role: _ignoredRole, id: _ignoredId, created_at: _ignoredCreated, ...safeUpdates } =
        updates;

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('profiles')
          .update(safeUpdates)
          .eq('id', user.id)
          .select('*')
          .single();

        if (error || !data) {
          return { error: error?.message || 'Unable to save profile changes. Please try again.' };
        }
        setUser(data as UserProfile);
        return {};
      }

      const updated: UserProfile = {
        ...user,
        ...safeUpdates,
        updated_at: new Date().toISOString(),
      };
      if (updated.role !== 'Admin') {
        sessionStorage.setItem(PREVIEW_SESSION_KEY, JSON.stringify(updated));
      }
      upsertPreviewProfileRecord(updated);
      setUser(updated);
      return {};
    },
    [user]
  );

  // Strictly limited to Student or Organization preview — never grants Admin access
  const enterPreviewRole = useCallback((role: 'Student' | 'Organization') => {
    if (isSupabaseConfigured) return;
    adminTokenRef.current = null;
    const preset = DEMO_PROFILES.find((p) => p.role === role) || DEMO_PROFILES[0];
    sessionStorage.setItem(PREVIEW_SESSION_KEY, JSON.stringify(preset));
    upsertPreviewProfileRecord(preset);
    setUser(preset);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isPreviewMode,
        adminStatus,
        login,
        bootstrapAdmin,
        register,
        logout,
        sendPasswordReset,
        updatePassword,
        updateProfile,
        enterPreviewRole,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
