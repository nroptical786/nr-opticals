import { Outlet, createFileRoute } from "@tanstack/react-router";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { OfflineNotice } from "@/components/shared";
import { MobileFloatingNav } from "@/components/mobile-floating-nav";
import { DynamicSocialSection } from "@/components/dynamic-social-section";

export const Route = createFileRoute("/_site")({ component: SiteLayout });

function SiteLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-brand-background text-foreground antialiased selection:bg-brand-blue/15 selection:text-brand-blue">
      <OfflineNotice />
      <SiteHeader />
      <main className="flex-1 pb-24 md:pb-0">
        <Outlet />
        {/* On Mobile: Replaces the removed traditional footer with dynamic social media CMS */}
        <div className="block md:hidden px-4 pt-6 pb-2">
          <DynamicSocialSection />
        </div>
      </main>
      <SiteFooter />
      {/* Native App Floating Glass Navigation for Mobile Screens */}
      <MobileFloatingNav kind="public" />
    </div>
  );
}
