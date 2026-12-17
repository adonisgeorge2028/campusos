"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Cloud,
  Database,
  HardDrive,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { trackEvent } from "@/lib/analytics";
import { LogoMark } from "@/components/layout/logo-mark";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form";
import { cn } from "@/lib/utils";

type AuthTab = "signin" | "signup";

export default function LoginPage() {
  const auth = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState<AuthTab>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const nextPath = () => {
    try {
      const value = new URLSearchParams(window.location.search).get("next");
      if (value && value.startsWith("/") && !value.startsWith("//")) {
        return value === "/" ? "/app" : value;
      }
    } catch {
      // Fall through to the workspace.
    }
    return "/app";
  };

  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get("mode") === "signup") {
        setTab("signup");
      }
    } catch {
      // Keep the default sign-in tab.
    }
  }, []);

  useEffect(() => {
    if (auth.ready && auth.mode === "cloud" && auth.user) {
      router.replace(nextPath());
    }
    // nextPath only reads the URL; running on auth changes is intended.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.ready, auth.mode, auth.user, router]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    if (tab === "signup" && password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    setBusy(true);
    trackEvent(tab === "signin" ? "signin_started" : "signup_started", { page: "login" });
    const result =
      tab === "signin"
        ? await auth.signIn(email, password)
        : await auth.signUp(email, password);
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? "Something went wrong. Try again.");
      return;
    }
    if ("needsConfirmation" in result && result.needsConfirmation) {
      trackEvent("signup_pending_confirmation", { page: "login" });
      setNotice("Check your inbox to confirm your email, then sign in.");
      setTab("signin");
      return;
    }
    trackEvent(tab === "signin" ? "signin_completed" : "signup_completed", {
      page: "login",
    });
    toast.success("Signed in", "Your cloud workspace is ready.");
    router.replace(nextPath());
  };

  const useLocal = () => {
    trackEvent("demo_started", { source: "login" });
    auth.useLocalMode();
    toast.info("Local demo mode", "Data will stay in this browser.");
    router.replace(nextPath());
  };

  return (
    <div className="relative z-10 flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute left-1/2 top-0 h-[420px] w-[620px] -translate-x-1/2 rounded-full bg-accent/[0.07] blur-[120px]" />
      </div>

      <div className="relative w-full max-w-[440px]">
        <div className="mb-6 flex flex-col items-center text-center">
          <LogoMark size="lg" />
          <h1 className="mt-4 text-[22px] font-semibold tracking-[-0.03em] text-fg">
            Welcome to CampusOS
          </h1>
          <p className="mt-1.5 max-w-sm text-[12px] leading-relaxed text-muted">
            {auth.configured
              ? "Sign in to sync your workspace across every device."
              : "Supabase is not configured yet. You can keep using the local-first workspace."}
          </p>
        </div>

        <Card className="overflow-hidden p-0">
          <div className="flex items-center justify-between border-b border-line/[0.07] px-4 py-3">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-lg",
                  auth.configured ? "bg-success/10 text-success" : "bg-warning/10 text-warning",
                )}
              >
                {auth.configured ? <Cloud className="h-3.5 w-3.5" /> : <HardDrive className="h-3.5 w-3.5" />}
              </span>
              <div>
                <p className="text-[12px] font-semibold text-fg">
                  {auth.configured ? "Cloud account" : "Local-only mode"}
                </p>
                <p className="text-[9.5px] text-faint">
                  {auth.configured
                    ? "Supabase auth + database"
                    : "No account or server required"}
                </p>
              </div>
            </div>
            <ShieldCheck className="h-4 w-4 text-faint" />
          </div>

          {auth.configured ? (
            <>
              <div className="grid grid-cols-2 gap-1 border-b border-line/[0.06] p-2">
                {(["signin", "signup"] as AuthTab[]).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setTab(value);
                      setError(null);
                      setNotice(null);
                    }}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-[11.5px] font-medium transition-colors",
                      tab === value
                        ? "bg-white/[0.06] text-fg"
                        : "text-faint hover:text-muted",
                    )}
                    aria-pressed={tab === value}
                  >
                    {value === "signin" ? "Sign in" : "Create account"}
                  </button>
                ))}
              </div>

              <form onSubmit={submit} className="space-y-3.5 p-4 sm:p-5">
                <Field label="Email" htmlFor="auth-email">
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
                    <Input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@university.edu"
                      className="pl-9"
                      required
                    />
                  </div>
                </Field>
                <Field label="Password" htmlFor="auth-password">
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
                    <Input
                      id="auth-password"
                      type="password"
                      autoComplete={tab === "signin" ? "current-password" : "new-password"}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder={tab === "signup" ? "At least 8 characters" : "Your password"}
                      className="pl-9"
                      required
                    />
                  </div>
                </Field>

                {error ? (
                  <p className="rounded-lg border border-danger/20 bg-danger/[0.06] px-3 py-2 text-[11px] leading-relaxed text-danger" role="alert">
                    {error}
                  </p>
                ) : null}
                {notice ? (
                  <p className="rounded-lg border border-success/20 bg-success/[0.06] px-3 py-2 text-[11px] leading-relaxed text-success" role="status">
                    {notice}
                  </p>
                ) : null}

                <Button type="submit" variant="primary" className="w-full" loading={busy}>
                  {tab === "signin" ? "Sign in" : "Create account"}
                  {!busy ? <ArrowRight className="h-4 w-4" /> : null}
                </Button>

                <p className="pt-0.5 text-center text-[9.5px] leading-relaxed text-faint">
                  {tab === "signup"
                    ? "We send a confirmation link to your email. Your workspace opens after you verify."
                    : "Your workspace syncs across every device you sign in to."}
                </p>
              </form>
            </>
          ) : (
            <div className="space-y-4 p-4 sm:p-5">
              <div className="rounded-xl border border-line/[0.08] bg-white/[0.015] p-3">
                <p className="flex items-center gap-1.5 text-[11px] font-medium text-fg">
                  <Database className="h-3.5 w-3.5 text-faint" />
                  To enable cloud accounts
                </p>
                <ol className="mt-2 space-y-1.5 text-[10.5px] leading-relaxed text-muted">
                  <li>1. Create a Supabase project.</li>
                  <li>
                    2. Run <code className="rounded bg-white/[0.06] px-1 font-mono text-[9.5px]">supabase/schema.sql</code>.
                  </li>
                  <li>
                    3. Add <code className="rounded bg-white/[0.06] px-1 font-mono text-[9.5px]">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                    <code className="rounded bg-white/[0.06] px-1 font-mono text-[9.5px]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
                  </li>
                  <li>4. Restart the dev server.</li>
                </ol>
              </div>
              <Button variant="primary" className="w-full" onClick={useLocal}>
                <HardDrive className="h-4 w-4" />
                Continue with local demo
              </Button>
            </div>
          )}
        </Card>

        <div className="mt-4 flex items-center justify-between px-1 text-[10px] text-faint">
          <Link href="/" className="hover:text-muted">
            Back to home
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/intro" className="hover:text-muted">
              Take the tour
            </Link>
            <Link href="/about" className="hover:text-muted">
              About &amp; support
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
