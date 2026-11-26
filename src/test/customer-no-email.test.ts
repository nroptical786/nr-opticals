import { describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";

describe("Customer Account Creation Without Email", () => {
  it("POST /api/customers does not extract or persist customer email", () => {
    const serverApi = fs.readFileSync(
      path.resolve(__dirname, "../lib/server-api.server.ts"),
      "utf8",
    );
    const postCustomerBlock = serverApi.slice(
      serverApi.indexOf('url.pathname === "/api/customers" && request.method === "POST"'),
      serverApi.indexOf('const subId = crypto.randomUUID'),
    );
    expect(postCustomerBlock).not.toContain("body.email");
    expect(postCustomerBlock).not.toContain("email,");
  });
});
