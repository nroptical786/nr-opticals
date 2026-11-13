import { useState, useEffect, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Eye, Info, type LucideIcon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { formatPower } from "@/lib/format";
import type {
  AppointmentStatus,
  PaymentStatus,
  Prescription,
  SubscriptionStatus,
} from "@/lib/types";

export function Logo({
  className,
  size = "md",
  showWordmark = true,
}: {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  showWordmark?: boolean;
}) {
  const sizeMap = {
    sm: { img: "size-7 rounded-lg", text: "text-base", px: 28 },
    md: { img: "size-9 rounded-xl", text: "text-xl", px: 36 },
    lg: { img: "size-12 rounded-2xl", text: "text-2xl", px: 48 },
    xl: { img: "size-16 rounded-[22px]", text: "text-3xl", px: 64 },
  }[size];

  return (
    <Link
      to="/"
      className={cn(
        "inline-flex items-center gap-2.5 font-display font-bold tracking-tight select-none transition-opacity hover:opacity-95",
        sizeMap.text,
        className,
      )}
    >
      <img
        src="/opticare-logo.png"
        alt="OptiCare"
        className={cn(
          sizeMap.img,
          "shrink-0 object-contain bg-white p-0.5 shadow-2xs ring-1 ring-black/5 dark:bg-card transition-transform hover:scale-105",
        )}
        width={sizeMap.px}
        height={sizeMap.px}
      />
      {showWordmark && (
        <span className="text-foreground">
          Opti<span className="text-primary">Care</span>
        </span>
      )}
    </Link>
  );
}

export function FullBrandLogo({ className, size = 112 }: { className?: string; size?: number }) {
  return (
    <div className={cn("flex flex-col items-center justify-center text-center", className)}>
      <div
        className="relative flex items-center justify-center rounded-[28px] bg-white p-3.5 shadow-xl ring-1 ring-black/5 dark:bg-card"
        style={{ width: size, height: size }}
      >
        <img src="/opticare-logo.png" alt="OptiCare" className="size-full object-contain" />
      </div>
    </div>
  );
}

export function OfflineNotice() {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOffline(!navigator.onLine);

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <aside
      aria-label="Offline status banner"
      className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-warning px-4 py-2 text-center text-xs font-semibold text-warning-foreground shadow-sm"
    >
      <Info className="size-4 shrink-0" />
      <span>
        You are currently browsing offline. Cached features remain accessible, but online actions
        require an active internet connection.
      </span>
    </aside>
  );
}

export function DemoNotice({ children }: { children?: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-sky/20 bg-sky-soft px-3 py-2 text-xs text-accent-foreground">
      <Info className="mt-0.5 size-3.5 shrink-0" />
      <span>
        {children ??
          "Demo mode: showing sample data. Changes are kept only until you refresh — nothing is saved to a database yet."}
      </span>
    </div>
  );
}

const tone = {
  success: "bg-success/10 text-success border-success/20",
  warning: "bg-warning/10 text-warning border-warning/25",
  danger: "bg-destructive/10 text-destructive border-destructive/20",
  muted: "bg-muted text-muted-foreground border-border",
  info: "bg-sky-soft text-sky border-sky/20",
};
const map: Record<string, [keyof typeof tone, string]> = {
  active: ["success", "Active"],
  past_due: ["warning", "Past due"],
  cancelled: ["danger", "Cancelled"],
  expired: ["muted", "Expired"],
  paid: ["success", "Paid"],
  failed: ["danger", "Failed"],
  pending: ["warning", "Pending"],
  scheduled: ["info", "Scheduled"],
  completed: ["success", "Completed"],
};
export function StatusBadge({
  status,
}: {
  status: SubscriptionStatus | PaymentStatus | AppointmentStatus | "none";
}) {
  const [t, label] = map[status] ?? ["muted", "No membership"];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        tone[t],
      )}
    >
      {label}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5 shadow-card", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-2">
          {title && <h2 className="font-sans text-base font-bold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-2xl border border-border/80 bg-card p-4 sm:p-5 shadow-xs transition-all">
      <div className="flex items-center justify-between text-xs sm:text-sm text-muted-foreground font-medium">
        <span className="truncate pr-1">{label}</span>
        <span className="grid size-7 sm:size-8 shrink-0 place-items-center rounded-full bg-sky-soft text-sky">
          <Icon className="size-3.5 sm:size-4" />
        </span>
      </div>
      <div className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
        {value}
      </div>
      {hint && (
        <div className="mt-1 text-[11px] sm:text-xs text-muted-foreground truncate">{hint}</div>
      )}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
  showLogo = false,
}: {
  icon?: LucideIcon;
  title: string;
  text?: string;
  action?: ReactNode;
  showLogo?: boolean;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border/80 bg-card/40 px-6 py-10 text-center">
      {showLogo || !Icon ? (
        <div className="mb-2 flex size-12 items-center justify-center rounded-xl bg-white p-2 shadow-xs ring-1 ring-black/5 dark:bg-card">
          <img src="/opticare-logo.png" alt="OptiCare" className="size-full object-contain" />
        </div>
      ) : (
        <span className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
          <Icon className="size-5" />
        </span>
      )}
      <p className="mt-2 font-semibold text-foreground text-sm">{title}</p>
      {text && (
        <p className="mt-1 max-w-sm text-xs text-muted-foreground leading-relaxed">{text}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ConfirmAction({
  trigger,
  title,
  description,
  confirmLabel = "Confirm",
  onConfirm,
}: {
  trigger: ReactNode;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={() => {
              onConfirm();
              setOpen(false);
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function PrescriptionCard({ rx }: { rx: Prescription }) {
  const rows = [
    { label: "Right Eye (OD)", data: rx.right, color: "border-sky-500/20 bg-sky-soft/30" },
    {
      label: "Left Eye (OS)",
      data: rx.left,
      color: "border-indigo-500/20 bg-indigo-50/30 dark:bg-indigo-950/20",
    },
  ] as const;

  return (
    <div className="space-y-3">
      {/* Mobile-Friendly Eye Prescription Cards (Readable at 320px+) */}
      <div className="grid grid-cols-1 sm:hidden gap-2.5">
        {rows.map(({ label, data, color }) => (
          <div key={label} className={cn("rounded-xl border p-3", color)}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-foreground">{label}</span>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                Refraction
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-lg bg-card/90 p-2 shadow-2xs border border-border/40">
                <span className="text-[10px] text-muted-foreground uppercase font-semibold block">
                  SPH
                </span>
                <span className="font-bold text-foreground text-sm tabular-nums">
                  {formatPower(data?.sph ?? 0)}
                </span>
              </div>
              <div className="rounded-lg bg-card/90 p-2 shadow-2xs border border-border/40">
                <span className="text-[10px] text-muted-foreground uppercase font-semibold block">
                  CYL
                </span>
                <span className="font-bold text-foreground text-sm tabular-nums">
                  {formatPower(data?.cyl ?? 0)}
                </span>
              </div>
              <div className="rounded-lg bg-card/90 p-2 shadow-2xs border border-border/40">
                <span className="text-[10px] text-muted-foreground uppercase font-semibold block">
                  AXIS
                </span>
                <span className="font-bold text-foreground text-sm tabular-nums">
                  {data?.axis ?? 0}°
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Prescription Table */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full min-w-[320px] text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground border-b pb-2">
              <th className="py-2 font-semibold">Eye Position</th>
              <th className="font-semibold">SPH (Sphere)</th>
              <th className="font-semibold">CYL (Cylinder)</th>
              <th className="font-semibold">AXIS</th>
            </tr>
          </thead>
          <tbody className="tabular-nums divide-y">
            {rows.map(({ label, data: v }) => (
              <tr key={label} className="hover:bg-muted/40">
                <td className="py-2.5 font-medium">{label}</td>
                <td className="font-semibold">{formatPower(v?.sph ?? 0)}</td>
                <td>{formatPower(v?.cyl ?? 0)}</td>
                <td>{v?.axis ?? 0}°</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 sm:gap-4 text-xs">
        <p className="rounded-md bg-secondary/80 px-2.5 py-1">
          <span className="text-muted-foreground">Pupillary Distance (PD):</span>{" "}
          <strong className="text-foreground tabular-nums">{rx.pd} mm</strong>
        </p>
        {rx.nearAdd != null && (
          <p className="rounded-md bg-secondary/80 px-2.5 py-1">
            <span className="text-muted-foreground">Near ADD:</span>{" "}
            <strong className="text-foreground tabular-nums">{formatPower(rx.nearAdd)}</strong>
          </p>
        )}
        {rx.followUpDate && (
          <p className="text-muted-foreground text-xs">
            Recommended Follow-up:{" "}
            <span className="font-medium text-foreground">{rx.followUpDate}</span>
          </p>
        )}
      </div>
      {rx.notes && (
        <p className="mt-2 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">Optometrist Notes:</span> {rx.notes}
        </p>
      )}
      {rx.prescribingOptometrist && (
        <p className="mt-1 text-[11px] text-muted-foreground">
          Prescribed by {rx.prescribingOptometrist} · OptiCare Refraction Record
        </p>
      )}
    </div>
  );
}

export const RecordsDisclaimer = () => (
  <p className="text-xs text-muted-foreground">
    These are shop records of eye tests and lens powers, kept for reference. They are not a medical
    diagnosis — please consult an ophthalmologist for medical concerns.
  </p>
);
