import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function createServerClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) throw new Error("Missing required env var: NEXT_PUBLIC_SUPABASE_URL");

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) throw new Error("Missing required env var: SUPABASE_SERVICE_ROLE_KEY");

  return createClient(url, serviceRoleKey);
}
