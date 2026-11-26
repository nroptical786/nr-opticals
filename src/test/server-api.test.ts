import { describe, expect, it } from "vitest";
import crypto from "node:crypto";
import { handleApiRequest } from "@/lib/server-api.server";

describe("Server-Side API & Payment Verification", () => {
    it("responds to /api/health with minimal non-sensitive readiness status", async () => {
      const req = new Request("http://localhost:8080/api/health", { method: "GET" });
      const res = await handleApiRequest(req, {});
      expect(res).not.toBeNull();
      expect(res!.status).toBe(200);

      const data = (await res!.json()) as Record<string, unknown>;
      expect(data["status"]).toBe("ok");
      expect(typeof data["timestamp"]).toBe("string");
      expect(data["roles"]).toBeUndefined();
      expect(data["supabaseConfigured"]).toBeUndefined();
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





    it("CONSTANT-TIME VERIFICATION: timingSafeEqual and verifyPin prevent timing attacks", async () => {
      const { timingSafeEqual, verifyPin, hashPin, generateSalt } = await import("@/lib/auth-crypto");

      expect(timingSafeEqual("abcdef", "abcdef")).toBe(true);
      expect(timingSafeEqual("abcdef", "abcdeg")).toBe(false);
      expect(timingSafeEqual("abcdef", "abcde")).toBe(false);

      const salt = generateSalt();
      const pin = "718293";
      const hash = await hashPin(pin, salt);

      expect(await verifyPin("718293", salt, hash)).toBe(true);
      expect(await verifyPin("000000", salt, hash)).toBe(false);
    });

    it("MEMBERSHIP CANCELLATION: /api/membership/cancel-request enforces customer role and validates payload", async () => {
      // 1. Rejects unauthenticated / missing customerId
      const unauthReq = new Request("http://localhost:8080/api/membership/cancel-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "No longer need membership" }),
      });
      const unauthRes = await handleApiRequest(unauthReq, {});
      expect(unauthRes).not.toBeNull();
      expect(unauthRes!.status).toBe(401);

        // 2. Rejects spoofed x-user-role / x-customer-id headers without a verified Bearer session
        const spoofedReq = new Request("http://localhost:8080/api/membership/cancel-request", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-user-role": "customer",
            "x-customer-id": "cust_test_123",
          },
          body: JSON.stringify({
            customerId: "cust_test_123",
            reason: "Cancelled UPI AutoPay mandate in PhonePe",
            upiApp: "PhonePe",
            mandateCancelledInApp: true,
          }),
        });
      const spoofedRes = await handleApiRequest(spoofedReq, {});
      expect(spoofedRes).not.toBeNull();
      expect(spoofedRes!.status).toBe(401);
    });

      it("CUSTOMER PROFILE SECURITY: Unauthenticated or header-spoofed PATCH /api/customers/:id is rejected", async () => {
        const custReq = new Request("http://localhost:8080/api/customers/cust_test_123", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-user-role": "master_admin",
            "x-customer-id": "cust_test_123",
          },
          body: JSON.stringify({ name: "Hacked Name" }),
        });
        const custRes = await handleApiRequest(custReq, {});
        expect(custRes).not.toBeNull();
        expect(custRes!.status).toBe(401);
      });

        it("SETTINGS MANAGEMENT RBAC: /api/settings rejects spoofed x-user-role header without verified session", async () => {
          const custReq = new Request("http://localhost:8080/api/settings", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-user-role": "master_admin",
            },
            body: JSON.stringify({ shop_name: "Hacked Optical" }),
          });
          const custRes = await handleApiRequest(custReq, {});
          expect(custRes).not.toBeNull();
          expect(custRes!.status).toBe(401);
        });

        it("SECURITY HEADERS & PAYLOAD LIMITS: Enforces HSTS, nosniff, DENY, no-store, and 413 body limit", async () => {
          const healthRes = await handleApiRequest(new Request("http://localhost:8080/api/health"), {});
          expect(healthRes).not.toBeNull();
          expect(healthRes!.status).toBe(200);
          expect(healthRes!.headers.get("X-Content-Type-Options")).toBe("nosniff");
          expect(healthRes!.headers.get("X-Frame-Options")).toBe("DENY");
          expect(healthRes!.headers.get("Strict-Transport-Security")).toContain("max-age=31536000");
          expect(healthRes!.headers.get("Cache-Control")).toContain("no-store");

          const hugeReq = new Request("http://localhost:8080/api/auth/verify-pin", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Content-Length": String(10 * 1024 * 1024),
            },
            body: "{}",
          });
          const hugeRes = await handleApiRequest(hugeReq, {});
          expect(hugeRes).not.toBeNull();
          expect(hugeRes!.status).toBe(413);
        });
      });
