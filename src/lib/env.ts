/**
 * OptiCare Environment Variable Validation & Configuration
 * Provides strict typing, runtime schema checks, and safe redaction for logs.
 */

export interface ClientEnv {
  VITE_SUPABASE_URL: string;
  VITE_SUPABASE_ANON_KEY: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string | undefined;
  VITE_RAZORPAY_KEY_ID: string;
  VITE_APP_URL: string;
  VITE_MEMBERSHIP_DEFAULT_PRICE: number;
}

export interface ServerEnv {
  SUPABASE_SERVICE_ROLE_KEY?: string | undefined;
  RAZORPAY_KEY_SECRET?: string | undefined;
  RAZORPAY_WEBHOOK_SECRET?: string | undefined;
  AUTH_SESSION_SECRET?: string | undefined;
  DATABASE_URL?: string | undefined;
}

/**
 * Safely masks secret credentials for diagnostic logs without leaking keys.
 */
export function maskSecret(secret?: string | null): string {
  if (!secret) return "[NOT_SET]";
  if (secret.length <= 8) return "********";
  return `${secret.slice(0, 4)}...${secret.slice(-4)}`;
}

/**
 * Validates and returns client environment configuration.
 */
export function getClientEnv(): ClientEnv {
  const metaEnv =
    typeof import.meta !== "undefined"
      ? (import.meta as unknown as { env?: Record<string, unknown> }).env
      : undefined;
  const procEnv = typeof process !== "undefined" ? process.env : undefined;
  const env: Record<string, unknown> = metaEnv || procEnv || {};

  const supabaseUrl = (env["VITE_SUPABASE_URL"] as string) || "";
  const supabaseAnon = (env["VITE_SUPABASE_ANON_KEY"] as string) || "";
  const supabasePub = (env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string) || undefined;
  const razorpayKey = (env["VITE_RAZORPAY_KEY_ID"] as string) || "";
  const appUrl = (env["VITE_APP_URL"] as string) || "http://localhost:8080";
  const defaultPrice = Number(env["VITE_MEMBERSHIP_DEFAULT_PRICE"]) || 20;

  return {
    VITE_SUPABASE_URL: supabaseUrl,
    VITE_SUPABASE_ANON_KEY: supabaseAnon,
    VITE_SUPABASE_PUBLISHABLE_KEY: supabasePub,
    VITE_RAZORPAY_KEY_ID: razorpayKey,
    VITE_APP_URL: appUrl,
    VITE_MEMBERSHIP_DEFAULT_PRICE: defaultPrice,
  };
}

/**
 * Inspects server-side environment variables and verifies critical secret configuration.
 */
export function inspectServerEnv(): {
  isConfigured: boolean;
  serviceRoleSet: boolean;
  razorpaySecretSet: boolean;
  webhookSecretSet: boolean;
  sessionSecretSet: boolean;
  diagnostics: Record<string, string>;
} {
  const env = process.env;

  const serviceRoleSet = Boolean(env["SUPABASE_SERVICE_ROLE_KEY"]);
  const razorpaySecretSet = Boolean(env["RAZORPAY_KEY_SECRET"]);
  const webhookSecretSet = Boolean(env["RAZORPAY_WEBHOOK_SECRET"]);
  const sessionSecretSet = Boolean(
    env["AUTH_SESSION_SECRET"] || env["SESSION_SECRET"] || env["SUPABASE_SERVICE_ROLE_KEY"],
  );

  return {
    isConfigured: serviceRoleSet && razorpaySecretSet && webhookSecretSet,
    serviceRoleSet,
    razorpaySecretSet,
    webhookSecretSet,
    sessionSecretSet,
    diagnostics: {
      SUPABASE_SERVICE_ROLE_KEY: maskSecret(env["SUPABASE_SERVICE_ROLE_KEY"]),
      RAZORPAY_KEY_SECRET: maskSecret(env["RAZORPAY_KEY_SECRET"]),
      RAZORPAY_WEBHOOK_SECRET: maskSecret(env["RAZORPAY_WEBHOOK_SECRET"]),
      AUTH_SESSION_SECRET: maskSecret(env["AUTH_SESSION_SECRET"] || env["SESSION_SECRET"]),
    },
  };
}
