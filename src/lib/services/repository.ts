import type { AppData } from "@/types";
import { appDataSchema } from "@/lib/validation";
import { readJSON, storageKeys, writeJSON, removeKey } from "@/lib/storage";
import { createSeedData } from "@/lib/seed";
import { supabase } from "@/lib/supabase/client";

/**
 * Data access boundary.
 *
 * The UI never talks to localStorage directly — it goes through the Campus
 * store, which talks to a CampusRepository. Swapping LocalCampusRepository for
 * a SupabaseCampusRepository (same interface) is the only change required to
 * move to a hosted database. A starting schema lives in `supabase/schema.sql`.
 *
 * All methods are async so the interface is compatible with a network-backed
 * implementation. The local implementation resolves immediately.
 */
export interface CampusRepository {
  load(userId: string): Promise<AppData | null>;
  save(userId: string, data: AppData): Promise<void>;
  reset(userId: string): Promise<AppData>;
  clear(userId: string): Promise<void>;
}

export const LOCAL_USER_ID = "local-user";

export class LocalCampusRepository implements CampusRepository {
  async load(userId: string): Promise<AppData | null> {
    const raw = readJSON<unknown>(storageKeys.data(userId));
    if (!raw) return null;

    // Validate before trusting persisted data. A malformed or outdated blob is
    // reported rather than silently crashing the whole app.
    const parsed = appDataSchema.safeParse(raw);
    if (!parsed.success) {
      console.warn("[CampusOS] Stored data failed validation", parsed.error.flatten());
      return null;
    }
    return parsed.data as AppData;
  }

  async save(userId: string, data: AppData): Promise<void> {
    const ok = writeJSON(storageKeys.data(userId), data);
    if (!ok) {
      throw new Error("Could not save to local storage. It may be full or blocked.");
    }
  }

  async reset(userId: string): Promise<AppData> {
    const data = createSeedData();
    await this.save(userId, data);
    return data;
  }

  async clear(userId: string): Promise<void> {
    removeKey(storageKeys.data(userId));
  }
}

export const campusRepository: CampusRepository = new LocalCampusRepository();

/**
 * Cloud adapter. The workspace is stored as one validated JSON document in
 * `public.workspaces`, keyed by the authenticated user. This keeps the swap
 * small and makes the local and cloud shapes identical; the normalized tables
 * in supabase/schema.sql remain available for reporting or a later migration.
 */
export class SupabaseCampusRepository implements CampusRepository {
  async load(userId: string): Promise<AppData | null> {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from("workspaces")
      .select("data")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(`Could not load your cloud workspace: ${error.message}`);
    if (!data?.data) return null;

    const parsed = appDataSchema.safeParse(data.data);
    if (!parsed.success) {
      console.warn("[CampusOS] Cloud workspace failed validation", parsed.error.flatten());
      return null;
    }
    return parsed.data as AppData;
  }

  async save(userId: string, data: AppData): Promise<void> {
    if (!supabase) throw new Error("Supabase is not configured.");
    const { error } = await supabase.from("workspaces").upsert(
      {
        user_id: userId,
        data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    if (error) throw new Error(`Could not save your cloud workspace: ${error.message}`);
  }

  async reset(userId: string): Promise<AppData> {
    const data = createSeedData();
    await this.save(userId, data);
    return data;
  }

  async clear(userId: string): Promise<void> {
    if (!supabase) throw new Error("Supabase is not configured.");
    const { error } = await supabase.from("workspaces").delete().eq("user_id", userId);
    if (error) throw new Error(`Could not clear your cloud workspace: ${error.message}`);
  }
}

export const supabaseRepository: CampusRepository = new SupabaseCampusRepository();

export function repositoryFor(mode: "cloud" | "local"): CampusRepository {
  return mode === "cloud" ? supabaseRepository : campusRepository;
}
