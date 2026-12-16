import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { api, UserProfile } from '@/lib/api';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  isRecovery: boolean;
  clearRecovery: () => void;
  refreshUser: () => Promise<void>;
  signIn: (identifier: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRecovery, setIsRecovery] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.location.hash.includes('type=recovery')
  );

  const clearRecovery = useCallback(() => setIsRecovery(false), []);

  const refreshUser = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        setUser(null);
        return;
      }
      const me = await api.get<UserProfile | null>('/me/');
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    if (!isSupabaseConfigured) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecovery(true);
      }
      if (!session) {
        setUser(null);
        setLoading(false);
      } else {
        refreshUser();
      }
    });

    return () => subscription.unsubscribe();
  }, [refreshUser]);

  const signIn = async (identifier: string, password: string) => {
    if (!isSupabaseConfigured) {
      return {
        error: new Error(
          'Supabase URL and Anon Key are not configured in campus-ummah-connect/.env.'
        ),
      };
    }

    try {
      let email = identifier.trim();
      if (!email.includes('@')) {
        const { data: resolvedEmail, error: resolveErr } = await supabase.rpc(
          'resolve_login_email',
          { p_identifier: email }
        );
        if (resolveErr || !resolvedEmail) {
          return { error: new Error('Invalid username or password.') };
        }
        email = resolvedEmail;
      }

      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInErr) {
        return { error: new Error(signInErr.message) };
      }

      const me = await api.get<UserProfile | null>('/me/');
      setUser(me);
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err : new Error('Sign in failed') };
    }
  };

  const signOut = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, isRecovery, clearRecovery, refreshUser, signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
