/**
 * PIN sign-in on Lovable Cloud auth.
 *
 * Customers and staff still sign in with their account ID or mobile number plus a 6-digit PIN.
 * Behind the scenes every account is a Cloud auth user with a private, random email address
 * (never shown to anyone) and a password derived from the PIN. Sessions are standard Cloud
 * sessions, so database access rules apply to every request.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { verifyPin as verifyLegacyPinHash } from "./auth-crypto";

export type AppRole = "customer" | "admin" | "master_admin";

export interface SessionPayload {
  accountId: string;
  role: AppRole;
  customerId: string;
  userId: string;
  name?: string;
  exp: number;
  iat: number;
}

export interface AccountRow {
  id: string;
  customer_id: string | null;
  auth_user_id: string | null;
  mobile: string;
  name: string;
  role: AppRole;
  status: "active" | "disabled" | "locked";
  pin_hash: string | null;
  salt: string | null;
  failed_attempts: number;
  locked_until: string | null;
  must_change_pin: boolean;
}

export function getAdminClient(): SupabaseClient {
  return supabaseAdmin as unknown as SupabaseClient;
}

/** The password stored in Cloud auth for a PIN. Keeps the user-facing PIN at 6 digits. */
export function pinToPassword(pin: string): string {
  return `OptiCare#${pin.trim()}`;
}

export function isValidPin(pin: unknown): pin is string {
  return typeof pin === "string" && /^\d{6}$/.test(pin.trim());
}

function createPublicAuthClient(): SupabaseClient {
  const url = process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] || process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || process.env["VITE_SUPABASE_ANON_KEY"];
  if (!url || !key) throw new Error("Sign-in service is not configured.");
  return createClient(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

const ROLE_PRIORITY: AppRole[] = ["master_admin", "admin", "customer"];

/** Replace a user's role rows with a single role. */
export async function setUserRole(userId: string, role: AppRole): Promise<void> {
  const admin = getAdminClient();
  const { error: delErr } = await admin
    .from("user_roles")
    .delete()
    .eq("user_id", userId)
    .in("role", ["customer", "admin", "master_admin"])
    .neq("role", role);
  if (delErr) throw new Error(`Could not save role: ${delErr.message}`);
  const { error } = await admin
    .from("user_roles")
    .upsert({ user_id: userId, role }, { onConflict: "user_id,role" });
  if (error) throw new Error(`Could not save role: ${error.message}`);
}

/**
 * Create the Cloud auth user behind an account and link it.
 * Used on QR activation, admin PIN reset of a not-yet-activated account, and staff account creation.
 */
export async function provisionAuthUser(account: AccountRow, pin: string): Promise<string> {
  const admin = getAdminClient();
  const email = `${crypto.randomUUID()}@accounts.opticare.app`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: pinToPassword(pin),
    email_confirm: true,
    app_metadata: { account_id: account.id },
    user_metadata: { name: account.name },
  });
  if (error || !data.user) {
    throw new Error(`Could not create sign-in for this account: ${error?.message ?? "unknown"}`);
  }
  const userId = data.user.id;

  await setUserRole(userId, account.role);

  const { error: linkErr } = await admin
    .from("accounts")
    .update({
      auth_user_id: userId,
      pin_hash: null,
      salt: null,
      failed_attempts: 0,
      locked_until: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", account.id);
  if (linkErr) throw new Error(`Could not link sign-in: ${linkErr.message}`);

  if (account.role === "customer") {
    const profileId = account.customer_id || account.id;
    await admin.from("profiles").update({ auth_user_id: userId }).eq("id", profileId);
  }
  return userId;
}

/** Set a new PIN for an account, creating its sign-in first if it has none yet. */
export async function setAccountPin(account: AccountRow, pin: string): Promise<string> {
  if (!account.auth_user_id) return provisionAuthUser(account, pin);
  const { error } = await getAdminClient().auth.admin.updateUserById(account.auth_user_id, {
    password: pinToPassword(pin),
  });
  if (error) throw new Error(`Could not update PIN: ${error.message}`);
  return account.auth_user_id;
}

export async function setAccountBanned(account: AccountRow, banned: boolean): Promise<void> {
  if (!account.auth_user_id) return;
  const { error } = await getAdminClient().auth.admin.updateUserById(account.auth_user_id, {
    ban_duration: banned ? "876000h" : "none",
  });
  if (error) throw new Error(`Could not update sign-in access: ${error.message}`);
}

export interface PinSession {
  access_token: string;
  refresh_token: string;
  expires_at: number | null;
}

  export type AuthAttemptResult =
  | { success: true; session: PinSession }
    | { success: false; reason: "invalid_credentials" }
    | { success: false; reason: "service_error"; message: string };

  /**
   * Robust authentication handler:
   * - Checks Cloud auth with standardized pinToPassword(pin).
   * - Backward-compatible fallback for accounts initialized with raw PIN.
   * - Distinguishes between genuine credential failures and network/service errors.
   */
  export async function authenticateAccountWithPin(
    account: AccountRow,
    pin: string,
): Promise < AuthAttemptResult > {
    let userId = account.auth_user_id;

    // One-time bootstrap: accounts provisioned with a temporary PIN hash
    if(!userId) {
      if (!account.pin_hash || !account.salt) {
        return { success: false, reason: "invalid_credentials" };
      }
      const ok = await verifyLegacyPinHash(pin, account.salt, account.pin_hash);
      if (!ok) return { success: false, reason: "invalid_credentials" };
      try {
        userId = await provisionAuthUser(account, pin);
      } catch (err: unknown) {
        return {
          success: false,
          reason: "service_error",
          message: (err as Error)?.message || "Failed to provision user session",
        };
      }
    }

  const admin = getAdminClient();
  let userRes;
  try {
    userRes = await admin.auth.admin.getUserById(userId);
  } catch (err: unknown) {
    return {
      success: false,
      reason: "service_error",
      message: (err as Error)?.message || "Auth service unreachable",
    };
  }

  if (userRes.error) {
    return { success: false, reason: "service_error", message: userRes.error.message };
  }
  const email = userRes.data?.user?.email;
  if (!email) {
    return { success: false, reason: "service_error", message: "User account email not found" };
  }

  const authClient = createPublicAuthClient();
  let signInRes;
  try {
    signInRes = await authClient.auth.signInWithPassword({
      email,
      password: pinToPassword(pin),
    });
  } catch (err: unknown) {
    return {
      success: false,
      reason: "service_error",
      message: (err as Error)?.message || "Network error communicating with authentication service",
    };
  }

  // Backward-compatibility fallback: if password was stored as raw PIN, test and auto-migrate
  if (
    signInRes.error &&
    /invalid login credentials|invalid credentials/i.test(signInRes.error.message)
  ) {
    try {
      const rawRes = await authClient.auth.signInWithPassword({
        email,
        password: pin.trim(),
      });
      if (!rawRes.error && rawRes.data.session) {
        signInRes = rawRes;
        // Seamlessly upgrade legacy password to standard hashed derivation
        void admin.auth.admin
          .updateUserById(userId, {
            password: pinToPassword(pin),
          })
          .catch((err) => console.warn("Notice: could not auto-upgrade legacy PIN password:", err));
      }
    } catch {
      // Ignore fallback error, keep original signInRes
    }
  }

  if (signInRes.error) {
    if (/invalid login credentials|invalid credentials|user not found/i.test(signInRes.error.message)) {
      return { success: false, reason: "invalid_credentials" };
    }
    return { success: false, reason: "service_error", message: signInRes.error.message };
  }

  if (!signInRes.data?.session) {
    return { success: false, reason: "invalid_credentials" };
  }

  return {
    success: true,
    session: {
      access_token: signInRes.data.session.access_token,
      refresh_token: signInRes.data.session.refresh_token,
      expires_at: signInRes.data.session.expires_at ?? null,
    },
  };
}

/** Check a PIN against Cloud auth and return a fresh session, or null when the PIN is wrong. */
export async function signInAccountWithPin(
  account: AccountRow,
  pin: string,
): Promise<PinSession | null> {
  const result = await authenticateAccountWithPin(account, pin);
  return result.success ? result.session : null;
}

/** Find an account by its ID or 10-digit mobile number. */
export async function findAccount(identifier: string): Promise<AccountRow | null> {
  const admin = getAdminClient();
  const cleanId = identifier.trim().toLowerCase();
  const digits = identifier.replace(/\D/g, "");
  if (digits.length >= 10) {
    const tenDigits = digits.slice(-10);
    const { data } = await admin
      .from("accounts")
      .select("*")
      .or(`mobile.eq.${tenDigits},mobile.eq.+91${tenDigits},mobile.eq.91${tenDigits},mobile.eq.0${tenDigits}`)
      .limit(1)
      .maybeSingle();
    if (data) return data as AccountRow;
  }
  if (!/^[a-z0-9_.-]{2,64}$/.test(cleanId)) return null;
  const { data } = await admin.from("accounts").select("*").eq("id", cleanId).maybeSingle();
  return (data as AccountRow | null) ?? null;
}

export async function findAccountById(accountId: string): Promise<AccountRow | null> {
  const { data } = await getAdminClient()
    .from("accounts")
    .select("*")
    .eq("id", accountId)
    .maybeSingle();
  return (data as AccountRow | null) ?? null;
}

/**
 * Resolve the signed-in caller from the `Authorization: Bearer <access token>` header.
 * The role always comes from the protected roles table, never from the request.
 */
/**
 * Disabled accounts and accounts locked by the shop (a lock with no end time) lose access at once.
 * A temporary lockout from wrong PINs does not end a session that is already signed in.
 */
export function accountCanUseSession(account: {
  status: string | null;
  locked_until: string | null;
}): boolean {
  if (account.status === "disabled") return false;
  if (account.status === "locked" && !account.locked_until) return false;
  return true;
}

export async function getAuthenticatedSession(request: Request): Promise<SessionPayload | null> {
  const authHeader = request.headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const admin = getAdminClient();
  const { data: userRes, error } = await admin.auth.getUser(token);
  const user = userRes?.user;
  if (error || !user) return null;

  const [{ data: roles }, { data: account }] = await Promise.all([
    admin.from("user_roles").select("role").eq("user_id", user.id),
    admin
      .from("accounts")
      .select("id, customer_id, status, locked_until")
      .eq("auth_user_id", user.id)
      .maybeSingle(),
  ]);
  if (!account || !accountCanUseSession(account)) return null;

  const roleSet = new Set((roles || []).map((r: { role: string }) => r.role));
  const role = ROLE_PRIORITY.find((r) => roleSet.has(r));
  if (!role) return null;

  let customerId = "";
  if (role === "customer") {
    const { data: prof } = await admin
      .from("profiles")
      .select("id")
      .eq("auth_user_id", user.id)
      .maybeSingle();
    customerId = prof?.id || account.customer_id || account.id;
  }

  const now = Math.floor(Date.now() / 1000);
  return {
    accountId: account.id,
    role,
    customerId,
    userId: user.id,
    iat: now,
    exp: now + 3600,
  };
}
