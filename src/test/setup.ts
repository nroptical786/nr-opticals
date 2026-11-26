import "@testing-library/jest-dom/vitest";
import fs from "node:fs";
import path from "node:path";

// Load .env into process.env for testing
try {
  const envPath = path.resolve(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf-8");
    for (const line of content.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx > 0) {
        const key = trimmed.slice(0, eqIdx).trim();
        const val = trimmed.slice(eqIdx + 1).trim();
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
} catch (e) {
  console.warn("Could not load .env in setup.ts:", e);
}

// Fallback for SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY if not already set
  if (!process.env["SUPABASE_URL"] && process.env["VITE_SUPABASE_URL"]) {
    process.env["SUPABASE_URL"] = process.env["VITE_SUPABASE_URL"];
  }
    if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
      process.env["SUPABASE_SERVICE_ROLE_KEY"] = "test_service_role_key";
    }

    Object.defineProperty(window, "scrollTo", {
      writable: true,
      value: () => { },
    });

    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => { },
        removeListener: () => { },
        addEventListener: () => { },
        removeEventListener: () => { },
        dispatchEvent: () => { },
      }),
    });
