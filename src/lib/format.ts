import { addMonths, format, parseISO } from "date-fns";
import type { EyeValues } from "./types";

export const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

export const formatDate = (iso: string | null | undefined) =>
  iso ? format(parseISO(iso), "d MMM yyyy") : "—";

/** Next monthly billing date after a given date (same day next month). */
export const nextMonthlyBilling = (fromIso: string) =>
  format(addMonths(parseISO(fromIso), 1), "yyyy-MM-dd");

/** Extract a YouTube video id from common URL shapes; null if not YouTube. */
export function youtubeId(url: string): string | null {
  try {
    const u = new URL(url.trim());
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.pathname === "/watch") return u.searchParams.get("v");
      const m = u.pathname.match(/^\/(embed|shorts|live)\/([\w-]{6,})/);
      if (m) return m[2] ?? null;
    }
    return null;
  } catch {
    return null;
  }
}

export const formatPower = (n: number) => (n > 0 ? `+${n.toFixed(2)}` : n.toFixed(2));

/** Validate one eye's values. Returns error messages keyed by field. */
export function validateEye(v: EyeValues): Partial<Record<keyof EyeValues, string>> {
  const e: Partial<Record<keyof EyeValues, string>> = {};
  const quarter = (n: number) => Math.abs(Math.round(n * 4) - n * 4) < 1e-9;
  if (Number.isNaN(v.sph) || v.sph < -20 || v.sph > 20 || !quarter(v.sph))
    e.sph = "SPH must be −20 to +20 in 0.25 steps";
  if (Number.isNaN(v.cyl) || v.cyl < -10 || v.cyl > 10 || !quarter(v.cyl))
    e.cyl = "CYL must be −10 to +10 in 0.25 steps";
  if (Number.isNaN(v.axis) || v.axis < 0 || v.axis > 180 || !Number.isInteger(v.axis))
    e.axis = "AXIS must be a whole number 0–180";
  return e;
}

export const validPD = (pd: number) => !Number.isNaN(pd) && pd >= 40 && pd <= 80;
