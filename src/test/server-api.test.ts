import { describe, expect, it } from "vitest";
import crypto from "node:crypto";
import { handleApiRequest } from "@/lib/server-api";

describe("Server-Side API & Payment Verification", () => {
  it("responds to /api/health with system readiness status and ₹20 price", async () => {
    const req = new Request("http://localhost:8080/api/health", { method: "GET" });
    const res = await handleApiRequest(req, {});
    expect(res).not.toBeNull();
    expect(res!.status).toBe(200);

    const data = (await res!.json()) as {
      status: string;
      supabaseConfigured: boolean;
      activeSubscriptionPrice: number;
    };
    expect(data.status).toBe("healthy");
    expect(typeof data.supabaseConfigured).toBe("boolean");
    expect(data.activeSubscriptionPrice).toBe(20);
  });

  it("handles ₹20 order creation in live or test simulation mode", async () => {
    const req = new Request("http://localhost:8080/api/razorpay/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: "test_customer_123",
        amount: 20,
        purpose: "Care Plus Membership (₹20/mo)",
      }),
    });

    const res = await handleApiRequest(req, {});
    expect(res).not.toBeNull();
    const data = (await res!.json()) as {
      success: boolean;
      simulation?: boolean;
      amount?: number;
      orderId?: string;
    };

    expect(data.amount === 20 || data.amount === 2000).toBe(true);
    expect(data.success === true || data.simulation === true).toBe(true);
  });

  it("creates ₹20 recurring subscription mandate via /api/razorpay/create-subscription", async () => {
    const req = new Request("http://localhost:8080/api/razorpay/create-subscription", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: "test_cust_mandate_01",
        planCode: "opticare_monthly_20",
      }),
    });

    const res = await handleApiRequest(req, {});
    expect(res).not.toBeNull();
    const data = (await res!.json()) as {
      success: boolean;
      subscriptionId?: string;
      amount?: number;
    };

    expect(data.success).toBe(true);
    expect(data.subscriptionId).toBeDefined();
    expect(data.amount).toBe(20);
  });

  it("rejects forged payment signatures on /api/razorpay/verify-payment", async () => {
    const originalSecret = process.env["RAZORPAY_KEY_SECRET"];
    process.env["RAZORPAY_KEY_SECRET"] = "test_razorpay_secret_key_999";

    const forgedReq = new Request("http://localhost:8080/api/razorpay/verify-payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        razorpay_payment_id: "pay_test_12345",
        razorpay_order_id: "order_test_67890",
        razorpay_signature: "forged_invalid_signature_hex",
        customerId: "c1",
        amount: 20,
      }),
    });

    const res = await handleApiRequest(forgedReq, {});
    expect(res).not.toBeNull();
    expect(res!.status).toBe(400);

    const data = (await res!.json()) as { success: boolean; error: string };
    expect(data.success).toBe(false);
    expect(data.error).toContain("Invalid cryptographic payment signature");

    process.env["RAZORPAY_KEY_SECRET"] = originalSecret;
  });

  it("allows Master Admin to update subscription price via /api/admin/subscription-price", async () => {
    const req = new Request("http://localhost:8080/api/admin/subscription-price", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        newPrice: 20,
        reason: "Test suite verifying master admin authority",
        actorId: "master_admin",
        actorRole: "master_admin",
      }),
    });

    const res = await handleApiRequest(req, {});
    expect(res).not.toBeNull();
    expect(res!.status).toBe(200);

    const data = (await res!.json()) as { success: boolean; newPrice: number };
    expect(data.success).toBe(true);
    expect(data.newPrice).toBe(20);
  });

  it("STRICT SECURITY: Rejects unauthorized subscription price modification by Store Admin, Staff, or Customer", async () => {
    // 1. Store Admin attempt
    const adminReq = new Request("http://localhost:8080/api/admin/subscription-price", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        newPrice: 15,
        reason: "Unauthorized admin discount attempt",
        actorId: "admin_store",
        actorRole: "admin",
      }),
    });
    const adminRes = await handleApiRequest(adminReq, {});
    expect(adminRes!.status).toBe(403);
    const adminData = (await adminRes!.json()) as { success: boolean; error: string };
    expect(adminData.success).toBe(false);
    expect(adminData.error).toContain("Only Master Admin has permission");

    // 2. Customer attempt
    const custReq = new Request("http://localhost:8080/api/admin/subscription-price", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        newPrice: 5,
        actorId: "cust_priya",
        actorRole: "customer",
      }),
    });
    const custRes = await handleApiRequest(custReq, {});
    expect(custRes!.status).toBe(403);

    // 3. Staff attempt
    const staffReq = new Request("http://localhost:8080/api/admin/subscription-price", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        newPrice: 0,
        actorId: "staff_member",
        actorRole: "staff",
      }),
    });
    const staffRes = await handleApiRequest(staffReq, {});
    expect(staffRes!.status).toBe(403);
  });

  it("handles subscription cancellation via /api/razorpay/cancel-subscription", async () => {
    const req = new Request("http://localhost:8080/api/razorpay/cancel-subscription", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subscriptionId: "sub_sim_123",
        customerId: "test_customer",
        reason: "Customer relocated",
      }),
    });

    const res = await handleApiRequest(req, {});
    expect(res).not.toBeNull();
    expect(res!.status).toBe(200);

    const data = (await res!.json()) as { success: boolean; message: string };
    expect(data.success).toBe(true);
    expect(data.message).toContain("cancelled successfully");
  }, 15000);

  it("verifies authentic HMAC signatures and processes webhook idempotently", async () => {
    const webhookSecret = "test_webhook_secret_key_888";
    const originalSecret = process.env["RAZORPAY_WEBHOOK_SECRET"];
    process.env["RAZORPAY_WEBHOOK_SECRET"] = webhookSecret;

    const eventPayload = {
      entity: "event",
      event: "payment.captured",
      id: `evt_test_${Date.now()}`,
      payload: {
        payment: {
          entity: {
            id: `pay_${Date.now()}`,
            amount: 2000,
            status: "captured",
            notes: { customerId: "test_customer" },
          },
        },
      },
    };

    const rawBody = JSON.stringify(eventPayload);

    // Compute valid HMAC-SHA256 signature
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
    const validSignature = Array.from(new Uint8Array(signatureBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    // Test with invalid signature -> 401
    const invalidReq = new Request("http://localhost:8080/api/webhooks/razorpay", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": "tampered_signature_hex",
      },
      body: rawBody,
    });
    const invalidRes = await handleApiRequest(invalidReq, {});
    expect(invalidRes!.status).toBe(401);

    // Test with valid signature -> 200
    const validReq = new Request("http://localhost:8080/api/webhooks/razorpay", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": validSignature,
      },
      body: rawBody,
    });
    const validRes = await handleApiRequest(validReq, {});
    expect(validRes!.status).toBe(200);

    const validData = (await validRes!.json()) as { received: boolean };
    expect(validData.received).toBe(true);

    process.env["RAZORPAY_WEBHOOK_SECRET"] = originalSecret;
  });

  it("CRITICAL SECURITY: Razorpay Webhook fails closed (500) if RAZORPAY_WEBHOOK_SECRET is missing", async () => {
    const originalSecret = process.env["RAZORPAY_WEBHOOK_SECRET"];
    delete process.env["RAZORPAY_WEBHOOK_SECRET"];

    const req = new Request("http://localhost:8080/api/webhooks/razorpay", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": "some_arbitrary_signature",
      },
      body: JSON.stringify({ event: "payment.captured" }),
    });

    const res = await handleApiRequest(req, {});
    expect(res).not.toBeNull();
    expect(res!.status).toBe(500);

    const data = (await res!.json()) as { error: string };
    expect(data.error).toContain("Webhook endpoint not configured");

    process.env["RAZORPAY_WEBHOOK_SECRET"] = originalSecret;
  });

  it("IDEMPOTENCY: Payment verification handles re-submission gracefully without duplicate rows", async () => {
    const secret = "test_razorpay_secret_idempotency_123";
    const originalSecret = process.env["RAZORPAY_KEY_SECRET"];
    process.env["RAZORPAY_KEY_SECRET"] = secret;

    const paymentId = `pay_idem_${Date.now()}`;
    const orderId = `order_idem_${Date.now()}`;
    const signature = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    const payload = {
      razorpay_payment_id: paymentId,
      razorpay_order_id: orderId,
      razorpay_signature: signature,
      customerId: "test_customer",
      amount: 20,
    };

    // First verification call
    const firstReq = new Request("http://localhost:8080/api/razorpay/verify-payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const firstRes = await handleApiRequest(firstReq, {});
    expect(firstRes).not.toBeNull();
    expect(firstRes!.status).toBe(200);

    // Second (duplicate/idempotent) verification call
    const secondReq = new Request("http://localhost:8080/api/razorpay/verify-payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const secondRes = await handleApiRequest(secondReq, {});
    expect(secondRes).not.toBeNull();
    expect(secondRes!.status).toBe(200);
    const secondData = (await secondRes!.json()) as { success: boolean; idempotent?: boolean };
    expect(secondData.success).toBe(true);

    process.env["RAZORPAY_KEY_SECRET"] = originalSecret;
  });

  it("PRIVACY & LEGAL RBAC: Blocks unauthorized access to privacy requests", async () => {
    // 1. Unprivileged user attempting to list all requests without admin privileges
    const unauthReq = new Request("http://localhost:8080/api/legal/privacy-request", {
      method: "GET",
      headers: { "x-user-role": "customer" },
    });
    const unauthRes = await handleApiRequest(unauthReq, {});
    expect(unauthRes).not.toBeNull();
    expect(unauthRes!.status).toBe(403);

    // 2. Customer attempting to PATCH a privacy request status
    const unauthPatch = new Request("http://localhost:8080/api/legal/privacy-request", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-user-role": "customer" },
      body: JSON.stringify({ requestId: "req_test", status: "completed" }),
    });
    const patchRes = await handleApiRequest(unauthPatch, {});
    expect(patchRes).not.toBeNull();
    expect(patchRes!.status).toBe(403);
  });
});
