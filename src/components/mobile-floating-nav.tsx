import { Link, useLocation } from "@tanstack/react-router";
import {
  Home,
  Glasses,
  Tag,
  ShieldCheck,
  UserRound,
  LayoutDashboard,
  Eye,
  CalendarDays,
  Users,
  CreditCard,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export interface NavItem {
  to: string;
  label: string;
  shortLabel?: string;
  icon: LucideIcon;
  exact?: boolean;
}

export function MobileFloatingNav({
  kind = "public",
  className,
}: {
  kind?: "public" | "customer" | "admin" | "master_admin";
  className?: string;
}) {
  const location = useLocation();
  const { role } = useStore();

  const accountLink =
    role === "master_admin"
      ? "/admin/master"
      : role === "admin"
        ? "/admin"
        : role === "customer"
          ? "/portal"
          : "/login";
  const accountLabel =
    role === "master_admin"
      ? "Master"
      : role === "admin"
        ? "Admin"
        : role === "customer"
          ? "Account"
          : "Sign In";

  // 1. PUBLIC WEBSITE: Exactly 5 items (Home, Services, Offers, Care Plus, Account)
  const publicItems: NavItem[] = [
    { to: "/", label: "Home", icon: Home, exact: true },
    { to: "/services", label: "Services", icon: Glasses },
    { to: "/offers", label: "Offers", icon: Tag },
    { to: "/membership", label: "₹20 Plan", shortLabel: "Plan", icon: ShieldCheck },
    { to: accountLink, label: accountLabel, icon: UserRound },
  ];

  // 2. CUSTOMER DASHBOARD: Exactly 5 items (Overview, Pass, Records, Visits, Profile)
  // Secondary features (Payments, Benefits) remain accessible in sidebar/menu and overview cards
  const customerItems: NavItem[] = [
    { to: "/portal", label: "Overview", icon: LayoutDashboard, exact: true },
    { to: "/portal/membership", label: "₹20 Pass", shortLabel: "Pass", icon: ShieldCheck },
    { to: "/portal/records", label: "Records", icon: Eye },
    { to: "/portal/appointments", label: "Visits", icon: CalendarDays },
    { to: "/portal/profile", label: "Profile", icon: UserRound },
  ];

  // 3. STORE ADMIN DASHBOARD: Exactly 5 items (Dashboard, Clients, Members, Billing, Settings)
  // Secondary features (Offers, Videos) remain accessible in sidebar/menu
  const adminItems: NavItem[] = [
    {
      to: "/admin",
      label: "Dashboard",
      shortLabel: "Dash",
      icon: LayoutDashboard,
      exact: true,
    },
    { to: "/admin/customers", label: "Clients", shortLabel: "Clients", icon: Users },
    { to: "/admin/subscriptions", label: "Members", shortLabel: "Members", icon: ShieldCheck },
    { to: "/admin/payments", label: "Billing", shortLabel: "Billing", icon: CreditCard },
    { to: "/admin/settings", label: "Settings", icon: Settings },
  ];

  // 4. MASTER ADMIN DASHBOARD: Exactly 5 items (Dashboard, Clients, Members, Master, Settings)
  // Secondary features (Payments, Offers, Videos, Audit) remain accessible in sidebar/menu
  const masterAdminItems: NavItem[] = [
    {
      to: "/admin",
      label: "Dashboard",
      shortLabel: "Dash",
      icon: LayoutDashboard,
      exact: true,
    },
    { to: "/admin/customers", label: "Clients", shortLabel: "Clients", icon: Users },
    { to: "/admin/subscriptions", label: "Members", shortLabel: "Members", icon: ShieldCheck },
    { to: "/admin/master", label: "Control", shortLabel: "Master", icon: ShieldCheck },
    { to: "/admin/settings", label: "Settings", icon: Settings },
  ];

  const items =
    kind === "master_admin" || (kind === "admin" && role === "master_admin")
      ? masterAdminItems
      : kind === "admin"
        ? adminItems
        : kind === "customer"
          ? customerItems
          : publicItems;

  return (
    <nav
      aria-label="Floating Mobile Navigation"
      className={cn(
        "fixed left-1/2 -translate-x-1/2 z-40 md:hidden",
        "flex items-center justify-between",
        // Prominent 76-80px tall capsule with ample padding & touch targets
        "h-[76px] sm:h-[80px] px-2 sm:px-3 rounded-full",
        "gap-0.5 sm:gap-1.5",
        // Translucent glass capsule geometry & styling with gentle blue-tinted border & glow
        "bg-white/94 dark:bg-[#172B4D]/95 backdrop-blur-2xl",
        "border border-primary/25 dark:border-white/20",
        "shadow-[0_12px_45px_rgba(57,119,213,0.28),0_4px_16px_rgba(0,0,0,0.08)]",
        "transition-all duration-300 ease-out select-none",
        "max-w-[calc(100vw-1rem)]",
        className,
      )}
      style={{
        bottom: "calc(0.85rem + env(safe-area-inset-bottom, 0px))",
      }}
    >
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = item.exact
          ? location.pathname === item.to
          : location.pathname === item.to ||
            (item.to !== "/" && location.pathname.startsWith(item.to));

        return (
          <Link
            key={item.to}
            to={item.to}
            aria-label={item.label}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "group relative flex flex-col items-center justify-center outline-hidden",
              "min-w-[56px] sm:min-w-[64px] min-h-[48px] py-1 px-1",
              "rounded-2xl transition-all duration-200 select-none",
              "focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
            )}
          >
            <div
              className={cn(
                "flex items-center justify-center rounded-xl transition-all duration-200",
                "px-2 py-1",
                isActive
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground group-hover:text-foreground group-hover:bg-secondary/60",
              )}
            >
              <Icon className="size-[20px] sm:size-[22px] shrink-0" aria-hidden="true" />
            </div>
            <span
              className={cn(
                "text-[10px] sm:text-[11px] leading-tight mt-0.5 tracking-tight text-center truncate max-w-[58px] sm:max-w-[66px]",
                isActive
                  ? "font-bold text-primary dark:text-sky-300"
                  : "font-medium text-muted-foreground group-hover:text-foreground",
              )}
            >
              {item.shortLabel ?? item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
