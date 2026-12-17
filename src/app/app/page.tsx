import type { Metadata } from "next";
import { OverviewDashboard } from "@/components/dashboard/overview";

export const metadata: Metadata = {
  title: "Overview",
  description: "Today's work, this week, and what is due next in your CampusOS workspace.",
};

export default function OverviewPage() {
  return <OverviewDashboard />;
}
