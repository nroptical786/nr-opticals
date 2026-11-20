import { Outlet, createFileRoute } from "@tanstack/react-router";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { OfflineNotice } from "@/components/shared";
import { MobileAppHeader } from "@/components/mobile-app-header";
import { MobileFloatingNav } from "@/components/mobile-floating-nav";
import { DynamicSocialSection } from "@/components/dynamic-social-section";

export const Route = createFileRoute("/_site")({ component: SiteLayout });

function SiteLayout() {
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
