export function getSupabaseConfig() {
  return {
    url: process.env.SUPABASE_URL ?? "",
    anonKey: process.env.SUPABASE_ANON_KEY ?? "",
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
    storageBucket: process.env.SUPABASE_STORAGE_BUCKET ?? "crop-images",
    geminiApiKey: process.env.GEMINI_API_KEY ?? "",
    geminiModel: process.env.GEMINI_MODEL ?? "gemini-2.0-flash",
  };
}

export function requireSupabaseServerConfig() {
  const config = getSupabaseConfig();
  if (!config.url || !config.serviceRoleKey) throw new Error("Supabase server configuration missing. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
  return config;
}
