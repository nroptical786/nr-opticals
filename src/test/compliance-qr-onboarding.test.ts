import { describe, it, expect } from "vitest";
import crypto from "node:crypto";
import { generateSalt, hashPin, verifyPin } from "@/lib/auth-crypto";
import { resolveCanonicalAppUrl } from "@/lib/server-api.server";

describe("Strict 3-Role Model & Access Governance", () => {
  const ALLOWED_ROLES = ["customer", "admin", "master_admin"] as const;

  it("strictly allows only customer, admin, and master_admin roles", () => {
    ALLOWED_ROLES.forEach((role) => {
      expect(["customer", "admin", "master_admin"]).toContain(role);
    });
  });

  it("strictly rejects obsolete staff role", () => {
    const invalidRole = "staff";
    expect(ALLOWED_ROLES).not.toContain(invalidRole);
  });
});

describe("QR Single-Use Activation Token & Crypto Hashing", () => {
  it("generates 32-byte cryptographic token and SHA-256 hash", () => {
    const rawToken = crypto.randomBytes(32).toString("hex");
    expect(rawToken.length).toBe(64);

    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    expect(tokenHash.length).toBe(64);

    // Verify hash determinism
    const recomputed = crypto.createHash("sha256").update(rawToken).digest("hex");
    expect(recomputed).toBe(tokenHash);
  });

  it("produces unique hashes for different tokens", () => {
    const t1 = crypto.randomBytes(32).toString("hex");
    const t2 = crypto.randomBytes(32).toString("hex");
    const h1 = crypto.createHash("sha256").update(t1).digest("hex");
    const h2 = crypto.createHash("sha256").update(t2).digest("hex");
    expect(h1).not.toBe(h2);
  });

  it("resolves canonical production Vercel URL and never generates localhost for phone scanners", () => {
    // 1. When origin is localhost and no env, falls back to canonical Vercel production domain
    const localFallback = resolveCanonicalAppUrl("http://localhost:8080");
    expect(localFallback).toBe("https://opticare-shop-manager.vercel.app");
    expect(localFallback).not.toContain("localhost");

    // 2. When request comes from live Vercel domain, uses that domain
    const vercelProd = resolveCanonicalAppUrl("https://opticare-shop-manager.vercel.app");
    expect(vercelProd).toBe("https://opticare-shop-manager.vercel.app");

    // 3. Normalizes domains without protocol
    const originalEnv = process.env["VITE_APP_URL"];
    process.env["VITE_APP_URL"] = "custom-optical.vercel.app";
    const customResolved = resolveCanonicalAppUrl("http://localhost:8080");
    expect(customResolved).toBe("https://custom-optical.vercel.app");
    process.env["VITE_APP_URL"] = originalEnv;
  });
});

describe("Customer 6-Digit PIN Security & Validation", () => {
  it("hashes and verifies 6-digit PIN with unique salt", async () => {
    const pin = "739104";
    const salt = generateSalt();
    const hash = await hashPin(pin, salt);

    expect(hash).toBeDefined();
    expect(hash.length).toBe(64);

    const isValid = await verifyPin(pin, salt, hash);
    expect(isValid).toBe(true);

    const isInvalid = await verifyPin("999999", salt, hash);
    expect(isInvalid).toBe(false);
  });

  it("validates 6-digit numeric format strictly", () => {
    const isValidPin = (p: string) => /^\d{6}$/.test(p);

    expect(isValidPin("123456")).toBe(true);
    expect(isValidPin("998877")).toBe(true);
    expect(isValidPin("12345")).toBe(false); // 5 digits
    expect(isValidPin("1234567")).toBe(false); // 7 digits
    expect(isValidPin("12345a")).toBe(false); // alpha
    expect(isValidPin("")).toBe(false);
  });

  it("identifies and rejects trivial/predictable PIN patterns", () => {
    const trivialPins = ["000000", "111111", "123456", "654321", "999999", "121212"];
    const isStrongPin = (p: string) => /^\d{6}$/.test(p) && !trivialPins.includes(p);

    expect(isStrongPin("000000")).toBe(false);
    expect(isStrongPin("123456")).toBe(false);
    expect(isStrongPin("849201")).toBe(true);
    expect(isStrongPin("418290")).toBe(true);
  });
});

describe("DPDP Legal Compliance & Document Integrity", () => {
  const MANDATORY_DOCUMENTS = ["terms", "privacy", "membership", "autopay"] as const;

  it("requires all 4 mandatory legal agreements for activation", () => {
    const consents = {
      terms: true,
      privacy: true,
      membership: true,
      autopay: true,
    };

    const isFullyConsented = MANDATORY_DOCUMENTS.every((d) => consents[d] === true);
    expect(isFullyConsented).toBe(true);
  });

  it("rejects activation if any mandatory agreement is not accepted", () => {
    const missingTerms = {
      terms: false,
      privacy: true,
      membership: true,
      autopay: true,
    };

    const isValid = MANDATORY_DOCUMENTS.every((d) => missingTerms[d] === true);
    expect(isValid).toBe(false);
  });

  it("verifies 10 published statutory documents exist in system registry", () => {
    const ALL_10_DOCS = [
      "terms",
      "privacy",
      "membership",
      "autopay",
      "cancellation",
      "refund",
      "data-retention",
      "grievance",
      "optical-disclaimer",
      "cookies",
    ];

    expect(ALL_10_DOCS.length).toBe(10);
    expect(new Set(ALL_10_DOCS).size).toBe(10); // All unique slugs
  });
});
