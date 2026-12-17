import type { Metadata } from "next";
import { LandingPage } from "@/components/site/landing-page";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "CampusOS — Your college operating system",
  description:
    "Tasks, deadlines, classes, notes, and files in one calm workspace. Works offline, syncs across devices, and installs on Mac, Android, tablets, and phones without an app store.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "CampusOS",
    title: "CampusOS — Your college operating system",
    description:
      "One calm workspace for college: tasks, calendar, subjects, projects, notes, and resources. Install it from your browser — no app store needed.",
  },
  twitter: {
    card: "summary_large_image",
    title: "CampusOS — Your college operating system",
    description:
      "Tasks, deadlines, classes, notes, and files in one calm workspace. Try the live demo, no account needed.",
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "CampusOS",
  applicationCategory: "EducationalApplication",
  operatingSystem: "macOS, Windows, Linux, Android, iOS, iPadOS",
  url: SITE_URL,
  description:
    "A personal college operating system for tasks, deadlines, classes, projects, notes, resources, and device notifications.",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
    description: "Free core workspace. Pro features are available as a demo entitlement.",
  },
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        // Structured data is static and contains no user input.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <LandingPage />
    </>
  );
}
