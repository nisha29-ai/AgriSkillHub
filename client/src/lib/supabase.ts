import { createClient } from "@supabase/supabase-js";

const config = window.__MANUS_CONFIG__;
export const supabase = config?.supabaseUrl && config.supabaseAnonKey ? createClient(config.supabaseUrl, config.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;

export function requireSupabase() {
  if (!supabase) throw new Error("Supabase is not configured. Copy .env.example to .env.local and configure the public URL and anon key.");
  return supabase;
}
