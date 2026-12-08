import { createContext, useContext, useEffect, useState, type PropsWithChildren } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export type AccountIdentity = {
  id: string;
  email: string | null;
};

type AuthState = {
  user: AccountIdentity | null;
  loading: boolean;
};

const AuthContext = createContext<AuthState | null>(null);

function identityFromUser(user: { id: string; email?: string }): AccountIdentity {
  return { id: user.id, email: user.email ?? null };
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AccountIdentity | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();
  const router = useRouter();

  useEffect(() => {
    let active = true;
    let identityEventSeen = false;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      identityEventSeen = true;
      setUser(session?.user ? identityFromUser(session.user) : null);
      setLoading(false);
      router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
    });

    void supabase.auth.getUser().then(({ data, error }) => {
      if (!active || identityEventSeen) return;
      setUser(error || !data.user ? null : identityFromUser(data.user));
      setLoading(false);
    }).catch(() => {
      if (!active || identityEventSeen) return;
      setUser(null);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [queryClient, router]);

  return <AuthContext.Provider value={{ user, loading }}>{children}</AuthContext.Provider>;
}

export function useAuthState(): AuthState {
  const state = useContext(AuthContext);
  if (!state) throw new Error("useAuthState must be used inside AuthProvider.");
  return state;
}