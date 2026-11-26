import { Outlet, createFileRoute, useLocation } from "@tanstack/react-router";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { OfflineNotice } from "@/components/shared";
import { MobileAppHeader } from "@/components/mobile-app-header";
import { MobileFloatingNav } from "@/components/mobile-floating-nav";
import { DynamicSocialSection } from "@/components/dynamic-social-section";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/_site")({ component: SiteLayout });

function SiteLayout() {
  const { role, isAuthLoading } = useStore();
  const location = useLocation();

  const hasCachedSession =
    typeof window !== "undefined" &&
    Boolean(
      localStorage.getItem("nr_optical_persistent_session") ||
      sessionStorage.getItem("nr_optical_auth_session") ||
      sessionStorage.getItem("opticare_auth_session")
    );

  // If on the root route "/" and session is loading or user is authenticated,
  // do not render public chrome (headers, footers, nav) to completely eliminate flashing!
  const isRootAuthPending =
    location.pathname === "/" &&
    ((isAuthLoading && hasCachedSession) || (role && role !== "guest"));

  if (isRootAuthPending) {
    return <Outlet />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-brand-background text-foreground antialiased selection:bg-brand-blue/15 selection:text-brand-blue">
      <OfflineNotice />

      {/* Mobile-Only Dedicated iOS App Header (Commit 987a61d design) */}
      <MobileAppHeader />

      {/* Desktop-Only Full Site Header */}
      <div className="hidden md:block">
        <SiteHeader />
      </div>

      {/* Main Content: Generous bottom padding on mobile for floating iOS glass nav */}
      <main className="flex-1 pb-36 md:pb-0">
        <Outlet />

        {/* On Mobile: Replaces the removed traditional footer with dynamic social media CMS */}
        <div className="block md:hidden px-4 pt-6 pb-2">
          <DynamicSocialSection />
        </div>
      </main>

      {/* Desktop-Only Full Footer */}
      <SiteFooter />

      {/* Native App Floating Glass Capsule Navigation Bar for Mobile Screens */}
      <MobileFloatingNav kind="public" />
    </div>
  );
}
