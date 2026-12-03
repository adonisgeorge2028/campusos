import type { SupabaseClient } from "@supabase/supabase-js";
import {
  MAX_RESOURCE_FILE_BYTES,
  RESOURCE_BUCKET,
} from "@/lib/resource-file-config";

/**
 * Private Supabase Storage bucket for uploaded Resources files. The bucket is
 * created on first use with the service role, so no manual dashboard step or
 * storage policy is required: every upload, signed download, and delete goes
 * through an authenticated server route that scopes paths to the user's id.
 */
export { MAX_RESOURCE_FILE_BYTES, RESOURCE_BUCKET };

let bucketReady = false;

export async function ensureResourceBucket(supabase: SupabaseClient): Promise<void> {
  if (bucketReady) return;
  const { error } = await supabase.storage.createBucket(RESOURCE_BUCKET, {
    public: false,
    fileSizeLimit: MAX_RESOURCE_FILE_BYTES,
  });
  if (error && !/already exists|duplicate/i.test(error.message)) {
    throw new Error(`Could not prepare file storage: ${error.message}`);
  }
  bucketReady = true;
}

export function safeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "file";
  const cleaned = base
    .replace(/[^\w.\-() ]+/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  return cleaned || "file";
}

export function resourceFilePath(userId: string, resourceId: string, name: string): string {
  const stamp = Date.now().toString(36);
  return `${userId}/${resourceId}/${stamp}-${safeFileName(name)}`;
}

/** Best-effort cleanup so deleting an account does not leave files behind. */
export async function deleteUserResourceFiles(
  supabase: SupabaseClient,
  userId: string,
): Promise<void> {
  try {
    const { data: folders, error } = await supabase.storage
      .from(RESOURCE_BUCKET)
      .list(userId, { limit: 100 });
    if (error || !folders) return;

    const paths: string[] = [];
    for (const folder of folders) {
      if (!folder.name) continue;
      const prefix = `${userId}/${folder.name}`;
      const { data: files } = await supabase.storage
        .from(RESOURCE_BUCKET)
        .list(prefix, { limit: 1000 });
      for (const file of files ?? []) {
        if (file.name) paths.push(`${prefix}/${file.name}`);
      }
    }
    if (paths.length > 0) {
      await supabase.storage.from(RESOURCE_BUCKET).remove(paths);
    }
  } catch (error) {
    console.warn("[CampusOS] Could not clean up account files", error);
  }
}
