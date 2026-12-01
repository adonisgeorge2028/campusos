const PREFIX = "campusos:v1";

export const storageKeys = {
  data: (userId: string) => `${PREFIX}:data:${userId}`,
  assistant: (userId: string) => `${PREFIX}:assistant:${userId}`,
};

export function isStorageAvailable(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const probe = `${PREFIX}:probe`;
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function readJSON<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch (error) {
    console.error(`[CampusOS] Could not read ${key}`, error);
    return null;
  }
}

export function writeJSON(key: string, value: unknown): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`[CampusOS] Could not write ${key}`, error);
    return false;
  }
}

export function removeKey(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch (error) {
    console.error(`[CampusOS] Could not remove ${key}`, error);
  }
}

export function storageSizeBytes(): number {
  if (typeof window === "undefined") return 0;
  let total = 0;
  try {
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (!key || !key.startsWith(PREFIX)) continue;
      total += (window.localStorage.getItem(key)?.length ?? 0) * 2;
    }
  } catch {
    return 0;
  }
  return total;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
