import { promises as fs } from "node:fs";
import path from "node:path";
import {
  DEFAULT_APP_CONFIG,
  normalizeAppConfig,
  type AppConfig,
} from "@/lib/app-config";
import { serviceClient } from "@/lib/server/supabase-service";

const FILE_PATH = path.join(process.cwd(), ".data", "app-config.json");

async function readFileConfig(): Promise<AppConfig | null> {
  try {
    const raw = await fs.readFile(FILE_PATH, "utf8");
    return normalizeAppConfig(JSON.parse(raw));
  } catch {
    return null;
  }
}

async function writeFileConfig(config: AppConfig): Promise<void> {
  await fs.mkdir(path.dirname(FILE_PATH), { recursive: true });
  await fs.writeFile(FILE_PATH, JSON.stringify(config, null, 2), "utf8");
}

export async function getAppConfig(): Promise<AppConfig> {
  const supabase = serviceClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("app_config")
      .select("config")
      .eq("id", "default")
      .maybeSingle();
    if (!error && data?.config) return normalizeAppConfig(data.config);
    if (error) {
      console.warn("[CampusOS] Could not read app_config from Supabase", error.message);
    }
  }
  return (await readFileConfig()) ?? DEFAULT_APP_CONFIG;
}

export async function saveAppConfig(raw: unknown): Promise<AppConfig> {
  const config = normalizeAppConfig(raw);
  const supabase = serviceClient();
  if (supabase) {
    const { error } = await supabase
      .from("app_config")
      .upsert({ id: "default", config, updated_at: new Date().toISOString() });
    if (error) {
      throw new Error(`Could not save app config to Supabase: ${error.message}`);
    }
    return config;
  }
  await writeFileConfig(config);
  return config;
}

export function adminPasscode(): string | null {
  const configured = process.env.ADMIN_PASSCODE?.trim();
  if (configured) return configured;
  // A predictable fallback makes local development easy, but production must
  // set ADMIN_PASSCODE or the private console stays locked.
  if (process.env.NODE_ENV !== "production") return "Admin@123";
  return null;
}

