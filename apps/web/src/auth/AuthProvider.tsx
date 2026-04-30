import { useEffect, useMemo, useState } from "react";
import { api, getToken, setToken } from "../lib/api";
import { AuthContext, type User } from "./AuthContext";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setTokenState] = useState<string | null>(() => getToken());
  const [user, setUser] = useState<User | null>(null);
  const [booted, setBooted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function boot() {
      if (!token) {
        setUser(null);
        setBooted(true);
        return;
      }
      try {
        const data = await api<{ user: User }>("/api/auth/me");
        if (!cancelled) setUser(data.user);
      } catch {
        setToken(null);
        setTokenState(null);
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setBooted(true);
      }
    }
    boot();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const value = useMemo(
    () => ({
      user,
      token,
      login: (newToken: string, newUser: User) => {
        setToken(newToken);
        setTokenState(newToken);
        setUser(newUser);
      },
      logout: () => {
        setToken(null);
        setTokenState(null);
        setUser(null);
      },
    }),
    [token, user],
  );

  if (!booted) return <div className="center muted">Loading…</div>;

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

