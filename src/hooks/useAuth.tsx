import {
  createContext,
  startTransition,
  useContext,
  useEffect,
  useState,
  ReactNode,
  useCallback,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { getSupabase } from "@/integrations/supabase/lazy";

interface AuthContextType {
  session: Session | null;
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const checkAdmin = useCallback(async (userId: string) => {
    try {
      const supabase = await getSupabase();
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .eq("role", "admin")
        .maybeSingle();
      startTransition(() => setIsAdmin(!!data));
    } catch {
      startTransition(() => setIsAdmin(false));
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    let unsubscribe: (() => void) | undefined;

    // The client is loaded on demand, so the session check starts once it arrives
    // instead of holding up the first paint of every page.
    //
    // Every state change below is a transition. The session can come back while the
    // prerendered page is still being taken over (its code still downloading); an
    // ordinary update would make React discard that HTML and draw the page again
    // (React error 421), a transition lets it finish first.
    getSupabase().then((supabase) => {
      if (!mounted) return;

      // First get the current session
      supabase.auth.getSession().then(async ({ data: { session } }) => {
        if (!mounted) return;

        startTransition(() => {
          setSession(session);
          setUser(session?.user ?? null);
        });

        if (session?.user) {
          await checkAdmin(session.user.id);
        }

        startTransition(() => setLoading(false));
      });

      // Then listen for changes
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (!mounted) return;

        startTransition(() => {
          setSession(session);
          setUser(session?.user ?? null);
        });

        if (session?.user) {
          await checkAdmin(session.user.id);
        } else {
          startTransition(() => setIsAdmin(false));
        }

        startTransition(() => setLoading(false));
      });
      unsubscribe = () => subscription.unsubscribe();
    });

    return () => {
      mounted = false;
      unsubscribe?.();
    };
  }, [checkAdmin]);

  const signIn = async (email: string, password: string) => {
    const supabase = await getSupabase();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    const supabase = await getSupabase();
    await supabase.auth.signOut();
    setIsAdmin(false);
  };

  return (
    <AuthContext.Provider
      value={{ session, user, isAdmin, loading, signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
