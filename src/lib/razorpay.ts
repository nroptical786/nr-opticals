/**
 * NR OPTICALS Razorpay Subscriptions Integration Architecture
 * Built by Ibrahim Labs
 *
 * NOTE: Razorpay Secret Key is STRICTLY SERVER-SIDE.
 * Client only interacts with VITE_RAZORPAY_KEY_ID and checkout scripts.
 */

export interface RazorpaySubscriptionOptions {
  key: string;
  subscription_id: string;
  name: string;
  description: string;
  image?: string;
  notes?: Record<string, string>;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: {
    color?: string;
  };
  handler: (response: RazorpayPaymentSuccessPayload) => void;
  modal?: {
    ondismiss?: () => void;
  };
}

export interface RazorpayPaymentSuccessPayload {
  razorpay_payment_id: string;
  razorpay_subscription_id: string;
  razorpay_signature: string;
}

export interface RazorpayWebhookEvent {
  entity: string;
  account_id: string;
  event:
    | "subscription.authenticated"
    | "subscription.activated"
    | "subscription.charged"
    | "subscription.completed"
    | "subscription.updated"
    | "subscription.pending"
    | "subscription.halted"
    | "subscription.cancelled"
    | "subscription.paused"
    | "subscription.resumed"
    | "payment.failed"
    | "payment.authorized"
    | "payment.captured";
  contains: string[];
  payload: {
    subscription?: {
      entity: {
        id: string;
        plan_id: string;
        customer_id?: string;
        status:
          | "created"
          | "authenticated"
          | "active"
          | "pending"
          | "halted"
          | "cancelled"
          | "completed"
          | "expired";
        current_start: number;
        current_end: number;
        charge_at: number;
        notes?: Record<string, string>;
      };
    };
    payment?: {
      entity: {
        id: string;
        amount: number;
        currency: string;
        status: "captured" | "failed" | "authorized";
        order_id?: string;
        invoice_id?: string;
        method?: string;
        error_code?: string;
        error_description?: string;
      };
    };
  };
  created_at: number;
}

const metaEnv =
  typeof import.meta !== "undefined"
    ? (import.meta as unknown as { env?: Record<string, string> }).env
    : undefined;
const procEnv = typeof process !== "undefined" ? process.env : undefined;
const rawRazorpayKey = metaEnv?.["VITE_RAZORPAY_KEY_ID"] || procEnv?.["VITE_RAZORPAY_KEY_ID"];

export const isRazorpayConfigured = Boolean(
  typeof rawRazorpayKey === "string" &&
  rawRazorpayKey.length > 5 &&
  !rawRazorpayKey.includes("your-key"),
);

export function getRazorpayKey(): string | null {
  return isRazorpayConfigured ? (rawRazorpayKey as string) : null;
}

/**
 * Dynamically loads the official Razorpay Checkout v1 script
 */
export function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if ((window as unknown as { Razorpay?: unknown }).Razorpay) return resolve(true);

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      console.error("Failed to load Razorpay checkout script");
      resolve(false);
    };
    document.body.appendChild(script);
  });
}

/**
 * Verifies Razorpay Webhook HMAC-SHA256 signature using the Web Crypto API
 * This can be used both in edge functions / server routes and local integration tests.
 */
export async function verifyWebhookSignature(
  rawBody: string,
  signature: string,
  webhookSecret: string,
): Promise<boolean> {
  if (!rawBody || !signature || !webhookSecret) return false;
  try {
    const encoder = new TextEncoder();
    const keyData = encoder.encode(webhookSecret);
    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      keyData,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const signatureBuffer = await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(rawBody));
    const computedSignature = Array.from(new Uint8Array(signatureBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    // Constant-time comparison to prevent timing attacks
    const a = computedSignature.toLowerCase();
    const b = signature.toLowerCase();
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
      diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
  } catch (err) {
    console.error("Signature verification error:", err);
    return false;
  }
}

/**
 * Maps Razorpay subscription status to NR OPTICALS subscription status
 */
export function mapRazorpayStatus(
  rzpStatus: string,
): "active" | "past_due" | "cancelled" | "expired" | "pending_auth" | "failed" {
  switch (rzpStatus) {
    case "active":
      return "active";
    case "authenticated":
    case "created":
      return "pending_auth";
    case "pending":
    case "halted":
      return "past_due";
    case "cancelled":
      return "cancelled";
    case "completed":
    case "expired":
      return "expired";
    default:
      return "failed";
  }
}
