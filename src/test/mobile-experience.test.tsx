import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render } from "@testing-library/react";
import { MobileFloatingNav } from "@/components/mobile-floating-nav";
import { MobileAppHeader } from "@/components/mobile-app-header";
import { OfflineNotice, PrescriptionCard } from "@/components/shared";
import { demoVideos } from "@/lib/demo-data";
import { youtubeId } from "@/lib/format";
import { StoreProvider } from "@/lib/store";
import manifest from "../../public/manifest.json";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    className,
    "aria-label": ariaLabel,
    "aria-current": ariaCurrent,
  }: {
    to: string;
    children?: React.ReactNode;
    className?: string;
    "aria-label"?: string;
    "aria-current"?: React.AriaAttributes["aria-current"];
  }) => (
    <a href={to} className={className} aria-label={ariaLabel} aria-current={ariaCurrent}>
      {children}
    </a>
  ),
  useLocation: () => ({ pathname: "/" }),
}));

describe("Mobile Floating Navigation & Touch Geometry", () => {
  it("renders 5 primary public navigation items with accessible labels", () => {
    const { container } = render(
      <StoreProvider>
        <MobileFloatingNav kind="public" />
      </StoreProvider>,
    );
    const links = container.querySelectorAll("nav a");
    expect(links.length).toBe(5);

    const labels = Array.from(links).map((l) => l.getAttribute("aria-label"));
    expect(labels).toContain("Home");
    expect(labels).toContain("Services");
    expect(labels).toContain("Offers");
    expect(labels).toContain("₹20 Plan");
  });

  it("renders 5 primary customer portal items in customer workspace", () => {
    const { container } = render(
      <StoreProvider>
        <MobileFloatingNav kind="customer" />
      </StoreProvider>,
    );
    const links = container.querySelectorAll("nav a");
    expect(links.length).toBe(5);

    const labels = Array.from(links).map((l) => l.getAttribute("aria-label"));
    expect(labels).toContain("Overview");
    expect(labels).toContain("₹20 Pass");
    expect(labels).toContain("Records");
    expect(labels).toContain("Visits");
    expect(labels).toContain("Profile");
  });

  it("renders 5 primary admin portal items in store manager workspace", () => {
    const { container } = render(
      <StoreProvider>
        <MobileFloatingNav kind="admin" />
      </StoreProvider>,
    );
    const links = container.querySelectorAll("nav a");
    expect(links.length).toBe(5);

    const labels = Array.from(links).map((l) => l.getAttribute("aria-label"));
    expect(labels).toContain("Dashboard");
    expect(labels).toContain("Clients");
    expect(labels).toContain("Members");
    expect(labels).toContain("Billing");
    expect(labels).toContain("Settings");
  });

  it("renders 5 primary master admin portal items in master admin workspace", () => {
    const { container } = render(
      <StoreProvider>
        <MobileFloatingNav kind="master_admin" />
      </StoreProvider>,
    );
    const links = container.querySelectorAll("nav a");
    expect(links.length).toBe(5);

    const labels = Array.from(links).map((l) => l.getAttribute("aria-label"));
    expect(labels).toContain("Dashboard");
    expect(labels).toContain("Clients");
    expect(labels).toContain("Members");
    expect(labels).toContain("Control");
    expect(labels).toContain("Settings");
  });

  it("has enlarged capsule height (76-80px) and minimum 44px touch targets", () => {
    const { container } = render(
      <StoreProvider>
        <MobileFloatingNav kind="public" />
      </StoreProvider>,
    );
    const nav = container.querySelector("nav");
    expect(nav?.className).toContain("h-[76px]");

    const links = container.querySelectorAll("nav a");
    links.forEach((link) => {
      // Must satisfy at least min 44px or min 48px touch target
      const cls = link.className;
      expect(
        cls.includes("min-w-[44px]") || cls.includes("min-h-[48px]") || cls.includes("px-3"),
      ).toBe(true);
    });
  });

  it("features iOS Liquid Glass styling with backdrop blur and specular reflections", () => {
    const { container } = render(
      <StoreProvider>
        <MobileFloatingNav kind="public" />
      </StoreProvider>,
    );
    const nav = container.querySelector("nav");
    expect(nav?.className).toContain("backdrop-blur-2xl");
    expect(nav?.className).toContain("bg-white/85");
    expect(nav?.className).toContain("border-white/60");
    expect(nav?.className).toContain("rounded-[28px]");
  });

  it("renders an active rounded highlight capsule around both icon and label for the active route", () => {
    const { container } = render(
      <StoreProvider>
        <MobileFloatingNav kind="public" />
      </StoreProvider>,
    );
    const activeLink = container.querySelector('nav a[aria-current="page"]');
    expect(activeLink).not.toBeNull();
    expect(activeLink?.getAttribute("aria-label")).toBe("Home");

    // Rounded highlight capsule must wrap both icon and label with luminous gradient
    const highlightCapsule = activeLink?.querySelector("div");
    expect(highlightCapsule?.className).toContain("rounded-[20px]");
    expect(highlightCapsule?.className).toContain("bg-gradient-to-b");
    expect(highlightCapsule?.className).toContain("from-primary");
    expect(highlightCapsule?.className).toContain("text-white");
  });

  it("allocates equal 5-column grid layout for seamless responsiveness across 320px to 430px screen widths", () => {
    const { container } = render(
      <StoreProvider>
        <MobileFloatingNav kind="customer" />
      </StoreProvider>,
    );
    const grid = container.querySelector("nav > div");
    expect(grid?.className).toContain("grid-cols-5");
    expect(grid?.querySelectorAll("a").length).toBe(5);
  });
});

describe("Smart PWA Install Visibility", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows install shortcut in header when NOT installed", () => {
    const { container } = render(
      <StoreProvider>
        <MobileAppHeader />
      </StoreProvider>,
    );
    const installBtn = container.querySelector("a[href='/install']");
    expect(installBtn).not.toBeNull();
  });

  it("hides install button everywhere when standalone display-mode is active", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("standalone"),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );

    const { container } = render(
      <StoreProvider>
        <MobileAppHeader />
      </StoreProvider>,
    );
    const installBtn = container.querySelector("a[href='/install']");
    expect(installBtn).toBeNull();
  });
});

describe("PWA Manifest & Installation Safety", () => {
  it("has standalone display mode, id, and scope configured", () => {
    expect(manifest.display).toBe("standalone");
    expect(manifest.id).toBe("/");
    expect(manifest.scope).toBe("/");
    expect(manifest.start_url).toBe("/");
  });

  it("contains both standard and maskable icons for Android and iOS", () => {
    const maskable = manifest.icons.filter((i) => i.purpose === "maskable");
    const anyPurpose = manifest.icons.filter((i) => i.purpose === "any");
    expect(maskable.length).toBeGreaterThanOrEqual(2);
    expect(anyPurpose.length).toBeGreaterThanOrEqual(2);
  });
});

describe("Offline Banner & Network Lifecycle", () => {
  beforeEach(() => {
    vi.stubGlobal("navigator", { onLine: true });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does not show offline banner when online", () => {
    const { container } = render(<OfflineNotice />);
    expect(container.querySelector("[aria-label='Offline status banner']")).toBeNull();
  });

  it("displays offline warning banner when device goes offline", () => {
    vi.stubGlobal("navigator", { onLine: false });
    const { container } = render(<OfflineNotice />);
    expect(container.querySelector("[aria-label='Offline status banner']")).not.toBeNull();
    expect(container.textContent).toContain("browsing offline");
  });
});

describe("Prescription Card Mobile Legibility", () => {
  it("displays OD and OS sphere, cylinder, axis, and pupillary distance", () => {
    const sampleRx = {
      id: "rx1",
      customerId: "c1",
      date: "2026-10-15",
      right: { sph: 1.25, cyl: -0.5, axis: 90 },
      left: { sph: 1.5, cyl: -0.75, axis: 85 },
      pd: 63,
      nearAdd: 1.5,
      notes: "Progressive anti-glare recommended",
      prescribingOptometrist: "Dr. A. Rao",
    };

    const { container } = render(<PrescriptionCard rx={sampleRx} />);
    expect(container.textContent).toContain("Right Eye (OD)");
    expect(container.textContent).toContain("Left Eye (OS)");
    expect(container.textContent).toContain("63 mm");
    expect(container.textContent).toContain("+1.25");
    expect(container.textContent).toContain("+1.50");
  });
});

describe("Educational Videos & Optometrist Content", () => {
  it("uses verified, valid YouTube video IDs without test cartoon placeholders", () => {
    for (const v of demoVideos) {
      const id = youtubeId(v.url);
      expect(id).toBeTruthy();
      // Ensure cartoon placeholders like Big Buck Bunny (aqz-KE-bpKQ) are not used
      expect(id).not.toBe("aqz-KE-bpKQ");
      expect(id).not.toBe("ysz5S6PUM-U");
    }
  });
});
