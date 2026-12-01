import type { Metadata } from "next";
import { Suspense } from "react";
import { SubjectsView } from "@/components/subjects/subjects-view";

export const metadata: Metadata = {
  title: "Subjects",
};

export default function SubjectsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white/[0.03]" />}>
      <SubjectsView />
    </Suspense>
  );
}
