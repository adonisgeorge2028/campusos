import type { Metadata } from "next";
import { Suspense } from "react";
import { AutomationsView } from "@/components/automations/automations-view";

export const metadata: Metadata = {
  title: "Automations",
};

export default function AutomationsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white/[0.03]" />}>
      <AutomationsView />
    </Suspense>
  );
}
