"use client";

import { useState } from "react";
import { ArrowRight, Sparkles, UserRound } from "lucide-react";
import { useCampus } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { LogoMark } from "@/components/layout/logo-mark";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/form";
import { WelcomeTour } from "@/components/onboarding/welcome-tour";
import { parseWithSchema, profileSchema } from "@/lib/validation";
import type { Profile } from "@/types";

const YEARS = [
  "High school",
  "Freshman",
  "Sophomore",
  "Junior",
  "Senior",
  "Graduate",
  "Postgraduate",
  "Other",
];

/**
 * First-run screen for new cloud accounts. It collects the profile before the
 * workspace opens, so the dashboard greets the student by name and starts with
 * no sample data.
 */
export function FirstRunSetup() {
  const { data, actions } = useCampus();
  const toast = useToast();
  const initial = data?.settings.profile;

  const [profile, setProfile] = useState<Profile>({
    name: initial?.name ?? "",
    email: initial?.email ?? "",
    university: initial?.university ?? "",
    major: initial?.major ?? "",
    year: initial?.year ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<"profile" | "tour">("profile");
  const [finishing, setFinishing] = useState(false);

  const update = (key: keyof Profile, value: string) => {
    setProfile((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const result = parseWithSchema(profileSchema, profile);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    setProfile(result.data);
    setPhase("tour");
  };

  const finish = () => {
    if (finishing) return;
    setFinishing(true);
    actions.completeOnboarding(profile);
    toast.success("Welcome to CampusOS", "Your workspace is ready. Add your first task when you are set.");
  };

  if (phase === "tour") {
    return <WelcomeTour name={profile.name} onFinish={finish} onSkip={finish} />;
  }

  return (
    <div className="relative z-10 flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute left-1/2 top-0 h-[420px] w-[620px] -translate-x-1/2 rounded-full bg-accent/[0.07] blur-[120px]" />
      </div>

      <div className="relative w-full max-w-[460px]">
        <div className="mb-6 flex flex-col items-center text-center">
          <LogoMark size="lg" />
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-accent/20 bg-accent/[0.06] px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.1em] text-accent">
            <Sparkles className="h-3 w-3" />
            First run
          </span>
          <h1 className="mt-3 text-[22px] font-semibold tracking-[-0.03em] text-fg">
            Set up your profile
          </h1>
          <p className="mt-1.5 max-w-sm text-[12px] leading-relaxed text-muted">
            Your account is confirmed. Add a few study details, then a short tour
            shows you around before your workspace opens.
          </p>
        </div>

        <Card className="p-5 sm:p-6">
          <form onSubmit={submit} className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-line/[0.07] bg-white/[0.02] px-3 py-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-accent/20 bg-accent/10 text-accent">
                <UserRound className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[12px] font-medium text-fg">
                  {profile.email || "Your account"}
                </p>
                <p className="text-[10.5px] text-faint">Verified cloud account</p>
              </div>
            </div>

            <Field label="Full name" htmlFor="setup-name" error={errors.name}>
              <Input
                id="setup-name"
                autoFocus
                autoComplete="name"
                value={profile.name}
                onChange={(event) => update("name", event.target.value)}
                placeholder="Jordan Lee"
                invalid={!!errors.name}
              />
            </Field>

            <Field
              label="University or school"
              htmlFor="setup-university"
              error={errors.university}
              optional
            >
              <Input
                id="setup-university"
                autoComplete="organization"
                value={profile.university}
                onChange={(event) => update("university", event.target.value)}
                placeholder="Northwestern University"
                invalid={!!errors.university}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Major" htmlFor="setup-major" error={errors.major} optional>
                <Input
                  id="setup-major"
                  value={profile.major}
                  onChange={(event) => update("major", event.target.value)}
                  placeholder="Computer Science"
                  invalid={!!errors.major}
                />
              </Field>
              <Field label="Year" htmlFor="setup-year" error={errors.year} optional>
                <Select
                  id="setup-year"
                  value={profile.year}
                  onChange={(event) => update("year", event.target.value)}
                  invalid={!!errors.year}
                >
                  <option value="">Select…</option>
                  {YEARS.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            {errors.email ? (
              <Field label="Email" htmlFor="setup-email" error={errors.email}>
                <Input
                  id="setup-email"
                  type="email"
                  autoComplete="email"
                  value={profile.email}
                  onChange={(event) => update("email", event.target.value)}
                  invalid={!!errors.email}
                />
              </Field>
            ) : null}

            <Button type="submit" variant="primary" className="w-full" disabled={finishing}>
              Continue to quick tour
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>

            <p className="text-center text-[10.5px] leading-relaxed text-faint">
              You can change these details any time in Settings → Profile.
            </p>
          </form>
        </Card>
      </div>
    </div>
  );
}
