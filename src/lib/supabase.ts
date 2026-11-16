import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const metaEnv =
  typeof import.meta !== "undefined"
    ? (import.meta as unknown as { env?: Record<string, string> }).env
    : undefined;
const procEnv = typeof process !== "undefined" ? process.env : undefined;

const supabaseUrl =
  metaEnv?.["VITE_SUPABASE_URL"] ||
  procEnv?.["VITE_SUPABASE_URL"] ||
  procEnv?.["SUPABASE_URL"];
const supabaseAnonKey =
  metaEnv?.["VITE_SUPABASE_ANON_KEY"] ||
  metaEnv?.["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
  procEnv?.["VITE_SUPABASE_ANON_KEY"] ||
  procEnv?.["VITE_SUPABASE_PUBLISHABLE_KEY"];

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes("your-project") &&
  !supabaseAnonKey.includes("your-anon-key"),
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl as string, supabaseAnonKey as string, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/**
 * Diagnostic helper to report backend configuration status
 */
export function getBackendConfig() {
  return {
    isConfigured: isSupabaseConfigured,
    url: isSupabaseConfigured ? supabaseUrl : null,
    provider: isSupabaseConfigured ? "Supabase PostgreSQL" : "Supabase PostgreSQL (Disconnected)",
  };
}

/**
 * Server-only Supabase client using Service Role Key.
 * NEVER call or import this function in client bundles.
 */
export function createServerSupabaseClient(): SupabaseClient | null {
  const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  const url = process.env["VITE_SUPABASE_URL"] || process.env["SUPABASE_URL"];
  if (!url || !serviceRoleKey) return null;
  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
