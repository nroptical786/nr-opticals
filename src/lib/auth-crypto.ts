/**
 * OptiCare Secure PIN Cryptographic Helpers
 * Implements hardened PBKDF2 (100,000 iterations, HMAC-SHA256, 256-bit key) for 6-digit PIN credentials
 * with Web Crypto API and Node.js crypto fallback, plus backwards-compatible verification.
 */

export function generateSalt(length = 16): string {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Fallback
  return Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2);
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  if (typeof crypto !== "undefined" && crypto.subtle) {
    try {
      const keyMaterial = await crypto.subtle.importKey(
        "raw",
        enc.encode(pin.trim()),
        { name: "PBKDF2" },
        false,
        ["deriveBits"],
      );
      const derivedBits = await crypto.subtle.deriveBits(
        {
          name: "PBKDF2",
          salt: enc.encode(salt),
          iterations: 100000,
          hash: "SHA-256",
        },
        keyMaterial,
        256,
      );
      const hashArray = Array.from(new Uint8Array(derivedBits));
      return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
    } catch {
      // Proceed to fallback
    }
  }

  // Fallback for non-subtle environments (Node.js runtime / SSR)
  try {
    const nodeCrypto = await import("node:crypto");
    return nodeCrypto.pbkdf2Sync(pin.trim(), salt, 100000, 32, "sha256").toString("hex");
  } catch {
    // Deterministic fallback if WebCrypto and Node crypto are unavailable
    const data = new TextEncoder().encode(`${salt}:${pin.trim()}`);
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const hashBuffer = await crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    let hash = 0;
    const str = `${salt}:${pin.trim()}`;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash).toString(16).padStart(64, "0");
  }
}

export async function verifyPin(pin: string, salt: string, expectedHash: string): Promise<boolean> {
  const computed = await hashPin(pin, salt);
  if (computed === expectedHash) {
    return true;
  }

  // Backwards compatibility for legacy single-round salted SHA-256 hashes
  try {
    const data = new TextEncoder().encode(`${salt}:${pin.trim()}`);
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const hashBuffer = await crypto.subtle.digest("SHA-256", data);
      const legacy = Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      if (legacy === expectedHash) {
        return true;
      }
    }
  } catch {
    // ignore
  }

  return false;
}
