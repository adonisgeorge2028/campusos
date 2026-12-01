import type { Metadata } from "next";
import { Suspense } from "react";
import { ResourcesView } from "@/components/resources/resources-view";

export const metadata: Metadata = {
  title: "Resources",
};

export default function ResourcesPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white/[0.03]" />}>
      <ResourcesView />
    </Suspense>
  );
}
