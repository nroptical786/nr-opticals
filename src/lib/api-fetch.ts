import { supabase } from "./supabase";

/**
 * fetch() for the app's own /api endpoints: attaches the signed-in user's current
 * access token so the server can verify who is calling.
 */
export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (token) headers.set("Authorization", `Bearer ${token}`);
    else headers.delete("Authorization");
  } catch {
    // No session available; the endpoint decides whether that is allowed.
  }
  return fetch(input, { ...init, headers });
}
