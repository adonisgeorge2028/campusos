"use client";

import type { ResourceFile, ResourceType } from "@/types";
import { supabase } from "@/lib/supabase/client";
import {
  MAX_RESOURCE_FILE_BYTES,
  RESOURCE_BUCKET,
  inferResourceType,
} from "@/lib/resource-file-config";

/**
 * Uploaded Resources files live in two places:
 *
 * - Cloud accounts: a private Supabase Storage bucket. The browser asks the
 *   server for a short-lived signed upload token, uploads the bytes directly to
 *   Supabase (so large files never pass through a Vercel function), and later
 *   requests a short-lived signed download URL.
 * - Local demo mode: the File object is kept in IndexedDB in this browser, so
 *   the workspace stays local-first without any cloud account.
 *
 * Only file metadata (name, size, MIME type, storage path) is stored in the
 * workspace document. Paths are always scoped to the signed-in user's id.
 */

const DB_NAME = "campusos-resource-files";
const STORE_NAME = "files";
const DB_VERSION = 1;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("This browser cannot store files locally."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Could not open local file storage."));
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, mode);
      const request = action(transaction.objectStore(STORE_NAME));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () =>
        reject(request.error ?? new Error("Local file storage failed."));
      transaction.onerror = () =>
        reject(transaction.error ?? new Error("Local file storage failed."));
    });
  } finally {
    database.close();
  }
}

function newLocalKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `local-${crypto.randomUUID()}`;
  }
  return `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

async function accessToken(): Promise<string> {
  if (!supabase) throw new Error("Cloud sync is not configured.");
  const session = (await supabase.auth.getSession()).data.session;
  if (!session?.access_token) {
    throw new Error("Your session expired. Sign in again and retry.");
  }
  return session.access_token;
}

async function readError(response: Response): Promise<string> {
  try {
    const text = await response.text();
    if (!text) return `Request failed (HTTP ${response.status}).`;
    const parsed = JSON.parse(text) as { error?: unknown };
    if (typeof parsed.error === "string" && parsed.error) return parsed.error;
    return `Request failed (HTTP ${response.status}).`;
  } catch {
    return `Request failed (HTTP ${response.status}).`;
  }
}

export function validateResourceFile(file: File): string | null {
  if (!file.name.trim()) return "Choose a file with a name.";
  if (file.size === 0) return "That file is empty.";
  if (file.size > MAX_RESOURCE_FILE_BYTES) return "Files must be 10 MB or smaller.";
  return null;
}

export function resourceTypeForFile(file: File): ResourceType {
  return inferResourceType(file.name, file.type);
}

export async function uploadResourceFile(
  file: File,
  resourceId: string,
  mode: "cloud" | "local",
): Promise<ResourceFile> {
  const invalid = validateResourceFile(file);
  if (invalid) throw new Error(invalid);

  const mime = file.type || "application/octet-stream";

  if (mode === "cloud") {
    if (!supabase) throw new Error("Cloud sync is not configured.");
    const token = await accessToken();
    const response = await fetch("/api/resources/files", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      credentials: "same-origin",
      body: JSON.stringify({
        resourceId,
        name: file.name,
        size: file.size,
        mime,
      }),
    });
    if (!response.ok) throw new Error(await readError(response));

    const payload = (await response.json()) as {
      path?: unknown;
      token?: unknown;
    };
    const path = typeof payload.path === "string" ? payload.path : "";
    const uploadToken = typeof payload.token === "string" ? payload.token : "";
    if (!path || !uploadToken) {
      throw new Error("The server did not return an upload token.");
    }

    const { error } = await supabase.storage
      .from(RESOURCE_BUCKET)
      .uploadToSignedUrl(path, uploadToken, file, { contentType: mime });
    if (error) throw new Error(`Could not upload the file: ${error.message}`);

    return {
      name: file.name.slice(0, 240),
      size: file.size,
      mime,
      path,
      storage: "supabase",
    };
  }

  const key = newLocalKey();
  await withStore("readwrite", (store) => store.put(file, key));
  return {
    name: file.name.slice(0, 240),
    size: file.size,
    mime,
    path: key,
    storage: "local",
  };
}

/**
 * Returns a temporary URL for viewing an attached file plus a cleanup function.
 * Cloud files use a short-lived signed URL; local files use a blob URL backed
 * by IndexedDB.
 */
export async function createResourceFileLink(
  file: ResourceFile,
): Promise<{ url: string; revoke: () => void }> {
  if (file.storage === "local") {
    const stored = await withStore<File | Blob | undefined>("readonly", (store) =>
      store.get(file.path),
    );
    if (!stored) throw new Error("This file is no longer stored in this browser.");
    const url = URL.createObjectURL(stored);
    return { url, revoke: () => URL.revokeObjectURL(url) };
  }

  const token = await accessToken();
  const response = await fetch("/api/resources/files/sign", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    credentials: "same-origin",
    body: JSON.stringify({ path: file.path, name: file.name }),
  });
  if (!response.ok) throw new Error(await readError(response));
  const payload = (await response.json()) as { url?: unknown };
  const url = typeof payload.url === "string" ? payload.url : "";
  if (!url) throw new Error("The server did not return a download link.");
  return { url, revoke: () => undefined };
}

/** Reads a text-like attachment for the in-app preview. */
export async function readResourceFileText(file: ResourceFile): Promise<string> {
  let blob: Blob;
  if (file.storage === "local") {
    const stored = await withStore<File | Blob | undefined>("readonly", (store) =>
      store.get(file.path),
    );
    if (!stored) throw new Error("This file is no longer stored in this browser.");
    blob = stored;
  } else {
    const link = await createResourceFileLink(file);
    const response = await fetch(link.url);
    if (!response.ok) throw new Error(`Could not read the file (HTTP ${response.status}).`);
    blob = await response.blob();
  }
  const text = await blob.text();
  return text.length > 200_000 ? `${text.slice(0, 200_000)}\n\n… preview truncated` : text;
}

/** Downloads an attached file without opening a popup window. */
export async function downloadResourceFile(file: ResourceFile): Promise<void> {
  const link = await createResourceFileLink(file);
  try {
    const anchor = document.createElement("a");
    anchor.href = link.url;
    anchor.download = file.name;
    anchor.rel = "noreferrer noopener";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    window.setTimeout(link.revoke, 30_000);
  }
}

export async function deleteResourceFile(file: ResourceFile): Promise<void> {
  if (file.storage === "local") {
    await withStore("readwrite", (store) => store.delete(file.path));
    return;
  }
  const token = await accessToken();
  const response = await fetch("/api/resources/files", {
    method: "DELETE",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    credentials: "same-origin",
    body: JSON.stringify({ path: file.path }),
  });
  if (!response.ok) throw new Error(await readError(response));
}

/** Used when clearing or resetting the local demo workspace. */
export async function clearLocalResourceFiles(): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  await withStore("readwrite", (store) => store.clear());
}
