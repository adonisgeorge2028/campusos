import type { Metadata } from "next";
import { AboutView } from "@/components/about/about-view";

export const metadata: Metadata = {
  title: "About & support",
  description:
    "About CampusOS, how it is built, and how to contact the maintainer or report an issue.",
};

export default function AboutPage() {
  return <AboutView />;
}
