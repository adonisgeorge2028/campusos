import type { Metadata } from "next";
import { IntroView } from "@/components/intro/intro-view";

export const metadata: Metadata = {
  title: "Introduction",
  description:
    "A tour of CampusOS: tasks, calendar, subjects, projects, notes, resources, automations, the local assistant, and the Pro plan.",
};

export default function IntroPage() {
  return <IntroView />;
}
