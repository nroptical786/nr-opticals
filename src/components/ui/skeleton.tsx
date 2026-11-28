import React from "react";
import { cn } from "@/lib/utils";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  shimmer?: boolean;
}

/**
 * Fundamental SkeletonBase component.
 * Features subtle neutral background with primary brand tint,
 * smooth shimmer wave, and respect for `prefers-reduced-motion`.
 */
export function Skeleton({
  className,
  shimmer = true,
  ...props
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-md bg-muted/65 motion-safe:animate-pulse",
        shimmer && "relative overflow-hidden skeleton-shimmer",
        className,
      )}
      {...props}
    />
  );
}

export const SkeletonBase = Skeleton;

/**
 * Text placeholder with realistic proportional line lengths.
 */
export function SkeletonText({
  lines = 1,
  className,
  lastLineWidth = "60%",
}: {
  lines?: number;
  className?: string;
  lastLineWidth?: string;
}) {
  return (
    <div aria-hidden="true" className={cn("space-y-2 w-full", className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className="h-3.5 w-full rounded"
          style={i === lines - 1 && lines > 1 ? { width: lastLineWidth } : undefined}
        />
      ))}
    </div>
  );
}

/**
 * Avatar placeholder (circular or rounded-squircle).
 */
export function SkeletonAvatar({
  size = "md",
  shape = "circle",
  className,
}: {
  size?: "sm" | "md" | "lg" | "xl" | number;
  shape?: "circle" | "rounded";
  className?: string;
}) {
  const pixelSize =
    typeof size === "number"
      ? size
      : { sm: 32, md: 40, lg: 48, xl: 64 }[size] ?? 40;

  return (
    <Skeleton
      aria-hidden="true"
      className={cn(
        shape === "circle" ? "rounded-full" : "rounded-2xl",
        "shrink-0",
        className,
      )}
      style={{ width: `${pixelSize}px`, height: `${pixelSize}px` }}
    />
  );
}

/**
 * Button placeholder matching standard action button footprints.
 */
export function SkeletonButton({
  size = "md",
  className,
}: {
  size?: "sm" | "md" | "lg" | "icon";
  className?: string;
}) {
  const heightClass =
    size === "sm" ? "h-8 w-20" : size === "lg" ? "h-11 w-32" : size === "icon" ? "size-9" : "h-10 w-28";
  return (
    <Skeleton
      aria-hidden="true"
      className={cn("rounded-full", heightClass, className)}
    />
  );
}

/**
 * Metric Card skeleton matching StatCard components in Admin & Customer Dashboards.
 */
export function SkeletonMetricCard({
  className,
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-2xl border border-border/80 bg-card p-4 sm:p-5 shadow-2xs space-y-3",
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <Skeleton className="h-3.5 w-24 rounded" />
        <Skeleton className="size-8 rounded-xl" />
      </div>
      <div className="space-y-1.5 pt-1">
        <Skeleton className="h-7 w-32 rounded-md" />
        <Skeleton className="h-3 w-40 rounded" />
      </div>
    </div>
  );
}

/**
 * Card skeleton with header, body content, and optional footer.
 */
export function SkeletonCard({
  className,
  hasHeader = true,
  hasFooter = false,
  children,
}: {
  className?: string;
  hasHeader?: boolean;
  hasFooter?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-4",
        className,
      )}
    >
      {hasHeader && (
        <div className="flex items-center justify-between pb-2 border-b border-border/60">
          <div className="space-y-1">
            <Skeleton className="h-4 w-36 rounded" />
            <Skeleton className="h-3 w-48 rounded" />
          </div>
          <Skeleton className="h-8 w-20 rounded-lg" />
        </div>
      )}
      {children || (
        <div className="space-y-3 py-2">
          <SkeletonText lines={3} />
        </div>
      )}
      {hasFooter && (
        <div className="pt-2 border-t border-border/60 flex justify-end gap-2">
          <Skeleton className="h-9 w-20 rounded-lg" />
          <Skeleton className="h-9 w-24 rounded-lg" />
        </div>
      )}
    </div>
  );
}

/**
 * Table row skeleton with customizable column widths.
 */
export function SkeletonTableRow({
  columns = 5,
  className,
}: {
  columns?: number;
  className?: string;
}) {
  return (
    <tr className={cn("border-b border-border/70 last:border-0", className)}>
      {Array.from({ length: columns }).map((_, i) => (
        <td key={i} className="p-3 sm:p-4">
          {i === 0 ? (
            <div className="flex items-center gap-3">
              <SkeletonAvatar size="sm" />
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-24 sm:w-32 rounded" />
                <Skeleton className="h-2.5 w-16 sm:w-20 rounded" />
              </div>
            </div>
          ) : i === columns - 1 ? (
            <div className="flex justify-end">
              <Skeleton className="h-8 w-16 rounded-lg" />
            </div>
          ) : (
            <Skeleton
              className="h-3.5 rounded"
              style={{ width: `${Math.max(40, 85 - i * 12)}%` }}
            />
          )}
        </td>
      ))}
    </tr>
  );
}

/**
 * Full Table Skeleton preserving headers and pagination footer.
 */
export function SkeletonTable({
  rows = 5,
  columns = 5,
  headers,
  className,
}: {
  rows?: number;
  columns?: number;
  headers?: string[];
  className?: string;
}) {
  const colCount = headers ? headers.length : columns;

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading table data"
      className={cn(
        "rounded-2xl border border-border/80 bg-card overflow-hidden shadow-2xs",
        className,
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border/80 bg-muted/30">
              {headers ? (
                headers.map((h, idx) => (
                  <th
                    key={idx}
                    className="p-3.5 sm:p-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
                  >
                    {h}
                  </th>
                ))
              ) : (
                Array.from({ length: colCount }).map((_, idx) => (
                  <th key={idx} className="p-3.5 sm:p-4">
                    <Skeleton className="h-3 w-20 rounded" />
                  </th>
                ))
              )}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, rIdx) => (
              <SkeletonTableRow key={rIdx} columns={colCount} />
            ))}
          </tbody>
        </table>
      </div>
      {/* Table Pagination Bar Skeleton */}
      <div className="flex items-center justify-between p-3.5 sm:p-4 border-t border-border/70 bg-muted/15">
        <Skeleton className="h-3.5 w-28 rounded" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-8 rounded-lg" />
          <Skeleton className="h-8 w-8 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

/**
 * Chart Placeholder Skeleton representing interactive bar / area charts.
 */
export function SkeletonChart({
  height = 240,
  className,
  title = "Analytics Overview",
}: {
  height?: number;
  className?: string;
  title?: string;
}) {
  const barHeights = [45, 68, 52, 85, 62, 94, 73, 58, 88, 79, 91, 65];

  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-5",
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-sm font-bold text-foreground">{title}</p>
          <Skeleton className="h-3 w-32 rounded" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-7 w-14 rounded-md" />
          <Skeleton className="h-7 w-14 rounded-md" />
        </div>
      </div>

      {/* Chart Canvas Area */}
      <div
        className="relative flex items-end justify-between gap-2 pt-6 border-b border-border/60"
        style={{ height: `${height}px` }}
      >
        {barHeights.map((h, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
            <Skeleton
              className="w-full max-w-[28px] rounded-t-md transition-all"
              style={{ height: `${h}%` }}
            />
            <Skeleton className="h-2.5 w-5 rounded-xs" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Form field placeholder (Label + Input box).
 */
export function SkeletonForm({
  fields = 4,
  className,
}: {
  fields?: number;
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={cn("space-y-4 max-w-xl", className)}>
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-1.5">
          <Skeleton className="h-3.5 w-28 rounded" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
      ))}
      <div className="pt-3 flex gap-3">
        <SkeletonButton size="lg" className="w-36" />
        <SkeletonButton size="lg" className="w-24 bg-muted/40" />
      </div>
    </div>
  );
}

/**
 * Profile header skeleton with avatar, badges, and contact details.
 */
export function SkeletonProfile({
  className,
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-5",
        className,
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <SkeletonAvatar size="xl" />
        <div className="space-y-2 flex-1">
          <Skeleton className="h-6 w-44 rounded-md" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-5 w-28 rounded-full" />
          </div>
        </div>
        <SkeletonButton size="sm" className="w-28" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-border/60">
        <Skeleton className="h-12 rounded-xl" />
        <Skeleton className="h-12 rounded-xl" />
        <Skeleton className="h-12 rounded-xl" />
      </div>
    </div>
  );
}

/**
 * Standard list skeleton for activities or benefits.
 */
export function SkeletonList({
  items = 4,
  className,
}: {
  items?: number;
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={cn("space-y-3", className)}>
      {Array.from({ length: items }).map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between p-3.5 rounded-xl border border-border/70 bg-card/60"
        >
          <div className="flex items-center gap-3">
            <Skeleton className="size-9 rounded-lg" />
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-32 sm:w-48 rounded" />
              <Skeleton className="h-2.5 w-24 rounded" />
            </div>
          </div>
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/**
 * Full page skeleton including intro header and main content block.
 */
export function SkeletonPage({
  title = "Loading...",
  children,
  className,
}: {
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={title}
      className={cn("space-y-6 animate-in fade-in-50 duration-200", className)}
    >
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-20 rounded" />
          <Skeleton className="h-7 w-48 sm:w-64 rounded-md" />
        </div>
        <SkeletonButton size="md" className="w-32" />
      </div>

      {children || (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <SkeletonMetricCard />
            <SkeletonMetricCard />
            <SkeletonMetricCard />
            <SkeletonMetricCard />
          </div>
          <SkeletonTable rows={5} columns={5} />
        </div>
      )}
    </div>
  );
}

/**
 * Comprehensive Dashboard Skeleton for Admin, Master Admin & Customer Portals.
 */
export function SkeletonDashboard({
  cards = 4,
  showChart = true,
  tableRows = 5,
  className,
}: {
  cards?: number;
  showChart?: boolean;
  tableRows?: number;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading dashboard data"
      className={cn("space-y-6 animate-in fade-in-50 duration-200", className)}
    >
      {/* Stat Metric Cards Grid */}
      <div
        className={cn(
          "grid grid-cols-2 gap-3 sm:gap-4",
          cards >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3",
        )}
      >
        {Array.from({ length: cards }).map((_, i) => (
          <SkeletonMetricCard key={i} />
        ))}
      </div>

      {/* Analytics Chart & Activity split */}
      {showChart && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <SkeletonChart height={220} />
          </div>
          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <Skeleton className="h-4 w-28 rounded" />
              <Skeleton className="h-4 w-12 rounded" />
            </div>
            <SkeletonList items={3} />
          </div>
        </div>
      )}

      {/* Main Table Skeleton */}
      <SkeletonTable rows={tableRows} columns={5} />
    </div>
  );
}
