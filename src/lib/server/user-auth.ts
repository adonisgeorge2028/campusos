import { serviceClient } from "@/lib/server/supabase-service";

/**
 * Resolves the signed-in Supabase user from a route request's bearer token.
 * Returns the service-role client too, so callers never import it directly
 * without an ownership check.
 */
export async function authenticatedUser(request: Request) {
  const supabase = serviceClient();
  if (!supabase) return null;
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return null;
  return { supabase, user: data.user };
}
