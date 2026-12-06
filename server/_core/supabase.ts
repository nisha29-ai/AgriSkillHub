import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { getSupabaseConfig, requireSupabaseServerConfig } from "../supabase-config";

let adminClient: SupabaseClient | null = null;
export function getSupabaseAdmin() {
  if (!adminClient) {
    const config = requireSupabaseServerConfig();
    adminClient = createClient(config.url, config.serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });
  }
  return adminClient;
}

export function getSupabaseAnon() {
  const config = getSupabaseConfig();
  if (!config.url || !config.anonKey) throw new Error("Supabase browser configuration missing. Set SUPABASE_URL and SUPABASE_ANON_KEY.");
  return createClient(config.url, config.anonKey, { auth: { autoRefreshToken: false, persistSession: false } });
}

export async function getSupabaseUserFromToken(token: string): Promise<User | null> {
  const config = getSupabaseConfig();
  if (!config.url || !config.anonKey || !token) return null;
  const client = createClient(config.url, config.anonKey, { global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data, error } = await client.auth.getUser(token);
  if (error) return null;
  return data.user;
}
