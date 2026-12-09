import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { DEMO_PROFILE } from '../data/demoData';
import {
  fetchUserProfile,
  getCurrentSession,
  signInWithEmail,
  signOutUser,
  signUpWithEmail,
} from '../services/inventoryService';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';
import type { UserProfile } from '../types/inventory';

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isDemoMode: boolean;
  isSupabaseConfigured: boolean;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error: string | null }>;
  signUp: (
    fullName: string,
    email: string,
    password: string,
  ) => Promise<{ ok: boolean; requiresEmailConfirmation: boolean; error: string | null }>;
  enterDemoPreview: () => void;
  signOut: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEMO_STORAGE_KEY = 'sims_demo_preview_active';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(!isSupabaseConfigured);

  const loadSupabaseProfile = useCallback(async (userId: string, email: string) => {
    const res = await fetchUserProfile(userId, email);
    if (res.error || !res.data) {
      setAuthError(res.error ?? 'Could not load user profile.');
      setUser(null);
      return;
    }
    setAuthError(null);
    setUser(res.data);
  }, []);

  useEffect(() => {
    let mounted = true;

    async function init() {
      if (!isSupabaseConfigured || !supabase) {
        if (!mounted) return;
        setIsDemoMode(true);
        const demoSaved = sessionStorage.getItem(DEMO_STORAGE_KEY) === 'true';
        setUser(demoSaved ? DEMO_PROFILE : null);
        setIsLoading(false);
        return;
      }

      sessionStorage.removeItem(DEMO_STORAGE_KEY);
      setIsDemoMode(false);
      const session = await getCurrentSession();
      if (!mounted) return;

      if (session?.user) {
        await loadSupabaseProfile(session.user.id, session.user.email ?? '');
      } else {
        setUser(null);
      }
      if (mounted) setIsLoading(false);
    }

    init();

    if (!isSupabaseConfigured || !supabase) {
      return () => {
        mounted = false;
      };
    }

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (session?.user) {
        void loadSupabaseProfile(session.user.id, session.user.email ?? '');
      } else {
        setUser(null);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadSupabaseProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    const res = await signInWithEmail(email, password);
    if (res.error || !res.data) {
      const msg = res.error ?? 'Authentication failed.';
      setAuthError(msg);
      return { ok: false, error: msg };
    }
    setUser(res.data);
    return { ok: true, error: null };
  }, []);

  const signUp = useCallback(async (fullName: string, email: string, password: string) => {
    setAuthError(null);
    const res = await signUpWithEmail(fullName, email, password);
    if (res.error || !res.data) {
      const msg = res.error ?? 'Registration failed.';
      setAuthError(msg);
      return { ok: false, requiresEmailConfirmation: false, error: msg };
    }
    if (res.data.profile) {
      setUser(res.data.profile);
    }
    return {
      ok: true,
      requiresEmailConfirmation: res.data.requiresEmailConfirmation,
      error: null,
    };
  }, []);

  const enterDemoPreview = useCallback(() => {
    if (isSupabaseConfigured) return;
    sessionStorage.setItem(DEMO_STORAGE_KEY, 'true');
    setAuthError(null);
    setUser(DEMO_PROFILE);
  }, []);

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured) {
      sessionStorage.removeItem(DEMO_STORAGE_KEY);
      setUser(null);
      return;
    }
    await signOutUser();
    setUser(null);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        isDemoMode,
        isSupabaseConfigured,
        authError,
        signIn,
        signUp,
        enterDemoPreview,
        signOut,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
