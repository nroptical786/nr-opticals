import { describe, expect, it } from "vitest";
import { mapRazorpayStatus, verifyWebhookSignature } from "@/lib/razorpay";

describe("Razorpay Integration & Security", () => {
  it("maps provider subscription states accurately to NR OPTICALS statuses", () => {
    expect(mapRazorpayStatus("active")).toBe("active");
    expect(mapRazorpayStatus("authenticated")).toBe("pending_auth");
    expect(mapRazorpayStatus("created")).toBe("pending_auth");
    expect(mapRazorpayStatus("pending")).toBe("past_due");
    expect(mapRazorpayStatus("halted")).toBe("past_due");
    expect(mapRazorpayStatus("cancelled")).toBe("cancelled");
    expect(mapRazorpayStatus("completed")).toBe("expired");
    expect(mapRazorpayStatus("expired")).toBe("expired");
    expect(mapRazorpayStatus("unknown_event")).toBe("failed");
  });

  it("verifies webhook HMAC-SHA256 signature correctly", async () => {
    const rawBody = JSON.stringify({
      event: "subscription.charged",
      payload: {
        subscription: { entity: { id: "sub_12345", status: "active" } },
        payment: { entity: { id: "pay_98765", amount: 1000, status: "captured" } },
      },
    });
    const webhookSecret = "secret_webhook_test_key_123";

    // Compute expected signature using Web Crypto API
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
    const expectedHex = Array.from(new Uint8Array(signatureBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    // Valid signature should verify
    const isValid = await verifyWebhookSignature(rawBody, expectedHex, webhookSecret);
    expect(isValid).toBe(true);

    // Tampered body or secret should fail
    const isTampered = await verifyWebhookSignature(
      rawBody + "tampered",
      expectedHex,
      webhookSecret,
    );
    expect(isTampered).toBe(false);

    const isWrongSecret = await verifyWebhookSignature(rawBody, expectedHex, "wrong_secret");
    expect(isWrongSecret).toBe(false);
  });
});
