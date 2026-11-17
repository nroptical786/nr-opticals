import React from "react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  showWordmark?: boolean;
  linkToHome?: boolean;
}

export function BrandLogo({
  className,
  size = "md",
  showWordmark = true,
  linkToHome = true,
}: BrandLogoProps) {
  const sizeMap = {
    xs: { emblem: "size-6 rounded-lg", text: "text-sm", sub: "text-[9px]", stroke: 2 },
    sm: { emblem: "size-8 rounded-xl", text: "text-base", sub: "text-[10px]", stroke: 2.5 },
    md: { emblem: "size-10 rounded-2xl", text: "text-lg", sub: "text-[11px]", stroke: 3 },
    lg: { emblem: "size-12 rounded-2xl", text: "text-xl", sub: "text-xs", stroke: 3.5 },
    xl: { emblem: "size-16 rounded-[22px]", text: "text-2xl", sub: "text-sm", stroke: 4 },
  }[size];

  const content = (
    <div
      className={cn(
        "inline-flex items-center gap-2.5 font-display font-bold tracking-tight select-none transition-all group",
        sizeMap.text,
        className,
      )}
    >
      {/* Precision Vector Emblem */}
      <div
        className={cn(
          sizeMap.emblem,
          "relative shrink-0 flex items-center justify-center overflow-hidden bg-gradient-to-br from-sky-500 via-sky-600 to-slate-900 shadow-md ring-1 ring-sky-500/20 group-hover:scale-105 transition-transform duration-300",
        )}
      >
        <svg
          viewBox="0 0 100 100"
          className="size-full p-1.5"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Eyewear frame silhouette */}
          <rect
            x="8"
            y="26"
            width="38"
            height="38"
            rx="14"
            className="stroke-sky-200 fill-slate-950/40"
            strokeWidth="5"
          />
          <rect
            x="54"
            y="26"
            width="38"
            height="38"
            rx="14"
            className="stroke-sky-200 fill-slate-950/40"
            strokeWidth="5"
          />
          {/* Bridge */}
          <path d="M 46 40 Q 50 34 54 40" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />
          {/* Monogram N */}
          <path
            d="M 20 54 L 20 36 L 34 54 L 34 36"
            stroke="#ffffff"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Monogram R */}
          <path
            d="M 64 54 L 64 36 L 74 36 C 78 36 81 38 81 42 C 81 46 78 48 74 48 L 64 48 M 72 48 L 81 54"
            stroke="#ffffff"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Precision Dot */}
          <circle cx="50" cy="78" r="3" fill="#38bdf8" />
        </svg>
      </div>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1">
            <span className="font-extrabold tracking-tight text-foreground">NR</span>
            <span className="font-black tracking-wide text-primary">OPTICALS</span>
          </div>
          <span
            className={cn(
              "font-medium tracking-widest uppercase text-muted-foreground/80 mt-0.5",
              sizeMap.sub,
            )}
          >
            Vision Wellness
          </span>
        </div>
      )}
    </div>
  );

  if (linkToHome) {
    return (
      <Link to="/" className="inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-xl">
        {content}
      </Link>
    );
  }

  return content;
}

export function BrandBadge({ size = 96, className }: { size?: number; className?: string }) {
  return (
    <div
      className={cn(
        "relative flex items-center justify-center rounded-[28px] bg-gradient-to-br from-sky-500 via-sky-600 to-slate-900 p-4 shadow-xl ring-1 ring-white/20 transition-transform duration-300 hover:scale-105",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <img src="/nr-opticals-logo.svg" alt="NR OPTICALS" className="size-full object-contain" />
    </div>
  );
}
