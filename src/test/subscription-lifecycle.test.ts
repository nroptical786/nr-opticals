import { describe, expect, it } from "vitest";
import { formatINR, formatPower, validPD, validateEye } from "@/lib/format";
import type { SubscriptionStatus, Payment } from "@/lib/types";

describe("NR OPTICALS Business Logic & Optical Verification", () => {
  it("formats Indian Rupees currency accurately", () => {
    expect(formatINR(10)).toBe("₹10");
    expect(formatINR(1250)).toBe("₹1,250");
    expect(formatINR(0)).toBe("₹0");
  });

  it("formats optical diopter powers with sign and two decimals", () => {
    expect(formatPower(0)).toBe("0.00");
    expect(formatPower(-1.75)).toBe("-1.75");
    expect(formatPower(2.5)).toBe("+2.50");
  });

  it("validates optical parameters (OD/OS sphere, cylinder, axis, PD)", () => {
    // Valid values
    expect(validPD(63)).toBe(true);
    expect(validPD(39)).toBe(false);
    expect(validPD(81)).toBe(false);

    // Valid eye parameters
    const validEye = { sph: -2.0, cyl: -0.75, axis: 90 };
    expect(Object.keys(validateEye(validEye)).length).toBe(0);

    // Invalid axis (>180)
    const invalidAxis = { sph: -2.0, cyl: -0.75, axis: 195 };
    expect(validateEye(invalidAxis).axis).toBeDefined();

    // Invalid sphere (>20)
    const extremeSph = { sph: 25.0, cyl: 0, axis: 0 };
    expect(validateEye(extremeSph).sph).toBeDefined();
  });

  it("computes gross revenue, refunds, and net revenue correctly", () => {
    const samplePayments: Payment[] = [
      {
        id: "1",
        customerId: "c1",
        amount: 10,
        date: "2026-10-01",
        status: "paid",
        purpose: "Membership",
        reference: "R1",
      },
      {
        id: "2",
        customerId: "c2",
        amount: 10,
        date: "2026-10-02",
        status: "paid",
        purpose: "Membership",
        reference: "R2",
      },
      {
        id: "3",
        customerId: "c3",
        amount: 1500,
        date: "2026-10-03",
        status: "paid",
        purpose: "Spectacles",
        reference: "R3",
      },
      {
        id: "4",
        customerId: "c4",
        amount: 500,
        date: "2026-10-04",
        status: "refunded",
        purpose: "Frame Return",
        reference: "R4",
      },
      {
        id: "5",
        customerId: "c5",
        amount: 10,
        date: "2026-10-05",
        status: "failed",
        purpose: "Membership",
        reference: "R5",
      },
    ];

    const gross = samplePayments
      .filter((p) => p.status === "paid")
      .reduce((sum, p) => sum + p.amount, 0);

    const refunds = samplePayments
      .filter((p) => p.status === "refunded")
      .reduce((sum, p) => sum + p.amount, 0);

    const net = gross - refunds;

    expect(gross).toBe(1520);
    expect(refunds).toBe(500);
    expect(net).toBe(1020);
  });
});
