import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { User, Session } from '@supabase/supabase-js';

type AuthContextType = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  userRole: 'user' | 'poweruser' | 'admin' | null;
  isAdmin: boolean;
  isPowerUserOrAdmin: boolean;
  signUp: (email: string, password: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<'user' | 'poweruser' | 'admin' | null>(null);

  const fetchUserRole = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching user role:', error);
        setUserRole('user');
      } else {
        setUserRole((data?.role as 'user' | 'poweruser' | 'admin') || 'user');
      }
    } catch (err) {
      console.error('Exception fetching user role:', err);
      setUserRole('user');
    }
  };

  useEffect(() => {
    let mounted = true;
    let authSubscription: { unsubscribe: () => void } | null = null;

    const setupAuth = async () => {
      const { data: { session: initialSession } } = await supabase.auth.getSession();

      if (mounted) {
        setSession(initialSession);
        setUser(initialSession?.user ?? null);

        if (initialSession?.user) {
          await fetchUserRole(initialSession.user.id);
        }

        setLoading(false);

        const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
          if (mounted) {
            setSession(prevSession => {
              if (prevSession?.access_token !== newSession?.access_token) {
                return newSession;
              }
              return prevSession;
            });
            setUser(prevUser => {
              if (prevUser?.id !== newSession?.user?.id) {
                if (newSession?.user) {
                  fetchUserRole(newSession.user.id);
                } else {
                  setUserRole(null);
                }
                return newSession?.user ?? null;
              }
              return prevUser;
            });
          }
        });

        authSubscription = data.subscription;
      }
    };

    setupAuth();

    return () => {
      mounted = false;
      authSubscription?.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin
      }
    });
    if (error) throw error;
  };

  const signOut = async () => {
    localStorage.removeItem('activeTab');
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  const isAdmin = userRole === 'admin';
  const isPowerUserOrAdmin = userRole === 'poweruser' || userRole === 'admin';

  return (
    <AuthContext.Provider value={{
      user,
      session,
      loading,
      userRole,
      isAdmin,
      isPowerUserOrAdmin,
      signUp,
      signIn,
      signInWithGoogle,
      signOut
    }}>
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
