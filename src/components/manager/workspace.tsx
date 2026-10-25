import { Link, Outlet, useNavigate } from "@tanstack/react-router";
import {
  CalendarDays, CreditCard, LayoutDashboard, LogOut, Play, Settings, ShieldCheck, Tag, Users,
  Eye, User, Home, Menu
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { DemoNotice, Logo, OfflineNotice } from "@/components/shared";
import { useStore } from "@/lib/store";

const adminNav = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/subscriptions", label: "Subscriptions", icon: ShieldCheck },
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

  if (s.role !== kind) {
    return (
      <div className="container-page flex min-h-screen flex-col items-center justify-center gap-4 text-center p-6">
        <div className="relative mb-2 flex size-24 items-center justify-center rounded-[24px] bg-white p-3.5 shadow-xl ring-1 ring-black/5 dark:bg-card">
          <img src="/opticare-logo.png" alt="OptiCare" className="size-full object-contain" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {kind === "admin" ? "OptiCare Shop Manager" : "OptiCare Customer Portal"}
        </h1>
        <p className="max-w-md text-sm text-muted-foreground leading-relaxed">
          You are currently in guest mode. Please sign in to access your {kind === "admin" ? "shop administration" : "customer vision records"}.
        </p>
        <div className="flex flex-wrap gap-2 pt-2">
          <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
            <Link to="/login">Sign In with Demo Account</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/">Back to Home</Link>
          </Button>
        </div>
      </div>
    );
  }

  const nav = kind === "admin" ? adminNav : customerNav;
  const currentCustomer = s.customers.find((c) => c.id === s.customerId);
  const name = kind === "admin" ? "Shop Admin" : currentCustomer?.name ?? "Member";

  const signOut = () => {
    s.signOut();
    navigate({ to: "/login", replace: true });
  };

  const navLinks = (
    <>
      <div className="mb-6">
        <Logo size="md" />
        <span className="mt-2.5 inline-block rounded-md bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          {kind === "admin" ? "STORE MANAGER" : "CUSTOMER PORTAL"}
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
        <Button variant="ghost" size="sm" asChild className="w-full justify-start text-xs text-muted-foreground">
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
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[240px_minmax(0,1fr)] pb-16 lg:pb-0">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-border bg-card p-6 lg:flex">
        {navLinks}
      </aside>

      <div className="min-w-0 flex flex-col">
        <OfflineNotice />
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-border bg-background/95 px-5 lg:px-8 backdrop-blur-md">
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
                src="/opticare-logo.png"
                alt="OptiCare"
                className="size-7 rounded-lg object-contain bg-white p-0.5 shadow-2xs ring-1 ring-black/5"
                width={28}
                height={28}
              />
              <span className="text-xs sm:text-sm font-bold text-foreground">
                {s.settings.shopName}
                <span className="hidden font-normal text-muted-foreground sm:inline">
                  {" "}
                  / {kind === "admin" ? "Shop Administration" : "Customer Portal"}
                </span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="rounded-full border border-sky/25 bg-sky-soft px-2.5 py-0.5 text-[10px] font-bold text-sky">
              {s.isSupabaseLive ? "Supabase Connected" : "Local Mode"}
            </span>
            <span className="hidden text-xs font-semibold text-foreground sm:block">{name}</span>
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold text-foreground border border-border">
              {name
                .split(" ")
                .map((v) => v[0])
                .slice(0, 2)
                .join("")}
            </span>
          </div>
        </header>

        <main className="mx-auto max-w-7xl w-full flex-1 space-y-6 p-5 lg:p-8">
          <DemoNotice>
            {s.isSupabaseLive
              ? "Live Supabase backend connected. Changes persist to your cloud PostgreSQL database."
              : "Local Demo Mode: Changes are preserved in browser storage across refreshes. Connect Supabase to persist in Postgres."}
          </DemoNotice>
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation for Customer Portal */}
      {kind === "customer" && (
        <nav
          aria-label="Portal Mobile Navigation"
          className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t border-border bg-background/95 px-2 backdrop-blur-md lg:hidden safe-area-pb"
        >
          <Link
            to="/portal"
            activeOptions={{ exact: true }}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors ios-touch-target"
            activeProps={{ className: "text-primary font-bold" }}
          >
            <LayoutDashboard className="size-5" />
            <span>Overview</span>
          </Link>
          <Link
            to="/portal/membership"
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors ios-touch-target"
            activeProps={{ className: "text-primary font-bold" }}
          >
            <ShieldCheck className="size-5" />
            <span>₹10 Plan</span>
          </Link>
          <Link
            to="/portal/records"
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors ios-touch-target"
            activeProps={{ className: "text-primary font-bold" }}
          >
            <Eye className="size-5" />
            <span>Records</span>
          </Link>
          <Link
            to="/portal/appointments"
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors ios-touch-target"
            activeProps={{ className: "text-primary font-bold" }}
          >
            <CalendarDays className="size-5" />
            <span>Visits</span>
          </Link>
          <Link
            to="/portal/profile"
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors ios-touch-target"
            activeProps={{ className: "text-primary font-bold" }}
          >
            <User className="size-5" />
            <span>Profile</span>
          </Link>
        </nav>
      )}

      {/* Mobile Bottom Navigation for Store Administration */}
      {kind === "admin" && (
        <nav
          aria-label="Admin Mobile Navigation"
          className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t border-border bg-background/95 px-2 backdrop-blur-md lg:hidden safe-area-pb"
        >
          <Link
            to="/admin"
            activeOptions={{ exact: true }}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors ios-touch-target"
            activeProps={{ className: "text-primary font-bold" }}
          >
            <LayoutDashboard className="size-5" />
            <span>Dashboard</span>
          </Link>
          <Link
            to="/admin/customers"
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors ios-touch-target"
            activeProps={{ className: "text-primary font-bold" }}
          >
            <Users className="size-5" />
            <span>Customers</span>
          </Link>
          <Link
            to="/admin/subscriptions"
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors ios-touch-target"
            activeProps={{ className: "text-primary font-bold" }}
          >
            <ShieldCheck className="size-5" />
            <span>Members</span>
          </Link>
          <Link
            to="/admin/payments"
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors ios-touch-target"
            activeProps={{ className: "text-primary font-bold" }}
          >
            <CreditCard className="size-5" />
            <span>Payments</span>
          </Link>
          <Link
            to="/admin/settings"
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors ios-touch-target"
            activeProps={{ className: "text-primary font-bold" }}
          >
            <Settings className="size-5" />
            <span>Settings</span>
          </Link>
        </nav>
      )}
    </div>
  );
}
