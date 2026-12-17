import type { MetadataRoute } from "next";

/**
 * Web app manifest. Next serves this at /manifest.webmanifest and links it from
 * every page automatically. Android/Chrome use it for install; macOS Safari
 * 17+ uses it for “Add to Dock”.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CampusOS — Your college operating system",
    short_name: "CampusOS",
    description:
      "Tasks, subjects, projects, calendar, notes, resources, and automations in one personal workspace.",
    id: "/",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone", "minimal-ui"],
    orientation: "any",
    background_color: "#08090c",
    theme_color: "#08090c",
    categories: ["productivity", "education"],
    lang: "en",
    dir: "ltr",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "My Tasks",
        short_name: "Tasks",
        description: "Open the task list",
        url: "/tasks",
      },
      {
        name: "Calendar",
        short_name: "Calendar",
        description: "Open the calendar",
        url: "/calendar",
      },
      {
        name: "New task",
        short_name: "Add task",
        description: "Quickly add a task",
        url: "/tasks?new=1",
      },
    ],
  };
}
