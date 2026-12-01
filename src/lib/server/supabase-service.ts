import { createClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client. Returns null unless both a project URL and a
 * service-role key are configured, so local development never needs cloud
 * credentials.
 *
 * The service-role key bypasses Row Level Security. It must only be imported
 * from route handlers or server-only modules, never from a client component.
 */
export function serviceClient() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
