import type { Metadata } from "next";
import { AmbassadorsView } from "@/components/site/ambassadors-view";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Campus ambassadors",
  description:
    "Join the CampusOS campus ambassador pilot: get a personal referral link, share a calmer semester with your campus, and earn free Pro.",
  alternates: { canonical: "/ambassadors" },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/ambassadors`,
    siteName: "CampusOS",
    title: "CampusOS campus ambassadors",
    description:
      "A small pilot for students who want to help their campus run a calmer semester. Personal referral link, free Pro, and a direct line to the builder.",
  },
};

export default function AmbassadorsPage() {
  return <AmbassadorsView />;
}
