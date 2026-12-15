import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { supabase } from '@/lib/supabase';
import type { Session, User } from '@supabase/supabase-js';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  fullName: string;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  session: null,
  user: null,
  isAdmin: false,
  loading: true,
  fullName: '',
  refreshProfile: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState('');

  const loadProfile = async (userId: string) => {
    const { data } = await supabase
      .from('bookings')
      .select('patient_name')
      .eq('patient_id', userId)
      .limit(1)
      .maybeSingle();
    // Fall back to user metadata if no bookings yet
    const { data: userData } = await supabase.auth.getUser();
    setFullName(
      data?.patient_name || (userData.user?.user_metadata?.full_name as string) || ''
    );
  };

  const refreshProfile = async () => {
    if (session?.user) await loadProfile(session.user.id);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  const user = session?.user ?? null;
  const isAdmin =
    ((user?.app_metadata?.role as string | undefined) === 'admin');

  const logout = async () => {
    await supabase.auth.signOut();
  };

  useEffect(() => {
    if (user) {
      loadProfile(user.id);
    } else {
      setFullName('');
    }
  }, [user?.id]);

  return (
    <AuthContext.Provider
      value={{ session, user, isAdmin, loading, fullName, refreshProfile, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
