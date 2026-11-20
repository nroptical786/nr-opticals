import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase as cloudClient } from "@/integrations/supabase/client";

/** Lovable Cloud is always connected for this app. */
export const isSupabaseConfigured = true;

// Untyped view of the generated browser client: the app's data layer maps rows itself.
export const supabase: SupabaseClient = cloudClient as unknown as SupabaseClient;

export function getBackendConfig() {
  return { isConfigured: true, url: null, provider: "Lovable Cloud" };
}
