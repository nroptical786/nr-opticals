import { useState, useEffect } from "react";
import { Link, Outlet, createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import { Menu, Glasses, Tag, Play, ShieldCheck, User, Download, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Logo, OfflineNotice } from "@/components/shared";
import { MobileAppHeader } from "@/components/mobile-app-header";
import { MobileFloatingNav } from "@/components/mobile-floating-nav";
import { useStore } from "@/lib/store";
import { usePwaInstall } from "@/lib/use-pwa-install";

export const Route = createFileRoute("/_site")({ component: SiteLayout });

const nav = [
  { to: "/services", label: "Services", icon: Glasses },
  { to: "/offers", label: "Offers", icon: Tag },
  { to: "/membership", label: "Membership", icon: ShieldCheck },
  { to: "/videos", label: "Videos", icon: Play },
  { to: "/contact", label: "Contact", icon: null },
] as const;

function AccountButtons({ onNav }: { onNav?: () => void }) {
  const { role } = useStore();
  if (role === "master_admin") {
    return (
      <Button
        asChild
        onClick={onNav}
        className="shadow-xs bg-indigo-600 hover:bg-indigo-700 text-white"
      >
        <Link to="/admin/master">
          <ShieldAlert className="mr-1.5 size-4" /> Master Admin
        </Link>
      </Button>
    );
  }
  if (role === "customer") {
    return (
      <Button asChild onClick={onNav} className="shadow-xs">
        <Link to="/portal">
          <User className="mr-1.5 size-4" /> My Account
        </Link>
      </Button>
    );
  }
  if (role === "admin") {
    return (
      <Button asChild onClick={onNav} variant="default" className="shadow-xs">
        <Link to="/admin">Admin Dashboard</Link>
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <Button variant="ghost" asChild onClick={onNav}>
        <Link to="/login">Log in</Link>
      </Button>
      <Button
        asChild
        onClick={onNav}
        className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs"
      >
        <Link to="/register">Join for ₹20</Link>
      </Button>
    </div>
  );
}

function SiteLayout() {
  const [open, setOpen] = useState(false);
  const { settings } = useStore();
  const { isInstalled, isDismissed } = usePwaInstall();
  const location = useLocation();
  const navigate = useNavigate();

  // Handle first-time mobile visitor PWA installation landing experience
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (location.pathname === "/") {
      const isMobile = window.innerWidth <= 768;
      if (isMobile && !isInstalled && !isDismissed) {
        navigate({ to: "/install" });
      }
    }
  }, [location.pathname, navigate, isInstalled, isDismissed]);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground antialiased selection:bg-primary/15 selection:text-primary">
      <OfflineNotice />

      {/* Mobile-Only Dedicated App Header */}
      <MobileAppHeader />

      {/* Desktop-Only Full Site Header */}
      <header className="sticky top-0 z-40 hidden md:block border-b border-border bg-background/95 backdrop-blur-md">
        <div className="container-page flex h-16 items-center justify-between">
          <Logo />
          <nav className="flex items-center gap-1">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground"
                activeProps={{ className: "bg-secondary text-primary font-semibold" }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {!isInstalled && (
              <Button asChild variant="outline" size="sm" className="hidden lg:inline-flex text-xs">
                <Link to="/install">
                  <Download className="mr-1.5 size-3.5" /> Install App
                </Link>
              </Button>
            )}
            <AccountButtons />
          </div>
        </div>
      </header>

      {/* Content Area with Generous Bottom Padding for Floating iPhone Glass Navigation */}
      <main className="flex-1 pb-36 md:pb-0">
        <Outlet />
      </main>

      {/* Mobile Floating Glass Capsule Navigation Bar */}
      <MobileFloatingNav kind="public" />

      {/* Desktop-Only Website Footer */}
      <footer className="hidden md:block border-t border-border bg-card/60">
        <div className="container-page grid gap-8 py-12 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Logo />
            <p className="text-xs leading-relaxed text-muted-foreground">{settings.tagline}</p>
            <p className="text-xs text-muted-foreground">
              Single-shop optical care & customer membership platform.
            </p>
          </div>

          <div className="space-y-2 text-muted-foreground">
            <p className="font-semibold text-foreground">Visit Our Shop</p>
            <p className="text-xs leading-relaxed">{settings.address}</p>
            <p className="text-xs leading-relaxed">{settings.hours}</p>
          </div>

          <div className="space-y-2 text-muted-foreground">
            <p className="font-semibold text-foreground">Contact & Support</p>
            <p className="text-xs">Phone: {settings.phone}</p>
            <p className="text-xs">Email: {settings.email}</p>
            <p className="mt-2 text-xs">
              <Link to="/contact" className="text-primary hover:underline">
                View Shop Directions & Map →
              </Link>
            </p>
          </div>

          <div className="space-y-2 text-muted-foreground">
            <p className="font-semibold text-foreground">Policies & Compliance</p>
            <ul className="space-y-1.5 text-xs">
              <li>
                <Link to="/privacy" className="hover:text-foreground hover:underline">
                  Privacy Policy & Data Security
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-foreground hover:underline">
                  Terms of Service & Disclaimer
                </Link>
              </li>
              <li>
                <Link to="/cancellation" className="hover:text-foreground hover:underline">
                  Billing, Cancellation & Refunds
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="container-page flex flex-col items-center justify-between gap-3 border-t border-border/80 py-5 text-xs text-muted-foreground sm:flex-row">
          <span>
            © {new Date().getFullYear()} {settings.shopName}. All rights reserved. Optical records
            are kept for reference only and do not constitute medical diagnosis.
          </span>
          <span className="shrink-0 font-medium">Built by Ibrahim Labs</span>
        </div>
      </footer>
    </div>
  );
}
