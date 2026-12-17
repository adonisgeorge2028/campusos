"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { captureReferral } from "@/lib/analytics";

export type AuthMode = "cloud" | "local";

interface AuthContextValue {
  configured: boolean;
  mode: AuthMode;
  ready: boolean;
  session: Session | null;
  user: User | null;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUp: (
    email: string,
    password: string,
  ) => Promise<{ ok: boolean; error?: string; needsConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  useLocalMode: () => void;
  useCloudMode: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const MODE_KEY = "campusos:auth-mode";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<AuthMode>("local");
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (!isSupabaseConfigured || !supabase) {
      setMode("local");
      setReady(true);
      return;
    }

    let bypass = false;
    try {
      bypass = window.localStorage.getItem(MODE_KEY) === "local";
    } catch {
      bypass = false;
    }
    setMode(bypass ? "local" : "cloud");

    if (bypass) {
      setReady(true);
      return;
    }

    (async () => {
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      setSession(data.session);
      setReady(true);
    })();

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (cancelled) return;
      setSession(nextSession);
      setReady(true);
    });

    return () => {
      cancelled = true;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      return { ok: false, error: "Supabase is not configured in this build." };
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) return { ok: false, error: error.message };
    try {
      window.localStorage.removeItem(MODE_KEY);
    } catch {
      // ignore storage restrictions
    }
    setMode("cloud");
    setSession(data.session);
    return { ok: true };
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      return { ok: false, error: "Supabase is not configured in this build." };
    }
    const referral = captureReferral();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: referral
        ? { data: { referred_by: referral, signup_source: "web" } }
        : { data: { signup_source: "web" } },
    });
    if (error) return { ok: false, error: error.message };
    try {
      window.localStorage.removeItem(MODE_KEY);
    } catch {
      // ignore storage restrictions
    }
    setMode("cloud");
    if (data.session) setSession(data.session);
    return { ok: true, needsConfirmation: !data.session };
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    setSession(null);
    setMode("cloud");
  }, []);

  const useLocalMode = useCallback(() => {
    try {
      window.localStorage.setItem(MODE_KEY, "local");
    } catch {
      // ignore storage restrictions
    }
    setMode("local");
  }, []);

  const useCloudMode = useCallback(() => {
    try {
      window.localStorage.removeItem(MODE_KEY);
    } catch {
      // ignore storage restrictions
    }
    setMode("cloud");
    if (supabase) {
      void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: isSupabaseConfigured,
      mode,
      ready,
      session,
      user: session?.user ?? null,
      signIn,
      signUp,
      signOut,
      useLocalMode,
      useCloudMode,
    }),
    [mode, ready, session, signIn, signUp, signOut, useLocalMode, useCloudMode],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
