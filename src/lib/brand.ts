import fullLogo from "@/assets/brand/nr-optical-logo-full.png";
import horizontalLogo from "@/assets/brand/nr-optical-logo-horizontal.png";
import iconLogo from "@/assets/brand/nr-optical-logo-icon.png";
import iconSquareLogo from "@/assets/brand/nr-optical-logo-icon-square.png";
import wordmarkLogo from "@/assets/brand/nr-optical-logo-wordmark.png";

/** Official NR Optical brand. All logo images come faithfully from the owner's supplied artwork. */
export const BRAND_NAME = "NR Optical";
export const BRAND_TAGLINE = "See Better. Live Better.";

/** Horizontal lockup (Glasses mark on left, "NR Optical" + tagline on right) — best for desktop headers, login screens, navbar, footer */
export const LOGO_HORIZONTAL_URL = horizontalLogo;

/** Original stacked logo (Glasses mark above wordmark and tagline) — best for splash screen, large display modals, center cards */
export const LOGO_FULL_URL = fullLogo;

/** Glasses "NR" mark with swoosh & optical lens sparkle — best for mobile app headers, compact sidebars, small badges */
export const LOGO_MARK_URL = iconLogo;

/** Square icon format (centered glasses mark on square transparent canvas) — best for avatars, app badges, circular frames */
export const LOGO_SQUARE_URL = iconSquareLogo;

/** Wordmark and tagline only — best for text-adjacent placements */
export const LOGO_WORDMARK_URL = wordmarkLogo;
