import { describe, it, expect } from "vitest";
import { customerRecords } from "../lib/records";
import {
  normalizeIndianMobile,
  normalizeCustomerName,
  calculatePartnerShare,
} from "../lib/server-api.server";
import type { Customer, Subscription, Payment } from "../lib/types";

describe("Production Reconciliation & Financial Data Integrity", () => {
  it("MRR and Net Collections calculation with 3 active customers at ₹20 each", () => {
    const membershipPrice = 20;
    const activeSubsCount = 3;
    const mrr = activeSubsCount * membershipPrice;

    expect(mrr).toBe(60);

    const payments: Payment[] = [
      {
        id: "pay_1",
        customerId: "cust_1",
        amount: 20,
        status: "paid",
        date: "2026-11-26",
        method: "Razorpay AutoPay",
        purpose: "Care Plus Membership",
        reference: "PAY-100001",
      },
      {
        id: "pay_2",
        customerId: "cust_2",
        amount: 20,
        status: "paid",
        date: "2026-11-26",
        method: "Razorpay AutoPay",
        purpose: "Care Plus Membership",
        reference: "PAY-100002",
      },
      {
        id: "pay_3",
        customerId: "cust_3",
        amount: 20,
        status: "paid",
        date: "2026-11-26",
        method: "Razorpay AutoPay",
        purpose: "Care Plus Membership",
        reference: "PAY-100003",
      },
    ];

    const totalCollected = payments
      .filter((p) => p.status === "paid")
      .reduce((sum, p) => sum + p.amount, 0);

    expect(totalCollected).toBe(60);
    expect(mrr).toBe(totalCollected);

    // Verify statutory partner distribution for each ₹20 payment
    const dist = calculatePartnerShare(20);
    expect(dist.grossAmount).toBe(20);
    expect(dist.gatewayFee).toBe(0.47);
    expect(dist.taxDeductions).toBe(0);
    expect(dist.netDistributable).toBe(19.53);
    expect(dist.developerShare).toBe(2);
    expect(dist.doctorShare).toBe(2);
    expect(dist.opticalOwnerShare).toBe(15.53);
    expect(
      +(dist.developerShare + dist.doctorShare + dist.opticalOwnerShare).toFixed(2),
    ).toBe(dist.netDistributable);
  });

  it("Normalizes Indian mobile numbers consistently across all prefixes and formats", () => {
    expect(normalizeIndianMobile("7396748173")).toBe("7396748173");
    expect(normalizeIndianMobile("+91 73967 48173")).toBe("7396748173");
    expect(normalizeIndianMobile("07396748173")).toBe("7396748173");
    expect(normalizeIndianMobile("+91-73967-48173")).toBe("7396748173");
    expect(normalizeIndianMobile("917396748173")).toBe("7396748173");
  });

  it("Normalizes customer names consistently across case and extra whitespace", () => {
    expect(normalizeCustomerName("  Shaik   Faiyaz Ahmed  ")).toBe("shaik faiyaz ahmed");
    expect(normalizeCustomerName("MOHAMMED IRFAN")).toBe("mohammed irfan");
    expect(normalizeCustomerName("Syeda   Misbah   Fatima")).toBe("syeda misbah fatima");
  });

  it("Customer duplicate prevention matching matrix: Normalized Mobile + Normalized Name", () => {
    const existingCustomers = [
      { name: "Shaik Faiyaz Ahmed", phone: "7396748173", id: "cust_faiyaz" },
      { name: "Mohammed Irfan", phone: "8297297648", id: "cust_irfan" },
    ];

    function checkDuplicate(name: string, phone: string) {
      const normPhone = normalizeIndianMobile(phone);
      const normName = normalizeCustomerName(name);

      const matched = existingCustomers.find(
        (c) =>
          normalizeIndianMobile(c.phone) === normPhone &&
          normalizeCustomerName(c.name) === normName,
      );

      if (matched) {
        return {
          allowed: false,
          error: "A customer with this name and mobile number already exists.",
          existingCustomerId: matched.id,
        };
      }
      return { allowed: true };
    }

    // 1. Same Mobile + Same Name -> Block
    const dupCheck1 = checkDuplicate("shaik faiyaz ahmed", "+91 73967-48173");
    expect(dupCheck1.allowed).toBe(false);
    expect(dupCheck1.error).toBe("A customer with this name and mobile number already exists.");
    expect(dupCheck1.existingCustomerId).toBe("cust_faiyaz");

    // 2. Same Mobile + Different Name -> Allow (family members sharing a phone)
    const familyCheck = checkDuplicate("Farzana Begum", "+91 73967-48173");
    expect(familyCheck.allowed).toBe(true);

    // 3. Different Mobile + Same Name -> Allow (different customer with common name)
    const diffPhoneCheck = checkDuplicate("Shaik Faiyaz Ahmed", "9876543210");
    expect(diffPhoneCheck.allowed).toBe(true);

    // 4. Different Mobile + Different Name -> Allow
    const freshCheck = checkDuplicate("Aisha Khan", "9988776655");
    expect(freshCheck.allowed).toBe(true);
  });

  it("Authoritative subscription resolution: Active status takes precedence over stale cancelled or pending drafts", () => {
    const customers: Customer[] = [
      {
        id: "cust_irfan",
        name: "Mohammed Irfan",
        phone: "8297297648",
        city: "Hyderabad",
        joinedAt: "2026-11-26",
      },
    ];

    // Customer has both an older pending_auth draft AND a newer active subscription
    const subscriptions: Subscription[] = [
      {
        id: "draft_sub_1",
        customerId: "cust_irfan",
        status: "pending_auth",
        startedAt: "2026-11-26T14:53:58.980Z",
        nextBillingAt: "2026-12-26",
        price: 20,
        planName: "Care Plus Membership",
      },
      {
        id: "real_sub_2",
        customerId: "cust_irfan",
        status: "active",
        startedAt: "2026-11-26T14:55:32.022Z",
        nextBillingAt: "2026-12-26",
        price: 20,
        planName: "Care Plus Membership",
        providerSubscriptionId: "sub_U4qPX0KCW4RGIF",
      },
    ];

    const records = customerRecords("cust_irfan", {
      customers,
      subscriptions,
      payments: [],
      visits: [],
      prescriptions: [],
      purchases: [],
      appointments: [],
      subEvents: [],
    });

    expect(records.subscription).toBeDefined();
    expect(records.subscription?.status).toBe("active");
    expect(records.subscription?.providerSubscriptionId).toBe("sub_U4qPX0KCW4RGIF");
    expect(records.subscription?.id).toBe("real_sub_2");
  });
});
