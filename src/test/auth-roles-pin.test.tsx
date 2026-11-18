import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, renderHook, act } from "@testing-library/react";
import type { ReactNode } from "react";
import { generateSalt, hashPin, verifyPin } from "../lib/auth-crypto";
import { StoreProvider, useStore } from "../lib/store";
import { MasterAdminControlCenter } from "../components/manager/master-admin-pages";

interface AuthRes {
  success: boolean;
  role?: string | undefined;
  accountId?: string | undefined;
  error?: string | undefined;
  locked?: boolean | undefined;
  mustChangePin?: boolean | undefined;
}

interface ActionRes {
  success: boolean;
  error?: string | undefined;
}

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    className,
    "aria-label": ariaLabel,
  }: {
    to: string;
    children?: ReactNode;
    className?: string;
    "aria-label"?: string;
  }) => (
    <a href={to} className={className} aria-label={ariaLabel}>
      {children}
    </a>
  ),
  useLocation: () => ({ pathname: "/admin/master" }),
  useNavigate: () => vi.fn(),
  useRouter: () => ({ invalidate: vi.fn() }),
}));

describe("NR OPTICALS PIN Cryptography & Security", () => {
  it("hashes and verifies 6-digit PIN with salt", async () => {
    const salt = generateSalt();
    const pin = "123456";
    const hash = await hashPin(pin, salt);

    expect(hash).toBeDefined();
    expect(hash.length).toBe(64); // SHA-256 hex string

    const isMatch = await verifyPin(pin, salt, hash);
    expect(isMatch).toBe(true);

    const isWrong = await verifyPin("654321", salt, hash);
    expect(isWrong).toBe(false);
  });

  it("produces distinct hashes for different salts with identical PIN", async () => {
    const salt1 = generateSalt();
    const salt2 = generateSalt();
    const pin = "999888";

    const hash1 = await hashPin(pin, salt1);
    const hash2 = await hashPin(pin, salt2);

    expect(hash1).not.toBe(hash2);
  });
});

describe("NR OPTICALS Store Authentication & Role-Based Access Control", () => {
  beforeEach(() => {
    if (typeof localStorage !== "undefined") localStorage.clear();
    if (typeof sessionStorage !== "undefined") sessionStorage.clear();
  });

  it("authenticates Demo Customer Priya Sharma via 6-digit PIN", async () => {
    const { result } = renderHook(() => useStore(), { wrapper: StoreProvider });

    await act(async () => {
      await result.current.createAccount({
        id: "cust_priya",
        mobile: "9876543210",
        name: "Priya Sharma",
        role: "customer",
        initialPin: "123456",
      });
    });

    let res: AuthRes | undefined;
    await act(async () => {
      res = await result.current.signInWithPin("cust_priya", "123456");
    });

    expect(res?.success).toBe(true);
    expect(res?.role).toBe("customer");
    expect(result.current.role).toBe("customer");
  });

  it("authenticates Store Admin NR OPTICALS via 10-digit mobile number and PIN", async () => {
    const { result } = renderHook(() => useStore(), { wrapper: StoreProvider });

    await act(async () => {
      await result.current.createAccount({
        id: "admin_store",
        mobile: "7093772238",
        name: "NR OPTICALS Store Admin",
        role: "admin",
        initialPin: "123456",
      });
    });

    let res: AuthRes | undefined;
    await act(async () => {
      res = await result.current.signInWithPin("7093772238", "123456");
    });

    expect(res?.success).toBe(true);
    expect(res?.role).toBe("admin");
    expect(result.current.role).toBe("admin");
  });

  it("authenticates Master Admin Ibrahim via 6-digit PIN", async () => {
    const { result } = renderHook(() => useStore(), { wrapper: StoreProvider });

    await act(async () => {
      await result.current.createAccount({
        id: "master_admin",
        mobile: "9505349618",
        name: "Ibrahim (Master Admin)",
        role: "master_admin",
        initialPin: "123456",
      });
    });

    let res: AuthRes | undefined;
    await act(async () => {
      res = await result.current.signInWithPin("9505349618", "123456");
    });

    expect(res?.success).toBe(true);
    expect(res?.role).toBe("master_admin");
    expect(result.current.role).toBe("master_admin");
  });

  it("rejects invalid PIN and increments failed attempts", async () => {
    const { result } = renderHook(() => useStore(), { wrapper: StoreProvider });

    act(() => {
      result.current.signOut();
    });

    await act(async () => {
      await result.current.createAccount({
        id: "cust_priya",
        mobile: "9876543210",
        name: "Priya Sharma",
        role: "customer",
        initialPin: "123456",
      });
    });

    let res: AuthRes | undefined;
    await act(async () => {
      res = await result.current.signInWithPin("cust_priya", "000000");
    });

    expect(res?.success).toBe(false);
    expect(res?.error).toContain("Invalid ID/Mobile number or PIN");
    expect(result.current.role).toBe("guest");

    const acc = result.current.accounts.find((a) => a.id === "cust_priya");
    expect(acc?.failedAttempts).toBe(1);
  });

  it("locks account after 5 consecutive failed attempts (brute-force defense)", async () => {
    const { result } = renderHook(() => useStore(), { wrapper: StoreProvider });

    await act(async () => {
      await result.current.createAccount({
        id: "admin_store",
        mobile: "7093772238",
        name: "NR OPTICALS Store Admin",
        role: "admin",
        initialPin: "654321",
      });
    });

    // 4 failed attempts
    for (let i = 0; i < 4; i++) {
      await act(async () => {
        await result.current.signInWithPin("admin_store", "000000");
      });
    }

    const accBefore = result.current.accounts.find((a) => a.id === "admin_store");
    expect(accBefore?.failedAttempts).toBe(4);
    expect(accBefore?.status).toBe("active");

    // 5th failed attempt triggers lockout
    let res5: AuthRes | undefined;
    await act(async () => {
      res5 = await result.current.signInWithPin("admin_store", "000000");
    });

    expect(res5?.success).toBe(false);
    expect(res5?.locked).toBe(true);
    expect(res5?.error).toContain("Too many failed attempts");

    const accAfter = result.current.accounts.find((a) => a.id === "admin_store");
    expect(accAfter?.failedAttempts).toBe(5);
    expect(accAfter?.status).toBe("locked");
    expect(accAfter?.lockedUntil).toBeTruthy();

    // Even with the correct PIN, locked account is blocked
    let resLocked: AuthRes | undefined;
    await act(async () => {
      resLocked = await result.current.signInWithPin("admin_store", "654321");
    });
    expect(resLocked?.success).toBe(false);
    expect(resLocked?.locked).toBe(true);
    expect(resLocked?.error).toContain("temporarily locked");
  });

  it("protects the last active Master Admin from demotion or disablement", async () => {
    const { result } = renderHook(() => useStore(), { wrapper: StoreProvider });

    await act(async () => {
      await result.current.createAccount({
        id: "master_admin",
        mobile: "9505349618",
        name: "Ibrahim (Master Admin)",
        role: "master_admin",
        initialPin: "123456",
      });
    });

    act(() => {
      result.current.setAuthenticatedSession({
        role: "master_admin",
        accountId: "master_admin",
      });
    });
    expect(result.current.role).toBe("master_admin");

    // Attempt to demote the only master admin
    let demoteRes: ActionRes | undefined;
    act(() => {
      demoteRes = result.current.updateAccountRole("master_admin", "customer");
    });
    expect(demoteRes?.success).toBe(false);
    expect(demoteRes?.error).toContain("Cannot demote the last active Master Admin");

    // Attempt to disable the only master admin
    let disableRes: ActionRes | undefined;
    act(() => {
      disableRes = result.current.updateAccountStatus("master_admin", "disabled");
    });
    expect(disableRes?.success).toBe(false);
    expect(disableRes?.error).toContain("Cannot disable the last active Master Admin");

    // Role remains master_admin
    const mstr = result.current.accounts.find((a) => a.id === "master_admin");
    expect(mstr?.role).toBe("master_admin");
    expect(mstr?.status).toBe("active");
  });

  it("allows self-service PIN update after verifying current PIN", async () => {
    const { result } = renderHook(() => useStore(), { wrapper: StoreProvider });

    await act(async () => {
      await result.current.createAccount({
        id: "admin_store",
        mobile: "7093772238",
        name: "NR OPTICALS Store Admin",
        role: "admin",
        initialPin: "123456",
      });
    });

    act(() => {
      result.current.setAuthenticatedSession({
        role: "admin",
        accountId: "admin_store",
      });
    });

    // Fails with wrong current PIN
    let failRes: ActionRes | undefined;
    await act(async () => {
      failRes = await result.current.updatePin("admin_store", "999999", "112233");
    });
    expect(failRes?.success).toBe(false);
    expect(failRes?.error).toContain("Current PIN is incorrect");

    // Succeeds with valid current PIN
    let okRes: ActionRes | undefined;
    await act(async () => {
      okRes = await result.current.updatePin("admin_store", "123456", "112233");
    });
    expect(okRes?.success).toBe(true);

    // Old PIN fails now
    let oldLogin: AuthRes | undefined;
    await act(async () => {
      oldLogin = await result.current.signInWithPin("admin_store", "123456");
    });
    expect(oldLogin?.success).toBe(false);

    // New PIN succeeds
    let newLogin: AuthRes | undefined;
    await act(async () => {
      newLogin = await result.current.signInWithPin("admin_store", "112233");
    });
    expect(newLogin?.success).toBe(true);
  });

  it("allows admin-assisted PIN reset and unlocks account", async () => {
    const { result } = renderHook(() => useStore(), { wrapper: StoreProvider });

    await act(async () => {
      await result.current.createAccount({
        id: "cust_priya",
        mobile: "9876543210",
        name: "Priya Sharma",
        role: "customer",
        initialPin: "123456",
      });
    });

    // Lock cust_priya account
    for (let i = 0; i < 5; i++) {
      await act(async () => {
        await result.current.signInWithPin("cust_priya", "000000");
      });
    }

    const lockedCust = result.current.accounts.find((a) => a.id === "cust_priya");
    expect(lockedCust?.status).toBe("locked");

    // Master Admin performs assisted reset
    act(() => {
      result.current.setAuthenticatedSession({
        role: "master_admin",
        accountId: "master_admin",
      });
    });

    let resetRes: ActionRes | undefined;
    await act(async () => {
      resetRes = await result.current.adminResetPin("master_admin", "cust_priya", "556677");
    });
    expect(resetRes?.success).toBe(true);

    // Account is now active and can login with new PIN
    let newCustLogin: AuthRes | undefined;
    await act(async () => {
      newCustLogin = await result.current.signInWithPin("cust_priya", "556677");
    });
    expect(newCustLogin?.success).toBe(true);
    expect(result.current.role).toBe("customer");
  });
});

describe("Master Admin Control Center UI Safeguards", () => {
  it("denies access to non-master admins", () => {
    render(
      <StoreProvider>
        <MasterAdminControlCenter />
      </StoreProvider>,
    );

    expect(screen.getByText("Master Admin Privileges Required")).toBeInTheDocument();
  });

  it("renders control center when role is master_admin", async () => {
    function MasterTestComponent() {
      const s = useStore();
      if (s.role !== "master_admin") {
        return (
          <button
            onClick={() =>
              s.setAuthenticatedSession({
                role: "master_admin",
                accountId: "master_admin",
              })
            }
          >
            Activate Master Admin
          </button>
        );
      }
      return <MasterAdminControlCenter />;
    }

    const { getByText, findByText } = render(
      <StoreProvider>
        <MasterTestComponent />
      </StoreProvider>,
    );

    const activateBtn = getByText("Activate Master Admin");
    act(() => {
      activateBtn.click();
    });

    expect(await findByText("Control Center")).toBeInTheDocument();
    expect(screen.getByText("User & Role Directory")).toBeInTheDocument();
    expect(screen.getByText("Subscription Pricing")).toBeInTheDocument();
    expect(screen.getByText("Security Audit Logs")).toBeInTheDocument();
  });

  it("STRICT ROLE ENFORCEMENT: Only Master Admin can modify subscription price", async () => {
    const { result } = renderHook(() => useStore(), { wrapper: StoreProvider });

    // 1. Customer role attempt -> REJECTED
    act(() => {
      result.current.setAuthenticatedSession({
        role: "customer",
        accountId: "cust_priya",
      });
    });
    expect(result.current.role).toBe("customer");

    let custRes: ActionRes | undefined;
    await act(async () => {
      custRes = await result.current.updateSubscriptionPrice(50, "Customer discount attempt");
    });
    expect(custRes?.success).toBe(false);
    expect(custRes?.error).toContain("Only Master Admin can modify subscription pricing");
    expect(result.current.settings.membershipPrice).toBe(20); // Price unchanged

    // 2. Store Admin role attempt -> REJECTED
    act(() => {
      result.current.setAuthenticatedSession({
        role: "admin",
        accountId: "admin_store",
      });
    });
    expect(result.current.role).toBe("admin");

    let adminRes: ActionRes | undefined;
    await act(async () => {
      adminRes = await result.current.updateSubscriptionPrice(35, "Admin override attempt");
    });
    expect(adminRes?.success).toBe(false);
    expect(adminRes?.error).toContain("Only Master Admin can modify subscription pricing");
    expect(result.current.settings.membershipPrice).toBe(20); // Price unchanged

    // 3. Store Admin updateSettings attempt -> membershipPrice preserved
    act(() => {
      result.current.updateSettings({
        ...result.current.settings,
        membershipPrice: 99,
        shopName: "NR OPTICALS Store",
      });
    });
    expect(result.current.settings.membershipPrice).toBe(20); // Blocked from tampering

    // 4. Master Admin role attempt -> AUTHORIZED
    act(() => {
      result.current.setAuthenticatedSession({
        role: "master_admin",
        accountId: "master_admin",
      });
    });
    expect(result.current.role).toBe("master_admin");

    let masterRes: ActionRes | undefined;
    await act(async () => {
      masterRes = await result.current.updateSubscriptionPrice(
        20,
        "Master Admin periodic rate verification",
      );
    });
    expect(masterRes?.success).toBe(true);
    expect(result.current.settings.membershipPrice).toBe(20);
  });
});
