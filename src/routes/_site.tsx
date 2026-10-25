import { useState, useEffect } from "react";
import { Link, Outlet, createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import { Menu, Home, Glasses, Tag, Play, ShieldCheck, User, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Logo, OfflineNotice } from "@/components/shared";
import { useStore } from "@/lib/store";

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
      <Button asChild onClick={onNav} className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs">
        <Link to="/register">Join for ₹10</Link>
      </Button>
    </div>
  );
}

function SiteLayout() {
  const [open, setOpen] = useState(false);
  const { settings, role } = useStore();
  const location = useLocation();
  const navigate = useNavigate();

  // Handle first-time mobile visitor PWA installation landing experience
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (location.pathname === "/") {
      const isStandalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true;

      const isDismissed =
        sessionStorage.getItem("opticare_install_dismissed") === "true" ||
        localStorage.getItem("opticare_install_dismissed") === "true";

      const isMobile = window.innerWidth <= 768;
      if (isMobile && !isStandalone && !isDismissed) {
        navigate({ to: "/install" });
      }
    }
  }, [location.pathname, navigate]);

  const accountLink = role === "admin" ? "/admin" : role === "customer" ? "/portal" : "/login";

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground antialiased selection:bg-primary/15 selection:text-primary pb-16 md:pb-0">
      <OfflineNotice />
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-md">
        <div className="container-page flex h-16 items-center justify-between">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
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
          <div className="hidden items-center gap-2 md:flex">
            <Button asChild variant="outline" size="sm" className="hidden lg:inline-flex text-xs">
              <Link to="/install">
                <Download className="mr-1.5 size-3.5" /> Install App
              </Link>
            </Button>
            <AccountButtons />
          </div>
          <div className="flex items-center gap-1.5 md:hidden">
            <Button asChild variant="ghost" size="sm" className="h-9 px-2 text-xs font-semibold text-primary">
              <Link to="/install">
                <Download className="mr-1 size-3.5" /> App
              </Link>
            </Button>
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Open menu">
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80 p-6">
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <div className="mb-6">
                  <Logo />
                </div>
                <nav className="flex flex-col gap-1.5">
                  <Link
                    to="/"
                    onClick={() => setOpen(false)}
                    className="rounded-lg px-3 py-2.5 font-medium hover:bg-muted"
                    activeProps={{ className: "bg-sky-soft text-primary font-semibold" }}
                  >
                    Home
                  </Link>
                  {nav.map((n) => (
                    <Link
                      key={n.to}
                      to={n.to}
                      onClick={() => setOpen(false)}
                      className="rounded-lg px-3 py-2.5 font-medium hover:bg-muted"
                      activeProps={{ className: "bg-sky-soft text-primary font-semibold" }}
                    >
                      {n.label}
                    </Link>
                  ))}
                  <Link
                    to="/install"
                    onClick={() => setOpen(false)}
                    className="rounded-lg px-3 py-2.5 font-medium text-primary hover:bg-muted"
                    activeProps={{ className: "bg-sky-soft text-primary font-semibold" }}
                  >
                    <Download className="mr-2 inline size-4" /> Install App
                  </Link>
                </nav>
                <div className="mt-8 flex flex-col gap-2 border-t pt-6">
                  <AccountButtons onNav={() => setOpen(false)} />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation for App-Like PWA Experience */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t border-border bg-background/95 px-2 backdrop-blur-md md:hidden safe-area-pb"
      >
        <Link
          to="/"
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          activeProps={{ className: "text-primary font-bold" }}
        >
          <Home className="size-5" />
          <span>Home</span>
        </Link>
        <Link
          to="/services"
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          activeProps={{ className: "text-primary font-bold" }}
        >
          <Glasses className="size-5" />
          <span>Services</span>
        </Link>
        <Link
          to="/offers"
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          activeProps={{ className: "text-primary font-bold" }}
        >
          <Tag className="size-5" />
          <span>Offers</span>
        </Link>
        <Link
          to="/membership"
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          activeProps={{ className: "text-primary font-bold" }}
        >
          <ShieldCheck className="size-5" />
          <span>₹10 Plan</span>
        </Link>
        <Link
          to={accountLink}
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          activeProps={{ className: "text-primary font-bold" }}
        >
          <User className="size-5" />
          <span>{role === "admin" ? "Admin" : role === "customer" ? "Account" : "Log In"}</span>
        </Link>
      </nav>

      <footer className="border-t border-border bg-card/60">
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
            © {new Date().getFullYear()} {settings.shopName}. All rights reserved. Optical records are kept for
            reference only and do not constitute medical diagnosis.
          </span>
          <span className="shrink-0 font-medium">Built by Ibrahim Labs</span>
        </div>
      </footer>
    </div>
  );
}
