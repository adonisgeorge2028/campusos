/**
 * Canonical public URL used for metadata, sitemap entries, and share links.
 * Set NEXT_PUBLIC_SITE_URL when the deployment uses a custom domain.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://campusos2028.vercel.app"
).replace(/\/+$/, "");

export const SITE_NAME = "CampusOS";

export const SITE_DESCRIPTION =
  "A personal college operating system: tasks, calendar, subjects, projects, notes, resources, and device notifications in one calm workspace.";
