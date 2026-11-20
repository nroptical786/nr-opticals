import { Outlet, createFileRoute } from "@tanstack/react-router";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { OfflineNotice } from "@/components/shared";

export const Route = createFileRoute("/_site")({ component: SiteLayout });

function SiteLayout() {
  return (
      <div className="flex min-h-screen flex-col bg-brand-background text-foreground antialiased selection:bg-brand-blue/15 selection:text-brand-blue">
        <OfflineNotice />
          <SiteHeader />
          <main className="flex-1">
            <Outlet />
          </main>
          <SiteFooter />
      </div>
      );
}
