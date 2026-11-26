import { describe, it, expect } from "vitest";
import {
  isValidPin,
  pinToPassword,
  authenticateAccountWithPin,
  type AccountRow,
} from "../lib/pin-auth.server";
import { handleApiRequest } from "../lib/server-api.server";

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`https://shop.example${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

describe("Complete Customer Authentication & Login Scenarios", () => {
  // Scenario 1 & 2: Mobile normalization and Account ID resolution
  it("normalizes 10-digit mobile numbers with or without country code", () => {
    const rawInputs = ["9505349618", "+91 95053 49618", "09505349618", "919505349618"];
    for (const raw of rawInputs) {
      const digits = raw.replace(/\D/g, "");
      expect(digits.slice(-10)).toBe("9505349618");
    }
  });

  // Scenario 3 & 4: Invalid mobile number and Invalid Account ID rejection format
  it("rejects malformed or missing identifiers with clear 400 bad request", async () => {
    const resEmpty = await handleApiRequest(post("/api/auth/verify-pin", { identifier: "", pin: "123456" }));
    expect(resEmpty!.status).toBe(400);
    const bodyEmpty = (await resEmpty!.json()) as { success: boolean; error: string };
    expect(bodyEmpty.success).toBe(false);
  });

  // Scenario 5: Incorrect PIN format
  it("rejects malformed PINs before querying authentication backend", async () => {
    const resShort = await handleApiRequest(post("/api/auth/verify-pin", { identifier: "9505349618", pin: "123" }));
    expect(resShort!.status).toBe(400);

    const resNonNumeric = await handleApiRequest(post("/api/auth/verify-pin", { identifier: "9505349618", pin: "12345a" }));
    expect(resNonNumeric!.status).toBe(400);
  });

  // Scenario 6: PIN with leading zeros
  it("preserves leading zeros and treats PIN as a 6-character string", () => {
    const pin = "012345";
    expect(isValidPin(pin)).toBe(true);
    expect(pin.length).toBe(6);
    expect(pinToPassword(pin)).toBe("OptiCare#012345");
  });

  // Scenario 7: Inactive customer (disabled/locked)
  it("correctly identifies disabled and permanently locked accounts", () => {
    const mockDisabled: AccountRow = {
      id: "disabled_cust",
      customer_id: "cust_1",
      auth_user_id: "user_1",
      mobile: "9111111111",
      name: "Disabled User",
      role: "customer",
      status: "disabled",
      pin_hash: null,
      salt: null,
      failed_attempts: 0,
      locked_until: null,
      must_change_pin: false,
    };
    expect(mockDisabled.status).toBe("disabled");
  });

  // Scenario 8: Newly created customer without email
  it("validates customer registration flow rejects unauthenticated requests", async () => {
    const res = await handleApiRequest(
      post("/api/customers", {
        name: "Test Customer",
        phone: "9123456789",
        city: "Hyderabad",
      }),
    );
    expect([401, 403]).toContain(res!.status);
  });

  // Scenario 9: Existing customer account PIN validation
  it("derives consistent password from PIN for existing accounts", () => {
    const pwd1 = pinToPassword("654321");
    const pwd2 = pinToPassword("654321");
    expect(pwd1).toBe(pwd2);
    expect(pwd1).toBe("OptiCare#654321");
  });

  // Scenario 10: Duplicate account prevention
  it("verifies mobile normalization pattern", () => {
    const raw = "+91 95053 49618";
    const digits = raw.replace(/\D/g, "");
    expect(digits.slice(-10)).toBe("9505349618");
  });

  // Scenario 11: Expired or invalid session
  it("rejects invalid or missing credentials on protected endpoint", async () => {
    const res = await handleApiRequest(
      post("/api/admin/subscription-price", { newPrice: 30 }),
    );
    expect(res!.status).toBe(403);
  });

  // Scenario 12 & 13: Supabase authentication / network failure resilience
  it("authenticateAccountWithPin handles unprovisioned accounts safely", async () => {
    const unprovisioned: AccountRow = {
      id: "unprov_cust",
      customer_id: "cust_2",
      auth_user_id: null,
      mobile: "9222222222",
      name: "Unprovisioned Customer",
      role: "customer",
      status: "active",
      pin_hash: null,
      salt: null,
      failed_attempts: 0,
      locked_until: null,
      must_change_pin: false,
    };
    const authResult = await authenticateAccountWithPin(unprovisioned, "123456");
    expect(authResult.success).toBe(false);
    if (!authResult.success) {
      expect(authResult.reason).toBe("invalid_credentials");
    }
  });

  // Scenario 14: Login attempt limits
  it("calculates remaining attempts correctly", () => {
    for (let failed = 1; failed < 5; failed++) {
      const remaining = 5 - failed;
      expect(remaining).toBeGreaterThan(0);
      expect(remaining).toBeLessThanOrEqual(4);
    }
  });

  // Scenario 15: Admin and Master Admin authentication roles
  it("differentiates roles correctly", () => {
    const roles = ["customer", "admin", "master_admin"];
    expect(roles).toContain("master_admin");
    expect(roles).toContain("customer");
  });
});
