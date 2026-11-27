import { FullBrandLogo, Logo } from "@/components/shared";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  showWordmark?: boolean;
  linkToHome?: boolean;
  variant?: "horizontal" | "icon" | "auto";
}

/** Official NR Optical logo (see src/lib/brand.ts). Kept for older imports. */
export function BrandLogo({ className, size = "md", showWordmark = true, linkToHome = true, variant = "auto" }: BrandLogoProps) {
  // All placements use the complete supplied artwork; no symbol crop is approved.
  return <Logo className={className} size={size === "xs" ? "sm" : size} showWordmark={variant === "icon" ? false : showWordmark} asLink={linkToHome} />;
}

export function BrandBadge({ size = 96, className }: { size?: number; className?: string }) {
  return <FullBrandLogo size={size} className={cn(className)} />;
}
