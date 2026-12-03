import type { ResourceType } from "@/types";

/** Shared by the browser uploader and the server upload/sign routes. */
export const RESOURCE_BUCKET = "resources";
export const MAX_RESOURCE_FILE_BYTES = 10 * 1024 * 1024;

/** A practical picker filter; the server still validates size and names. */
export const RESOURCE_FILE_ACCEPT = [
  "application/pdf",
  "application/epub+zip",
  "application/zip",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/json",
  "text/*",
  "image/*",
  "audio/*",
  "video/*",
  ".md",
  ".txt",
  ".csv",
  ".ipynb",
  ".py",
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".java",
  ".c",
  ".cpp",
  ".h",
  ".rb",
  ".go",
  ".rs",
  ".sql",
  ".html",
  ".css",
  ".sh",
].join(",");

const CODE_EXTENSIONS = new Set([
  "c",
  "cpp",
  "cs",
  "css",
  "go",
  "h",
  "html",
  "java",
  "js",
  "jsx",
  "json",
  "ipynb",
  "php",
  "py",
  "rb",
  "rs",
  "scss",
  "sh",
  "sql",
  "swift",
  "ts",
  "tsx",
  "xml",
  "yaml",
  "yml",
]);

const BOOK_EXTENSIONS = new Set(["epub", "mobi", "azw3"]);

const VIDEO_EXTENSIONS = new Set(["mp4", "m4v", "mov", "webm", "mkv", "avi"]);

/** Best-effort type for a file, used to pre-fill the form. */
export function inferResourceType(name: string, mime: string): ResourceType {
  const extension = name.split(".").pop()?.toLowerCase() ?? "";
  if (mime === "application/pdf" || extension === "pdf") return "pdf";
  if (mime.startsWith("video/") || VIDEO_EXTENSIONS.has(extension)) return "video";
  if (mime === "application/epub+zip" || BOOK_EXTENSIONS.has(extension)) return "book";
  if (CODE_EXTENSIONS.has(extension)) return "code";
  return "other";
}
