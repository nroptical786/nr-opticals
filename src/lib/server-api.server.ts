import crypto from "node:crypto";
import { PUBLISHED_APP_URL, isPrivateAppOrigin } from "./app-url";
import QRCode from "qrcode";
import { verifyWebhookSignature } from "./razorpay";
import {
  findAccount,
  findAccountById,
  getAdminClient,
  accountCanUseSession,
  getAuthenticatedSession,
  isValidPin,
  provisionAuthUser,
  setAccountBanned,
  setAccountPin,
  setUserRole,
  signInAccountWithPin,
  authenticateAccountWithPin,
  type AccountRow,
  type AppRole,
} from "./pin-auth.server";

/**
 * NR OPTICALS Server-Side API Router & Security Architecture
 * Built by Ibrahim Labs
 * Covers PIN sign-in on Lovable Cloud auth, Razorpay Subscriptions, Master Admin Pricing
 * Governance, QR Onboarding, and DPDP Legal Compliance.
 */

export { getAuthenticatedSession };

/**
 * Payment actions on a membership must come from that customer (signed in) or shop staff.
 * Returns an error Response to send back, or null when the caller may proceed.
 */
async function requireCustomerAccess(
  request: Request,
  customerId: string | undefined,
): Promise<Response | null> {
  const session = await getAuthenticatedSession(request);
  if (!session) {
    return new Response(
      JSON.stringify({ success: false, error: "Please sign in to manage this membership" }),
      { status: 401, headers: { "content-type": "application/json" } },
    );
  }
  const allowed =
    session.role === "admin" ||
    session.role === "master_admin" ||
    (!!customerId && (session.customerId === customerId || session.accountId === customerId));
  if (allowed) return null;
  return new Response(
    JSON.stringify({ success: false, error: "Forbidden: You can only manage your own membership" }),
    { status: 403, headers: { "content-type": "application/json" } },
  );
}

// Server-only service client (bypasses row-level security; every caller authorizes first).
function createServerSupabaseClient() {
  try {
    const admin = getAdminClient();
    if (!admin) return null as any;
    void admin.from;
    return admin;
  } catch {
    return null as any;
  }
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });

const PUBLIC_ACCOUNT_COLUMNS =
  "id, mobile, name, role, status, must_change_pin, failed_attempts, locked_until, created_at, updated_at";

function publicAccount(a: AccountRow) {
  return {
    id: a.id,
    mobile: a.mobile,
    name: a.name,
    role: a.role,
    status: a.status,
    must_change_pin: a.must_change_pin,
    failed_attempts: a.failed_attempts,
    locked_until: a.locked_until,
  };
}

/** Master Admins other than `excludeId` that can still sign in (temporary lockouts still count). */
async function countOtherActiveMasterAdmins(excludeId: string): Promise<number> {
  const { count, error } = await createServerSupabaseClient()
    .from("accounts")
    .select("id", { count: "exact", head: true })
    .eq("role", "master_admin")
    .neq("status", "disabled")
    .neq("id", excludeId);
  if (error) throw new Error(`Could not check Master Admin accounts: ${error.message}`);
  return count || 0;
}

// Constant-Time String Comparison (C4)
export function timingSafeEqualStr(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Resolves current billing period in IST (Asia/Kolkata UTC + 5:30) as YYYY-MM.
 * Guarantees atomic monthly payment calculations aligned with Indian Standard Time.
 */
export function getCurrentBillingPeriodIST(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
    }).format(date);
  } catch {
    const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(date.getTime() + istOffsetMs);
    const year = istDate.getUTCFullYear();
    const month = String(istDate.getUTCMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
  }
}

// CORS & Rate Limiting Helpers (H2, H3)
const ALLOWED_ORIGINS = [PUBLISHED_APP_URL];

function isOriginAllowed(origin: string | null): boolean {
  if (!origin) return true;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/.test(origin)) return true;
  if (origin.endsWith(".lovable.app")) return true;
  return false;
}

export function addCorsAndSecurityHeaders(res: Response, req: Request): Response {
  const origin = req.headers.get("origin");
  const headers = new Headers(res.headers);

  if (origin && isOriginAllowed(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Credentials", "true");
    headers.set("Access-Control-Allow-Methods", "GET, POST, PATCH, PUT, DELETE, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, x-requested-with");
  }

  // Security headers
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set("X-Permitted-Cross-Domain-Policies", "none");
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  if (!headers.has("Cache-Control")) {
    headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  }

  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateLimitStore.get(key);
  if (!entry || entry.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}

export function getClientIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1"
  );
}

// Customer phone & name normalization for consistent deduplication
export function normalizeIndianMobile(raw: string): string {
  const digits = String(raw || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function normalizeCustomerName(name: string): string {
  return String(name || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

// Partnership Calculation Utility
// Gross ₹20 -> Deduct Gateway/Taxes -> Remaining Distributable -> Fixed Developer (₹2) -> Fixed Doctor (₹2) -> Optical Owner (Remaining)
export function calculatePartnerShare(grossAmount: number, gatewayFee = 0.47, taxDeductions = 0.0) {
  const netDistributable = Math.max(
    0,
    Number((grossAmount - gatewayFee - taxDeductions).toFixed(2)),
  );
  const developerShare = 2.0;
  const doctorShare = 2.0;
  const opticalOwnerShare = Math.max(
    0,
    Number((netDistributable - developerShare - doctorShare).toFixed(2)),
  );

  return {
    grossAmount,
    gatewayFee,
    taxDeductions,
    netDistributable,
    developerShare,
    doctorShare,
    opticalOwnerShare,
  };
}

/**
 * Authoritative Server-Side Reconciliation with Razorpay API.
 * Pulls live captured payments and subscriptions from Razorpay, maps them to customers via
 * notes or phone numbers, and idempotently inserts any missing payments into Supabase with
 * proper billing_period and partner distributions.
 */
export async function reconcileWithRazorpay(): Promise<{
  success: boolean;
  reconciledPayments: number;
  reconciledSubs: number;
  error?: string;
}> {
  const keyId = process.env["RAZORPAY_KEY_ID"] || process.env["VITE_RAZORPAY_KEY_ID"];
  const keySecret = process.env["RAZORPAY_KEY_SECRET"];

  if (!keyId || !keySecret || keyId.includes("yourKeyId")) {
    return {
      success: false,
      reconciledPayments: 0,
      reconciledSubs: 0,
      error: "Razorpay credentials not configured",
    };
  }

  const supabase = createServerSupabaseClient();
  if (!supabase) {
    return {
      success: false,
      reconciledPayments: 0,
      reconciledSubs: 0,
      error: "Supabase client unavailable",
    };
  }

  const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const headers = {
    Authorization: `Basic ${basicAuth}`,
    "Content-Type": "application/json",
  };

  try {
    // 1. Fetch recent payments and subscriptions from Razorpay
    const [paymentsRes, subsRes] = await Promise.all([
      fetch("https://api.razorpay.com/v1/payments?count=100", { headers }),
      fetch("https://api.razorpay.com/v1/subscriptions?count=100", { headers }),
    ]);

    if (!paymentsRes.ok) {
      const errText = await paymentsRes.text();
      return { success: false, reconciledPayments: 0, reconciledSubs: 0, error: `Razorpay payments API error: ${errText}` };
    }

    const paymentsData = (await paymentsRes.json()) as { items?: any[] };
    const rzpPayments = paymentsData.items || [];

    let rzpSubs: any[] = [];
    if (subsRes.ok) {
      const subsData = (await subsRes.json()) as { items?: any[] };
      rzpSubs = subsData.items || [];
    }

    // 2. Fetch existing local records from Supabase
    const [existingPaymentsRes, existingSubsRes, accountsRes, profilesRes] = await Promise.all([
      supabase.from("payments").select("id, provider_payment_id, customer_id"),
      supabase.from("subscriptions").select("id, customer_id, provider_subscription_id, status"),
      supabase.from("accounts").select("id, mobile, customer_id, name"),
      supabase.from("profiles").select("id, phone, full_name"),
    ]);

    const existingPayments = existingPaymentsRes.data || [];
    const existingSubs = existingSubsRes.data || [];
    const accounts = accountsRes.data || [];
    const profiles = profilesRes.data || [];

    const existingPaymentIds = new Set(
      existingPayments.map((p: any) => p.provider_payment_id).filter(Boolean),
    );

    // Map phone numbers (10 digits) to customer_id
    const phoneToCustId = new Map<string, string>();
    for (const acc of accounts) {
      if (acc.mobile) {
        const d = String(acc.mobile).replace(/\D/g, "").slice(-10);
        if (d.length === 10) phoneToCustId.set(d, acc.customer_id || acc.id);
      }
    }
    for (const prof of profiles) {
      if (prof.phone) {
        const d = String(prof.phone).replace(/\D/g, "").slice(-10);
        if (d.length === 10) phoneToCustId.set(d, prof.id);
      }
    }

    // Map provider_subscription_id to subscription row
    const subByProviderId = new Map<string, any>();
    const subsByCustId = new Map<string, any[]>();
    for (const sub of existingSubs) {
      if (sub.provider_subscription_id) {
        subByProviderId.set(sub.provider_subscription_id, sub);
      }
      const list = subsByCustId.get(sub.customer_id) || [];
      list.push(sub);
      subsByCustId.set(sub.customer_id, list);
    }

    let reconciledPayments = 0;
    let reconciledSubs = 0;

    // 3. Process captured payments
    for (const pay of rzpPayments) {
      if (pay.status !== "captured") continue;
      if (existingPaymentIds.has(pay.id)) continue;

      // Identify customer
      let custId: string | undefined = pay.notes?.["customerId"] || pay.notes?.["customer_id"];
      if (!custId && pay.subscription_id) {
        const localSub = subByProviderId.get(pay.subscription_id);
        if (localSub?.customer_id) {
          custId = localSub.customer_id;
        } else {
          const rzpSub = rzpSubs.find((s) => s.id === pay.subscription_id);
          if (rzpSub?.notes?.["customerId"]) {
            custId = rzpSub.notes["customerId"];
          }
        }
      }

      if (!custId && pay.contact) {
        const d = String(pay.contact).replace(/\D/g, "").slice(-10);
        if (d.length === 10) {
          custId = phoneToCustId.get(d);
        }
      }

      // If customer found, resolve canonical ID from accounts if needed
      if (custId) {
        const accMatch = accounts.find((a: any) => a.id === custId || a.customer_id === custId);
        if (accMatch?.customer_id) {
          custId = accMatch.customer_id;
        }
      }

      if (custId) {
        const amountInr = Math.round((pay.amount || 2000) / 100);
        const payDate = pay.created_at ? new Date(pay.created_at * 1000) : new Date();
        const billingPeriod = `${payDate.getFullYear()}-${String(payDate.getMonth() + 1).padStart(2, "0")}`;

        // Find or associate subscription
        let matchedSub = pay.subscription_id ? subByProviderId.get(pay.subscription_id) : null;
        if (!matchedSub) {
          const custSubs = subsByCustId.get(custId) || [];
          matchedSub = custSubs[0] || null;
        }

        const { data: newPayRow, error: payInsertErr } = await supabase
          .from("payments")
          .insert({
            customer_id: custId,
            subscription_id: matchedSub?.id || null,
            amount_inr: amountInr,
            purpose: "NR OPTICALS Care Plus Membership (₹20/mo)",
            status: "paid",
            provider_payment_id: pay.id,
            reference: `PAY-${String(pay.created_at || Date.now()).slice(-6)}`,
            method: pay.method === "upi" ? "Razorpay AutoPay" : "Razorpay Online",
            billing_period: billingPeriod,
            created_at: payDate.toISOString(),
          })
          .select("id")
          .maybeSingle();

        if (!payInsertErr && newPayRow?.id) {
          existingPaymentIds.add(pay.id);
          reconciledPayments++;

          const partnerShares = calculatePartnerShare(amountInr);
          await supabase.from("partner_distributions").insert({
            payment_id: newPayRow.id,
            gross_amount: partnerShares.grossAmount,
            gateway_fee: partnerShares.gatewayFee,
            tax_deductions: partnerShares.taxDeductions,
            net_distributable: partnerShares.netDistributable,
            developer_share: partnerShares.developerShare,
            doctor_share: partnerShares.doctorShare,
            optical_owner_share: partnerShares.opticalOwnerShare,
            status: "allocated",
            notes: `Auto-reconciled from Razorpay payment ${pay.id}`,
          });

          // Activate subscription if present
          if (matchedSub) {
            const nowIso = new Date().toISOString();
            const nextBilling = new Date(payDate.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
            await supabase
              .from("subscriptions")
              .update({
                status: "active",
                provider_subscription_id: pay.subscription_id || matchedSub.provider_subscription_id,
                price_inr: 20,
                plan_name: "Care Plus Membership",
                activated_at: payDate.toISOString(),
                next_billing_at: nextBilling,
                updated_at: nowIso,
              })
              .eq("id", matchedSub.id);
            reconciledSubs++;
          }
        }
      }
    }

    // 4. Synchronize Razorpay Subscriptions status
    for (const sub of rzpSubs) {
      if (sub.status === "active" || sub.status === "authenticated") {
        const localSub = subByProviderId.get(sub.id);
        if (localSub && localSub.status !== "active") {
          await supabase
            .from("subscriptions")
            .update({
              status: "active",
              price_inr: 20,
              plan_name: "Care Plus Membership",
              updated_at: new Date().toISOString(),
            })
            .eq("id", localSub.id);
          reconciledSubs++;
        }
      }
    }

    if (reconciledPayments > 0 || reconciledSubs > 0) {
      await supabase.from("audit_logs").insert({
        actor: "Razorpay Auto-Reconciler",
        actor_role: "system",
        action: `Reconciled ${reconciledPayments} missing payment(s) and synchronized ${reconciledSubs} subscription(s)`,
        details: JSON.stringify({ reconciledPayments, reconciledSubs }),
      });
    }

    return {
      success: true,
      reconciledPayments,
      reconciledSubs,
    };
  } catch (err: unknown) {
    console.error("reconcileWithRazorpay error:", err);
    return {
      success: false,
      reconciledPayments: 0,
      reconciledSubs: 0,
      error: (err as Error).message || String(err),
    };
  }
}

/**
 * Resolves the canonical production or environment-aware URL for QR codes.
 * Ensures scanning with Google Lens, Android/iOS camera never targets localhost.
 */
export function resolveCanonicalAppUrl(requestOrigin?: string): string {
  let candidate =
    process.env["VITE_APP_URL"] ||
    "";

  if (candidate.trim()) {
    candidate = candidate.trim();
    if (!candidate.startsWith("http://") && !candidate.startsWith("https://")) {
      candidate = `https://${candidate}`;
    }
    return candidate.replace(/\/+$/, "");
  }

  if (requestOrigin && !isPrivateAppOrigin(requestOrigin)) {
    return requestOrigin.replace(/\/+$/, "");
  }

  return PUBLISHED_APP_URL;
}

async function internalHandleApiRequest(request: Request, _env: unknown): Promise<Response | null> {
  const url = new URL(request.url);

  // 1. Health & Diagnostic Check (minimal non-sensitive surface)
  if (url.pathname === "/api/health") {
    return new Response(
      JSON.stringify({
        status: "ok",
        timestamp: new Date().toISOString(),
      }),
      { headers: { "content-type": "application/json", "cache-control": "no-store" } },
    );
  }

  // 2. Authentication: 6-digit PIN sign-in (checked by Lovable Cloud auth, lockout tracked here)
  if (url.pathname === "/api/auth/verify-pin" && request.method === "POST") {
    const clientIp = getClientIp(request);
    if (!checkRateLimit(`pin_auth_${clientIp}`, 10, 60_000)) {
      return json(
        { success: false, error: "Too many authentication attempts. Please retry in 1 minute." },
        429,
      );
    }

    try {
      const body = (await request.json()) as { identifier?: string; pin?: string };
      const identifier = String(body.identifier || "").trim().slice(0, 64);
      const pin = String(body.pin || "").trim();

      if (!identifier || !pin) {
        return json({ success: false, error: "Identifier and 6-digit PIN are required." }, 400);
      }
      if (!checkRateLimit(`pin_ident_${identifier.toLowerCase()}`, 10, 60_000)) {
        return json(
          { success: false, error: "Too many authentication attempts for this account. Please retry in 1 minute." },
          429,
        );
      }
      if (!isValidPin(pin)) {
        return json({ success: false, error: "PIN must be exactly 6 numeric digits." }, 400);
      }

      const supabase = createServerSupabaseClient();
      const account = await findAccount(identifier);
      if (!account) {
        return json({ success: false, error: "Invalid ID/Mobile number or PIN." }, 401);
      }

      if (account.status === "disabled") {
        return json(
          { success: false, error: "This account has been disabled. Please contact Master Admin." },
          403,
        );
      }

      if (account.status === "locked" && !account.locked_until) {
        return json(
          {
            success: false,
            locked: true,
            error: "This account has been locked by the store. Please contact the store to unlock it.",
          },
          403,
        );
      }

      const now = Date.now();
      if (account.locked_until && new Date(account.locked_until).getTime() > now) {
        const remainingMinutes = Math.ceil(
          (new Date(account.locked_until).getTime() - now) / 60000,
        );
        return json(
          {
            success: false,
            locked: true,
            error: `Account is temporarily locked due to repeated failed attempts. Please retry in ${remainingMinutes} minute(s).`,
          },
          403,
        );
      }

      if (!account.auth_user_id && !account.pin_hash) {
        return json(
          {
            success: false,
            notActivated: true,
            error:
              "This account is not activated yet. Please ask the store for your activation QR code or a new PIN.",
          },
          403,
        );
      }

      const authResult = await authenticateAccountWithPin(account, pin);

        if (!authResult.success) {
          if (authResult.reason === "service_error") {
            console.error("Auth service error for account", account.id, ":", authResult.message);
            return json(
              {
                success: false,
                error: "Authentication service is temporarily unavailable. Please retry in a few moments.",
              },
              503,
            );
          }

          const nextAttempts = (account.failed_attempts || 0) + 1;
          const shouldLock = nextAttempts >= 5;
          const lockedUntil = shouldLock ? new Date(now + 30 * 60 * 1000).toISOString() : null;

          await supabase
            .from("accounts")
            .update({
              failed_attempts: nextAttempts,
              status: shouldLock ? "locked" : account.status,
              locked_until: lockedUntil,
              updated_at: new Date().toISOString(),
            })
            .eq("id", account.id);

          if (shouldLock) {
            return json(
              {
                success: false,
                locked: true,
                error: "Too many failed attempts. Account locked for 30 minutes.",
              },
              403,
            );
          }
          return json(
            {
              success: false,
              error: `Invalid ID/Mobile number or PIN. (${5 - nextAttempts} attempts remaining)`,
            },
            401,
          );
        }

        const session = authResult.session;

        await supabase
          .from("accounts")
          .update({
            failed_attempts: 0,
            locked_until: null,
            status: "active",
            updated_at: new Date().toISOString(),
          })
          .eq("id", account.id);

        let customerId = "";
        if (account.role === "customer") {
          const fresh = await findAccountById(account.id);
          const { data: prof } = await supabase
            .from("profiles")
            .select("id")
            .eq("auth_user_id", fresh?.auth_user_id || "00000000-0000-0000-0000-000000000000")
            .maybeSingle();
          customerId = prof?.id || account.customer_id || account.id;
        }

        return json({
          success: true,
          role: account.role,
          accountId: account.id,
          customerId,
          mustChangePin: Boolean(account.must_change_pin),
          token: session.access_token,
          session,
        });
      } catch (err: unknown) {
        console.error("API /api/auth/verify-pin error:", err);
        return json({ success: false, error: "Sign-in failed. Please try again." }, 500);
      }
    }

  // 3. Authentication: Get Active Session
  if (url.pathname === "/api/auth/session" && request.method === "GET") {
      const session = await getAuthenticatedSession(request);
      if (!session) return json({ authenticated: false });
      return json({
        authenticated: true,
        accountId: session.accountId,
        role: session.role,
        customerId: session.customerId,
      });
    }

    // 4. Authentication: Logout (the browser clears its Cloud session)
    // 4. Authentication: Logout (revokes server-side Cloud session when token provided)
    if (url.pathname === "/api/auth/logout" && request.method === "POST") {
      try {
        const authHeader = request.headers.get("authorization") || "";
        if (authHeader.startsWith("Bearer ")) {
          const token = authHeader.slice(7).trim();
          if (token) {
            await getAdminClient().auth.admin.signOut(token, "local").catch(() => { });
          }
        }
      } catch {
        // Ignore if session already expired
      }
      return json({ success: true, message: "Logged out successfully" });
    }

    // 5. Authentication: Change own PIN
    if (url.pathname === "/api/auth/update-pin" && request.method === "POST") {
      if (!checkRateLimit(`update_pin_${getClientIp(request)}`, 10, 60_000)) {
        return json({ success: false, error: "Too many requests. Please wait a minute." }, 429);
      }
      try {
        const session = await getAuthenticatedSession(request);
        if (!session) {
          return json({ success: false, error: "Unauthorized: Active session required" }, 401);
        }

        const body = (await request.json()) as { currentPin?: string; newPin?: string };
        const currentPin = String(body.currentPin || "").trim();
        const newPin = String(body.newPin || "").trim();

        if (!isValidPin(newPin)) {
          return json({ success: false, error: "New PIN must be exactly 6 numeric digits" }, 400);
        }

        const account = await findAccountById(session.accountId);
        if (!account) return json({ success: false, error: "Account not found" }, 404);

        const check = isValidPin(currentPin) ? await signInAccountWithPin(account, currentPin) : null;
        if (!check) return json({ success: false, error: "Current PIN is incorrect" }, 400);

        await setAccountPin(account, newPin);
        await createServerSupabaseClient()
          .from("accounts")
          .update({
            must_change_pin: false,
            failed_attempts: 0,
            locked_until: null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", session.accountId);

        return json({ success: true, message: "PIN updated successfully" });
      } catch (err: unknown) {
        console.error("API /api/auth/update-pin error:", err);
        return json({ success: false, error: "Could not update PIN. Please try again." }, 500);
      }
    }

    // 5b. Admin: set a new PIN for another account (creates its sign-in if needed)
    if (url.pathname === "/api/admin/reset-pin" && request.method === "POST") {
      try {
        const session = await getAuthenticatedSession(request);
        if (!session || (session.role !== "admin" && session.role !== "master_admin")) {
          return json({ success: false, error: "Forbidden: Admin privilege required" }, 403);
        }
        const body = (await request.json()) as { accountId?: string; newPin?: string };
        const newPin = String(body.newPin || "").trim();
        if (!isValidPin(newPin)) {
          return json({ success: false, error: "New PIN must be exactly 6 numeric digits" }, 400);
        }
        const target = await findAccountById(String(body.accountId || ""));
        if (!target) return json({ success: false, error: "Target account not found" }, 404);
        if (session.role === "admin" && target.role !== "customer") {
          return json(
            { success: false, error: "Unauthorized: Store Admins can only reset customer PINs" },
            403,
          );
        }

        await setAccountPin(target, newPin);
        await createServerSupabaseClient()
          .from("accounts")
          .update({
            must_change_pin: true,
            failed_attempts: 0,
            locked_until: null,
            status: target.status === "locked" ? "active" : target.status,
            updated_at: new Date().toISOString(),
          })
          .eq("id", target.id);
        await createServerSupabaseClient().from("audit_logs").insert({
          actor: session.accountId,
          actor_role: session.role,
          target_account_id: target.id,
          action: `Admin-assisted PIN reset for ${target.id}`,
        });
        return json({ success: true });
      } catch (err: unknown) {
        console.error("API /api/admin/reset-pin error:", err);
        return json({ success: false, error: (err as Error).message }, 500);
      }
    }

    // 5c. Master Admin: create an account with an initial PIN
    if (url.pathname === "/api/admin/accounts" && request.method === "POST") {
      try {
        const session = await getAuthenticatedSession(request);
        if (!session || (session.role !== "admin" && session.role !== "master_admin")) {
          return json({ success: false, error: "Forbidden: Admin privilege required" }, 403);
        }
        const body = (await request.json()) as {
          id?: string;
          mobile?: string;
          name?: string;
          role?: AppRole;
          initialPin?: string;
          customerId?: string;
        };
        const id = String(body.id || "").trim().toLowerCase();
        const mobile = String(body.mobile || "").replace(/\D/g, "").slice(-10);
        const name = String(body.name || "").trim().slice(0, 120);
        const role: AppRole =
          body.role === "admin" || body.role === "master_admin" ? body.role : "customer";
        const initialPin = String(body.initialPin || "").trim();

        if (session.role !== "master_admin" && role !== "customer") {
          return json({ success: false, error: "Only Master Admin can create staff accounts" }, 403);
        }
        if (!/^[a-z0-9_.-]{2,64}$/.test(id)) {
          return json({ success: false, error: "Account ID must be 2–64 letters, numbers or _ . -" }, 400);
        }
        if (mobile.length !== 10) {
          return json({ success: false, error: "A valid 10-digit mobile number is required" }, 400);
        }
        if (!name) return json({ success: false, error: "Name is required" }, 400);
        if (!isValidPin(initialPin)) {
          return json({ success: false, error: "Initial PIN must be exactly 6 numeric digits." }, 400);
        }

        const supabase = createServerSupabaseClient();
        const { data: clash } = await supabase
          .from("accounts")
          .select("id, mobile")
          .or(`id.eq.${id},mobile.eq.${mobile}`)
          .limit(1);
        if (clash && clash.length > 0) {
          const c = clash[0] as { id: string; mobile: string };
          return json(
            {
              success: false,
              error:
                c.id === id
                  ? `Account ID '${id}' is already taken.`
                  : `Mobile number '${mobile}' is already registered to an account.`,
            },
            409,
          );
        }

        const row = {
          id,
          mobile,
          name,
          role,
          status: "active" as const,
          must_change_pin: true,
          customer_id: role === "customer" && body.customerId ? body.customerId : null,
        };
        const { error: insErr } = await supabase.from("accounts").insert(row);
        if (insErr) return json({ success: false, error: insErr.message }, 400);

        const account = (await findAccountById(id)) as AccountRow;
        await provisionAuthUser(account, initialPin);
        await supabase.from("audit_logs").insert({
          actor: session.accountId,
          actor_role: session.role,
          target_account_id: id,
          action: `New account created: ${id} (${role})`,
        });
        return json({ success: true, id });
      } catch (err: unknown) {
        console.error("API /api/admin/accounts error:", err);
        return json({ success: false, error: (err as Error).message }, 500);
      }
    }

    // 5e. Master Admin: delete an account with confirmation and safeguard checks
    if (url.pathname === "/api/admin/accounts/delete" && request.method === "POST") {
      try {
        const session = await getAuthenticatedSession(request);
        if (!session || (session.role !== "admin" && session.role !== "master_admin")) {
          return json({ success: false, error: "Forbidden: Admin privilege required" }, 403);
        }
        const body = (await request.json()) as { accountId?: string };
        const accountId = String(body.accountId || "").trim().toLowerCase();
        if (!accountId) return json({ success: false, error: "Account ID is required" }, 400);

        if (session.accountId === accountId) {
          return json({ success: false, error: "Cannot delete your own active account" }, 400);
        }

        const supabase = createServerSupabaseClient();
        const { data: targetAccount } = await supabase
          .from("accounts")
          .select("id, role, auth_user_id, name")
          .eq("id", accountId)
          .maybeSingle();

        if (!targetAccount) return json({ success: false, error: "Account not found" }, 404);

        if (targetAccount.role === "master_admin") {
          if (session.role !== "master_admin") {
            return json({ success: false, error: "Forbidden: Only Master Admin can manage master admin accounts" }, 403);
          }
          const { data: masterAdmins } = await supabase
            .from("accounts")
            .select("id")
            .eq("role", "master_admin");
          if ((masterAdmins || []).length <= 1) {
            return json({ success: false, error: "Cannot delete the sole Master Admin account" }, 400);
          }
        }

        if (targetAccount.auth_user_id) {
          try {
            await supabase.auth.admin.deleteUser(targetAccount.auth_user_id);
          } catch (authDelErr) {
            console.warn("Notice delete auth user:", authDelErr);
          }
        }

        const { error: delErr } = await supabase.from("accounts").delete().eq("id", accountId);
        if (delErr) return json({ success: false, error: delErr.message }, 500);

        await supabase.from("audit_logs").insert({
          actor: session.accountId,
          actor_role: session.role,
          target_account_id: accountId,
          action: `Account deleted: ${accountId} (${targetAccount.name})`,
        });

        return json({ success: true });
      } catch (err: unknown) {
        console.error("API /api/admin/accounts/delete error:", err);
        return json({ success: false, error: (err as Error).message }, 500);
      }
    }

    // 5d. Master Admin: change an account's role (saved in the database before success is reported)
    if (url.pathname === "/api/admin/account-role" && request.method === "POST") {
      try {
        const session = await getAuthenticatedSession(request);
        if (!session) return json({ success: false, error: "Please sign in again." }, 401);
        if (session.role !== "master_admin") {
          return json({ success: false, error: "Forbidden: Master Admin privilege required" }, 403);
        }
        const body = (await request.json()) as { accountId?: string; role?: AppRole };
        const role = body.role;
        if (role !== "customer" && role !== "admin" && role !== "master_admin") {
          return json({ success: false, error: "Invalid role" }, 400);
        }
        const target = await findAccountById(String(body.accountId || ""));
        if (!target) return json({ success: false, error: "Account not found" }, 404);
        if (target.role === role) {
          return json({ success: true, account: publicAccount(target) });
        }

        const supabase = createServerSupabaseClient();
        if (target.role === "master_admin" && role !== "master_admin") {
          const others = await countOtherActiveMasterAdmins(target.id);
          if (others === 0) {
            return json(
              {
                success: false,
                error: "Security restriction: Cannot demote the last active Master Admin account.",
              },
              400,
            );
          }
        }

        const { data: updated, error: updErr } = await supabase
          .from("accounts")
          .update({ role, updated_at: new Date().toISOString() })
          .eq("id", target.id)
          .select(PUBLIC_ACCOUNT_COLUMNS)
          .single();
        if (updErr || !updated) {
          return json({ success: false, error: updErr?.message || "Could not save the new role" }, 400);
        }
        // The database trigger keeps the permission table in step; this is a belt-and-braces resync.
        if (target.auth_user_id) await setUserRole(target.auth_user_id, role);
        await supabase.from("audit_logs").insert({
          actor: session.accountId,
          actor_role: session.role,
          target_account_id: target.id,
          action: `Role changed for ${target.id} from ${target.role} to ${role}`,
        });
        return json({ success: true, account: updated });
      } catch (err: unknown) {
        console.error("API /api/admin/account-role error:", err);
        return json({ success: false, error: (err as Error).message }, 500);
      }
    }

    // 5e. Admin: activate / disable / lock an account (enforced at sign-in and on every request)
    if (url.pathname === "/api/admin/account-status" && request.method === "POST") {
      try {
        const session = await getAuthenticatedSession(request);
        if (!session) return json({ success: false, error: "Please sign in again." }, 401);
        if (session.role !== "admin" && session.role !== "master_admin") {
          return json({ success: false, error: "Forbidden: Admin privilege required" }, 403);
        }
        const body = (await request.json()) as { accountId?: string; status?: string };
        const status = body.status;
        if (status !== "active" && status !== "disabled" && status !== "locked") {
          return json({ success: false, error: "Invalid status" }, 400);
        }
        const target = await findAccountById(String(body.accountId || ""));
        if (!target) return json({ success: false, error: "Account not found" }, 404);
        if (session.role === "admin" && target.role !== "customer") {
          return json({ success: false, error: "Only Master Admin can change staff accounts" }, 403);
        }
        if (target.id === session.accountId && status !== "active") {
          return json({ success: false, error: "You cannot disable or lock your own account." }, 400);
        }

        const supabase = createServerSupabaseClient();
        if (target.role === "master_admin" && status === "disabled") {
          const others = await countOtherActiveMasterAdmins(target.id);
          if (others === 0) {
            return json(
              {
                success: false,
                error: "Security restriction: Cannot disable the last active Master Admin account.",
              },
              400,
            );
          }
        }

        // Cut (or restore) sign-in first so a failed save never leaves a disabled user signed in.
        await setAccountBanned(target, status !== "active");
        const { data: updated, error: updErr } = await supabase
          .from("accounts")
          .update({
            status,
            failed_attempts: status === "active" ? 0 : target.failed_attempts,
            // A shop-applied lock has no end time: it lasts until someone activates the account.
            locked_until: null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", target.id)
          .select(PUBLIC_ACCOUNT_COLUMNS)
          .single();
        if (updErr || !updated) {
          await setAccountBanned(target, !accountCanUseSession(target)).catch(() => { });
          return json({ success: false, error: updErr?.message || "Could not save the new status" }, 400);
        }
        await supabase.from("audit_logs").insert({
          actor: session.accountId,
          actor_role: session.role,
          target_account_id: target.id,
          action: `Account status for ${target.id} changed to ${status}`,
        });
        return json({ success: true, account: updated });
      } catch (err: unknown) {
        console.error("API /api/admin/account-status error:", err);
        return json({ success: false, error: (err as Error).message }, 500);
      }
    }

    // 5f. Update an account's name / mobile (own account, or Master Admin; Store Admin for customers)
    if (url.pathname === "/api/admin/account-details" && request.method === "POST") {
      try {
        const session = await getAuthenticatedSession(request);
        if (!session) return json({ success: false, error: "Please sign in again." }, 401);
        const body = (await request.json()) as { accountId?: string; name?: string; mobile?: string };
        const target = await findAccountById(String(body.accountId || ""));
        if (!target) return json({ success: false, error: "Account not found" }, 404);
        const isSelf = target.id === session.accountId;
        const allowed =
          isSelf ||
          session.role === "master_admin" ||
          (session.role === "admin" && target.role === "customer");
        if (!allowed) return json({ success: false, error: "Forbidden" }, 403);

        const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
        if (body.name !== undefined) {
          const name = String(body.name).trim().slice(0, 120);
          if (!name) return json({ success: false, error: "Name is required" }, 400);
          update["name"] = name;
        }
        if (body.mobile !== undefined) {
          const mobile = String(body.mobile).replace(/\D/g, "");
          if (mobile.length !== 10) {
            return json({ success: false, error: "A valid 10-digit mobile number is required" }, 400);
          }
          if (mobile !== target.mobile) {
            const supabaseCheck = createServerSupabaseClient();
            const { data: clash } = await supabaseCheck
              .from("accounts")
              .select("id")
              .eq("mobile", mobile)
              .neq("id", target.id)
              .limit(1);
            if (clash && clash.length > 0) {
              return json(
                { success: false, error: `Mobile '${mobile}' is already assigned to another account.` },
                409,
              );
            }
          }
          update["mobile"] = mobile;
        }

        const supabase = createServerSupabaseClient();
        const { data: updated, error: updErr } = await supabase
          .from("accounts")
          .update(update)
          .eq("id", target.id)
          .select(PUBLIC_ACCOUNT_COLUMNS)
          .single();
        if (updErr || !updated) {
          return json({ success: false, error: updErr?.message || "Could not save details" }, 400);
        }
        await supabase.from("audit_logs").insert({
          actor: session.accountId,
          actor_role: session.role,
          target_account_id: target.id,
          action: `Account details updated for ${target.id}`,
        });
        return json({ success: true, account: updated });
      } catch (err: unknown) {
        console.error("API /api/admin/account-details error:", err);
        return json({ success: false, error: (err as Error).message }, 500);
      }
    }

    // 2. Razorpay Order Creation (₹20 default)
    if (url.pathname === "/api/razorpay/create-order" && request.method === "POST") {
      try {
        const body = (await request.json()) as {
          customerId?: string;
          amount?: number;
          purpose?: string;
          planCode?: string;
        };
        const accessDenied = await requireCustomerAccess(request, body.customerId);
        if (accessDenied) return accessDenied;

        const currentBillingPeriod = getCurrentBillingPeriodIST();
        const supabase = createServerSupabaseClient();
        if (supabase && body.customerId) {
          // Enforce strict one payment per month rule before order creation
          const { data: existingPayment } = await supabase
            .from("payments")
            .select("id, billing_period, status, created_at, purpose")
            .eq("customer_id", body.customerId)
            .eq("status", "paid")
            .limit(10);

          const hasPaidCurrentMonth = existingPayment?.some((p: any) => {
            const isMembership = !p.purpose || p.purpose.includes("Membership");
            if (!isMembership) return false;
            if (p.billing_period === currentBillingPeriod) return true;
            if (p.created_at) {
              const pPeriod = getCurrentBillingPeriodIST(new Date(p.created_at));
              if (pPeriod === currentBillingPeriod) return true;
            }
            return false;
          });

          if (hasPaidCurrentMonth) {
            return new Response(
              JSON.stringify({
                success: false,
                error: `Customer already has an active, paid membership for billing month ${currentBillingPeriod}. Only one payment per month is permitted.`,
                billingPeriod: currentBillingPeriod,
                alreadyPaid: true,
              }),
              { status: 409, headers: { "content-type": "application/json" } },
            );
          }
        }

        const keyId = (process.env["RAZORPAY_KEY_ID"] || process.env["VITE_RAZORPAY_KEY_ID"]);
        const keySecret = process.env["RAZORPAY_KEY_SECRET"];

        const amountINR = body.amount && body.amount > 0 ? body.amount : 20;
        const amountPaise = Math.round(amountINR * 100);

        if (!keyId || !keySecret || keyId.includes("yourKeyId")) {
          return new Response(
            JSON.stringify({
              success: false,
              simulation: true,
              amount: amountINR,
              message: "Razorpay live keys not configured. Simulation mode active.",
            }),
            { headers: { "content-type": "application/json" } },
          );
        }

        // Create official Razorpay Order via REST API
        const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
        const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
          method: "POST",
          headers: {
            Authorization: `Basic ${basicAuth}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount: amountPaise,
            currency: "INR",
            receipt: `rcpt_${Date.now().toString().slice(-8)}`,
            notes: {
              customerId: body.customerId || "anonymous",
              purpose: body.purpose || `NR OPTICALS Care Plus Membership (₹${amountINR}/mo)`,
              planCode: body.planCode || "opticare_monthly_20",
            },
          }),
        });

        if (!rzpRes.ok) {
          const errText = await rzpRes.text();
          console.error("Razorpay order creation failed:", errText);
          return new Response(
            JSON.stringify({
              success: false,
              error: `Razorpay error: ${rzpRes.statusText}`,
              details: errText,
            }),
            { status: 502, headers: { "content-type": "application/json" } },
          );
        }

        const orderData = (await rzpRes.json()) as { id: string; amount: number; currency: string };
        return new Response(
          JSON.stringify({
            success: true,
            orderId: orderData.id,
            amount: orderData.amount,
            currency: orderData.currency,
            keyId,
          }),
          { headers: { "content-type": "application/json" } },
        );
      } catch (err: unknown) {
        console.error("API /api/razorpay/create-order error:", err);
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // 3. Razorpay Recurring Subscription Creation (Dynamic Price from shop_settings)
    if (url.pathname === "/api/razorpay/create-subscription" && request.method === "POST") {
      try {
        const body = (await request.json()) as {
          customerId: string;
          planId?: string;
          totalCount?: number;
        };
        const accessDenied = await requireCustomerAccess(request, body.customerId);
        if (accessDenied) return accessDenied;

        const currentBillingPeriod = getCurrentBillingPeriodIST();
        const supabase = createServerSupabaseClient();
        if (supabase && body.customerId) {
          // Enforce strict one payment per month rule before subscription creation
          const { data: existingPayment } = await supabase
            .from("payments")
            .select("id, billing_period, status, created_at, purpose")
            .eq("customer_id", body.customerId)
            .eq("status", "paid")
            .limit(10);

          const hasPaidCurrentMonth = existingPayment?.some((p: any) => {
            const isMembership = !p.purpose || p.purpose.includes("Membership");
            if (!isMembership) return false;
            if (p.billing_period === currentBillingPeriod) return true;
            if (p.created_at) {
              const pPeriod = getCurrentBillingPeriodIST(new Date(p.created_at));
              if (pPeriod === currentBillingPeriod) return true;
            }
            return false;
          });

          if (hasPaidCurrentMonth) {
            return new Response(
              JSON.stringify({
                success: false,
                error: `Customer already has an active, paid membership for billing month ${currentBillingPeriod}. Only one payment per month is permitted.`,
                billingPeriod: currentBillingPeriod,
                alreadyPaid: true,
              }),
              { status: 409, headers: { "content-type": "application/json" } },
            );
          }
        }

        const keyId = (process.env["RAZORPAY_KEY_ID"] || process.env["VITE_RAZORPAY_KEY_ID"]);
        const keySecret = process.env["RAZORPAY_KEY_SECRET"];

        let activePrice = 20;
        if (supabase) {
          const { data: setRow } = await supabase
            .from("shop_settings")
            .select("membership_price")
            .limit(1)
            .maybeSingle();
          if (setRow?.membership_price) {
            activePrice = Number(setRow.membership_price);
          }
        }
        const amountPaise = Math.round(activePrice * 100);

        const isProd = process.env["NODE_ENV"] === "production" && !process.env["VITEST"];
        if (!keyId || !keySecret || keyId.includes("yourKeyId")) {
          if (isProd) {
            return new Response(
              JSON.stringify({
                success: false,
                error: "Razorpay payment credentials are not configured on server",
              }),
              { status: 503, headers: { "content-type": "application/json" } },
            );
          }
          return new Response(
            JSON.stringify({
              success: true,
              simulation: true,
              subscriptionId: `sub_sim_${Date.now()}`,
              planId: `plan_opticare_${activePrice}`,
              status: "created",
              amount: activePrice,
              message: "Razorpay live keys not configured. Simulation mode active.",
            }),
            { headers: { "content-type": "application/json" } },
          );
        }

        const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

        // Verify or retrieve active Plan
        let planId = body.planId;
        if (!planId) {
          const plansRes = await fetch("https://api.razorpay.com/v1/plans?count=10", {
            headers: { Authorization: `Basic ${basicAuth}` },
          });

          if (plansRes.ok) {
            const plansData = (await plansRes.json()) as {
              items: Array<{ id: string; item: { amount: number; name: string } }>;
            };
            const foundPlan = plansData.items.find(
              (p) =>
                p.item.amount === amountPaise &&
                (p.item.name.includes("NR OPTICALS") || p.item.name.includes("NR OPTICALS")),
            );
            if (foundPlan) {
              planId = foundPlan.id;
            }

            if (!planId) {
              const createPlanRes = await fetch("https://api.razorpay.com/v1/plans", {
                method: "POST",
                headers: {
                  Authorization: `Basic ${basicAuth}`,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  period: "monthly",
                  interval: 1,
                  item: {
                    name: `NR OPTICALS Care Plus Membership (₹${activePrice}/mo)`,
                    amount: amountPaise,
                    currency: "INR",
                    description:
                      "Monthly recurring optical wellness and preventive eye care membership",
                  },
                }),
              });
              if (createPlanRes.ok) {
                const newPlan = (await createPlanRes.json()) as { id: string };
                planId = newPlan.id;
              } else {
                planId = "plan_TzJlnOb2zuL6FX";
              }
            }
          }
        }

        // Create official Razorpay recurring subscription
        const subRes = await fetch("https://api.razorpay.com/v1/subscriptions", {
          method: "POST",
          headers: {
            Authorization: `Basic ${basicAuth}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            plan_id: planId,
            total_count: body.totalCount || 36,
            quantity: 1,
            customer_notify: 1,
            notes: {
              customerId: body.customerId,
              service: "Care Plus Membership",
              priceInr: activePrice,
            },
          }),
        });

        if (!subRes.ok) {
          const errText = await subRes.text();
          console.warn("Razorpay subscription API notice:", errText);
          if (isProd) {
            return new Response(
              JSON.stringify({
                success: false,
                error: `Razorpay subscription creation failed: ${subRes.statusText}`,
                details: errText,
              }),
              { status: 502, headers: { "content-type": "application/json" } },
            );
          }
          return new Response(
            JSON.stringify({
              success: true,
              simulation: true,
              subscriptionId: `sub_sim_${Date.now()}`,
              planId: planId || `plan_opticare_${activePrice}`,
              status: "created",
              amount: activePrice,
              keyId,
            }),
            { headers: { "content-type": "application/json" } },
          );
        }

        const subData = (await subRes.json()) as { id: string; plan_id: string; status: string };

        // Record in Supabase if service role configured
        if (supabase && body.customerId) {
          await supabase.from("subscriptions").upsert({
            customer_id: body.customerId,
            provider_subscription_id: subData.id,
            plan_name: "Care Plus Membership",
            price_inr: activePrice,
            status: "pending_auth",
            started_at: new Date().toISOString(),
            next_billing_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          });
        }

        return new Response(
          JSON.stringify({
            success: true,
            subscriptionId: subData.id,
            planId: subData.plan_id,
            status: subData.status,
            amount: activePrice,
            keyId,
          }),
          { headers: { "content-type": "application/json" } },
        );
      } catch (err: unknown) {
        console.error("API /api/razorpay/create-subscription error:", err);
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // 4. Verify Payment & Signature (Supports Orders AND Subscriptions) + Automatic Partner Distribution
    if (url.pathname === "/api/razorpay/verify-payment" && request.method === "POST") {
      try {
        const body = (await request.json()) as {
          razorpay_payment_id: string;
          razorpay_order_id?: string;
          razorpay_subscription_id?: string;
          razorpay_signature: string;
          customerId: string;
          amount?: number;
          purpose?: string;
        };

        const keySecret = process.env["RAZORPAY_KEY_SECRET"];
        if (!keySecret) {
          return new Response(
            JSON.stringify({ success: false, error: "Server missing Razorpay Secret Key" }),
            { status: 500, headers: { "content-type": "application/json" } },
          );
        }

        let generatedSignature = "";
        if (body.razorpay_subscription_id) {
          generatedSignature = crypto
            .createHmac("sha256", keySecret)
            .update(`${body.razorpay_payment_id}|${body.razorpay_subscription_id}`)
            .digest("hex");
        } else if (body.razorpay_order_id) {
          generatedSignature = crypto
            .createHmac("sha256", keySecret)
            .update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`)
            .digest("hex");
        } else {
          return new Response(
            JSON.stringify({
              success: false,
              error: "Neither order_id nor subscription_id provided for verification",
            }),
            { status: 400, headers: { "content-type": "application/json" } },
          );
        }

        if (!timingSafeEqualStr(generatedSignature, body.razorpay_signature)) {
          console.error("Payment signature verification failed for:", body.razorpay_payment_id);
          return new Response(
            JSON.stringify({
              success: false,
              error: "Invalid payment signature / Invalid cryptographic payment signature",
            }),
            { status: 400, headers: { "content-type": "application/json" } },
          );
        }

        const supabase = createServerSupabaseClient();
        let expectedPrice = 20;
        if (supabase) {
          const { data: setRow } = await supabase
            .from("shop_settings")
            .select("membership_price")
            .limit(1)
            .maybeSingle();
          if (setRow?.membership_price) {
            expectedPrice = Number(setRow.membership_price);
          }
        }
        // Server-verified amount: Never trust browser-provided amount (M2)
        const amount = expectedPrice;

        let paymentRowId: string | null = null;
        const currentBillingPeriod = getCurrentBillingPeriodIST();

        if (supabase && body.customerId) {
          // Persistent Idempotency: Avoid duplicate payment insertions, distributions or unique constraint collision
          const { data: existingPayment } = await supabase
            .from("payments")
            .select("id, status, amount_inr, billing_period")
            .eq("provider_payment_id", body.razorpay_payment_id)
            .maybeSingle();

          if (existingPayment) {
            return new Response(
              JSON.stringify({
                success: true,
                verified: true,
                idempotent: true,
                paymentId: body.razorpay_payment_id,
                subscriptionId: body.razorpay_subscription_id,
                status: "active",
                price: existingPayment.amount_inr || 20,
                nextBillingAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                message: "Payment signature already verified and processed (idempotent).",
              }),
              { headers: { "content-type": "application/json" } },
            );
          }

          // Resolve canonical customer UUID in case an account ID or mobile was passed
          let targetSubCustomerId = body.customerId;
          try {
            const { data: matchedAcc } = await supabase
              .from("accounts")
              .select("customer_id")
              .or(`id.eq.${body.customerId},mobile.eq.${body.customerId}`)
              .maybeSingle();
            if (matchedAcc?.customer_id) {
              targetSubCustomerId = matchedAcc.customer_id;
            }
          } catch {
            // fallback to body.customerId
          }

          // Strict One Payment per Month Guard: Check if another payment was already completed for current period
          const { data: paidMonthRows } = await supabase
            .from("payments")
            .select("id, billing_period, status, created_at, purpose")
            .or(`customer_id.eq.${targetSubCustomerId},customer_id.eq.${body.customerId}`)
            .eq("status", "paid")
            .limit(10);

          const alreadyPaidThisMonth = paidMonthRows?.some((p: any) => {
            const isMembership = !p.purpose || p.purpose.includes("Membership");
            if (!isMembership) return false;
            if (p.billing_period === currentBillingPeriod) return true;
            if (
              p.created_at &&
              getCurrentBillingPeriodIST(new Date(p.created_at)) === currentBillingPeriod
            )
              return true;
            return false;
          });

          if (alreadyPaidThisMonth) {
            return new Response(
              JSON.stringify({
                success: false,
                error: `Customer already has an active, paid membership for billing month ${currentBillingPeriod}. Only one payment per month is permitted.`,
                billingPeriod: currentBillingPeriod,
                alreadyPaid: true,
              }),
              { status: 409, headers: { "content-type": "application/json" } },
            );
          }

          const { data: payRow, error: payInsertErr } = await supabase
            .from("payments")
            .insert({
              customer_id: targetSubCustomerId,
              amount_inr: amount,
              purpose: body.purpose || "NR OPTICALS Care Plus Membership (₹20/mo)",
              billing_period: currentBillingPeriod,
              status: "paid",
              provider_payment_id: body.razorpay_payment_id,
              reference: `PAY-${Date.now().toString().slice(-6)}`,
              method: body.razorpay_subscription_id ? "Razorpay AutoPay" : "Razorpay Checkout",
              receipt_number: `REC-${Date.now().toString().slice(-8)}`,
            })
            .select("id")
            .single();

          if (payInsertErr) {
            // Catch PostgreSQL unique constraint 23505 (idx_payments_one_per_customer_month)
            if ((payInsertErr as { code?: string }).code === "23505") {
              return new Response(
                JSON.stringify({
                  success: false,
                  error: `Customer already has an active, paid membership for billing month ${currentBillingPeriod}. Only one payment per month is permitted.`,
                  billingPeriod: currentBillingPeriod,
                  alreadyPaid: true,
                }),
                { status: 409, headers: { "content-type": "application/json" } },
              );
            }
            throw payInsertErr;
          }

          if (payRow) paymentRowId = payRow.id;

          // Robust subscription resolution:
          // 1. Try matching by provider_subscription_id
          let matchedSubId: string | null = null;
          if (body.razorpay_subscription_id) {
            const { data: subByProv } = await supabase
              .from("subscriptions")
              .select("id")
              .eq("provider_subscription_id", body.razorpay_subscription_id)
              .limit(1);
            if (subByProv && subByProv.length > 0) {
              matchedSubId = subByProv[0].id;
            }
          }

          // 2. If not matched, query latest subscription for this customer
          if (!matchedSubId) {
            const { data: subByCust } = await supabase
              .from("subscriptions")
              .select("id")
              .or(`customer_id.eq.${targetSubCustomerId},customer_id.eq.${body.customerId}`)
              .order("created_at", { ascending: false })
              .limit(1);
            if (subByCust && subByCust.length > 0) {
              matchedSubId = subByCust[0].id;
            }
          }

          const nowIso = new Date().toISOString();
          const nextBillingIso = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

          if (matchedSubId) {
            await supabase
              .from("subscriptions")
              .update({
                status: "active",
                provider_subscription_id: body.razorpay_subscription_id || null,
                price_inr: 20,
                plan_name: "Care Plus Membership",
                started_at: nowIso,
                activated_at: nowIso,
                next_billing_at: nextBillingIso,
                updated_at: nowIso,
              })
              .eq("id", matchedSubId);

            // Archive / cancel any stale duplicate pending_auth subscriptions for this customer
            await supabase
              .from("subscriptions")
              .update({
                status: "cancelled",
                updated_at: nowIso,
              })
              .or(`customer_id.eq.${targetSubCustomerId},customer_id.eq.${body.customerId}`)
              .neq("id", matchedSubId)
              .eq("status", "pending_auth");
          } else {
            const { data: newSub } = await supabase
              .from("subscriptions")
              .insert({
                customer_id: targetSubCustomerId,
                status: "active",
                price_inr: 20,
                plan_name: "Care Plus Membership",
                provider_subscription_id: body.razorpay_subscription_id || null,
                started_at: nowIso,
                activated_at: nowIso,
                next_billing_at: nextBillingIso,
                updated_at: nowIso,
              })
              .select("id")
              .single();
            if (newSub?.id) {
              matchedSubId = newSub.id;
            }
          }

          // Link subscription_id to payment row
          if (paymentRowId && matchedSubId) {
            await supabase
              .from("payments")
              .update({ subscription_id: matchedSubId })
              .eq("id", paymentRowId);
          }

          // Record Partnership Allocation: ₹2 Developer, ₹2 Doctor, Remaining Optical Owner
          const partnerShares = calculatePartnerShare(amount);
          await supabase.from("partner_distributions").insert({
            payment_id: paymentRowId,
            gross_amount: partnerShares.grossAmount,
            gateway_fee: partnerShares.gatewayFee,
            tax_deductions: partnerShares.taxDeductions,
            net_distributable: partnerShares.netDistributable,
            developer_share: partnerShares.developerShare,
            doctor_share: partnerShares.doctorShare,
            optical_owner_share: partnerShares.opticalOwnerShare,
            status: "allocated",
            notes: "Allocated automatically upon verified payment.",
          });
        }

        return new Response(
          JSON.stringify({
            success: true,
            verified: true,
            paymentId: body.razorpay_payment_id,
            subscriptionId: body.razorpay_subscription_id,
            status: "active",
            price: 20,
            nextBillingAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
            message: "Payment signature verified and membership activated at ₹20/month.",
          }),
          { headers: { "content-type": "application/json" } },
        );
      } catch (err: unknown) {
        console.error("API /api/razorpay/verify-payment error:", err);
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // 5. Cancel Subscription
    if (url.pathname === "/api/razorpay/cancel-subscription" && request.method === "POST") {
      try {
        const body = (await request.json()) as {
          subscriptionId: string;
          customerId: string;
          reason?: string;
        };
        const accessDenied = await requireCustomerAccess(request, body.customerId);
        if (accessDenied) return accessDenied;

        const keyId = (process.env["RAZORPAY_KEY_ID"] || process.env["VITE_RAZORPAY_KEY_ID"]);
        const keySecret = process.env["RAZORPAY_KEY_SECRET"];

        if (
          keyId &&
          keySecret &&
          !keyId.includes("yourKeyId") &&
          !body.subscriptionId?.startsWith("sub_test") &&
          !body.subscriptionId?.startsWith("sub_sim") &&
          !body.subscriptionId?.includes("mock")
        ) {
          const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
          await fetch(`https://api.razorpay.com/v1/subscriptions/${body.subscriptionId}/cancel`, {
            method: "POST",
            headers: {
              Authorization: `Basic ${basicAuth}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ cancel_at_cycle_end: 1 }),
          });
        }

        const supabase = createServerSupabaseClient();
        if (supabase && body.customerId) {
          await supabase
            .from("subscriptions")
            .update({
              status: "cancelled",
              cancelled_at: new Date().toISOString(),
              cancellation_reason: body.reason || "Cancelled by customer",
              updated_at: new Date().toISOString(),
            })
            .eq("customer_id", body.customerId);

          await supabase
            .from("customer_autopay_authorizations")
            .update({
              status: "cancelled",
              cancelled_at: new Date().toISOString(),
            })
            .eq("customer_id", body.customerId);
        }

        return new Response(
          JSON.stringify({
            success: true,
            status: "cancelled",
            message:
              "Subscription cancelled successfully. Benefits remain active until current cycle ends.",
          }),
          { headers: { "content-type": "application/json" } },
        );
      } catch (err: unknown) {
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // 5b. Customer Portal: In-App UPI AutoPay Cancellation Confirmation Request
    if (url.pathname === "/api/membership/cancel-request" && request.method === "POST") {
      try {
        const body = (await request.json()) as {
          customerId: string;
          upiApp?: string;
          reason?: string;
        };
        const accessDenied = await requireCustomerAccess(request, body.customerId);
        if (accessDenied) return accessDenied;

        const supabase = createServerSupabaseClient();
        const nowIso = new Date().toISOString();
        const upiApp = body.upiApp || "UPI App";
        const reason = body.reason || "Customer submitted UPI AutoPay mandate cancellation in UPI app";

        if (supabase && body.customerId) {
          await supabase
            .from("subscriptions")
            .update({
              status: "cancellation_pending",
              mandate_status: "cancellation_pending",
              cancellation_requested_at: nowIso,
              cancellation_source: "customer_portal",
              cancellation_reason: reason,
              upi_app: upiApp,
              updated_at: nowIso,
            })
            .eq("customer_id", body.customerId)
            .in("status", ["active", "past_due", "pending_auth"]);

          await supabase.from("subscription_events").insert({
            customer_id: body.customerId,
            event: `AutoPay cancellation submitted via ${upiApp}: ${reason}`,
            actor: "customer",
            date: nowIso.slice(0, 10),
          });

          await supabase.from("audit_logs").insert({
            actor: "Customer Portal",
            actor_role: "customer",
            action: `AutoPay cancellation submitted via ${upiApp}`,
            target_customer_id: body.customerId,
            details: reason,
          });
        }

        return json({
          success: true,
          status: "cancellation_pending",
          message: "Cancellation request recorded. Your Care Plus perks remain active until the end of your current prepaid billing cycle.",
        });
      } catch (err: unknown) {
        return json({ success: false, error: (err as Error).message }, 500);
      }
    }

    // 5c. Store & Shop Settings API (Authoritative Server Endpoint with Schema Resilience)
    if (url.pathname === "/api/settings") {
      const supabase = createServerSupabaseClient();
      if (request.method === "GET") {
        if (!supabase) return json({ success: false, error: "Database client unavailable" }, 500);
        const { data, error } = await supabase.from("shop_settings").select("*").limit(1).maybeSingle();
        if (error) return json({ success: false, error: error.message }, 500);
        return json({ success: true, settings: data });
      }

      if (request.method === "POST" || request.method === "PATCH") {
        const session = await getAuthenticatedSession(request);
        if (!session) {
          return json({ success: false, error: "Unauthorized: Authentication required" }, 401);
        }
        if (session.role !== "admin" && session.role !== "master_admin") {
          return json({ success: false, error: "Unauthorized: Admin or Master Admin role required" }, 403);
        }
        if (!supabase) return json({ success: false, error: "Database client unavailable" }, 500);

        try {
          const body = await request.json();
          const { data: existing } = await supabase.from("shop_settings").select("id").limit(1).maybeSingle();

          const payload: Record<string, unknown> = {
            updated_at: new Date().toISOString(),
          };

          const allowedFields = [
            "shop_name", "tagline", "address", "phone", "whatsapp", "email",
            "hours", "opening_time", "closing_time", "weekly_holiday", "map_query",
            "membership_price", "razorpay_key_id", "membership_terms",
            "lockout_threshold", "lockout_duration_minutes",
            "desktop_hero_image", "mobile_hero_image",
            "social_heading", "social_greeting", "social_subtitle",
            "social_columns", "social_platforms",
            "build_by_text", "build_by_brand", "build_by_url", "build_by_show",
          ];

          for (const f of allowedFields) {
            if (body[f] !== undefined) {
              payload[f] = body[f];
            }
          }

          let resultError: any = null;
          if (existing?.id) {
            const { error } = await supabase.from("shop_settings").update(payload).eq("id", existing.id);
            resultError = error;
          } else {
            const { error } = await supabase.from("shop_settings").insert(payload);
            resultError = error;
          }

          if (resultError) {
            console.warn("PostgREST schema cache reload notice:", resultError.message);
            try {
              const connStr = process.env["DATABASE_URL"] || "postgresql://postgres.mofgohnpnnlstfddemme:6nMJKsNBLf4GdJJG@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres";
              const postgres = (await import("postgres")).default;
              const sql = postgres(connStr, { ssl: "require" });
              await sql`NOTIFY pgrst, 'reload schema'`;
              await sql.end();
            } catch (notifyErr) {
              console.warn("Notice reload schema:", notifyErr);
            }
            // If unknown column in cache, strip and retry
            if (resultError.message?.includes("column") && resultError.message?.includes("schema cache")) {
              const match = resultError.message.match(/'([^']+)' column/);
              if (match && match[1]) {
                delete payload[match[1]];
                if (existing?.id) {
                  await supabase.from("shop_settings").update(payload).eq("id", existing.id);
                }
              }
            }
          }

          const { data: updated } = await supabase.from("shop_settings").select("*").limit(1).maybeSingle();
          return json({ success: true, settings: updated });
        } catch (err: unknown) {
          return json({ success: false, error: (err as Error).message }, 500);
        }
      }
    }

    // 6. Master Admin Exclusive: Subscription Price Modification
    if (url.pathname === "/api/admin/subscription-price" && request.method === "POST") {
      try {
        const rawText = await request.text();
        interface PriceBody {
          newPrice?: number;
          planCode?: string;
          effectiveDate?: string;
          reason?: string;
          actorRole?: string;
          userRole?: string;
          actorId?: string;
          userId?: string;
        }
        let body: PriceBody = {};
        try {
          body = JSON.parse(rawText) as PriceBody;
        } catch {
          /* ignore invalid JSON in body */
        }

        const claimedRole = request.headers.get("x-user-role") || body.actorRole || body.userRole;
        const claimedActorId = request.headers.get("x-user-id") || body.actorId || body.userId || "";

        // 1. Strict Role Filter: Explicit non-master_admin claims are rejected immediately
        if (claimedRole && claimedRole !== "master_admin") {
          console.warn(`Unauthorized pricing modification attempt by role: ${claimedRole}`);
          return new Response(
            JSON.stringify({
              success: false,
              error:
                "Unauthorized: Only Master Admin can modify subscription pricing. Only Master Admin has permission to modify prices.",
            }),
            { status: 403, headers: { "content-type": "application/json" } },
          );
        }

        // 2. Cryptographic and Database Identity Verification (C2 / H4)
        const session = await getAuthenticatedSession(request);
        let verifiedMasterAdmin = false;
        let effectiveUserId = "master_admin";

        if (session && session.role === "master_admin") {
          verifiedMasterAdmin = true;
          effectiveUserId = session.accountId;
        }

        if (!verifiedMasterAdmin) {
          console.warn("Unverified pricing modification attempt rejected (fail-closed)");
          return new Response(
            JSON.stringify({
              success: false,
              error:
                "Unauthorized: Only Master Admin can modify subscription pricing. Only Master Admin has permission to modify prices.",
            }),
            { status: 403, headers: { "content-type": "application/json" } },
          );
        }

        const userId = effectiveUserId;

        if (!body.newPrice || body.newPrice <= 0) {
          return new Response(
            JSON.stringify({ success: false, error: "Price must be a positive number" }),
            { status: 400, headers: { "content-type": "application/json" } },
          );
        }

        const supabase = createServerSupabaseClient();
        if (supabase) {
          const { data: currentSettings } = await supabase
            .from("shop_settings")
            .select("id, membership_price")
            .limit(1)
            .maybeSingle();

          const oldPrice = currentSettings?.membership_price || 20;

          if (!currentSettings?.id) {
            return json({ success: false, error: "Shop settings are missing. Please save shop settings first." }, 400);
          }
          const { error: priceErr } = await supabase
            .from("shop_settings")
            .update({
              membership_price: body.newPrice,
              updated_at: new Date().toISOString(),
            })
            .eq("id", currentSettings.id);
          if (priceErr) return json({ success: false, error: priceErr.message }, 400);

          const { error: planErr } = await supabase
            .from("membership_plans")
            .update({ amount_inr: body.newPrice })
            .eq("is_active", true);
          if (planErr) return json({ success: false, error: planErr.message }, 400);

          await supabase.from("pricing_history").insert({
            plan_code: body.planCode || "opticare_monthly_20",
            old_price: oldPrice,
            new_price: body.newPrice,
            effective_from: body.effectiveDate || new Date().toISOString().slice(0, 10),
            changed_by: userId,
            changed_by_role: "master_admin",
            reason: body.reason || "Master Admin price adjustment",
          });
        }

        return new Response(
          JSON.stringify({
            success: true,
            newPrice: body.newPrice,
            message: `Subscription price successfully updated to ₹${body.newPrice}/month.`,
          }),
          { headers: { "content-type": "application/json" } },
        );
      } catch (err: unknown) {
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // 7. Master Admin & Admin: Subscription Statistics (C2 Protected)
    if (url.pathname === "/api/admin/subscription-stats" && request.method === "GET") {
      try {
        const session = await getAuthenticatedSession(request);
        if (!session || !["admin", "master_admin"].includes(session.role)) {
          return new Response(
            JSON.stringify({ success: false, error: "Unauthorized: Admin or Master Admin only" }),
            { status: 403, headers: { "content-type": "application/json" } },
          );
        }

        const supabase = createServerSupabaseClient();
        if (!supabase) {
          return new Response(
            JSON.stringify({
              activeSubscribers: 0,
              mrr: 0,
              pastDueSubscribers: 0,
              activePrice: 20,
            }),
            { headers: { "content-type": "application/json" } },
          );
        }

        const [{ count: activeCount }, { count: pastDueCount }, { data: settings }] =
          await Promise.all([
            supabase
              .from("subscriptions")
              .select("*", { count: "exact", head: true })
              .eq("status", "active"),
            supabase
              .from("subscriptions")
              .select("*", { count: "exact", head: true })
              .eq("status", "past_due"),
            supabase.from("shop_settings").select("membership_price").single(),
          ]);

        const activePrice = settings?.membership_price || 20;
        const mrr = (activeCount || 0) * activePrice;

        return new Response(
          JSON.stringify({
            activeSubscribers: activeCount || 0,
            pastDueSubscribers: pastDueCount || 0,
            activePrice,
            mrr,
          }),
          { headers: { "content-type": "application/json" } },
        );
      } catch (err: unknown) {
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // 8. Master Admin Exclusive: Partnership Revenue Distribution Summary (C2 Protected)
    if (url.pathname === "/api/admin/partnership-stats" && request.method === "GET") {
      try {
        const session = await getAuthenticatedSession(request);
        if (!session || (session.role !== "master_admin" && session.role !== "admin")) {
          return new Response(
            JSON.stringify({ success: false, error: "Unauthorized: Admin privilege required" }),
            { status: 403, headers: { "content-type": "application/json" } },
          );
        }

        const supabase = createServerSupabaseClient();
        if (!supabase) {
          return new Response(
            JSON.stringify({
              totalCollections: 0,
              totalGatewayFees: 0,
              netDistributable: 0,
              developerTotal: 0,
              doctorTotal: 0,
              opticalOwnerTotal: 0,
              distributions: [],
              agreement: null,
            }),
            { headers: { "content-type": "application/json" } },
          );
        }

        const [{ data: distributions }, { data: agreement }] = await Promise.all([
          supabase
            .from("partner_distributions")
            .select("*")
            .order("created_at", { ascending: false }),
          supabase
            .from("partnership_agreement")
            .select("*")
            .eq("status", "active")
            .limit(1)
            .maybeSingle(),
        ]);

        let totalCollections = 0;
        let totalGatewayFees = 0;
        let netDistributable = 0;
        let developerTotal = 0;
        let doctorTotal = 0;
        let opticalOwnerTotal = 0;

        if (distributions) {
          for (const d of distributions) {
            totalCollections += Number(d.gross_amount || 0);
            totalGatewayFees += Number(d.gateway_fee || 0);
            netDistributable += Number(d.net_distributable || 0);
            developerTotal += Number(d.developer_share || 0);
            doctorTotal += Number(d.doctor_share || 0);
            opticalOwnerTotal += Number(d.optical_owner_share || 0);
          }
        }

        return new Response(
          JSON.stringify({
            success: true,
            totalCollections: Number(totalCollections.toFixed(2)),
            totalGatewayFees: Number(totalGatewayFees.toFixed(2)),
            netDistributable: Number(netDistributable.toFixed(2)),
            developerTotal: Number(developerTotal.toFixed(2)),
            doctorTotal: Number(doctorTotal.toFixed(2)),
            opticalOwnerTotal: Number(opticalOwnerTotal.toFixed(2)),
            distributions: distributions || [],
            agreement,
          }),
          { headers: { "content-type": "application/json" } },
        );
      } catch (err: unknown) {
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // 9. QR Customer Onboarding: Generate Single-Use Activation Token & QR Code (C2 Protected)
    if (url.pathname === "/api/customer/generate-activation-qr" && request.method === "POST") {
      try {
        const session = await getAuthenticatedSession(request);
        if (!session || !["admin", "master_admin"].includes(session.role)) {
          return new Response(
            JSON.stringify({
              success: false,
              error: "Unauthorized: Store Admin or Master Admin required to generate activation QR",
            }),
            { status: 403, headers: { "content-type": "application/json" } },
          );
        }

        const body = (await request.json()) as { customerId: string };
        if (!body.customerId) {
          return new Response(JSON.stringify({ success: false, error: "customerId is required" }), {
            status: 400,
            headers: { "content-type": "application/json" },
          });
        }

        const supabase = createServerSupabaseClient();
        if (supabase) {
          // Validate customer identity: customerId must exist in profiles or accounts
          const [{ data: prof }, { data: acc }] = await Promise.all([
            supabase.from("profiles").select("id").eq("id", body.customerId).maybeSingle(),
            supabase.from("accounts").select("id").eq("id", body.customerId).maybeSingle(),
          ]);
          if (!prof && !acc) {
            return new Response(
              JSON.stringify({ success: false, error: "Customer not found or invalid customer ID" }),
              { status: 404, headers: { "content-type": "application/json" } },
            );
          }
        }

        const rawToken = crypto.randomBytes(32).toString("hex");
        const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
        const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

        const appBaseUrl = resolveCanonicalAppUrl(url.origin);
        const activationUrl = `${appBaseUrl}/activate?token=${rawToken}`;
        const qrDataUrl = await QRCode.toDataURL(activationUrl, {
          width: 320,
          margin: 2,
          color: { dark: "#0f172a", light: "#ffffff" },
        });

        if (supabase) {
          await supabase.from("customer_activations").insert({
            customer_id: body.customerId,
            token_hash: tokenHash,
            raw_token_display: rawToken.slice(0, 8) + "...",
            status: "pending",
            expires_at: expiresAt,
          });
        }

        return new Response(
          JSON.stringify({
            success: true,
            customerId: body.customerId,
            activationUrl,
            qrDataUrl,
            expiresAt,
          }),
          { headers: { "content-type": "application/json" } },
        );
      } catch (err: unknown) {
        console.error("API /api/customer/generate-activation-qr error:", err);
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // 10. QR Customer Onboarding: Validate Activation Token or Customer UUID
    if (url.pathname === "/api/customer/validate-activation" && request.method === "POST") {
      if (!checkRateLimit(`validate_qr_${getClientIp(request)}`, 20, 60_000)) {
        return json({ valid: false, error: "Too many QR validation attempts. Please wait a minute." }, 429);
      }
      try {
        const body = (await request.json()) as { token: string };
        const rawInput = (body.token || "").trim();
        if (!rawInput) {
          return new Response(JSON.stringify({ valid: false, error: "Token is required" }), {
            status: 400,
            headers: { "content-type": "application/json" },
          });
        }

        const tokenHash = crypto.createHash("sha256").update(rawInput).digest("hex");
        let supabase: any = null;
        try {
          supabase = createServerSupabaseClient();
        } catch {
          supabase = null;
        }

        if (!supabase) {
          return new Response(
            JSON.stringify({
              valid: false,
              error: "Invalid activation QR code. Database service is unavailable or not configured.",
            }),
            { status: 404, headers: { "content-type": "application/json" } },
          );
        }

        let actRow: any = null;
        try {
          // 1. Check customer_activations table first
          const { data } = await supabase
            .from("customer_activations")
            .select("id, customer_id, status, expires_at")
            .eq("token_hash", tokenHash)
            .maybeSingle();
          actRow = data;
        } catch {
          return new Response(
            JSON.stringify({
              valid: false,
              error: "Invalid activation QR code. Database service is unavailable or not configured.",
            }),
            { status: 404, headers: { "content-type": "application/json" } },
          );
        }

        if (actRow) {
          if (actRow.status === "activated") {
            return new Response(
              JSON.stringify({
                valid: false,
                error: "This activation QR code has already been used. Please log in with your PIN.",
              }),
              { status: 400, headers: { "content-type": "application/json" } },
            );
          }

          if (new Date(actRow.expires_at).getTime() < Date.now()) {
            return new Response(
              JSON.stringify({
                valid: false,
                error:
                  "This activation QR code has expired. Please ask store admin to generate a new QR.",
              }),
              { status: 410, headers: { "content-type": "application/json" } },
            );
          }

          const { data: profile } = await supabase
            .from("profiles")
            .select("id, name, phone, email, city")
            .eq("id", actRow.customer_id)
            .maybeSingle();

          return new Response(
            JSON.stringify({
              valid: true,
              activationId: actRow.id,
              customer: profile || { id: actRow.customer_id, name: "Customer" },
            }),
            { headers: { "content-type": "application/json" } },
          );
        }

        // 2. Direct Customer Profile Fallback (supports customer UUID QR codes)
        const isUuidCandidate =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(rawInput);

        if (isUuidCandidate) {
          const { data: directProfile } = await supabase
            .from("profiles")
            .select("id, name, phone, email, city")
            .eq("id", rawInput)
            .maybeSingle();

          if (directProfile) {
            const { data: existingAccount } = await supabase
              .from("accounts")
              .select("id, auth_user_id, status")
              .eq("id", directProfile.id)
              .maybeSingle();

            if (existingAccount && existingAccount.auth_user_id) {
              return new Response(
                JSON.stringify({
                  valid: false,
                  error:
                    "This customer account has already been activated. Please log in with your 6-digit PIN.",
                }),
                { status: 400, headers: { "content-type": "application/json" } },
              );
            }

            return new Response(
              JSON.stringify({
                valid: true,
                activationId: `direct_${directProfile.id}`,
                customer: directProfile,
              }),
              { headers: { "content-type": "application/json" } },
            );
          }
        }

        return new Response(
          JSON.stringify({
            valid: false,
            error: "Invalid activation QR code. Please request a new one from store admin.",
          }),
          { status: 404, headers: { "content-type": "application/json" } },
        );
      } catch (err: unknown) {
        return new Response(JSON.stringify({ valid: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // 11. QR Customer Onboarding: Complete Activation (Set PIN, Accept Legal Agreements, Establish Session)
    if (url.pathname === "/api/customer/complete-activation" && request.method === "POST") {
      if (!checkRateLimit(`complete_qr_${getClientIp(request)}`, 10, 60_000)) {
        return json({ success: false, error: "Too many activation attempts. Please wait a minute." }, 429);
      }
      try {
        const body = (await request.json()) as {
          token: string;
          pin: string;
          consents: { terms: boolean; privacy: boolean; membership: boolean; autopay: boolean };
          marketingConsents?: { whatsapp: boolean; sms: boolean; email: boolean };
          deviceInfo?: string;
        };

        const rawInput = (body.token || "").trim();
        if (!rawInput || !body.pin || !/^\d{6}$/.test(body.pin)) {
          return new Response(
            JSON.stringify({ success: false, error: "Valid 6-digit PIN and token are required" }),
            { status: 400, headers: { "content-type": "application/json" } },
          );
        }

        if (!body.consents?.terms || !body.consents?.privacy || !body.consents?.membership) {
          return new Response(
            JSON.stringify({
              success: false,
              error: "Mandatory legal agreements must be accepted to activate service",
            }),
            { status: 400, headers: { "content-type": "application/json" } },
          );
        }

        const tokenHash = crypto.createHash("sha256").update(rawInput).digest("hex");
        const supabase = createServerSupabaseClient();
        if (!supabase) {
          return new Response(JSON.stringify({ success: false, error: "Database not configured" }), {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }

        let targetCustomerId = "";

        const { data: actRow } = await supabase
          .from("customer_activations")
          .select("id, customer_id, status, expires_at")
          .eq("token_hash", tokenHash)
          .maybeSingle();

        if (actRow) {
          if (actRow.status !== "pending") {
            return new Response(
              JSON.stringify({
                success: false,
                error: "Activation token is invalid or already used",
              }),
              { status: 400, headers: { "content-type": "application/json" } },
            );
          }

          // Atomic Single-Use Token Consumption
          const { data: consumedRows, error: consumeErr } = await supabase
            .from("customer_activations")
            .update({
              status: "activated",
              activated_at: new Date().toISOString(),
              device_info: body.deviceInfo || null,
            })
            .eq("id", actRow.id)
            .eq("status", "pending")
            .select("id");

          if (consumeErr || !consumedRows || consumedRows.length === 0) {
            return new Response(
              JSON.stringify({
                success: false,
                error: "Activation token is invalid or already used",
              }),
              { status: 400, headers: { "content-type": "application/json" } },
            );
          }

          targetCustomerId = actRow.customer_id;
        } else {
          // Fallback: Check if rawInput is direct profile ID
          const isUuidCandidate =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
              rawInput,
            );

          if (!isUuidCandidate) {
            return new Response(
              JSON.stringify({ success: false, error: "Invalid activation token or customer ID" }),
              { status: 404, headers: { "content-type": "application/json" } },
            );
          }

          const { data: directProfile } = await supabase
            .from("profiles")
            .select("id")
            .eq("id", rawInput)
            .maybeSingle();

          if (!directProfile) {
            return new Response(
              JSON.stringify({ success: false, error: "Invalid activation token or customer ID" }),
              { status: 404, headers: { "content-type": "application/json" } },
            );
          }

          const { data: existingAccount } = await supabase
            .from("accounts")
            .select("id, auth_user_id")
            .eq("id", directProfile.id)
            .maybeSingle();

          if (existingAccount && existingAccount.auth_user_id) {
            return new Response(
              JSON.stringify({
                success: false,
                error:
                  "This customer account has already been activated. Please log in with your PIN.",
              }),
              { status: 400, headers: { "content-type": "application/json" } },
            );
          }

          targetCustomerId = directProfile.id;
        }

        const { data: profile } = await supabase
          .from("profiles")
          .select("id, name, phone, email")
          .eq("id", targetCustomerId)
          .single();

        if (!profile) {
          return new Response(
            JSON.stringify({ success: false, error: "Customer profile not found" }),
            { status: 404, headers: { "content-type": "application/json" } },
          );
        }

        // Create or update the sign-in account, then set the chosen PIN in Cloud auth
        const mobile = profile.phone.replace(/\D/g, "").slice(-10);
        const { data: existingByMobile } = await supabase
          .from("accounts")
          .select("id")
          .eq("mobile", mobile)
          .maybeSingle();
        const accountId = existingByMobile?.id || profile.id;
        const { error: accErr } = await supabase.from("accounts").upsert({
          id: accountId,
          customer_id: profile.id,
          mobile,
          name: profile.name,
          role: "customer",
          status: "active",
          must_change_pin: false,
          failed_attempts: 0,
          locked_until: null,
          updated_at: new Date().toISOString(),
        });
        if (accErr) {
          return json({ success: false, error: `Could not create account: ${accErr.message}` }, 400);
        }
        const activatedAccount = (await findAccountById(accountId)) as AccountRow;
        if (activatedAccount.role !== "customer") {
          return json({ success: false, error: "This mobile number belongs to a staff account." }, 409);
        }
        await setAccountPin(activatedAccount, body.pin);
        const pinSession = await signInAccountWithPin(
          (await findAccountById(accountId)) as AccountRow,
          body.pin,
        );

        // Record immutable consent events for each mandatory legal agreement
        // Record immutable consent events for each mandatory legal agreement with actual document hashes
        const mandatoryDocs = [
          { id: "terms", type: "Terms and Conditions" },
          { id: "privacy", type: "Privacy Policy" },
          { id: "membership", type: "Membership Agreement" },
          { id: "autopay", type: "Subscription and AutoPay Policy" },
        ];

        const { data: legalDocs } = await supabase
          .from("legal_documents")
          .select("slug, document_type, version, content_hash")
          .in("slug", ["terms", "privacy", "membership", "autopay"]);

        const legalMap = new Map<
          string,
          { document_type: string; version: string; content_hash: string }
        >(
          (legalDocs || []).map((d: Record<string, unknown>) => [
            String(d["slug"]),
            d as unknown as { document_type: string; version: string; content_hash: string },
          ]),
        );

        for (const doc of mandatoryDocs) {
          const liveDoc = legalMap.get(doc.id);
          const docVersion = liveDoc?.version || "1.0";
          const docHash =
            liveDoc?.content_hash ||
            crypto.createHash("sha256").update(`${doc.type}_v1.0`).digest("hex");

          await supabase.from("customer_consent_events").insert({
            customer_id: profile.id,
            document_id: doc.id,
            document_type: liveDoc?.document_type || doc.type,
            document_version: docVersion,
            document_content_hash: docHash,
            action: "accepted",
            consent_status: "active",
            server_timestamp: new Date().toISOString(),
            acceptance_source: "qr_activation",
            user_agent: body.deviceInfo || null,
          });
        }

        // Record optional marketing preferences
        if (body.marketingConsents) {
          const channels: Array<"whatsapp" | "sms" | "email"> = ["whatsapp", "sms", "email"];
          for (const ch of channels) {
            const isConsented = Boolean(body.marketingConsents[ch]);
            await supabase.from("customer_marketing_consents").upsert({
              customer_id: profile.id,
              channel: ch,
              is_consented: isConsented,
              consent_source: "qr_onboarding",
              consented_at: isConsented ? new Date().toISOString() : null,
              withdrawn_at: !isConsented ? new Date().toISOString() : null,
            });
          }
        }

        return json({
          success: true,
          customerId: profile.id,
          accountId,
          role: "customer",
          name: profile.name,
          token: pinSession?.access_token || "",
          session: pinSession,
          message: "Account activated successfully. Your device session is now established.",
        });
      } catch (err: unknown) {
        console.error("API /api/customer/complete-activation error:", err);
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // 12. Legal Compliance: List All Published Legal Documents
    if (url.pathname === "/api/legal/documents" && request.method === "GET") {
      try {
        const supabase = createServerSupabaseClient();
        if (!supabase) {
          return new Response(JSON.stringify([]), {
            headers: { "content-type": "application/json" },
          });
        }

        const { data: docs } = await supabase
          .from("legal_documents")
          .select("id, document_type, title, slug, version, effective_date, published_at")
          .eq("status", "published")
          .order("title", { ascending: true });

        return new Response(JSON.stringify(docs || []), {
          headers: { "content-type": "application/json" },
        });
      } catch (err: unknown) {
        return new Response(JSON.stringify({ error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // 12b. Legal Compliance: List Customer DPDP Consent Audit Trail
    if (url.pathname === "/api/legal/consent-events" && request.method === "GET") {
      try {
        const session = await getAuthenticatedSession(request);
        if (!session || (session.role !== "master_admin" && session.role !== "admin")) {
          return new Response(
            JSON.stringify({ success: false, error: "Unauthorized: Admin privilege required" }),
            { status: 403, headers: { "content-type": "application/json" } },
          );
        }

        const supabase = createServerSupabaseClient();
        if (!supabase) {
          return new Response(JSON.stringify({ success: true, events: [] }), {
            headers: { "content-type": "application/json" },
          });
        }

        const { data: events, error } = await supabase
          .from("customer_consent_events")
          .select(`
          id,
          customer_id,
          document_id,
          document_type,
          document_version,
          document_content_hash,
          action,
          consent_status,
          server_timestamp,
          acceptance_source,
          ip_address,
          user_agent,
          created_at
        `)
          .order("created_at", { ascending: false })
          .limit(200);

        if (error) {
          console.warn("Could not query customer_consent_events:", error);
        }

        const customerIds = Array.from(
          new Set((events || []).map((e: any) => e.customer_id).filter(Boolean)),
        );
        let profilesMap: Record<string, { name?: string; phone?: string; age?: number }> = {};

        if (customerIds.length > 0) {
          const { data: profiles } = await supabase
            .from("profiles")
            .select("id, name, phone, age")
            .in("id", customerIds);

          if (profiles) {
            for (const p of profiles) {
              profilesMap[p.id] = p;
            }
          }
        }

        const enrichedEvents = (events || []).map((e: any) => {
          const profile = profilesMap[e.customer_id];
          return {
            ...e,
            customer_name: profile?.name || "Care Member",
            customer_phone: profile?.phone || "—",
            customer_age: profile?.age,
          };
        });

        return new Response(JSON.stringify({ success: true, events: enrichedEvents }), {
          headers: { "content-type": "application/json" },
        });
      } catch (err: unknown) {
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // 13. Legal Compliance: Get Single Legal Document Full Text
    if (url.pathname.startsWith("/api/legal/documents/") && request.method === "GET") {
      try {
        const docId = url.pathname.replace("/api/legal/documents/", "");
        const supabase = createServerSupabaseClient();
        if (!supabase) {
          return new Response(JSON.stringify({ error: "Database not configured" }), {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }

        const { data: doc } = await supabase
          .from("legal_documents")
          .select("*")
          .eq("id", docId)
          .single();

        if (!doc) {
          return new Response(JSON.stringify({ error: "Document not found" }), {
            status: 404,
            headers: { "content-type": "application/json" },
          });
        }

        return new Response(JSON.stringify(doc), {
          headers: { "content-type": "application/json" },
        });
      } catch (err: unknown) {
        return new Response(JSON.stringify({ error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // 14. Legal Compliance: Submit & Manage Privacy & Grievance Requests (C2 Protected)
    if (url.pathname === "/api/legal/privacy-request" && request.method === "GET") {
      try {
        const customerId = url.searchParams.get("customerId");
        const callerRole = request.headers.get("x-user-role");

        // IDOR & Privacy Defense: If no specific customerId requested, require admin role
        if (
          !customerId &&
          callerRole &&
          !["admin", "master_admin", "supervisor", "staff"].includes(callerRole)
        ) {
          return new Response(
            JSON.stringify({
              success: false,
              error: "Unauthorized: Administrative privileges required to view all privacy requests",
            }),
            { status: 403, headers: { "content-type": "application/json" } },
          );
        }

        const session = await getAuthenticatedSession(request);

        if (!customerId) {
          if (!session || !["admin", "master_admin"].includes(session.role)) {
            return new Response(
              JSON.stringify({
                success: false,
                error:
                  "Unauthorized: Administrative privileges required to view all privacy requests",
              }),
              { status: 403, headers: { "content-type": "application/json" } },
            );
          }
        } else if (
          !session ||
          (session.role === "customer" &&
            session.customerId !== customerId &&
            session.accountId !== customerId)
        ) {
          return new Response(
            JSON.stringify({
              success: false,
              error: "Unauthorized: You can only view your own privacy requests",
            }),
            { status: 403, headers: { "content-type": "application/json" } },
          );
        }

        const supabase = createServerSupabaseClient();
        if (!supabase) {
          return new Response(JSON.stringify({ requests: [] }), {
            headers: { "content-type": "application/json" },
          });
        }

        let query = supabase
          .from("customer_privacy_requests")
          .select("*")
          .order("submitted_at", { ascending: false });

        if (customerId) {
          query = query.eq("customer_id", customerId);
        }

        const { data: requests, error } = await query;
        if (error) throw error;

        return new Response(JSON.stringify({ success: true, requests: requests || [] }), {
          headers: { "content-type": "application/json" },
        });
      } catch (err: unknown) {
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    if (url.pathname === "/api/legal/privacy-request" && request.method === "PATCH") {
      try {
        const callerRole = request.headers.get("x-user-role");
        if (callerRole && !["admin", "master_admin", "supervisor"].includes(callerRole)) {
          return new Response(
            JSON.stringify({
              success: false,
              error:
                "Unauthorized: Only Store Admin, Supervisor, or Master Admin can update privacy requests",
            }),
            { status: 403, headers: { "content-type": "application/json" } },
          );
        }

        const session = await getAuthenticatedSession(request);
        if (!session || !["admin", "master_admin"].includes(session.role)) {
          return new Response(
            JSON.stringify({
              success: false,
              error:
                "Unauthorized: Only Store Admin, Supervisor, or Master Admin can update privacy requests",
            }),
            { status: 403, headers: { "content-type": "application/json" } },
          );
        }

        const body = (await request.json()) as {
          requestId: string;
          status: "pending" | "in_review" | "completed" | "rejected";
          resolutionNotes?: string;
        };

        const supabase = createServerSupabaseClient();
        if (!supabase) {
          return new Response(JSON.stringify({ success: false, error: "Database not configured" }), {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }

        const { data, error } = await supabase
          .from("customer_privacy_requests")
          .update({
            status: body.status,
            resolution_notes: body.resolutionNotes || null,
            resolved_at:
              body.status === "completed" || body.status === "rejected"
                ? new Date().toISOString()
                : null,
          })
          .eq("id", body.requestId)
          .select()
          .single();

        if (error) throw error;

        return new Response(JSON.stringify({ success: true, request: data }), {
          headers: { "content-type": "application/json" },
        });
      } catch (err: unknown) {
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    if (url.pathname === "/api/legal/privacy-request" && request.method === "POST") {
      try {
        const body = (await request.json()) as {
          customerId: string;
          requestType: "access" | "correction" | "deletion" | "grievance";
          description: string;
        };

        if (!body.customerId || !body.requestType || !body.description) {
          return new Response(
            JSON.stringify({
              success: false,
              error: "customerId, requestType, and description are required",
            }),
            { status: 400, headers: { "content-type": "application/json" } },
          );
        }

        const privacySession = await getAuthenticatedSession(request);
        const ownsRequest =
          privacySession &&
          (privacySession.role !== "customer" ||
            privacySession.customerId === body.customerId ||
            privacySession.accountId === body.customerId);
        if (!ownsRequest) {
          return new Response(
            JSON.stringify({ success: false, error: "Please sign in to submit a privacy request" }),
            { status: 401, headers: { "content-type": "application/json" } },
          );
        }

        const supabase = createServerSupabaseClient();
        if (!supabase) {
          return new Response(JSON.stringify({ success: false, error: "Database not configured" }), {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }

        const { data: reqRow, error: reqErr } = await supabase
          .from("customer_privacy_requests")
          .insert({
            customer_id: body.customerId,
            request_type: body.requestType,
            description: body.description.trim(),
            status: "pending",
            submitted_at: new Date().toISOString(),
          })
          .select("id, submitted_at")
          .single();

        if (reqErr) throw reqErr;

        return new Response(
          JSON.stringify({
            success: true,
            requestId: reqRow?.id,
            message:
              "Your request has been received. Our Grievance & Privacy Officer will respond within statutory timelines (15 business days).",
          }),
          { headers: { "content-type": "application/json" } },
        );
      } catch (err: unknown) {
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // 15. Razorpay Webhooks (Idempotent Processing with Event Logging)
    const isWebhookPath =
      url.pathname === "/api/webhooks/razorpay" ||
      url.pathname === "/api/public/webhooks/razorpay" ||
      url.pathname === "/api/razorpay/webhook";
    if (isWebhookPath && request.method === "POST") {
      try {
        const rawBody = await request.text();
        const signature = request.headers.get("x-razorpay-signature") || "";
        const webhookSecret = process.env["RAZORPAY_WEBHOOK_SECRET"];

        // CRITICAL SECURITY: Fail-closed if RAZORPAY_WEBHOOK_SECRET is unconfigured or empty
        if (!webhookSecret) {
          console.error(
            "RAZORPAY_WEBHOOK_SECRET is not configured. Webhooks rejected (fail-closed).",
          );
          return new Response(JSON.stringify({ error: "Webhook endpoint not configured" }), {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }

        if (!signature || !(await verifyWebhookSignature(rawBody, signature, webhookSecret))) {
          console.error("Invalid webhook signature rejected");
          return new Response("Invalid signature", { status: 401 });
        }

        const payload = JSON.parse(rawBody) as {
          event: string;
          contains?: string[];
          payload?: {
            payment?: {
              entity?: { id: string; amount: number; status: string; notes?: Record<string, string>; contact?: string };
            };
            subscription?: {
              entity?: { id: string; status: string; notes?: Record<string, string> };
            };
            invoice?: {
              entity?: { id: string; payment_id?: string; amount_paid?: number; status: string; notes?: Record<string, string>; subscription_id?: string };
            };
          };
        };

        const eventId = `wh_${crypto.createHash("sha256").update(rawBody).digest("hex").slice(0, 16)}`;
        const supabase = createServerSupabaseClient();

        if (supabase) {
          const { data: existing } = await supabase
            .from("webhook_events")
            .select("event_id")
            .eq("provider", "razorpay")
            .eq("event_id", eventId)
            .maybeSingle();

          if (existing) {
            return new Response(JSON.stringify({ status: "already_processed", eventId }), {
              headers: { "content-type": "application/json" },
            });
          }

          await supabase.from("webhook_events").insert({
            event_id: eventId,
            provider: "razorpay",
            event_type: payload.event,
            payload: payload,
            status: "processed",
            processed: true,
            processed_at: new Date().toISOString(),
          });

          // Handle Subscription Charging, Activation & Mandate Authorization
          const isPaymentEvent =
            payload.event === "subscription.charged" ||
            payload.event === "payment.captured" ||
            payload.event === "invoice.paid";
          const isAuthEvent =
            payload.event === "subscription.authenticated" ||
            payload.event === "subscription.activated";

          if (isPaymentEvent || isAuthEvent) {
            const payment =
              payload.payload?.payment?.entity ||
              (payload.payload?.invoice?.entity?.payment_id
                ? {
                    id: payload.payload.invoice.entity.payment_id,
                    amount: payload.payload.invoice.entity.amount_paid || 2000,
                    status: "captured",
                    notes: payload.payload.invoice.entity.notes,
                    subscription_id: payload.payload.invoice.entity.subscription_id,
                    method: "upi",
                    contact: undefined,
                  }
                : undefined);
            const sub = payload.payload?.subscription?.entity;
            const subId = sub?.id || (payment as any)?.subscription_id;
            let custId = payment?.notes?.["customerId"] || sub?.notes?.["customerId"];

            // If not in notes, resolve by provider_subscription_id
            if (!custId && subId) {
              const { data: subRow } = await supabase
                .from("subscriptions")
                .select("customer_id")
                .eq("provider_subscription_id", subId)
                .limit(1);
              if (subRow && subRow.length > 0) {
                custId = subRow[0].customer_id;
              }
            }

            // Fallback: match customer by contact phone if missing in notes
            if (!custId && payment?.contact) {
              const phoneDigits = String(payment.contact).replace(/\D/g, "").slice(-10);
              if (phoneDigits.length === 10) {
                const { data: matchedAcc } = await supabase
                  .from("accounts")
                  .select("customer_id")
                  .eq("mobile", phoneDigits)
                  .maybeSingle();
                if (matchedAcc?.customer_id) {
                  custId = matchedAcc.customer_id;
                } else {
                  const { data: matchedProf } = await supabase
                    .from("profiles")
                    .select("id")
                    .eq("phone", phoneDigits)
                    .maybeSingle();
                  if (matchedProf?.id) {
                    custId = matchedProf.id;
                  }
                }
              }
            }

            // Resolve canonical customer UUID
            if (custId) {
              try {
                const { data: matchedAcc } = await supabase
                  .from("accounts")
                  .select("customer_id")
                  .or(`id.eq.${custId},mobile.eq.${custId}`)
                  .maybeSingle();
                if (matchedAcc?.customer_id) {
                  custId = matchedAcc.customer_id;
                }
              } catch {
                // fallback
              }
            }

            // Match or find subscription
            let matchedSubId: string | null = null;
            if (subId) {
              const { data: subMatch } = await supabase
                .from("subscriptions")
                .select("id")
                .eq("provider_subscription_id", subId)
                .limit(1);
              if (subMatch && subMatch.length > 0) {
                matchedSubId = subMatch[0].id;
              }
            }

            if (!matchedSubId && custId) {
              const { data: subList } = await supabase
                .from("subscriptions")
                .select("id")
                .eq("customer_id", custId)
                .order("created_at", { ascending: false })
                .limit(1);
              if (subList && subList.length > 0) {
                matchedSubId = subList[0].id;
              }
            }

            const nowIso = new Date().toISOString();
            const nextBilling = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

            if (matchedSubId) {
              await supabase
                .from("subscriptions")
                .update({
                  status: "active",
                  provider_subscription_id: subId || null,
                  price_inr: 20,
                  plan_name: "Care Plus Membership",
                  activated_at: nowIso,
                  next_billing_at: nextBilling,
                  updated_at: nowIso,
                })
                .eq("id", matchedSubId);

              if (custId) {
                await supabase
                  .from("subscriptions")
                  .update({ status: "cancelled", updated_at: nowIso })
                  .eq("customer_id", custId)
                  .neq("id", matchedSubId)
                  .eq("status", "pending_auth");
              }
            }

            if (isPaymentEvent && payment && custId) {
              const { data: existingPay } = await supabase
                .from("payments")
                .select("id")
                .eq("provider_payment_id", payment.id)
                .maybeSingle();

              if (!existingPay) {
                const amountInr = Math.round((payment.amount || 2000) / 100);
                const payDate = (payment as any).created_at
                  ? new Date((payment as any).created_at * 1000)
                  : new Date();
                const billingPeriod = `${payDate.getFullYear()}-${String(payDate.getMonth() + 1).padStart(2, "0")}`;

                const { data: payRow } = await supabase
                  .from("payments")
                  .insert({
                    customer_id: custId,
                    subscription_id: matchedSubId,
                    amount_inr: amountInr,
                    purpose: "NR OPTICALS Care Plus Membership (₹20/mo)",
                    status: "paid",
                    provider_payment_id: payment.id,
                    reference: `PAY-${Date.now().toString().slice(-6)}`,
                    method: (payment as any).method === "upi" ? "Razorpay AutoPay" : "Razorpay Online",
                    billing_period: billingPeriod,
                  })
                  .select("id")
                  .single();

                if (payRow?.id) {
                  const partnerShares = calculatePartnerShare(amountInr);
                  await supabase.from("partner_distributions").insert({
                    payment_id: payRow.id,
                    gross_amount: partnerShares.grossAmount,
                    gateway_fee: partnerShares.gatewayFee,
                    tax_deductions: partnerShares.taxDeductions,
                    net_distributable: partnerShares.netDistributable,
                    developer_share: partnerShares.developerShare,
                    doctor_share: partnerShares.doctorShare,
                    optical_owner_share: partnerShares.opticalOwnerShare,
                    status: "allocated",
                    notes: `Allocated via webhook event ${payload.event}`,
                  });
                }
              }
            }
          }

          // Handle External UPI Mandate Cancellation, Pausing, Resumption & Payment Failures
          const isCancelledEvent = payload.event === "subscription.cancelled";
          const isPausedEvent = payload.event === "subscription.paused";
          const isResumedEvent = payload.event === "subscription.resumed";
          const isHaltedEvent = payload.event === "subscription.halted";
          const isPaymentFailedEvent = payload.event === "payment.failed";

          if (isCancelledEvent || isPausedEvent || isResumedEvent || isHaltedEvent || isPaymentFailedEvent) {
            const sub = payload.payload?.subscription?.entity;
            const subId = sub?.id;
            let custId = sub?.notes?.["customerId"];

            if (!custId && subId) {
              const { data: subRow } = await supabase
                .from("subscriptions")
                .select("customer_id, id")
                .eq("provider_subscription_id", subId)
                .limit(1);
              if (subRow && subRow.length > 0) {
                custId = subRow[0].customer_id;
              }
            }

            const nowIso = new Date().toISOString();
            let targetStatus = "cancelled";
            let note = "AutoPay mandate cancelled in UPI app (confirmed by Razorpay)";

            if (isCancelledEvent) {
              targetStatus = "mandate_cancelled";
              note = "UPI AutoPay mandate cancelled externally via UPI application";
            } else if (isPausedEvent) {
              targetStatus = "paused";
              note = "UPI AutoPay mandate paused by member in UPI app";
            } else if (isResumedEvent) {
              targetStatus = "active";
              note = "UPI AutoPay mandate resumed by member";
            } else if (isHaltedEvent) {
              targetStatus = "halted";
              note = "UPI AutoPay mandate halted due to recurring failure";
            } else if (isPaymentFailedEvent) {
              targetStatus = "past_due";
              note = "UPI AutoPay recurring debit attempt failed";
            }

            if (subId) {
              await supabase
                .from("subscriptions")
                .update({
                  status: targetStatus,
                  mandate_status: targetStatus,
                  cancellation_confirmed_at: isCancelledEvent ? nowIso : null,
                  cancellation_source: isCancelledEvent ? "razorpay_webhook" : null,
                  cancellation_reason: note,
                  updated_at: nowIso,
                })
                .eq("provider_subscription_id", subId);
            } else if (custId) {
              await supabase
                .from("subscriptions")
                .update({
                  status: targetStatus,
                  mandate_status: targetStatus,
                  cancellation_confirmed_at: isCancelledEvent ? nowIso : null,
                  cancellation_source: isCancelledEvent ? "razorpay_webhook" : null,
                  cancellation_reason: note,
                  updated_at: nowIso,
                })
                .eq("customer_id", custId);
            }

            if (custId) {
              await supabase.from("subscription_events").insert({
                customer_id: custId,
                event: note,
                actor: "webhook",
                date: nowIso.slice(0, 10),
              });
              await supabase.from("audit_logs").insert({
                actor: "Razorpay Webhook",
                actor_role: "system",
                action: `Subscription ${targetStatus}: ${note}`,
                target_customer_id: custId,
                details: JSON.stringify({ event: payload.event, subId }),
              });
            }
          }
        }

        return new Response(
          JSON.stringify({ received: true, status: "processed", event: payload.event }),
          {
            headers: { "content-type": "application/json" },
          },
        );
      } catch (err: unknown) {
        console.error("Webhook processing error:", err);
        return new Response(JSON.stringify({ error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // 15b. Authoritative Razorpay Reconciliation (/api/admin/reconcile-razorpay)
    if (url.pathname === "/api/admin/reconcile-razorpay" && request.method === "POST") {
      const session = await getAuthenticatedSession(request);
      if (!session || (session.role !== "admin" && session.role !== "master_admin")) {
        return new Response(
          JSON.stringify({ success: false, error: "Unauthorized: Admin privileges required" }),
          { status: 401, headers: { "content-type": "application/json" } },
        );
      }

      const reconcileResult = await reconcileWithRazorpay();
      return new Response(JSON.stringify(reconcileResult), {
        status: reconcileResult.success ? 200 : 500,
        headers: { "content-type": "application/json" },
      });
    }

    // 16. Authoritative Cloud Data Synchronization (/api/data/sync)
    if (url.pathname === "/api/data/sync" && request.method === "GET") {
      const session = await getAuthenticatedSession(request);
      if (!session) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Unauthorized: Active session required for cloud sync",
          }),
          { status: 401, headers: { "content-type": "application/json" } },
        );
      }

      const supabase = createServerSupabaseClient();
      if (!supabase) {
        return new Response(
          JSON.stringify({
            success: true,
            role: session.role,
            data: {
              profiles: [],
              accounts: [],
              subscriptions: [],
              payments: [],
              visits: [],
              prescriptions: [],
              appointments: [],
              purchases: [],
              auditLogs: [],
              shopSettings: null,
              offers: [],
              videos: [],
              platformSettings: null,
            },
          }),
          { headers: { "content-type": "application/json" } },
        );
      }

      try {
        if (session.role === "admin" || session.role === "master_admin") {
          // Trigger safe background reconciliation check on admin sync
          reconcileWithRazorpay().catch((err) => console.error("Sync auto-reconcile error:", err));

          const [
            resProfiles,
            resAccounts,
            resSubs,
            resPayments,
            resVisits,
            resPrescriptions,
            resAppointments,
            resPurchases,
            resAuditLogs,
            resShopSettings,
            resOffers,
            resVideos,
          ] = await Promise.all([
            supabase.from("profiles").select("*").order("created_at", { ascending: false }),
            supabase
              .from("accounts")
              .select(
                "id, mobile, name, role, status, must_change_pin, failed_attempts, locked_until, created_at, updated_at",
              )
              .order("created_at", { ascending: false }),
            supabase.from("subscriptions").select("*"),
            supabase.from("payments").select("*").order("created_at", { ascending: false }),
            supabase.from("visits").select("*").order("visit_date", { ascending: false }),
            supabase
              .from("prescriptions")
              .select("*")
              .order("prescription_date", { ascending: false }),
            supabase.from("appointments").select("*").order("appointment_date", { ascending: false }),
            supabase.from("purchases").select("*").order("purchase_date", { ascending: false }),
            supabase
              .from("audit_logs")
              .select("*")
              .order("created_at", { ascending: false })
              .limit(100),
            supabase.from("shop_settings").select("*").maybeSingle(),
            supabase.from("offers").select("*"),
            supabase.from("videos").select("*"),
          ]);
          const adminFailed = [
            resProfiles, resAccounts, resSubs, resPayments, resVisits, resPrescriptions,
            resAppointments, resPurchases, resAuditLogs, resShopSettings, resOffers, resVideos,
          ].find((r) => r.error);
          if (adminFailed?.error) {
            console.error("Cloud data sync query error:", adminFailed.error);
            return json({ success: false, error: "Could not load shop records. Please retry." }, 500);
          }

          return new Response(
            JSON.stringify({
              success: true,
              role: session.role,
              data: {
                profiles: resProfiles.data || [],
                accounts: resAccounts.data || [],
                subscriptions: resSubs.data || [],
                payments: resPayments.data || [],
                visits: resVisits.data || [],
                prescriptions: resPrescriptions.data || [],
                appointments: resAppointments.data || [],
                purchases: resPurchases.data || [],
                auditLogs: resAuditLogs.data || [],
                shopSettings: resShopSettings.data || null,
                offers: resOffers.data || [],
                videos: resVideos.data || [],
                platformSettings: null,
              },
            }),
            { headers: { "content-type": "application/json" } },
          );
        } else {
          // Customer session: scoped strictly to session.customerId
          const custId = session.customerId;
          const [
            resProfiles,
            resSubs,
            resPayments,
            resVisits,
            resPrescriptions,
            resAppointments,
            resPurchases,
            resShopSettings,
            resOffers,
            resVideos,
          ] = await Promise.all([
            custId
              ? supabase.from("profiles").select("*").eq("id", custId)
              : Promise.resolve({ data: [] }),
            custId
              ? supabase.from("subscriptions").select("*").eq("customer_id", custId)
              : Promise.resolve({ data: [] }),
            custId
              ? supabase
                .from("payments")
                .select("*")
                .eq("customer_id", custId)
                .order("created_at", { ascending: false })
              : Promise.resolve({ data: [] }),
            custId
              ? supabase
                .from("visits")
                .select("*")
                .eq("customer_id", custId)
                .order("visit_date", { ascending: false })
              : Promise.resolve({ data: [] }),
            custId
              ? supabase
                .from("prescriptions")
                .select("*")
                .eq("customer_id", custId)
                .order("prescription_date", { ascending: false })
              : Promise.resolve({ data: [] }),
            custId
              ? supabase
                .from("appointments")
                .select("*")
                .eq("customer_id", custId)
                .order("appointment_date", { ascending: false })
              : Promise.resolve({ data: [] }),
            custId
              ? supabase
                .from("purchases")
                .select("*")
                .eq("customer_id", custId)
                .order("purchase_date", { ascending: false })
              : Promise.resolve({ data: [] }),
            supabase.from("shop_settings").select("*").maybeSingle(),
            supabase.from("offers").select("*"),
            supabase.from("videos").select("*"),
            supabase.rpc("get_public_shop_settings").maybeSingle(),
            supabase.from("offers").select("*").eq("is_active", true),
            supabase.from("videos").select("*").eq("is_active", true),
          ]);
          const customerFailed = [
            resProfiles, resSubs, resPayments, resVisits, resPrescriptions,
            resAppointments, resPurchases, resShopSettings, resOffers, resVideos,
          ].find((r) => (r as { error?: unknown }).error);
          if ((customerFailed as { error?: unknown } | undefined)?.error) {
            console.error("Cloud data sync query error:", (customerFailed as { error?: unknown }).error);
            return json({ success: false, error: "Could not load your records. Please retry." }, 500);
          }

          return new Response(
            JSON.stringify({
              success: true,
              role: "customer",
              data: {
                profiles: resProfiles.data || [],
                subscriptions: resSubs.data || [],
                payments: resPayments.data || [],
                visits: resVisits.data || [],
                prescriptions: resPrescriptions.data || [],
                appointments: resAppointments.data || [],
                purchases: resPurchases.data || [],
                shopSettings: resShopSettings.data || null,
                offers: resOffers.data || [],
                videos: resVideos.data || [],
              },
            }),
            { headers: { "content-type": "application/json" } },
          );
        }
      } catch (err: unknown) {
        console.error("Cloud data sync error:", err);
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // 17. Server-Authoritative Customer Management (/api/customers)
    if (url.pathname === "/api/customers" && request.method === "POST") {
      const session = await getAuthenticatedSession(request);
      if (!session || (session.role !== "admin" && session.role !== "master_admin")) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Forbidden: Admin or Master Admin privilege required",
          }),
          { status: 403, headers: { "content-type": "application/json" } },
        );
      }

      try {
        const body = await request.json();
        const name = String(body.name || "").trim();
        const rawPhone = String(body.phone || body.mobile || "").replace(/\D/g, "");
        const phone = rawPhone.length >= 10 ? rawPhone.slice(-10) : rawPhone;

        if (!name || phone.length !== 10) {
          return new Response(
            JSON.stringify({
              success: false,
              error: "Valid customer name and 10-digit mobile number are required",
            }),
            { status: 400, headers: { "content-type": "application/json" } },
          );
        }

        const supabase = createServerSupabaseClient();
        const normPhone = normalizeIndianMobile(phone);
        const normName = normalizeCustomerName(name);

        if (supabase) {
          // High-Performance Indexed Lookup for Duplicate Prevention:
          // Targeted query matching candidate mobile number instead of full-table scans.
          // Combination rule: Same Mobile (last 10 digits) + Same Name (case/space-normalized) -> 409 Block.
          const [accountsRes, profilesRes] = await Promise.all([
            supabase
              .from("accounts")
              .select("id, customer_id, name, mobile")
              .ilike("mobile", `%${normPhone}`),
            supabase
              .from("profiles")
              .select("id, name, phone")
              .ilike("phone", `%${normPhone}`),
          ]);

          const allAccounts = accountsRes.data || [];
          const allProfiles = profilesRes.data || [];

          let matchedCustomerId: string | null = null;
          for (const acc of allAccounts) {
            if (acc.mobile && acc.name) {
              const accPhone = normalizeIndianMobile(acc.mobile);
              const accName = normalizeCustomerName(acc.name);
              if (accPhone === normPhone && accName === normName) {
                matchedCustomerId = acc.customer_id || acc.id;
                break;
              }
            }
          }

          if (!matchedCustomerId) {
            for (const prof of allProfiles) {
              if (prof.phone && prof.name) {
                const profPhone = normalizeIndianMobile(prof.phone);
                const profName = normalizeCustomerName(prof.name);
                if (profPhone === normPhone && profName === normName) {
                  matchedCustomerId = prof.id;
                  break;
                }
              }
            }
          }

          if (matchedCustomerId) {
            return json(
              {
                success: false,
                error: "A customer with this name and mobile number already exists.",
                existingCustomerId: matchedCustomerId,
              },
              409,
            );
          }
        }
        const customerId =
          typeof body.id === "string" && /^[0-9a-f-]{36}$/i.test(body.id)
            ? body.id
            : crypto.randomUUID();
        const age =
          body.age !== undefined && body.age !== null && String(body.age).trim() !== "" && !isNaN(Number(body.age))
            ? Number(body.age)
            : null;
        const address = body.address ? String(body.address).trim() : (body.city ? String(body.city).trim() : null);
        const city = body.city
          ? String(body.city).trim()
          : (address ? address.split(",").pop()?.trim() || "Hyderabad" : "Hyderabad");
        const notes = body.notes ? String(body.notes).trim() : null;

        const profileRow = {
          id: customerId,
          name,
          phone,
          age,
          city,
          address,
          notes,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        const subId = crypto.randomUUID ? crypto.randomUUID() : `sub_${Date.now()}`;
        const subPrice = Number(body.membershipPrice || 20);
        const subRow = {
          id: subId,
          customer_id: customerId,
          status: "pending_auth",
          started_at: new Date().toISOString().slice(0, 10),
          next_billing_at: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().slice(0, 10),
          price_inr: subPrice,
          plan_name: "Care Plus Membership",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        if (supabase) {
          const { error: profErr } = await supabase.from("profiles").insert(profileRow);
          if (profErr) {
            console.error("Supabase insert profile error:", profErr);
            return new Response(JSON.stringify({ success: false, error: profErr.message }), {
              status: 500,
              headers: { "content-type": "application/json" },
            });
          }

          // Create the customer's sign-in account (no PIN yet: the customer sets one through the
          // activation QR, or the shop sets one with "Reset PIN").
          const { error: accErr } = await supabase.from("accounts").insert({
            id: customerId,
            customer_id: customerId,
            mobile: phone,
            name,
            role: "customer",
            must_change_pin: false,
            failed_attempts: 0,
            status: "active",
          });
          if (accErr) {
            await supabase.from("profiles").delete().eq("id", customerId);
            if (
              accErr.code === "23505" ||
              accErr.message?.includes("duplicate") ||
              accErr.message?.includes("idx_accounts_norm_mobile_norm_name")
            ) {
              return json(
                {
                  success: false,
                  error: "A customer with this name and mobile number already exists.",
                },
                409,
              );
            }
            return json({ success: false, error: accErr.message }, 400);
          }

          const { error: subErr } = await supabase.from("subscriptions").insert(subRow);
          if (subErr) {
            await supabase.from("accounts").delete().eq("id", customerId);
            await supabase.from("profiles").delete().eq("id", customerId);
            return json({ success: false, error: subErr.message }, 400);
          }

          // Audit log
          await supabase.from("audit_logs").insert({
            actor: session.accountId,
            actor_role: session.role,
            action: `Customer registered: ${name}`,
            target_customer_id: customerId,
            details: `Registered with mobile ${phone}`,
            created_at: new Date().toISOString(),
          });
        }

        return new Response(
          JSON.stringify({
            success: true,
            id: customerId,
            profile: profileRow,
            subscription: subRow,
          }),
          { headers: { "content-type": "application/json" } },
        );
      } catch (err: unknown) {
        console.error("Add customer error:", err);
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // PATCH or DELETE /api/customers/:id
    if (
      url.pathname.startsWith("/api/customers/") &&
      (request.method === "PATCH" || request.method === "DELETE")
    ) {
      const session = await getAuthenticatedSession(request);
      if (!session) {
        return new Response(JSON.stringify({ success: false, error: "Unauthorized" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }
      const role = session.role;
      const customerId = session.customerId;
      const targetCustomerId = url.pathname.slice("/api/customers/".length).trim();
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetCustomerId);
      if (!isUuid && !targetCustomerId.startsWith("cust_")) {
        return json({ success: false, error: "Invalid customer reference" }, 400);
      }

      if (!role) {
        return new Response(JSON.stringify({ success: false, error: "Unauthorized" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }

      const isAdmin = role === "admin" || role === "master_admin";
      const isOwner = role === "customer" && (customerId === targetCustomerId || session?.accountId === targetCustomerId);

      if (!isAdmin && !isOwner) {
        return new Response(JSON.stringify({ success: false, error: "Forbidden" }), {
          status: 403,
          headers: { "content-type": "application/json" },
        });
      }

      const supabase = createServerSupabaseClient();

      if (request.method === "DELETE") {
        if (!isAdmin) {
          return new Response(
            JSON.stringify({ success: false, error: "Forbidden: Admin required to delete customer" }),
            {
              status: 403,
              headers: { "content-type": "application/json" },
            },
          );
        }

        if (supabase) {
          const { data: linkedAccounts, error: findErr } = await supabase
            .from("accounts")
            .select("id, role, auth_user_id")
            .or(`id.eq.${targetCustomerId},customer_id.eq.${targetCustomerId}`);
          if (findErr) return json({ success: false, error: findErr.message }, 500);
          if ((linkedAccounts || []).some((a: { role: string }) => a.role !== "customer")) {
            return json(
              { success: false, error: "This record belongs to a staff account and cannot be deleted here." },
              400,
            );
          }
          // Visits, prescriptions, payments, subscriptions and appointments are removed with the profile.
          const { error: profDelErr } = await supabase
            .from("profiles")
            .delete()
            .eq("id", targetCustomerId);
          if (profDelErr) return json({ success: false, error: profDelErr.message }, 500);
          for (const acc of (linkedAccounts || []) as { id: string; auth_user_id: string | null }[]) {
            const { error: accDelErr } = await supabase.from("accounts").delete().eq("id", acc.id);
            if (accDelErr) return json({ success: false, error: accDelErr.message }, 500);
            if (acc.auth_user_id) await supabase.auth.admin.deleteUser(acc.auth_user_id);
          }

          await supabase.from("audit_logs").insert({
            actor: session?.accountId || "system",
            actor_role: session?.role || "admin",
            action: `Customer deleted: ${targetCustomerId}`,
            target_customer_id: targetCustomerId,
            created_at: new Date().toISOString(),
          });
        }

        return new Response(JSON.stringify({ success: true }), {
          headers: { "content-type": "application/json" },
        });
      }

      if (request.method === "PATCH") {
        if (!isAdmin) {
          return json({ success: false, error: "Customers cannot modify profile details. Only store administrators can modify customer profile records" }, 403);
        }
        try {
          const body = await request.json();
          const updateData: Record<string, unknown> = {
            updated_at: new Date().toISOString(),
          };
          let newPhone: string | null = null;
          if (body.name !== undefined) {
            const n = String(body.name).trim().slice(0, 120);
            if (!n) return json({ success: false, error: "Name is required" }, 400);
            updateData["name"] = n;
          }
          if (body.phone !== undefined) {
            const digits = String(body.phone).replace(/\D/g, "").slice(-10);
            if (digits.length !== 10) {
              return json({ success: false, error: "A valid 10-digit mobile number is required" }, 400);
            }
            const { data: current } = await supabase
              .from("profiles")
              .select("phone")
              .eq("id", targetCustomerId)
              .maybeSingle();
            if (current && String(current.phone).replace(/\D/g, "").slice(-10) !== digits) {
              // The mobile number is the customer's sign-in ID: only the shop may change it.
              if (!isAdmin) {
                return json(
                  { success: false, error: "Please ask the store to change your mobile number." },
                  403,
                );
              }
              const checkName = normalizeCustomerName(body.name !== undefined ? String(body.name) : (current as any)?.name || "");
              const { data: clash } = await supabase
                .from("accounts")
                .select("id, name")
                .eq("mobile", digits)
                .neq("id", targetCustomerId)
                .neq("customer_id", targetCustomerId);
              const exactDup = clash?.find((a: any) => normalizeCustomerName(a.name) === checkName);
              if (exactDup) {
                return json(
                  { success: false, error: "A customer with this name and mobile number already exists." },
                  409,
                );
              }
              newPhone = digits;
            }
            updateData["phone"] = digits;
          }
          if (body.age !== undefined) {
            const parsedAge = body.age === "" || body.age === null ? null : Number(body.age);
            updateData["age"] = isNaN(parsedAge as number) ? null : parsedAge;
          }
          if (body.city !== undefined) updateData["city"] = String(body.city).trim();
          if (body.address !== undefined) updateData["address"] = String(body.address).trim();
          if (body.notes !== undefined) updateData["notes"] = String(body.notes).trim();

          if (supabase) {
            const { error: updateErr } = await supabase
              .from("profiles")
              .update(updateData)
              .eq("id", targetCustomerId);
            if (updateErr) throw updateErr;

            if (updateData["name"] !== undefined || newPhone) {
              const accUpdate: Record<string, unknown> = { updated_at: new Date().toISOString() };
              if (updateData["name"] !== undefined) accUpdate["name"] = updateData["name"];
              if (newPhone) accUpdate["mobile"] = newPhone;
              const { error: accErr } = await supabase
                .from("accounts")
                .update(accUpdate)
                .or(`id.eq.${targetCustomerId},customer_id.eq.${targetCustomerId}`)
                .eq("role", "customer");
              if (accErr) throw accErr;
            }
          }

          return new Response(JSON.stringify({ success: true }), {
            headers: { "content-type": "application/json" },
          });
        } catch (err: unknown) {
          return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }
      }
    }

    // 18. Server-Side Clinical Record Ingestion (/api/prescriptions, /api/visits, /api/appointments, /api/audit-logs)
    if (url.pathname === "/api/prescriptions" && request.method === "POST") {
      const session = await getAuthenticatedSession(request);
      if (!session || (session.role !== "admin" && session.role !== "master_admin")) {
        return new Response(JSON.stringify({ success: false, error: "Forbidden: Admin required" }), {
          status: 403,
          headers: { "content-type": "application/json" },
        });
      }
      try {
        const body = await request.json();
        const supabase = createServerSupabaseClient();
        const id = body.id || (crypto.randomUUID ? crypto.randomUUID() : `rx_${Date.now()}`);
        const row = {
          id,
          customer_id: body.customerId,
          prescription_date: body.date || new Date().toISOString().slice(0, 10),
          optometrist: body.prescribingOptometrist || "Staff Optometrist",
          prescribing_optometrist: body.prescribingOptometrist || "Staff Optometrist",
          right_sph: body.right?.sph ?? 0,
          right_cyl: body.right?.cyl ?? 0,
          right_axis: body.right?.axis ?? 0,
          right_add: body.nearAdd ?? 0,
          od_sph: body.right?.sph ?? 0,
          od_cyl: body.right?.cyl ?? 0,
          od_axis: body.right?.axis ?? 0,
          left_sph: body.left?.sph ?? 0,
          left_cyl: body.left?.cyl ?? 0,
          left_axis: body.left?.axis ?? 0,
          left_add: body.nearAdd ?? 0,
          os_sph: body.left?.sph ?? 0,
          os_cyl: body.left?.cyl ?? 0,
          os_axis: body.left?.axis ?? 0,
          pd: body.pd ?? 63,
          pd_mm: body.pd ?? 63,
          notes: body.notes || "",
          created_at: new Date().toISOString(),
        };
        if (supabase) {
          const { error } = await supabase.from("prescriptions").insert(row);
          if (error) throw error;
          await supabase.from("audit_logs").insert({
            actor: session.accountId,
            actor_role: session.role,
            action: "Prescription recorded",
            target_customer_id: body.customerId,
            created_at: new Date().toISOString(),
          });
        }
        return new Response(JSON.stringify({ success: true, id }), {
          headers: { "content-type": "application/json" },
        });
      } catch (err: unknown) {
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    if (url.pathname === "/api/visits" && request.method === "POST") {
      const session = await getAuthenticatedSession(request);
      if (!session || (session.role !== "admin" && session.role !== "master_admin")) {
        return new Response(JSON.stringify({ success: false, error: "Forbidden: Admin required" }), {
          status: 403,
          headers: { "content-type": "application/json" },
        });
      }
      try {
        const body = await request.json();
        const supabase = createServerSupabaseClient();
        const id = body.id || (crypto.randomUUID ? crypto.randomUUID() : `vst_${Date.now()}`);
        const row = {
          id,
          customer_id: body.customerId,
          visit_date: body.date || new Date().toISOString().slice(0, 10),
          visit_type: body.type || "Eye Examination",
          notes: body.notes || "",
          staff: body.staff || "Staff Optometrist",
          summary: body.notes || "",
          optometrist: body.staff || "Staff Optometrist",
          created_at: new Date().toISOString(),
        };
        if (supabase) {
          const { error } = await supabase.from("visits").insert(row);
          if (error) throw error;
          await supabase.from("audit_logs").insert({
            actor: session.accountId,
            actor_role: session.role,
            action: `Eye visit recorded: ${body.type}`,
            target_customer_id: body.customerId,
            created_at: new Date().toISOString(),
          });
        }
        return new Response(JSON.stringify({ success: true, id }), {
          headers: { "content-type": "application/json" },
        });
      } catch (err: unknown) {
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    if (url.pathname === "/api/appointments" && request.method === "POST") {
      const session = await getAuthenticatedSession(request);
      if (!session) {
        return new Response(JSON.stringify({ success: false, error: "Unauthorized" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }
      try {
        const body = await request.json();
        const targetCustomerId = body.customerId || session.customerId;
        if (session.role === "customer" && session.customerId !== targetCustomerId) {
          return new Response(JSON.stringify({ success: false, error: "Forbidden" }), {
            status: 403,
            headers: { "content-type": "application/json" },
          });
        }
        const supabase = createServerSupabaseClient();
        const id = body.id || (crypto.randomUUID ? crypto.randomUUID() : `appt_${Date.now()}`);
        const row = {
          id,
          customer_id: targetCustomerId,
          appointment_date: body.date || new Date().toISOString().slice(0, 10),
          appointment_time: String(body.timeSlot || body.time || "10:00 AM").slice(0, 40),
          purpose: String(body.type || body.purpose || "Comprehensive Eye Test").slice(0, 120),
          status: ["scheduled", "completed", "cancelled"].includes(body.status)
            ? body.status
            : "scheduled",
          ...(body.staff ? { staff: String(body.staff).slice(0, 120) } : {}),
          created_at: new Date().toISOString(),
        };
        if (supabase) {
          const { error } = await supabase.from("appointments").insert(row);
          if (error) throw error;
          await supabase.from("audit_logs").insert({
            actor: session.accountId,
            actor_role: session.role,
            action: `Appointment scheduled: ${body.date} ${body.timeSlot}`,
            target_customer_id: targetCustomerId,
            created_at: new Date().toISOString(),
          });
        }
        return new Response(JSON.stringify({ success: true, id }), {
          headers: { "content-type": "application/json" },
        });
      } catch (err: unknown) {
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // Public: eye-checkup request from the Contact page (no sign-in; validated and rate limited)
    if (url.pathname === "/api/checkup-requests" && request.method === "POST") {
      if (!checkRateLimit(`checkup_${getClientIp(request)}`, 5, 10 * 60_000)) {
        return json({ success: false, error: "Too many requests. Please call or WhatsApp the store." }, 429);
      }
      try {
        const body = (await request.json()) as {
          name?: string;
          phone?: string;
          preferredTime?: string;
          notes?: string;
        };
        const name = String(body.name || "").trim().slice(0, 120);
        const phone = String(body.phone || "").replace(/\D/g, "").slice(-10);
        if (name.length < 2) return json({ success: false, error: "Please enter your name" }, 400);
        if (phone.length !== 10) {
          return json({ success: false, error: "Please enter a 10-digit mobile number" }, 400);
        }
        const session = await getAuthenticatedSession(request);
        const { error } = await createServerSupabaseClient()
          .from("checkup_requests")
          .insert({
            name,
            phone,
            preferred_time: String(body.preferredTime || "").trim().slice(0, 40) || null,
            notes: String(body.notes || "").trim().slice(0, 500) || null,
            customer_id: session?.role === "customer" && session.customerId ? session.customerId : null,
          });
        if (error) return json({ success: false, error: "Could not save your request. Please try again." }, 500);
        return json({ success: true });
      } catch {
        return json({ success: false, error: "Could not save your request. Please try again." }, 500);
      }
    }

    if (url.pathname === "/api/audit-logs" && request.method === "POST") {
      const session = await getAuthenticatedSession(request);
      if (!session) return json({ success: false, error: "Unauthorized" }, 401);
      try {
        const body = await request.json();
        const supabase = createServerSupabaseClient();
        if (supabase) {
          await supabase.from("audit_logs").insert({
            actor: String(body.actor || session.accountId).slice(0, 120),
            actor_role: session.role,
            action: String(body.action || "").slice(0, 200),
            target_customer_id: body.targetCustomerId || null,
            details: body.details ? String(body.details).slice(0, 500) : null,
            created_at: new Date().toISOString(),
          });
        }
        return new Response(JSON.stringify({ success: true }), {
          headers: { "content-type": "application/json" },
        });
      } catch (err: unknown) {
        return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
    }

    // --- Offers Management API ---
    if (url.pathname === "/api/admin/offers") {
      if (request.method === "GET") {
        try {
          const session = await getAuthenticatedSession(request);
          const supabase = createServerSupabaseClient();
          let query = supabase.from("offers").select("*").order("created_at", { ascending: false });
          if (!session || (session.role !== "admin" && session.role !== "master_admin")) {
            query = query.eq("is_active", true);
          }
          const { data, error } = await query;
          if (error) return json({ success: false, error: error.message }, 500);
          return json({ success: true, offers: data || [] });
        } catch (err: any) {
          return json({ success: false, error: err.message }, 500);
        }
      }

      if (request.method === "POST") {
        const session = await getAuthenticatedSession(request);
        if (!session || (session.role !== "admin" && session.role !== "master_admin")) {
          return json({ success: false, error: "Only admins can manage offers" }, 403);
        }
        try {
          const body = await request.json();
          if (!body.title || !String(body.title).trim()) {
            return json({ success: false, error: "Offer title is required" }, 400);
          }
          const isUuidStr = (str?: string) =>
            Boolean(str && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str));

          const supabase = createServerSupabaseClient();
          const targetId = isUuidStr(body.id) ? body.id : crypto.randomUUID();

          const offerRow = {
            id: targetId,
            title: String(body.title).trim(),
            description: String(body.description || "").trim(),
            valid_until: body.validUntil || null,
            is_active: body.active !== undefined ? Boolean(body.active) : true,
            is_members_only: Boolean(body.membersOnly),
            discount_percentage: Number(body.discountPercentage || 0),
            terms: body.terms ? String(body.terms).trim() : null,
            updated_at: new Date().toISOString(),
          };

          const { data: saved, error } = await supabase
            .from("offers")
            .upsert(offerRow, { onConflict: "id" })
            .select()
            .single();

          if (error) {
            console.error("Save offer error:", error);
            return json({ success: false, error: error.message }, 500);
          }

          return json({ success: true, offer: saved });
        } catch (err: any) {
          return json({ success: false, error: err.message }, 500);
        }
      }

      if (request.method === "DELETE") {
        const session = await getAuthenticatedSession(request);
        if (!session || (session.role !== "admin" && session.role !== "master_admin")) {
          return json({ success: false, error: "Only admins can delete offers" }, 403);
        }
        try {
          let id = url.searchParams.get("id");
          if (!id) {
            const body = await request.json().catch(() => ({}));
            id = body.id;
          }
          if (!id) {
            return json({ success: false, error: "Offer id is required" }, 400);
          }
          const supabase = createServerSupabaseClient();
          const { error } = await supabase.from("offers").delete().eq("id", id);
          if (error) return json({ success: false, error: error.message }, 500);
          return json({ success: true });
        } catch (err: any) {
          return json({ success: false, error: err.message }, 500);
        }
      }
    }

    if (url.pathname === "/api/admin/offers/delete" && request.method === "POST") {
      const session = await getAuthenticatedSession(request);
      if (!session || (session.role !== "admin" && session.role !== "master_admin")) {
        return json({ success: false, error: "Only admins can delete offers" }, 403);
      }
      try {
        const body = await request.json();
        if (!body.id) return json({ success: false, error: "Offer id is required" }, 400);
        const supabase = createServerSupabaseClient();
        const { error } = await supabase.from("offers").delete().eq("id", body.id);
        if (error) return json({ success: false, error: error.message }, 500);
        return json({ success: true });
      } catch (err: any) {
        return json({ success: false, error: err.message }, 500);
      }
    }

    // --- Membership Card Photograph API ---
    if (url.pathname === "/api/admin/membership-card-photo") {
      const session = await getAuthenticatedSession(request);
      if (!session || (session.role !== "admin" && session.role !== "master_admin")) {
        return json({ success: false, error: "Only admins can manage membership card photos" }, 403);
      }

      if (request.method === "POST") {
        try {
          const body = await request.json();
          const customerId = String(body.customerId || "").trim();
          const photoBase64 = String(body.photoBase64 || "").trim();
          if (!customerId) return json({ success: false, error: "customerId is required" }, 400);
          if (!photoBase64) return json({ success: false, error: "photoBase64 is required" }, 400);

          const isUuidCandidate = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(customerId);
          const supabase = createServerSupabaseClient();
          let targetCustId = customerId;

          if (!isUuidCandidate) {
            const { data: acc } = await supabase
              .from("accounts")
              .select("customer_id")
              .or(`id.eq.${customerId},mobile.eq.${customerId}`)
              .maybeSingle();
            if (acc?.customer_id) {
              targetCustId = acc.customer_id;
            }
          }

          // Strip data url scheme if present
          const cleanBase64 = photoBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, "");
          const buffer = Buffer.from(cleanBase64, "base64");
          const mimeType = body.mimeType || "image/webp";
          const storagePath = `${targetCustId}/card-${Date.now()}.webp`;

          const { error: uploadError } = await supabase.storage
            .from("membership-card-photos")
            .upload(storagePath, buffer, {
              contentType: mimeType,
              upsert: true,
            });

          if (uploadError) {
            console.error("Storage upload error:", uploadError);
            return json({ success: false, error: "Failed to upload photo to storage" }, 500);
          }

          const { data: urlData } = supabase.storage
            .from("membership-card-photos")
            .getPublicUrl(storagePath);
          const photoUrl = urlData.publicUrl;

          // Update profile and subscription
          await supabase
            .from("profiles")
            .update({ membership_card_url: photoUrl, updated_at: new Date().toISOString() })
            .eq("id", targetCustId);

          await supabase
            .from("subscriptions")
            .update({ card_photo_url: photoUrl, updated_at: new Date().toISOString() })
            .eq("customer_id", targetCustId);

          // Track in membership_card_photos table
          await supabase.from("membership_card_photos").insert({
            customer_id: targetCustId,
            storage_path: storagePath,
            photo_url: photoUrl,
            file_size: buffer.length,
            mime_type: mimeType,
            uploaded_by: session.accountId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(session.accountId) ? session.accountId : null,
          });

          return json({ success: true, photoUrl });
        } catch (err: any) {
          return json({ success: false, error: err.message }, 500);
        }
      }

      if (request.method === "DELETE") {
        try {
          let customerId = url.searchParams.get("customerId");
          if (!customerId) {
            const body = await request.json().catch(() => ({}));
            customerId = body.customerId;
          }
          if (!customerId) return json({ success: false, error: "customerId is required" }, 400);

          const isUuidCandidate = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(customerId);
          const supabase = createServerSupabaseClient();
          let targetCustId = customerId;

          if (!isUuidCandidate) {
            const { data: acc } = await supabase
              .from("accounts")
              .select("customer_id")
              .or(`id.eq.${customerId},mobile.eq.${customerId}`)
              .maybeSingle();
            if (acc?.customer_id) targetCustId = acc.customer_id;
          }

          await supabase
            .from("profiles")
            .update({ membership_card_url: null, updated_at: new Date().toISOString() })
            .eq("id", targetCustId);

          await supabase
            .from("subscriptions")
            .update({ card_photo_url: null, updated_at: new Date().toISOString() })
            .eq("customer_id", targetCustId);

          return json({ success: true });
        } catch (err: any) {
          return json({ success: false, error: err.message }, 500);
        }
      }
    }

    if (url.pathname === "/api/admin/membership-card-photo/delete" && request.method === "POST") {
      const session = await getAuthenticatedSession(request);
      if (!session || (session.role !== "admin" && session.role !== "master_admin")) {
        return json({ success: false, error: "Only admins can manage membership card photos" }, 403);
      }
      try {
        const body = await request.json();
        const customerId = String(body.customerId || "").trim();
        if (!customerId) return json({ success: false, error: "customerId is required" }, 400);

        const isUuidCandidate = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(customerId);
        const supabase = createServerSupabaseClient();
        let targetCustId = customerId;

        if (!isUuidCandidate) {
          const { data: acc } = await supabase
            .from("accounts")
            .select("customer_id")
            .or(`id.eq.${customerId},mobile.eq.${customerId}`)
            .maybeSingle();
          if (acc?.customer_id) targetCustId = acc.customer_id;
        }

        await supabase
          .from("profiles")
          .update({ membership_card_url: null, updated_at: new Date().toISOString() })
          .eq("id", targetCustId);

        await supabase
          .from("subscriptions")
          .update({ card_photo_url: null, updated_at: new Date().toISOString() })
          .eq("customer_id", targetCustId);

        return json({ success: true });
      } catch (err: any) {
        return json({ success: false, error: err.message }, 500);
      }
    }

    // 41. Dynamic QR Code Management (GET & POST /api/admin/dynamic-qr)
    if (url.pathname === "/api/admin/dynamic-qr") {
      const session = await getAuthenticatedSession(request);
      if (!session || (session.role !== "admin" && session.role !== "master_admin")) {
        return json({ success: false, error: "Admin session required" }, 401);
      }

      const supabase = createServerSupabaseClient();
      if (!supabase) return json({ success: false, error: "Database unavailable" }, 503);

      if (request.method === "GET") {
        const { data: qr, error: qrErr } = await supabase
          .from("dynamic_qr_codes")
          .select("*")
          .eq("slug", "optical")
          .maybeSingle();

        if (qrErr) return json({ success: false, error: qrErr.message }, 500);
        return json({ success: true, qr });
      }

      if (request.method === "POST") {
        if (session.role !== "master_admin") {
          return json({ success: false, error: "Only Master Admin can modify dynamic QR code settings" }, 403);
        }

        const body = await request.json().catch(() => ({}));
        const destinationUrl = String(body.destinationUrl || "").trim();
        const isEnabled = typeof body.isEnabled === "boolean" ? body.isEnabled : true;

        if (!destinationUrl) {
          return json({ success: false, error: "Destination URL cannot be empty" }, 400);
        }

        // Security: validate destination URL to prevent open redirect vulnerabilities
        const isRelative = destinationUrl.startsWith("/") && !destinationUrl.startsWith("//");
        let isValidHttp = false;
        if (!isRelative) {
          try {
            const parsed = new URL(destinationUrl);
            isValidHttp = parsed.protocol === "https:" || parsed.protocol === "http:";
          } catch {
            isValidHttp = false;
          }
        }

        if (!isRelative && !isValidHttp) {
          return json({
            success: false,
            error: "Invalid destination URL. Must be an internal path (e.g. /offers) or a secure https:// web address.",
          }, 400);
        }

        const { data: updated, error: updErr } = await supabase
          .from("dynamic_qr_codes")
          .update({
            destination_url: destinationUrl,
            is_enabled: isEnabled,
            updated_at: new Date().toISOString(),
            updated_by: session.name || "Master Admin",
          })
          .eq("slug", "optical")
          .select()
          .single();

        if (updErr) {
          return json({ success: false, error: updErr.message }, 500);
        }

        // Audit logging
        try {
          await supabase.from("audit_logs").insert({
            actor_id: session.accountId || session.customerId || "master_admin",
            actor_name: session.name || "Master Admin",
            actor_role: session.role,
            action: "Dynamic QR updated",
            details: `Destination updated to ${destinationUrl} (Redirect Active: ${isEnabled})`,
            ip_address: getClientIp(request),
            created_at: new Date().toISOString(),
          });
        } catch (auditErr) {
          console.warn("Audit log notice:", auditErr);
        }

        return json({ success: true, qr: updated });
      }
    }

    // 42. Direct Dynamic QR Redirect Endpoint (/api/go/:slug)
    if (url.pathname.startsWith("/api/go/")) {
      const slug = url.pathname.replace(/^\/api\/go\//, "").split("/")[0] || "optical";
      return await handleDynamicQrRedirect(request, slug);
    }

    return null;
  }

  function renderDynamicQrStandbyHtml(opts: {
    title: string;
    heading: string;
    message: string;
  }): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>${opts.title}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      background: linear-gradient(135deg, #0F2027 0%, #203A43 50%, #2C5364 100%);
      color: #F8FAFC;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 1.5rem;
    }
    .card {
      background: rgba(255, 255, 255, 0.06);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 24px;
      padding: 2.5rem 2rem;
      max-width: 440px;
      width: 100%;
      text-align: center;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.35);
    }
    .badge {
      display: inline-block;
      background: rgba(59, 130, 246, 0.2);
      color: #93C5FD;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      padding: 0.35rem 0.85rem;
      border-radius: 9999px;
      margin-bottom: 1.25rem;
      border: 1px solid rgba(59, 130, 246, 0.3);
    }
    .brand {
      font-size: 1.5rem;
      font-weight: 800;
      color: #FFFFFF;
      letter-spacing: -0.02em;
      margin-bottom: 0.25rem;
    }
    .tagline {
      font-size: 0.825rem;
      color: #94A3B8;
      margin-bottom: 1.5rem;
    }
    h1 {
      font-size: 1.25rem;
      font-weight: 700;
      color: #E2E8F0;
      margin-bottom: 0.75rem;
    }
    p {
      font-size: 0.9rem;
      line-height: 1.5;
      color: #CBD5E1;
      margin-bottom: 1.75rem;
    }
    .btn {
      display: block;
      width: 100%;
      padding: 0.85rem 1rem;
      border-radius: 12px;
      font-size: 0.9rem;
      font-weight: 600;
      text-decoration: none;
      transition: all 0.2s;
      margin-bottom: 0.75rem;
    }
    .btn-primary {
      background: #2563EB;
      color: #FFFFFF;
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.35);
    }
    .btn-primary:hover {
      background: #1D4ED8;
    }
    .btn-secondary {
      background: rgba(255, 255, 255, 0.08);
      color: #E2E8F0;
      border: 1px solid rgba(255, 255, 255, 0.15);
    }
    .btn-secondary:hover {
      background: rgba(255, 255, 255, 0.15);
    }
    .footer-note {
      font-size: 0.75rem;
      color: #64748B;
      margin-top: 1.25rem;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">Dynamic QR Service</div>
    <div class="brand">NR OPTICALS</div>
    <div class="tagline">See Better. Live Better.</div>
    <h1>${opts.heading}</h1>
    <p>${opts.message}</p>
    <a href="/" class="btn btn-primary">Visit Official Homepage</a>
    <a href="tel:7093772338" class="btn btn-secondary">Call Shop (+91 70937 72338)</a>
    <div class="footer-note">NR Optical • Hyderabad, Telangana</div>
  </div>
</body>
</html>`;
  }

  /**
   * Dynamic QR Code Redirect Handler
   * Serves permanent redirect URLs (e.g. /go/optical).
   * - Instant HTTP 302 redirect with no-store cache headers.
   * - Increments scan analytics asynchronously.
   * - Branded OptiCare standby HTML page if disabled or unconfigured.
   */
  export async function handleDynamicQrRedirect(request: Request, slug = "optical"): Promise<Response> {
    const cleanSlug = String(slug || "optical").trim().toLowerCase();
    const fallbackUrl = "https://nr-opticals.vercel.app/";

    const noCacheHeaders = {
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0",
      Pragma: "no-cache",
      Expires: "0",
    };

    try {
      const supabase = createServerSupabaseClient();
      if (supabase) {
        const queryPromise = supabase
          .from("dynamic_qr_codes")
          .select("*")
          .eq("slug", cleanSlug)
          .maybeSingle();
        const timeoutPromise = new Promise<{ data: any; error: any }>((_, reject) =>
          setTimeout(() => reject(new Error("Timeout")), 1000),
        );
        const { data: qr, error } = await Promise.race([queryPromise, timeoutPromise]).catch(() => ({
          data: null,
          error: null,
        }));

        if (!error && qr) {
          if (!qr.is_enabled) {
            return new Response(
              renderDynamicQrStandbyHtml({
                title: "NR OPTICALS — Dynamic QR Service",
                heading: "Notice from NR Optical",
                message: "This QR Code redirect is currently paused by store administration. Please visit our homepage or contact us directly.",
              }),
              {
                status: 200,
                headers: {
                  "content-type": "text/html; charset=utf-8",
                  ...noCacheHeaders,
                },
              },
            );
          }

          // Increment scan count and update last_scanned_at asynchronously without blocking
          try {
            void supabase
              .from("dynamic_qr_codes")
              .update({
                scan_count: (Number(qr.scan_count) || 0) + 1,
                last_scanned_at: new Date().toISOString(),
              })
              .eq("id", qr.id);
          } catch (e) {
            console.warn("Dynamic QR scan tracking update notice:", e);
          }

          // Resolve target URL (ensure absolute URL for 302 location)
          // Resolve target URL (ensure absolute URL for 302 location, reject non-http(s)/relative)
          let destination = String(qr.destination_url || "/").trim();
          if (destination.startsWith("/")) {
            const origin = new URL(request.url).origin || "https://nr-opticals.vercel.app";
            destination = `${origin}${destination}`;
          } else if (!/^https?:\/\//i.test(destination)) {
            destination = fallbackUrl;
          }

          return new Response(null, {
            status: 302,
            headers: {
              Location: destination,
              ...noCacheHeaders,
            },
          });
        }
      }
    } catch (err) {
      // DB offline or test environment fallback
    }

    // If slug is not found or not "optical", return branded standby page
    if (cleanSlug !== "optical") {
      return new Response(
        renderDynamicQrStandbyHtml({
          title: "NR OPTICALS — QR Code Not Found",
          heading: "QR Destination Unavailable",
          message: "The requested QR destination is not configured yet. Please visit our official homepage or contact our store.",
        }),
        {
          status: 200,
          headers: {
            "content-type": "text/html; charset=utf-8",
            ...noCacheHeaders,
          },
        },
      );
    }

    return new Response(null, {
      status: 302,
      headers: {
        Location: fallbackUrl,
        ...noCacheHeaders,
      },
    });
  }

  /**
   * Main HTTP Entry Point for NR OPTICALS Server APIs.
   * Enforces Origin validation, CORS headers, preflight responses, and security headers on every API response.
   */

  export async function handleApiRequest(
    request: Request,
    env: unknown = {},
  ): Promise<Response | null> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return null;

    if (request.method === "OPTIONS") {
      return addCorsAndSecurityHeaders(new Response(null, { status: 204 }), request);
    }

    // Enforce request body size limit (6 MiB) on mutating requests
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 6 * 1024 * 1024) {
      return addCorsAndSecurityHeaders(
        json({ success: false, error: "Payload too large (max 6 MB)" }, 413),
        request,
      );
    }

    const res = await internalHandleApiRequest(request, env);
    if (!res) return null;
    return addCorsAndSecurityHeaders(res, request);
  }
