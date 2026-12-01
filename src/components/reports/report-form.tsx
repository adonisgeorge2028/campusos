"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";

type ReportKind = "contact" | "bug" | "feature" | "feedback" | "other";

const CATEGORY_OPTIONS: Array<{ value: ReportKind; label: string }> = [
  { value: "bug", label: "Something is broken" },
  { value: "feature", label: "Feature request" },
  { value: "feedback", label: "General feedback" },
  { value: "other", label: "Something else" },
];

const PAGE_OPTIONS = [
  "Overview",
  "Tasks",
  "Calendar",
  "Subjects",
  "Projects",
  "Notes",
  "Resources",
  "Automations",
  "Assistant",
  "Settings",
  "Pro plan",
  "Login",
  "Other",
];

export function ReportForm({
  mode,
  title,
  description,
}: {
  mode: "contact" | "report";
  title: string;
  description: string;
}) {
  const [category, setCategory] = useState<ReportKind>("bug");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [page, setPage] = useState("Overview");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const kind: ReportKind = mode === "contact" ? "contact" : category;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (mode === "contact" && name.trim().length < 2) {
      setError("Tell us your name so the reply has a greeting.");
      return;
    }
    if (mode === "contact" && !email.trim()) {
      setError("Add an email address so we can reply.");
      return;
    }
    if (email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setError("Enter a valid email address, or leave it blank.");
      return;
    }
    if (message.trim().length < 10) {
      setError("Write at least 10 characters so the message is useful.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind,
          name: name.trim(),
          email: email.trim(),
          page: mode === "report" ? page : "",
          message: message.trim(),
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Could not send the message.");
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send the message.");
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setSent(false);
    setMessage("");
    setError(null);
    if (mode === "contact") {
      setName("");
      setEmail("");
    }
  };

  if (sent) {
    return (
      <div className="flex h-full flex-col items-start justify-center rounded-xl border border-success/20 bg-success/[0.05] p-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-success/10 text-success">
          <CheckCircle2 className="h-[18px] w-[18px]" />
        </span>
        <h3 className="mt-3 text-[13px] font-semibold text-fg">Message received</h3>
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
          Thanks. Your message was saved for the maintainer. If you left an email address, a reply
          may follow.
        </p>
        <Button type="button" variant="secondary" size="sm" className="mt-4" onClick={reset}>
          Send another
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <h3 className="text-[13px] font-semibold text-fg">{title}</h3>
        <p className="mt-1 text-[10.5px] leading-relaxed text-faint">{description}</p>
      </div>

      {mode === "report" ? (
        <Field label="What is this about?" htmlFor={`${mode}-category`}>
          <Select
            id={`${mode}-category`}
            value={category}
            onChange={(event) => setCategory(event.target.value as ReportKind)}
          >
            {CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Your name" htmlFor={`${mode}-name`} optional={mode === "report"}>
          <Input
            id={`${mode}-name`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Alex Morgan"
            maxLength={120}
          />
        </Field>
        <Field
          label="Email"
          htmlFor={`${mode}-email`}
          optional={mode === "report"}
          hint={mode === "report" ? "Only if you want a reply." : undefined}
        >
          <Input
            id={`${mode}-email`}
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@university.edu"
            maxLength={200}
          />
        </Field>
      </div>

      {mode === "report" ? (
        <Field label="Where did it happen?" htmlFor={`${mode}-page`} optional>
          <Select
            id={`${mode}-page`}
            value={page}
            onChange={(event) => setPage(event.target.value)}
          >
            {PAGE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}

      <Field
        label="Message"
        htmlFor={`${mode}-message`}
        hint="Please do not include passwords or private keys."
      >
        <Textarea
          id={`${mode}-message`}
          rows={5}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder={
            mode === "contact"
              ? "Ask a question, share an idea, or say hello."
              : "What happened, what you expected, and any steps to reproduce it."
          }
          maxLength={4000}
        />
      </Field>

      {error ? (
        <p
          className="rounded-lg border border-danger/20 bg-danger/[0.06] px-3 py-2 text-[11px] leading-relaxed text-danger"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <p className="text-[9.5px] leading-relaxed text-faint">
          Stored privately. Not shown to other users.
        </p>
        <Button type="submit" variant="primary" size="sm" loading={busy}>
          <Send className="h-3.5 w-3.5" />
          {mode === "contact" ? "Send message" : "Submit report"}
        </Button>
      </div>
    </form>
  );
}
