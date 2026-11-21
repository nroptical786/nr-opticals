import { Link, Outlet, useNavigate } from "@tanstack/react-router";
import {
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Play,
  Settings,
  ShieldCheck,
  Tag,
  Users,
  Eye,
  User,
  Home,
  Menu,
  ShieldAlert,
  Handshake,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { FullBrandLogo, Logo, OfflineNotice } from "@/components/shared";
import { BRAND_NAME, LOGO_MARK_URL } from "@/lib/brand";
import { MobileFloatingNav } from "@/components/mobile-floating-nav";
import { useStore } from "@/lib/store";

const baseAdminNav = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/subscriptions", label: "Subscriptions", icon: ShieldCheck },
  { to: "/admin/partnership", label: "Partnership & Revenue", icon: Handshake },
  { to: "/admin/payments", label: "Payments", icon: CreditCard },
  { to: "/admin/offers", label: "Offers", icon: Tag },
  { to: "/admin/videos", label: "Videos", icon: Play },
  { to: "/admin/settings", label: "Shop Settings", icon: Settings },
] as const;

const customerNav = [
  { to: "/portal", label: "Overview", icon: LayoutDashboard },
  { to: "/portal/membership", label: "Membership", icon: ShieldCheck },
  { to: "/portal/records", label: "Eye Records", icon: Eye },
  { to: "/portal/appointments", label: "Appointments", icon: CalendarDays },
  { to: "/portal/payments", label: "Payments", icon: CreditCard },
  { to: "/portal/benefits", label: "Benefits", icon: Tag },
  { to: "/portal/profile", label: "Profile", icon: User },
] as const;

export function Workspace({ kind }: { kind: "admin" | "customer" }) {
  const s = useStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  // Smooth loading state while session is being verified/restored
  if (s.isAuthLoading) {
    return (
      <div className="container-page flex min-h-screen flex-col items-center justify-center gap-4 text-center p-6 animate-pulse">
        <FullBrandLogo size={80} className="mb-2" />
        <p className="text-sm font-medium text-muted-foreground">Restoring your secure session…</p>
      </div>
    );
  }

  // Authorization check: master_admin has administrative privileges
  const isAuthorized =
    (kind === "admin" && (s.role === "admin" || s.role === "master_admin")) ||
    (kind === "customer" && s.role === "customer");

  if (!isAuthorized) {
    // If a customer tries to access admin
    if (kind === "admin" && s.role === "customer") {
      return (
        <div className="container-page flex min-h-screen flex-col items-center justify-center gap-4 text-center p-6">
          <div className="relative mb-2 flex size-24 items-center justify-center rounded-[24px] bg-destructive/10 p-3.5 shadow-xl ring-1 ring-destructive/20">
            <ShieldAlert className="size-12 text-destructive" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Access Denied
          </h1>
          <p className="max-w-md text-sm text-muted-foreground leading-relaxed">
            Customer accounts do not have permission to access the Shop Administration portal.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Link to="/portal">Go to Customer Portal</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/">Back to Home</Link>
            </Button>
          </div>
        </div>
      );
    }

    // Default guest mode screen
    return (
      <div className="container-page flex min-h-screen flex-col items-center justify-center gap-4 text-center p-6">
        <FullBrandLogo size={96} className="mb-2" />
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {kind === "admin" ? "NR Optical Shop Manager" : "NR Optical Customer Portal"}
        </h1>
        <p className="max-w-md text-sm text-muted-foreground leading-relaxed">
          You are currently in guest mode. Please sign in to access your{" "}
          {kind === "admin" ? "shop administration" : "customer vision records"}.
        </p>
        <div className="flex flex-wrap gap-2 pt-2">
          <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
            <Link to="/login">Sign In with 6-Digit PIN</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/">Back to Home</Link>
          </Button>
        </div>
      </div>
    );
  }

  // Build navigation items
  const nav =
    kind === "admin"
      ? s.role === "master_admin"
        ? [...baseAdminNav, { to: "/admin/master", label: "Master Control", icon: ShieldAlert }]
        : baseAdminNav
      : customerNav;

  const currentCustomer = s.customers.find((c) => c.id === s.customerId);
  const name =
    s.role === "master_admin"
      ? s.currentAccount?.name || "Master Admin"
      : kind === "admin"
        ? s.currentAccount?.name || "Shop Admin"
        : (currentCustomer?.name ?? "Member");

  const signOut = () => {
    s.signOut();
    navigate({ to: "/login", replace: true });
  };

  const navLinks = (
    <>
      <div className="mb-6">
        <Logo size="md" />
        <span
          className={`mt-2.5 inline-block rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${s.role === "master_admin"
              ? "bg-indigo-600 text-white"
              : "bg-secondary text-muted-foreground"
            }`}
        >
          {s.role === "master_admin"
            ? "MASTER ADMIN"
            : kind === "admin"
              ? "STORE MANAGER"
              : "CUSTOMER PORTAL"}
        </span>
      </div>

      <nav className="flex flex-col gap-1">
        {nav.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            onClick={() => setOpen(false)}
            activeOptions={{ exact: true }}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            activeProps={{ className: "bg-sky-soft text-primary font-bold shadow-2xs" }}
          >
            <n.icon className="size-4 shrink-0" />
            <span>{n.label}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-auto pt-8 border-t border-border flex flex-col gap-1">
        <Button
          variant="ghost"
          size="sm"
          asChild
          className="w-full justify-start text-xs text-muted-foreground"
        >
          <Link to="/">
            <Home className="mr-2 size-4" /> Public Website
          </Link>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={signOut}
          className="w-full justify-start text-xs text-muted-foreground hover:text-destructive"
        >
          <LogOut className="mr-2 size-4" /> Sign Out
        </Button>
        <p className="px-3 pt-3 text-[10px] text-muted-foreground">Built by Ibrahim Labs</p>
      </div>
    </>
  );

  return (
        <div className="min-h-screen bg-background lg:h-screen lg:overflow-hidden lg:grid lg:grid-cols-[260px_minmax(0,1fr)] pb-32 lg:pb-0">
          {/* Desktop Fixed Left Sidebar with Independent Internal Scroll */}
          <aside className="hidden lg:flex h-screen flex-col border-r border-border bg-card p-6 overflow-y-auto shrink-0 select-none">
            {navLinks}
          </aside>

            {/* Right-Side Content Area with Independent Scroll */}
            <div className="min-w-0 flex flex-1 flex-col lg:h-screen lg:overflow-y-auto">
              <OfflineNotice />
              <header
                className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-border bg-background/95 px-5 lg:px-8 backdrop-blur-md shrink-0"
                style={{ paddingTop: "max(0.25rem, env(safe-area-inset-top, 0px))" }}
              >
                <div className="flex items-center gap-3">
                  <Sheet open={open} onOpenChange={setOpen}>
                    <SheetTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label="Open menu" className="lg:hidden">
                        <Menu className="size-5" />
                      </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="flex w-72 flex-col p-6">
                      <SheetTitle className="sr-only">Account Navigation</SheetTitle>
                      {navLinks}
                    </SheetContent>
                  </Sheet>
                  <div className="flex items-center gap-2.5">
                    <img
                      src={LOGO_MARK_URL}
                      alt={BRAND_NAME}
                      className="h-7 w-auto object-contain"
                      width={63}
                      height={28}
                    />
                    <span className="text-xs sm:text-sm font-bold text-foreground">
                      {s.settings.shopName}
                      <span className="hidden font-normal text-muted-foreground sm:inline">
                        {" "}
                        /{" "}
                        {s.role === "master_admin"
                          ? "Master Control"
                          : kind === "admin"
                            ? "Shop Administration"
                            : "Customer Portal"}
                      </span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  {s.role === "master_admin" ? (
                    <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-2xs">
                      Master Admin
                    </span>
                  ) : kind === "admin" ? (
                    <span className="rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-[10px] font-bold text-primary">
                      Store Admin
                    </span>
                  ) : (
                    <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                      Care Member
                    </span>
                  )}
                  <span className="hidden text-xs font-semibold text-foreground sm:block">{name}</span>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold text-foreground border border-border">
                    {(name || "User")
                      .split(" ")
                      .filter(Boolean)
                      .map((v) => v[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </span>
                </div>
              </header>

              <main className="mx-auto max-w-7xl w-full flex-1 space-y-6 p-5 pb-36 md:p-6 md:pb-8 lg:p-8">
                <Outlet />
              </main>
            </div>

            {/* Floating Glass Bottom Navigation for Mobile App Workspaces */}
            <MobileFloatingNav
              kind={kind === "admin" && s.role === "master_admin" ? "master_admin" : kind}
            />
          </div>
          );
}
