import { describe, it, expect } from "vitest";

// Partner Distribution Logic matching src/lib/server-api.ts calculatePartnerShare
function calculatePartnerShare(grossAmount: number, gatewayFee: number) {
  const net = Math.max(0, grossAmount - gatewayFee);

  // Shortfall rule: If net distributable is less than ₹4 (₹2 Tech + ₹2 Doctor),
  // Tech & Doctor split available pool 50/50, and Store receives ₹0.
  if (net < 4.0) {
    const half = Number((net / 2).toFixed(2));
    return {
      grossAmount,
      gatewayFee,
      netDistributable: net,
      developerFee: half,
      doctorFee: Number((net - half).toFixed(2)),
      opticalShopShare: 0,
    };
  }

  const developerFee = 2.0;
  const doctorFee = 2.0;
  const opticalShopShare = Number((net - developerFee - doctorFee).toFixed(2));

  return {
    grossAmount,
    gatewayFee,
    netDistributable: Number(net.toFixed(2)),
    developerFee,
    doctorFee,
    opticalShopShare,
  };
}

// Refund Reversal Logic: Reverses in exact ratio of original settlement
function calculateRefundReversal(
  originalShare: ReturnType<typeof calculatePartnerShare>,
  refundAmount: number,
) {
  const refundRatio = refundAmount / originalShare.grossAmount;
  return {
    refundAmount,
    developerReversal: Number((originalShare.developerFee * refundRatio).toFixed(2)),
    doctorReversal: Number((originalShare.doctorFee * refundRatio).toFixed(2)),
    opticalShopReversal: Number((originalShare.opticalShopShare * refundRatio).toFixed(2)),
  };
}

describe("Tripartite Partnership Revenue Distribution", () => {
  it("allocates ₹20.00 standard subscription with ₹0.47 gateway fee correctly", () => {
    const res = calculatePartnerShare(20.0, 0.47);

    expect(res.grossAmount).toBe(20.0);
    expect(res.gatewayFee).toBe(0.47);
    expect(res.netDistributable).toBe(19.53);
    // Fixed flat shares
    expect(res.developerFee).toBe(2.0);
    expect(res.doctorFee).toBe(2.0);
    // Residual store owner share
    expect(res.opticalShopShare).toBe(15.53);

    // Sum verification
    const totalAllocated = res.developerFee + res.doctorFee + res.opticalShopShare;
    expect(Number(totalAllocated.toFixed(2))).toBe(res.netDistributable);
  });

  it("allocates ₹20.00 subscription with 0 gateway fee in direct/offline scenario", () => {
    const res = calculatePartnerShare(20.0, 0.0);

    expect(res.netDistributable).toBe(20.0);
    expect(res.developerFee).toBe(2.0);
    expect(res.doctorFee).toBe(2.0);
    expect(res.opticalShopShare).toBe(16.0);
  });

  it("handles deficit / shortfall scenario when net collection is less than ₹4.00", () => {
    // Gross ₹3.00 with ₹0.50 gateway fee -> Net ₹2.50
    const res = calculatePartnerShare(3.0, 0.5);

    expect(res.netDistributable).toBe(2.5);
    // Tech & Doctor split 50/50
    expect(res.developerFee).toBe(1.25);
    expect(res.doctorFee).toBe(1.25);
    // Optical Store receives 0
    expect(res.opticalShopShare).toBe(0);
  });

  it("handles extreme shortfall when net is ₹0", () => {
    const res = calculatePartnerShare(1.0, 1.5);

    expect(res.netDistributable).toBe(0);
    expect(res.developerFee).toBe(0);
    expect(res.doctorFee).toBe(0);
    expect(res.opticalShopShare).toBe(0);
  });

  it("correctly calculates refund reversals in exact original proportions", () => {
    const original = calculatePartnerShare(20.0, 0.47);
    const refund = calculateRefundReversal(original, 20.0); // Full refund

    expect(refund.refundAmount).toBe(20.0);
    expect(refund.developerReversal).toBe(2.0);
    expect(refund.doctorReversal).toBe(2.0);
    expect(refund.opticalShopReversal).toBe(15.53);
  });

  it("correctly calculates partial 50% refund reversals", () => {
    const original = calculatePartnerShare(20.0, 0.47);
    const refund = calculateRefundReversal(original, 10.0); // Partial 50% refund

    expect(refund.developerReversal).toBe(1.0);
    expect(refund.doctorReversal).toBe(1.0);
    expect([7.76, 7.77]).toContain(refund.opticalShopReversal);
  });
});
