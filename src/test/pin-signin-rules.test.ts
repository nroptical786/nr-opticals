import { describe, it, expect } from "vitest";
import { isValidPin, pinToPassword } from "../lib/pin-auth.server";
import { handleApiRequest } from "../lib/server-api.server";

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`https://shop.example${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

describe("PIN sign-in rules", () => {
  it("accepts only exactly 6 digits as a PIN", () => {
    expect(isValidPin("482913")).toBe(true);
    expect(isValidPin("48291")).toBe(false);
    expect(isValidPin("4829134")).toBe(false);
    expect(isValidPin("48a913")).toBe(false);
  });

  it("stores the same PIN as the same sign-in password every time", () => {
    expect(pinToPassword("482913")).toBe(pinToPassword("482913"));
    expect(pinToPassword("482913")).not.toBe(pinToPassword("482914"));
  });

  it("rejects a sign-in attempt whose PIN is not 6 digits before checking any account", async () => {
    const res = await handleApiRequest(post("/api/auth/verify-pin", { identifier: "9999999999", pin: "12" }));
    expect(res!.status).toBe(400);
  });

  it("refuses PIN resets from someone who is not signed in", async () => {
    const res = await handleApiRequest(post("/api/admin/reset-pin", { accountId: "x", newPin: "482913" }));
    expect(res!.status).toBe(403);
  });

  it("ignores role claims sent in headers: no session means no staff account creation", async () => {
    const res = await handleApiRequest(
      post(
        "/api/admin/accounts",
        { id: "new_admin", mobile: "9000000000", name: "X", role: "admin", initialPin: "482913" },
        { "x-user-role": "master_admin" },
      ),
    );
    expect(res!.status).toBe(403);
  });

  it("refuses audit log writes from someone who is not signed in", async () => {
    const res = await handleApiRequest(post("/api/audit-logs", { action: "forged" }));
    expect(res!.status).toBe(401);
  });
});

describe("Membership payment access", () => {
  it("refuses to cancel a membership for someone who is not signed in", async () => {
    const res = await handleApiRequest(
      post("/api/razorpay/cancel-subscription", { customerId: "someone_else", subscriptionId: "sub_x" }),
    );
    expect(res!.status).toBe(401);
  });

  it("refuses to start a membership payment for someone who is not signed in", async () => {
    const res = await handleApiRequest(post("/api/razorpay/create-order", { customerId: "someone_else", amount: 20 }));
    expect(res!.status).toBe(401);
  });

  it("refuses to show a customer's privacy requests to someone who is not signed in", async () => {
    const res = await handleApiRequest(
      new Request("https://shop.example/api/legal/privacy-request?customerId=someone_else"),
    );
    expect(res!.status).toBe(403);
  });
});
