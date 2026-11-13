import { describe, expect, it } from "vitest";
import { nextMonthlyBilling, validPD, validateEye, youtubeId } from "./format";
import { MEMBERSHIP_PRICE } from "./demo-data";

describe("membership rules", () => {
  it("default membership price is ₹20/month", () => {
    expect(MEMBERSHIP_PRICE).toBe(20);
  });
  it("next billing is one month later", () => {
    expect(nextMonthlyBilling("2026-10-05")).toBe("2026-11-05");
  });
});

describe("youtube links", () => {
  it("parses watch, short and embed URLs", () => {
    expect(youtubeId("https://www.youtube.com/watch?v=abc123XYZ")).toBe("abc123XYZ");
    expect(youtubeId("https://youtu.be/abc123XYZ")).toBe("abc123XYZ");
    expect(youtubeId("https://www.youtube.com/embed/abc123XYZ")).toBe("abc123XYZ");
  });
  it("rejects non-YouTube URLs", () => {
    expect(youtubeId("https://vimeo.com/123")).toBeNull();
  });
});

describe("prescription validation", () => {
  it("accepts valid values", () => {
    expect(validateEye({ sph: -1.25, cyl: -0.5, axis: 90 })).toEqual({});
  });
  it("rejects axis above 180 and non-quarter SPH", () => {
    const e = validateEye({ sph: -1.3, cyl: 0, axis: 181 });
    expect(e.sph).toBeDefined();
    expect(e.axis).toBeDefined();
  });
  it("PD must be 40–80", () => {
    expect(validPD(63)).toBe(true);
    expect(validPD(90)).toBe(false);
  });
});
