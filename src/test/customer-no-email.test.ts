import { describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";

describe("Customer Account Creation & Profile Management Without Email", () => {
  it("POST /api/customers does not extract or persist customer email", () => {
    const serverApi = fs.readFileSync(
      path.resolve(__dirname, "../lib/server-api.server.ts"),
      "utf8",
    );
    const postCustomerBlock = serverApi.slice(
      serverApi.indexOf('url.pathname === "/api/customers" && request.method === "POST"'),
      serverApi.indexOf("const subId = crypto.randomUUID"),
    );
    expect(postCustomerBlock).not.toContain("body.email");
    expect(postCustomerBlock).not.toContain("email,");
  });

  it("PATCH /api/customers/:id does not extract or update customer email", () => {
    const serverApi = fs.readFileSync(
      path.resolve(__dirname, "../lib/server-api.server.ts"),
      "utf8",
    );
    const patchCustomerBlock = serverApi.slice(
      serverApi.indexOf('if (request.method === "PATCH") {'),
      serverApi.indexOf("const { error: updateErr } = await supabase"),
    );
    expect(patchCustomerBlock).not.toContain("body.email");
    expect(patchCustomerBlock).not.toContain('updateData["email"]');
  });

  it("CustomerProfile form does not contain email input field or email state", () => {
    const customerForms = fs.readFileSync(
      path.resolve(__dirname, "../components/manager/customer-forms.tsx"),
      "utf8",
    );
    expect(customerForms).not.toContain('name="email"');
    expect(customerForms).not.toContain('type="email"');
    expect(customerForms).not.toContain("Email address");
    expect(customerForms).not.toContain("customer@example.com");
  });

  it("Customer search placeholder does not mention email", () => {
    const adminPages = fs.readFileSync(
      path.resolve(__dirname, "../components/manager/admin-pages.tsx"),
      "utf8",
    );
    expect(adminPages).toContain('placeholder="Search by customer name, phone, or city…"');
    expect(adminPages).not.toContain('placeholder="Search by customer name, phone, email, or city…"');
  });
});
