import { describe, it, expect, vi } from "vitest";
import { handleDynamicQrRedirect, handleApiRequest } from "../lib/server-api.server";

describe("Dynamic QR Code Redirect System (/go/optical)", () => {
  it("executes HTTP 302 redirect with strict no-store cache headers when active", async () => {
    const req = new Request("https://nr-opticals.vercel.app/go/optical");
    const res = await handleDynamicQrRedirect(req, "optical");

    expect(res).toBeDefined();
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBeTruthy();
    expect(res.headers.get("Cache-Control")).toContain("no-store");
    expect(res.headers.get("Cache-Control")).toContain("no-cache");
    expect(res.headers.get("Pragma")).toBe("no-cache");
  });

  it("serves branded standby HTML page when disabled or missing", async () => {
    const req = new Request("https://nr-opticals.vercel.app/go/non-existent-slug");
    const res = await handleDynamicQrRedirect(req, "non-existent-slug");

    expect(res).toBeDefined();
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("NR OPTICALS");
    expect(html).toContain("Dynamic QR Service");
    expect(html).toContain("Visit Official Homepage");
  });

  it("requires master_admin authorization to update destination via /api/admin/dynamic-qr", async () => {
    // Unauthenticated request
    const unauthReq = new Request("https://nr-opticals.vercel.app/api/admin/dynamic-qr", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ destinationUrl: "/offers", isEnabled: true }),
    });

    const res = await handleApiRequest(unauthReq, {});
    expect(res).toBeDefined();
    expect(res!.status).toBe(401);
  });
});
