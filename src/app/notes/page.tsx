import type { Metadata } from "next";
import { Suspense } from "react";
import { NotesView } from "@/components/notes/notes-view";

export const metadata: Metadata = {
  title: "Notes",
};

export default function NotesPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white/[0.03]" />}>
      <NotesView />
    </Suspense>
  );
}
