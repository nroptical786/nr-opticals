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
  kind?: "public" | "customer" | "admin";
  className?: string;
}) {
  const location = useLocation();
  const { role } = useStore();

  const accountLink = role === "admin" ? "/admin" : role === "customer" ? "/portal" : "/login";
  const accountLabel = role === "admin" ? "Admin" : role === "customer" ? "Account" : "Sign In";

  const publicItems: NavItem[] = [
    { to: "/", label: "Home", icon: Home, exact: true },
    { to: "/services", label: "Services", icon: Glasses },
    { to: "/offers", label: "Offers", icon: Tag },
    { to: "/membership", label: "₹10 Plan", shortLabel: "Plan", icon: ShieldCheck },
    { to: accountLink, label: accountLabel, icon: UserRound },
  ];

  const customerItems: NavItem[] = [
    { to: "/portal", label: "Overview", icon: LayoutDashboard, exact: true },
    { to: "/portal/membership", label: "₹10 Pass", shortLabel: "Pass", icon: ShieldCheck },
    { to: "/portal/records", label: "Records", icon: Eye },
    { to: "/portal/appointments", label: "Visits", icon: CalendarDays },
    { to: "/portal/profile", label: "Profile", icon: UserRound },
  ];

  const adminItems: NavItem[] = [
    { to: "/admin", label: "Dashboard", shortLabel: "Dash", icon: LayoutDashboard, exact: true },
    { to: "/admin/customers", label: "Clients", icon: Users },
    { to: "/admin/subscriptions", label: "Members", icon: ShieldCheck },
    { to: "/admin/payments", label: "Billing", icon: CreditCard },
    { to: "/admin/settings", label: "Settings", icon: Settings },
  ];

  const items = kind === "admin" ? adminItems : kind === "customer" ? customerItems : publicItems;

  return (
    <nav
      aria-label="Floating Mobile Navigation"
      className={cn(
        "fixed left-1/2 -translate-x-1/2 z-40 md:hidden",
        "flex items-center gap-1 sm:gap-1.5 p-1.5 rounded-full",
        // Translucent glass capsule geometry & styling
        "bg-white/90 dark:bg-[#172B4D]/95 backdrop-blur-xl",
        "border border-primary/20 dark:border-white/15",
        "shadow-[0_10px_35px_rgba(57,119,213,0.22),0_2px_8px_rgba(0,0,0,0.06)]",
        "transition-all duration-300 ease-out select-none",
        "max-w-[calc(100vw-1rem)]",
        className
      )}
      style={{
        bottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))",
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
              "relative flex items-center justify-center font-medium outline-hidden",
              "transition-all duration-300 ease-out",
              "focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
              isActive
                ? "bg-primary text-primary-foreground font-semibold px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full shadow-xs gap-1.5"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/60 rounded-full p-2 min-w-[38px] min-h-[38px]"
            )}
          >
            <Icon
              className={cn(
                "shrink-0 transition-transform duration-200",
                isActive ? "size-4 text-primary-foreground" : "size-[19px]"
              )}
              aria-hidden="true"
            />
            {isActive && (
              <span className="text-xs font-bold tracking-tight whitespace-nowrap animate-in fade-in zoom-in-95 duration-200 max-w-[80px] sm:max-w-none truncate">
                {item.shortLabel ?? item.label}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
