import type { Metadata } from "next";
import { Suspense } from "react";
import { TasksView } from "@/components/tasks/tasks-view";

export const metadata: Metadata = {
  title: "My Tasks",
};

export default function TasksPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white/[0.03]" />}>
      <TasksView />
    </Suspense>
  );
}
