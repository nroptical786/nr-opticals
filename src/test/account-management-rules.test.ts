import { describe, it, expect, vi, beforeEach } from "vitest";

// Fake signed-in callers and accounts so the server's permission rules can be checked
// without touching the real database.
type Role = "customer" | "admin" | "master_admin";
const state = {
  otherMasterAdmins: 0,
  updates: [] as { table: string; values: Record<string, unknown> }[],
  failNextUpdate: false,
};
const accounts: Record<string, { id: string; role: Role; status: string; locked_until: string | null }> = {
  boss: { id: "boss", role: "master_admin", status: "active", locked_until: null },
  boss2: { id: "boss2", role: "master_admin", status: "active", locked_until: null },
  store: { id: "store", role: "admin", status: "active", locked_until: null },
  priya: { id: "priya", role: "customer", status: "active", locked_until: null },
};
const banned: { id: string; banned: boolean }[] = [];

function fakeClient() {
  return {
    from(table: string) {
      const ops: [string, unknown[]][] = [];
      const b: Record<string, unknown> = {};
      for (const m of ["select", "eq", "neq", "in", "or", "limit", "order", "update", "insert", "delete", "single", "maybeSingle", "upsert"]) {
        b[m] = (...args: unknown[]) => {
          ops.push([m, args]);
          return b;
        };
      }
      b["then"] = (resolve: (v: unknown) => unknown) => {
        const upd = ops.find(([m]) => m === "update");
        if (upd) {
          const values = upd[1][0] as Record<string, unknown>;
          if (state.failNextUpdate) {
            state.failNextUpdate = false;
            return Promise.resolve({ data: null, error: { message: "write failed" } }).then(resolve);
          }
          state.updates.push({ table, values });
          const id = ops.find(([m, a]) => m === "eq" && a[0] === "id")?.[1][1] as string;
          return Promise.resolve({ data: { ...accounts[id], ...values }, error: null }).then(resolve);
        }
        if (ops.some(([m, a]) => m === "select" && (a[1] as { head?: boolean })?.head)) {
          return Promise.resolve({ count: state.otherMasterAdmins, error: null }).then(resolve);
        }
        return Promise.resolve({ data: null, error: null }).then(resolve);
      };
      return b;
    },
    auth: { admin: { updateUserById: async () => ({ error: null }), deleteUser: async () => ({ error: null }) } },
  };
}

vi.mock("../lib/pin-auth.server", async (orig) => {
  const real = await orig<typeof import("../lib/pin-auth.server")>();
  return {
    ...real,
    getAdminClient: () => fakeClient(),
    getAuthenticatedSession: async (req: Request) => {
      const who = req.headers.get("x-test-caller");
      if (!who || !accounts[who]) return null;
      return { accountId: who, role: accounts[who].role, customerId: "", userId: who, iat: 0, exp: 0 };
    },
    findAccountById: async (id: string) =>
      accounts[id]
        ? { ...accounts[id], auth_user_id: `auth-${id}`, customer_id: null, mobile: "9000000000", name: id, pin_hash: null, salt: null, failed_attempts: 0, must_change_pin: false }
        : null,
    setUserRole: vi.fn(async () => {}),
    setAccountBanned: vi.fn(async (acc: { id: string }, b: boolean) => {
      banned.push({ id: acc.id, banned: b });
    }),
  };
});

const { handleApiRequest } = await import("../lib/server-api.server");
const { accountCanUseSession } = await import("../lib/pin-auth.server");

const call = (path: string, caller: string | null, body: unknown) =>
  handleApiRequest(
    new Request(`https://shop.example${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...(caller ? { "x-test-caller": caller } : {}) },
      body: JSON.stringify(body),
    }),
  );

beforeEach(() => {
  state.otherMasterAdmins = 0;
  state.updates = [];
  state.failNextUpdate = false;
  banned.length = 0;
});

describe("Role changes", () => {
  it("refuses role changes from someone who is not signed in, even with a role header", async () => {
    const res = await handleApiRequest(
      new Request("https://shop.example/api/admin/account-role", {
        method: "POST",
        headers: { "content-type": "application/json", "x-user-role": "master_admin" },
        body: JSON.stringify({ accountId: "priya", role: "admin" }),
      }),
    );
    expect(res!.status).toBe(401);
  });

  it("does not let a customer change any role", async () => {
    const res = await call("/api/admin/account-role", "priya", { accountId: "priya", role: "admin" });
    expect(res!.status).toBe(403);
    expect(state.updates).toHaveLength(0);
  });

  it("does not let a Store Admin promote themselves to Master Admin", async () => {
    const res = await call("/api/admin/account-role", "store", { accountId: "store", role: "master_admin" });
    expect(res!.status).toBe(403);
    expect(state.updates).toHaveLength(0);
  });

  it("saves a Master Admin's role change to the database and returns the saved role", async () => {
    const res = await call("/api/admin/account-role", "boss", { accountId: "priya", role: "admin" });
    const body = (await res!.json()) as { success: boolean; account: { role: string } };
    expect(res!.status).toBe(200);
    expect(body.account.role).toBe("admin");
    expect(state.updates[0]).toMatchObject({ table: "accounts", values: { role: "admin" } });
  });

  it("reports failure (not success) when the database refuses the role change", async () => {
    state.failNextUpdate = true;
    const res = await call("/api/admin/account-role", "boss", { accountId: "priya", role: "admin" });
    const body = (await res!.json()) as { success: boolean };
    expect(body.success).toBe(false);
  });

  it("never demotes the last active Master Admin", async () => {
    state.otherMasterAdmins = 0;
    const res = await call("/api/admin/account-role", "boss", { accountId: "boss2", role: "customer" });
    expect(res!.status).toBe(400);
    expect(state.updates).toHaveLength(0);
  });

  it("allows demoting a Master Admin when another active Master Admin remains", async () => {
    state.otherMasterAdmins = 1;
    const res = await call("/api/admin/account-role", "boss", { accountId: "boss2", role: "admin" });
    expect(res!.status).toBe(200);
  });
});

describe("Account status", () => {
  it("does not let a Store Admin disable a staff account", async () => {
    const res = await call("/api/admin/account-status", "store", { accountId: "boss2", status: "disabled" });
    expect(res!.status).toBe(403);
  });

  it("does not let anyone disable their own account", async () => {
    state.otherMasterAdmins = 3;
    const res = await call("/api/admin/account-status", "boss", { accountId: "boss", status: "disabled" });
    expect(res!.status).toBe(400);
  });

  it("never disables the last active Master Admin", async () => {
    state.otherMasterAdmins = 0;
    const res = await call("/api/admin/account-status", "boss", { accountId: "boss2", status: "disabled" });
    expect(res!.status).toBe(400);
  });

  it("saves a disable and cuts the person's sign-in", async () => {
    const res = await call("/api/admin/account-status", "store", { accountId: "priya", status: "disabled" });
    const body = (await res!.json()) as { account: { status: string } };
    expect(res!.status).toBe(200);
    expect(body.account.status).toBe("disabled");
    expect(banned).toContainEqual({ id: "priya", banned: true });
  });

  it("restores sign-in when an account is activated again", async () => {
    await call("/api/admin/account-status", "store", { accountId: "priya", status: "active" });
    expect(banned).toContainEqual({ id: "priya", banned: false });
  });
});

describe("Who may keep using a signed-in session", () => {
  it("blocks disabled accounts", () => {
    expect(accountCanUseSession({ status: "disabled", locked_until: null })).toBe(false);
  });
  it("blocks accounts locked by the shop", () => {
    expect(accountCanUseSession({ status: "locked", locked_until: null })).toBe(false);
  });
  it("keeps a session open during a temporary wrong-PIN lockout", () => {
    expect(accountCanUseSession({ status: "locked", locked_until: "2099-01-01T00:00:00Z" })).toBe(true);
  });
  it("allows active accounts", () => {
    expect(accountCanUseSession({ status: "active", locked_until: null })).toBe(true);
  });
});

describe("Account details", () => {
  it("refuses detail edits from someone who is not signed in", async () => {
    const res = await call("/api/admin/account-details", null, { accountId: "priya", name: "X" });
    expect(res!.status).toBe(401);
  });
  it("does not let a Store Admin edit a Master Admin's details", async () => {
    const res = await call("/api/admin/account-details", "store", { accountId: "boss", name: "X" });
    expect(res!.status).toBe(403);
  });
});

describe("Contact page checkup requests", () => {
  const send = (body: unknown) =>
    handleApiRequest(
      new Request("https://shop.example/api/checkup-requests", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": `10.0.0.${Math.random() * 200}` },
        body: JSON.stringify(body),
      }),
    );
  it("rejects a request without a 10-digit mobile number", async () => {
    const res = await send({ name: "Asha", phone: "12345" });
    expect(res!.status).toBe(400);
  });
  it("rejects a request without a name", async () => {
    const res = await send({ name: "", phone: "9876543210" });
    expect(res!.status).toBe(400);
  });
});
