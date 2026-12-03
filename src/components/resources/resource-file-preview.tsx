"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Download, FileText, Loader2 } from "lucide-react";
import type { ResourceFile } from "@/types";
import { formatBytes } from "@/lib/storage";
import {
  createResourceFileLink,
  downloadResourceFile,
  readResourceFileText,
} from "@/lib/resource-files";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";

type PreviewKind = "image" | "video" | "audio" | "pdf" | "text" | "none";

const IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "avif"]);
const VIDEO_EXTENSIONS = new Set(["mp4", "webm", "mov", "m4v", "ogv"]);
const AUDIO_EXTENSIONS = new Set(["mp3", "wav", "m4a", "aac", "ogg", "flac"]);
const TEXT_EXTENSIONS = new Set([
  "txt",
  "md",
  "markdown",
  "csv",
  "tsv",
  "json",
  "xml",
  "yaml",
  "yml",
  "html",
  "css",
  "scss",
  "js",
  "jsx",
  "ts",
  "tsx",
  "py",
  "java",
  "c",
  "cpp",
  "h",
  "cs",
  "go",
  "rs",
  "rb",
  "php",
  "sql",
  "sh",
  "ipynb",
]);

function extensionOf(name: string): string {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

function previewKind(file: ResourceFile): PreviewKind {
  const mime = file.mime.toLowerCase();
  const extension = extensionOf(file.name);
  if (mime.startsWith("image/") || IMAGE_EXTENSIONS.has(extension)) return "image";
  if (mime.startsWith("video/") || VIDEO_EXTENSIONS.has(extension)) return "video";
  if (mime.startsWith("audio/") || AUDIO_EXTENSIONS.has(extension)) return "audio";
  if (mime === "application/pdf" || extension === "pdf") return "pdf";
  if (
    mime.startsWith("text/") ||
    mime === "application/json" ||
    TEXT_EXTENSIONS.has(extension)
  ) {
    return "text";
  }
  return "none";
}

export function ResourceFilePreview({
  file,
  open,
  onClose,
}: {
  file: ResourceFile | null;
  open: boolean;
  onClose: () => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [text, setText] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const kind = file ? previewKind(file) : "none";

  useEffect(() => {
    if (!open || !file) return;
    let cancelled = false;
    let revoke: () => void = () => undefined;
    setLoading(true);
    setError(null);
    setUrl(null);
    setText(null);

    (async () => {
      try {
        const link = await createResourceFileLink(file);
        revoke = link.revoke;
        if (cancelled) {
          link.revoke();
          return;
        }
        setUrl(link.url);
        if (previewKind(file) === "text") {
          const content = await readResourceFileText(file);
          if (!cancelled) setText(content);
        }
      } catch (cause) {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "Could not load the file.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      revoke();
    };
  }, [open, file]);

  const download = async () => {
    if (!file) return;
    setDownloading(true);
    setError(null);
    try {
      await downloadResourceFile(file);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not download the file.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      open={open && Boolean(file)}
      onClose={onClose}
      title={file?.name ?? "Attached file"}
      description={
        file
          ? `${formatBytes(file.size)}${file.mime ? ` · ${file.mime}` : ""}`
          : undefined
      }
      size="xl"
      bodyClassName="p-0"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" onClick={download} loading={downloading}>
            <Download className="h-4 w-4" />
            Download
          </Button>
        </>
      }
    >
      <div className="min-h-[280px] bg-canvas/60 p-4 sm:p-5">
        {loading ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center gap-2 text-faint">
            <Loader2 className="h-5 w-5 animate-spin" />
            <p className="text-[12px]">Loading preview…</p>
          </div>
        ) : error ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center gap-2 px-6 text-center text-danger">
            <AlertCircle className="h-6 w-6" />
            <p className="text-[12.5px]">{error}</p>
          </div>
        ) : url ? (
          kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt={file?.name ?? "Attached file"}
              className="mx-auto max-h-[68vh] rounded-lg object-contain"
            />
          ) : kind === "video" ? (
            <video src={url} controls className="mx-auto max-h-[68vh] w-full rounded-lg bg-black" />
          ) : kind === "audio" ? (
            <div className="flex min-h-[260px] items-center justify-center">
              <audio src={url} controls className="w-full max-w-xl" />
            </div>
          ) : kind === "pdf" ? (
            <iframe
              src={url}
              title={file?.name ?? "PDF preview"}
              className="h-[68vh] w-full rounded-lg border border-line/10 bg-white"
            />
          ) : kind === "text" ? (
            <pre className="max-h-[68vh] overflow-auto whitespace-pre-wrap break-words rounded-lg border border-line/10 bg-surface-2/50 p-4 text-[12px] leading-relaxed text-fg">
              {text ?? "Loading text…"}
            </pre>
          ) : (
            <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04] text-muted">
                <FileText className="h-7 w-7" />
              </span>
              <div>
                <p className="text-[13px] font-medium text-fg">No preview for this file type</p>
                <p className="mt-1 max-w-sm text-[11.5px] text-muted">
                  Download it to open it in the app that handles {extensionOf(file?.name ?? "") || "this format"} files.
                </p>
              </div>
            </div>
          )
        ) : null}
      </div>
    </Modal>
  );
}
