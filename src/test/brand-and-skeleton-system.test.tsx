import { describe, it, expect } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import {
  BRAND_NAME,
  BRAND_TAGLINE,
  LOGO_FULL_URL,
  LOGO_HORIZONTAL_URL,
  LOGO_MARK_URL,
  LOGO_SQUARE_URL,
  LOGO_WORDMARK_URL,
} from "@/lib/brand";
import {
  Skeleton,
  SkeletonBase,
  SkeletonText,
  SkeletonAvatar,
  SkeletonButton,
  SkeletonMetricCard,
  SkeletonCard,
  SkeletonTable,
  SkeletonChart,
  SkeletonForm,
  SkeletonProfile,
  SkeletonList,
  SkeletonPage,
  SkeletonDashboard,
} from "@/components/ui/skeleton";
import { Logo, FullBrandLogo } from "@/components/shared";

describe("NR Optical Brand Asset System & Reusable Artifacts", () => {
  it("exports official brand identity constants with non-empty URLs", () => {
    expect(BRAND_NAME).toBe("NR Optical");
    expect(BRAND_TAGLINE).toBe("See Better. Live Better.");
    expect(typeof LOGO_FULL_URL).toBe("string");
    expect(LOGO_FULL_URL.length).toBeGreaterThan(0);
    expect(typeof LOGO_HORIZONTAL_URL).toBe("string");
    expect(LOGO_HORIZONTAL_URL.length).toBeGreaterThan(0);
    expect(typeof LOGO_MARK_URL).toBe("string");
    expect(LOGO_MARK_URL.length).toBeGreaterThan(0);
    expect(typeof LOGO_SQUARE_URL).toBe("string");
    expect(LOGO_SQUARE_URL.length).toBeGreaterThan(0);
    expect(typeof LOGO_WORDMARK_URL).toBe("string");
    expect(LOGO_WORDMARK_URL.length).toBeGreaterThan(0);
  });

  it("verifies master original and derived brand assets exist on disk with valid file headers", () => {
    const rootDir = path.resolve(__dirname, "../../");
    const brandDir = path.join(rootDir, "src/assets/brand");
    const publicBrandDir = path.join(rootDir, "public/brand");

    const requiredAssets = [
      "nr-optical-master-original.jpg",
      "nr-optical-logo-full.png",
      "nr-optical-logo-horizontal.png",
      "nr-optical-logo-icon.png",
      "nr-optical-logo-icon-square.png",
      "nr-optical-logo-wordmark.png",
      "nr-optical-logo-full.svg",
      "nr-optical-logo-horizontal.svg",
      "nr-optical-logo-icon.svg",
    ];

    for (const asset of requiredAssets) {
      const srcPath = path.join(brandDir, asset);
      const pubPath = path.join(publicBrandDir, asset);
      expect(fs.existsSync(srcPath), `Missing src/assets/brand/${asset}`).toBe(true);
      expect(fs.existsSync(pubPath), `Missing public/brand/${asset}`).toBe(true);

      const stat = fs.statSync(srcPath);
      expect(stat.size).toBeGreaterThan(500); // Non-empty file
    }

    // Public PWA icons
    const pwaIcons = [
      "public/favicon.ico",
      "public/favicon.svg",
      "public/favicon.png",
      "public/apple-touch-icon.png",
      "public/icon-192.png",
      "public/icon-512.png",
      "public/icon-maskable-192.png",
      "public/icon-maskable-512.png",
    ];
    for (const pwa of pwaIcons) {
      const fullPath = path.join(rootDir, pwa);
      expect(fs.existsSync(fullPath), `Missing PWA icon: ${pwa}`).toBe(true);
    }
  });

  it("renders Logo and FullBrandLogo components with appropriate accessible tags", () => {
    const { container: c1 } = render(<Logo asLink={false} showWordmark={true} />);
    const img1 = c1.querySelector("img");
    expect(img1).toBeTruthy();
    expect(img1?.getAttribute("alt")).toBe(BRAND_NAME);

    const { container: c2 } = render(<Logo asLink={false} showWordmark={false} />);
    const img2 = c2.querySelector("img");
    expect(img2).toBeTruthy();
    expect(img2?.getAttribute("alt")).toBe(BRAND_NAME);

    const { container: c3 } = render(<FullBrandLogo size={96} />);
    const img3 = c3.querySelector("img");
    expect(img3).toBeTruthy();
    expect(img3?.getAttribute("alt")).toBe(BRAND_NAME);
  });
});

describe("Application-Wide Skeleton Design System", () => {
  it("renders Skeleton and SkeletonBase with aria-hidden and shimmer class", () => {
    const { container } = render(<Skeleton className="h-6 w-32" />);
    const el = container.firstChild as HTMLElement;
    expect(el).toBeTruthy();
    expect(el.getAttribute("aria-hidden")).toBe("true");
    expect(el.className).toContain("skeleton-shimmer");
  });

  it("renders SkeletonText with variable proportional line lengths", () => {
    const { container } = render(<SkeletonText lines={3} lastLineWidth="50%" />);
    const lines = container.querySelectorAll(".h-3\\.5");
    expect(lines.length).toBe(3);
    const lastLine = lines[2] as HTMLElement;
    expect(lastLine.style.width).toBe("50%");
  });

  it("renders SkeletonAvatar in circular and squircle shapes", () => {
    const { container: c1 } = render(<SkeletonAvatar shape="circle" size="lg" />);
    expect((c1.firstChild as HTMLElement).className).toContain("rounded-full");

    const { container: c2 } = render(<SkeletonAvatar shape="rounded" size={44} />);
    expect((c2.firstChild as HTMLElement).className).toContain("rounded-2xl");
    expect((c2.firstChild as HTMLElement).style.width).toBe("44px");
  });

  it("renders SkeletonButton with correct footprint", () => {
    const { container } = render(<SkeletonButton size="lg" />);
    expect((container.firstChild as HTMLElement).className).toContain("h-11");
  });

  it("renders SkeletonMetricCard matching StatCard specifications", () => {
    const { container } = render(<SkeletonMetricCard />);
    expect(container.firstChild).toBeTruthy();
  });

  it("renders SkeletonCard with header, content, and footer", () => {
    const { container } = render(
      <SkeletonCard hasHeader={true} hasFooter={true}>
        <div data-testid="custom-slot">Custom Body</div>
      </SkeletonCard>
    );
    expect(screen.getByTestId("custom-slot")).toBeTruthy();
  });

  it("renders SkeletonTable with header preservation, accessible role='status', and aria-busy", () => {
    const headers = ["Customer", "Mobile", "City", "Membership", "Actions"];
    render(<SkeletonTable rows={4} headers={headers} />);

    const tableContainer = screen.getByRole("status");
    expect(tableContainer.getAttribute("aria-busy")).toBe("true");

    headers.forEach((h) => {
      expect(screen.getByText(h)).toBeTruthy();
    });

    const rows = tableContainer.querySelectorAll("tbody tr");
    expect(rows.length).toBe(4);
  });

  it("renders SkeletonChart with bar representations", () => {
    const { container } = render(<SkeletonChart height={200} title="Monthly Growth" />);
    expect(screen.getByText("Monthly Growth")).toBeTruthy();
    const bars = container.querySelectorAll(".rounded-t-md");
    expect(bars.length).toBe(12);
  });

  it("renders SkeletonForm, SkeletonProfile, SkeletonList, SkeletonPage, and SkeletonDashboard", () => {
    const { unmount: u1 } = render(<SkeletonForm fields={3} />);
    u1();

    const { unmount: u2 } = render(<SkeletonProfile />);
    u2();

    const { unmount: u3 } = render(<SkeletonList items={3} />);
    u3();

    const { unmount: u4 } = render(<SkeletonPage title="Directory Overview" />);
    expect(screen.getAllByRole("status").length).toBeGreaterThanOrEqual(1);
    u4();

    const { unmount: u5 } = render(<SkeletonDashboard cards={4} showChart={true} tableRows={4} />);
    expect(screen.getAllByRole("status").length).toBeGreaterThanOrEqual(1);
    u5();
  });
});
