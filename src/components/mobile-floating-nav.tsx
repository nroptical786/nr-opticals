import { Link, useLocation } from "@tanstack/react-router";
import { useState, useEffect } from "react";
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
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const accountLink =
  mounted && role === "master_admin"
    ? "/admin/master"
      : mounted && role === "admin"
    ? "/admin"
        : mounted && role === "customer"
    ? "/portal"
    : "/login";
  const accountLabel =
  mounted && role === "master_admin"
    ? "Master"
      : mounted && role === "admin"
    ? "Admin"
        : mounted && role === "customer"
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
        // Positioning: Fixed at bottom, horizontally centered, elevated over page content
        "fixed left-1/2 -translate-x-1/2 z-40 md:hidden",
        "w-[calc(100%-1.25rem)] max-w-md sm:max-w-lg",
        // Luxurious 76px height on mobile, 82px on larger screens
        "h-[76px] sm:h-[82px] p-1.5 sm:p-2",
        // iPhone Liquid Glass Capsule Geometry
        "rounded-[28px] sm:rounded-full",
        // Multi-layered glassmorphic refraction
        "bg-white/85 dark:bg-slate-900/90",
        "backdrop-blur-2xl backdrop-saturate-150",
        // Specular glass borders: crisp top light reflection
        "border border-white/60 dark:border-white/15",
        // Layered liquid glass ambient shadows + specular inner highlight
        "shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),0_16px_36px_-6px_rgba(15,23,42,0.14),0_6px_16px_-2px_rgba(15,23,42,0.06)]",
        "dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.18),0_20px_44px_-8px_rgba(0,0,0,0.65),0_6px_20px_-2px_rgba(0,0,0,0.35)]",
        "transition-all duration-300 ease-out select-none",
        className,
      )}
      style={{
        bottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))",
      }}
    >
      <div className="grid grid-cols-5 gap-1 sm:gap-1.5 w-full h-full items-center">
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
                "group relative flex flex-col items-center justify-center",
                "h-full w-full min-h-[48px] min-w-[44px]",
                "transition-transform duration-150 active:scale-95",
                "rounded-2xl outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
              )}
            >
              {/* Rounded Highlight Capsule wrapping both Icon and Label */}
              <div
                className={cn(
                  "relative flex flex-col items-center justify-center w-full h-full",
                  "py-1.5 px-1 rounded-[20px] transition-all duration-300 ease-out",
                  isActive
                    ? cn(
                      // Luminous Liquid Glass Active Highlight
                      "bg-gradient-to-b from-primary via-primary to-primary/95 text-white",
                      "shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_6px_18px_-2px_rgba(37,99,235,0.45),0_2px_6px_rgba(37,99,235,0.25)]",
                      "border border-white/25 dark:border-white/35",
                      "scale-[1.02]",
                    )
                    : cn(
                      "text-slate-600 dark:text-slate-400",
                      "hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5",
                    ),
                )}
              >
                <Icon
                  className={cn(
                    "transition-transform duration-200 shrink-0",
                    isActive
                      ? "size-[22px] sm:size-[24px] text-white stroke-[2.25]"
                      : "size-[21px] sm:size-[23px] text-slate-500 dark:text-slate-400 group-hover:text-foreground stroke-[1.8]",
                  )}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    "mt-1 text-[10.5px] sm:text-xs leading-none tracking-tight text-center truncate max-w-full px-0.5",
                    isActive
                      ? "font-bold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.15)]"
                      : "font-semibold text-slate-600 dark:text-slate-300 group-hover:text-foreground",
                  )}
                >
                  {item.shortLabel ?? item.label}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
