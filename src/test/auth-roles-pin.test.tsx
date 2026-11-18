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

    // 4a. Server refuses the save -> price on screen stays unchanged (no fake success)
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: false, error: "Database unavailable" }), {
        status: 500,
      }),
    );
    let failedRes: ActionRes | undefined;
    await act(async () => {
      failedRes = await result.current.updateSubscriptionPrice(25, "Rate revision");
    });
    expect(failedRes?.success).toBe(false);
    expect(result.current.settings.membershipPrice).toBe(20);

    // 4b. Server confirms the save -> new price is shown
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true, newPrice: 25 }), { status: 200 }),
    );
    let masterRes: ActionRes | undefined;
    await act(async () => {
      masterRes = await result.current.updateSubscriptionPrice(25, "Rate revision");
    });
    expect(masterRes?.success).toBe(true);
    expect(result.current.settings.membershipPrice).toBe(25);
    fetchSpy.mockRestore();
  });
});
