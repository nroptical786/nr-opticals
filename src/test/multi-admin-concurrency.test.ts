import { describe, it, expect, vi, beforeEach } from "vitest";

const inMemoryProfiles: any[] = [];
const inMemoryAccounts: any[] = [];
const inMemorySubscriptions: any[] = [];
const inMemoryAuditLogs: any[] = [];
const inMemoryPayments: any[] = [];

const mockClient = {
  rpc: vi.fn().mockImplementation(async (fnName: string, args: any) => {
    if (fnName === "create_customer_atomic") {
      const normMobile = String(args.p_phone || "").replace(/\D/g, "").slice(-10);
      const normName = String(args.p_name || "").trim().toLowerCase();
      const exists = inMemoryAccounts.some((a) => {
        const aMob = String(a.mobile || "").replace(/\D/g, "").slice(-10);
        const aName = String(a.name || "").trim().toLowerCase();
        return aMob === normMobile && aName === normName;
      });
      if (exists) {
        return {
          data: null,
          error: {
            code: "23505",
            message: "DUPLICATE_CUSTOMER: A customer with this name and mobile number already exists",
          },
        };
      }
      inMemoryAccounts.push({
        id: args.p_id,
        customer_id: args.p_id,
        mobile: normMobile,
        name: args.p_name,
        role: "customer",
        status: "active",
      });
      inMemoryProfiles.push({
        id: args.p_id,
        name: args.p_name,
        phone: normMobile,
        age: args.p_age,
        address: args.p_address,
        city: args.p_city,
      });
      inMemorySubscriptions.push({
        id: args.p_sub_id,
        customer_id: args.p_id,
        status: "pending_auth",
        price_inr: args.p_sub_price,
      });
      return {
        data: { success: true, id: args.p_id },
        error: null,
      };
    }
    return { data: null, error: null };
  }),
  from: (table: string) => {
    let ilikeFilter: { col: string; val: string } | null = null;
    let eqFilter: { col: string; val: string } | null = null;
    let inFilter: { col: string; arr: any[] } | null = null;

    const builder: any = {
      select: vi.fn().mockImplementation(() => builder),
      in: vi.fn().mockImplementation((col: string, arr: any[]) => {
        inFilter = { col, arr };
        return builder;
      }),
      ilike: vi.fn().mockImplementation((col: string, val: string) => {
        ilikeFilter = { col, val };
        return builder;
      }),
      eq: vi.fn().mockImplementation((col: string, val: string) => {
        eqFilter = { col, val };
        return builder;
      }),
      or: vi.fn().mockImplementation(() => builder),
      order: vi.fn().mockImplementation(() => builder),
      limit: vi.fn().mockImplementation(() => builder),
      single: vi.fn().mockImplementation(async () => {
        let rows: any[] = [];
        if (table === "profiles") rows = inMemoryProfiles;
        if (table === "accounts") rows = inMemoryAccounts;
        if (table === "subscriptions") rows = inMemorySubscriptions;
        if (eqFilter) {
          const found = rows.find((r) => r[eqFilter!.col] === eqFilter!.val);
          return { data: found || null, error: null };
        }
        return { data: rows[0] || null, error: null };
      }),
      maybeSingle: vi.fn().mockImplementation(async () => {
        let rows: any[] = [];
        if (table === "profiles") rows = inMemoryProfiles;
        if (table === "accounts") rows = inMemoryAccounts;
        if (table === "subscriptions") rows = inMemorySubscriptions;
        if (eqFilter) {
          const found = rows.find((r) => r[eqFilter!.col] === eqFilter!.val);
          return { data: found || null, error: null };
        }
        return { data: rows[0] || null, error: null };
      }),
      then: (resolve: any) => {
        let rows: any[] = [];
        if (table === "profiles") rows = inMemoryProfiles;
        if (table === "accounts") rows = inMemoryAccounts;
        if (table === "subscriptions") rows = inMemorySubscriptions;
        if (table === "audit_logs") rows = inMemoryAuditLogs;
        if (table === "payments") rows = inMemoryPayments;

        let filtered = [...rows];
        if (inFilter) {
          filtered = filtered.filter((r) => inFilter!.arr.includes(String(r[inFilter!.col] || "")));
        }
        if (ilikeFilter) {
          const cleanVal = ilikeFilter.val.replace(/%/g, "").toLowerCase();
          filtered = filtered.filter((r) =>
            String(r[ilikeFilter!.col] || "")
              .toLowerCase()
              .includes(cleanVal),
          );
        }
        if (eqFilter) {
          filtered = filtered.filter((r) => r[eqFilter!.col] === eqFilter!.val);
        }
        return resolve({ data: filtered, error: null });
      },
      insert: vi.fn().mockImplementation(async (payload: any) => {
        const row = Array.isArray(payload) ? payload[0] : payload;

        if (table === "accounts") {
          // Simulate PostgreSQL composite unique index: idx_accounts_norm_mobile_norm_name
          const normMobile = String(row.mobile || "").replace(/\D/g, "").slice(-10);
          const normName = String(row.name || "").trim().toLowerCase();
          const exists = inMemoryAccounts.some((a) => {
            const aMob = String(a.mobile || "").replace(/\D/g, "").slice(-10);
            const aName = String(a.name || "").trim().toLowerCase();
            return aMob === normMobile && aName === normName;
          });
          if (exists) {
            return {
              data: null,
              error: {
                code: "23505",
                message:
                  'duplicate key value violates unique constraint "idx_accounts_norm_mobile_norm_name"',
              },
            };
          }
          inMemoryAccounts.push(row);
        } else if (table === "profiles") {
          inMemoryProfiles.push(row);
        } else if (table === "subscriptions") {
          inMemorySubscriptions.push(row);
        } else if (table === "audit_logs") {
          inMemoryAuditLogs.push(row);
        } else if (table === "payments") {
          inMemoryPayments.push(row);
        }
        return { data: row, error: null };
      }),
      delete: vi.fn().mockImplementation(() => ({
        eq: vi.fn().mockImplementation(async (col: string, val: string) => {
          if (table === "profiles") {
            const idx = inMemoryProfiles.findIndex((p) => p[col] === val);
            if (idx !== -1) inMemoryProfiles.splice(idx, 1);
          }
          if (table === "accounts") {
            const idx = inMemoryAccounts.findIndex((a) => a[col] === val);
            if (idx !== -1) inMemoryAccounts.splice(idx, 1);
          }
          return { error: null };
        }),
      })),
      update: vi.fn().mockImplementation((updates: any) => ({
        eq: vi.fn().mockImplementation(async (col: string, val: string) => {
          let targetList: any[] = [];
          if (table === "profiles") targetList = inMemoryProfiles;
          if (table === "accounts") targetList = inMemoryAccounts;
          if (table === "subscriptions") targetList = inMemorySubscriptions;
          const item = targetList.find((i) => i[col] === val);
          if (item) Object.assign(item, updates);
          return { data: item, error: null };
        }),
      })),
    };
    return builder;
  },
  auth: {
    admin: {
      deleteUser: vi.fn().mockResolvedValue({ error: null }),
    },
  },
};

vi.mock("@/lib/pin-auth.server", async (orig) => {
  const real = await orig<typeof import("@/lib/pin-auth.server")>();
  return {
    ...real,
    getAdminClient: () => mockClient,
    getAuthenticatedSession: async (req: Request) => {
      const auth = req.headers.get("authorization");
      if (auth?.startsWith("Bearer ")) {
        const token = auth.slice(7);
        if (token.startsWith("master_admin")) {
          return { accountId: token, role: "master_admin", customerId: "", userId: token, iat: 0, exp: 0 };
        }
        if (token.startsWith("admin")) {
          return { accountId: token, role: "admin", customerId: "", userId: token, iat: 0, exp: 0 };
        }
        if (token.startsWith("customer")) {
          return { accountId: token, role: "customer", customerId: token, userId: token, iat: 0, exp: 0 };
        }
      }
      return null;
    },
  };
});

import { handleApiRequest } from "@/lib/server-api.server";

describe("PHASE 8: Multi-Admin Concurrency & Scalability Load Tests", () => {
  const masterAdminToken = "master_admin_token_001";
  const adminToken1 = "admin_token_001";
  const adminToken2 = "admin_token_002";
  const adminToken3 = "admin_token_003";
  const customerTokens = Array.from({ length: 12 }).map((_, i) => `customer_token_${i + 1}`);

  beforeEach(() => {
    inMemoryProfiles.length = 0;
    inMemoryAccounts.length = 0;
    inMemorySubscriptions.length = 0;
    inMemoryAuditLogs.length = 0;
    inMemoryPayments.length = 0;
  });

  it("Scenario 1: 3 Administrators simultaneously create distinct customers with 0 interference", async () => {
    const adminRequests = [
      {
        token: adminToken1,
        body: { name: "Customer Alpha", phone: "9876500001", membershipPrice: 20 },
      },
      {
        token: adminToken2,
        body: { name: "Customer Beta", phone: "9876500002", membershipPrice: 20 },
      },
      {
        token: adminToken3,
        body: { name: "Customer Gamma", phone: "9876500003", membershipPrice: 20 },
      },
    ];

    const startTime = performance.now();
    const responses = await Promise.all(
      adminRequests.map(async (req) => {
        const httpReq = new Request("http://localhost:8080/api/customers", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${req.token}`,
          },
          body: JSON.stringify(req.body),
        });
        const res = await handleApiRequest(httpReq);
        expect(res).not.toBeNull();
        const json = await res!.json();
        return { status: res!.status, json };
      }),
    );
    const durationMs = performance.now() - startTime;

    // All 3 independent creations succeed
    expect(responses).toHaveLength(3);
    for (const res of responses) {
      expect(res.status).toBe(200);
      expect(res.json.success).toBe(true);
      expect(res.json.id).toBeDefined();
    }

    // Ensure 3 distinct customer IDs were created
    const createdIds = new Set(responses.map((r) => r.json.id));
    expect(createdIds.size).toBe(3);
    expect(durationMs).toBeLessThan(1000);
  });

  it("Scenario 2: 5 Administrators perform concurrent administrative read & write workflows", async () => {
    // 5 concurrent admin actions: 3 queries, 2 creations
    const adminTokens = [adminToken1, adminToken2, adminToken3, masterAdminToken, adminToken1];
    const actions = [
      // Admin 1 creates customer
      new Request("http://localhost:8080/api/customers", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${adminTokens[0]}`,
        },
        body: JSON.stringify({ name: "Admin One Cust", phone: "9876500010" }),
      }),
      // Admin 2 creates customer
      new Request("http://localhost:8080/api/customers", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${adminTokens[1]}`,
        },
        body: JSON.stringify({ name: "Admin Two Cust", phone: "9876500011" }),
      }),
      // Admin 3 checks settings
      new Request("http://localhost:8080/api/settings", {
        method: "GET",
        headers: { authorization: `Bearer ${adminTokens[2]}` },
      }),
      // Master Admin checks subscription stats
      new Request("http://localhost:8080/api/admin/subscription-stats", {
        method: "GET",
        headers: { authorization: `Bearer ${adminTokens[3]}` },
      }),
      // Admin 1 checks system health
      new Request("http://localhost:8080/api/health", {
        method: "GET",
        headers: { authorization: `Bearer ${adminTokens[4]}` },
      }),
    ];

    const startTime = performance.now();
    const responses = await Promise.all(actions.map((req) => handleApiRequest(req)));
    const durationMs = performance.now() - startTime;

    expect(responses).toHaveLength(5);
    for (let i = 0; i < responses.length; i++) {
      const res = responses[i];
      if (res && res.status >= 400) {
        const txt = await res.clone().text();
        console.log(`Action ${i} failed with status ${res.status}:`, txt);
      }
      expect(res).not.toBeNull();
      expect(res!.status).toBeLessThan(400);
    }
    expect(durationMs).toBeLessThan(1200);
  });

  it("Scenario 3: 10–12 Concurrent Users simulate parallel dashboard, health, and session checks", async () => {
    const concurrentRequests = customerTokens.map((token, i) => {
      const endpoint = i % 2 === 0 ? "http://localhost:8080/api/health" : "http://localhost:8080/api/auth/session";
      return new Request(endpoint, {
        method: "GET",
        headers: { authorization: `Bearer ${token}` },
      });
    });

    expect(concurrentRequests.length).toBe(12);

    const startTime = performance.now();
    const responses = await Promise.all(concurrentRequests.map((req) => handleApiRequest(req)));
    const durationMs = performance.now() - startTime;

    expect(responses).toHaveLength(12);
    for (const res of responses) {
      expect(res).not.toBeNull();
      expect(res!.status).toBe(200);
    }
    expect(durationMs).toBeLessThan(1500);
  });

  it("Scenario 4: Concurrent Writes & Database Race Condition: 2 Admins submit the exact same customer simultaneously", async () => {
    const duplicateBody = {
      name: "Suresh Rao",
      phone: "9876543210",
      membershipPrice: 20,
    };

    // Both submit the EXACT same customer details concurrently
    const req1 = new Request("http://localhost:8080/api/customers", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${adminToken1}`,
      },
      body: JSON.stringify(duplicateBody),
    });

    const req2 = new Request("http://localhost:8080/api/customers", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${adminToken2}`,
      },
      body: JSON.stringify(duplicateBody),
    });

    const [res1, res2] = await Promise.all([handleApiRequest(req1), handleApiRequest(req2)]);

    expect(res1).not.toBeNull();
    expect(res2).not.toBeNull();

    const statuses = [res1!.status, res2!.status];
    // Exactly one should succeed (200), and the other MUST be rejected with 409 Conflict!
    expect(statuses).toContain(200);
    expect(statuses).toContain(409);

    const successfulRes = res1!.status === 200 ? res1 : res2;
    const rejectedRes = res1!.status === 409 ? res1 : res2;

    const successJson = await successfulRes!.json();
    const rejectedJson = await rejectedRes!.json();

    expect(successJson.success).toBe(true);
    expect(rejectedJson.success).toBe(false);
    expect(rejectedJson.error).toContain("already exists");
  });

  it("Scenario 5: Family Member Accounts: Same mobile with DIFFERENT names are allowed concurrently", async () => {
    const sharedPhone = "9988776655";
    const familyMember1 = { name: "Fatima Begum", phone: sharedPhone };
    const familyMember2 = { name: "Mohammed Begum", phone: sharedPhone };

    const req1 = new Request("http://localhost:8080/api/customers", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${adminToken1}`,
      },
      body: JSON.stringify(familyMember1),
    });

    const req2 = new Request("http://localhost:8080/api/customers", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${adminToken2}`,
      },
      body: JSON.stringify(familyMember2),
    });

    const [res1, res2] = await Promise.all([handleApiRequest(req1), handleApiRequest(req2)]);
    expect(res1!.status).toBe(200);
    expect(res2!.status).toBe(200);

    const json1 = await res1!.json();
    const json2 = await res2!.json();

    expect(json1.success).toBe(true);
    expect(json2.success).toBe(true);
    expect(json1.id).not.toBe(json2.id);
  });
});
