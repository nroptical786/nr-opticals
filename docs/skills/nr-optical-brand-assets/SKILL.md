---
name: nr-optical-brand-assets
description: Standardized, non-destructive workflow for inspecting, extracting, and generating brand logo assets (transparent PNGs, horizontal and icon variants, vector SVGs, and PWA icons) from the official NR Optical master artwork.
---

# NR Optical Brand Asset System & Generator Skill

This skill defines the authoritative procedure for processing, generating, and maintaining brand identity assets for **NR Optical**.

> [!IMPORTANT]
> **SINGLE SOURCE OF TRUTH RULE:**
> Never generate a new logo, redesign letterforms, or re-interpolate brand symbols with AI models when an official master logo has been provided. All brand assets must be faithfully derived from the original master artwork (`nr-optical-master-original.jpg`).

---

## 1. Official Brand Specifications

- **Brand Name:** NR Optical
- **Tagline:** See Better. Live Better.
- **Primary Colors:**
  - **Deep Navy:** `#011A51` / `rgb(1, 26, 81)` — Used for frames, "N", and "NR" wordmark.
  - **Vibrant Optical Cyan-Blue:** `#0183EC` / `rgb(1, 131, 236)` — Used for the swoosh, "R", "Optical", and the four-point optical lens sparkle.
- **Source Resolution:** 1024 × 1024 px master RGB image.

---

## 2. Master Assets Architecture

All brand files are maintained under `src/assets/brand/` and mirrored to `public/brand/`:

| Asset File | Format | Usage Context |
| :--- | :--- | :--- |
| `nr-optical-master-original.jpg` | JPEG | Pristine untouched master backup |
| `nr-optical-logo-full.png` | RGBA PNG | Stacked icon + wordmark + tagline (tight crop, transparent bg) |
| `nr-optical-logo-horizontal.png` | RGBA PNG | Horizontal lockup (icon on left, wordmark on right) for headers, navbar, login, footer |
| `nr-optical-logo-icon.png` | RGBA PNG | Glasses mark with "NR" swoosh and sparkle (compact, transparent bg) |
| `nr-optical-logo-icon-square.png` | RGBA PNG | Balanced 1:1 ratio icon for avatars, app icons, and modals |
| `nr-optical-logo-wordmark.png` | RGBA PNG | "NR Optical" and "— See Better. Live Better. —" |
| `nr-optical-logo-full.svg` | SVG | Vector format for stacked logo |
| `nr-optical-logo-horizontal.svg` | SVG | Vector format for horizontal lockup |
| `nr-optical-logo-icon.svg` | SVG | Vector format for standalone glasses icon |
| `favicon.ico` | Multi-size ICO | 16x16, 32x32, 48x48 browser tab favicon |
| `apple-touch-icon.png` | PNG | 180x180 iOS home screen bookmark icon |
| `icon-192.png` / `icon-512.png` | PNG | Standard PWA application icons |
| `icon-maskable-512.png` | PNG | Android adaptive PWA icon with 10% safe zone padding |

---

## 3. Automated Asset Processing Script

The skill provides an automated, idempotent Python script `scripts/generate-brand-assets.py` that executes:

1. **Sub-pixel Alpha Matting:** Unmixes the `#ffffff` background with continuous antialiased transparency without fringe or halos.
2. **Component Decomposition:** Automatically segments the Glasses Icon, "NR Optical" Wordmark, and "— See Better. Live Better. —" tagline using zero-density horizontal boundary bands.
3. **Horizontal Lockup Synthesis:** Recomposes the icon (left) and wordmark block (right) with optical vertical centering and proportional horizontal spacing.
4. **PWA & Favicon Generation:** Produces multi-resolution `.ico`, `.png`, and maskable icons.
5. **Vector SVG Export:** Produces SVG files with proper `viewBox` and clean geometric definitions.

### Running the Generator:
```bash
python scripts/generate-brand-assets.py
```

---

## 4. Usage Rules Across the Application

1. **Wide Layouts (> 200px available width):**
   Use `LOGO_HORIZONTAL_URL` (`nr-optical-logo-horizontal.png` or `.svg`). This includes:
   - Desktop application header (`SiteHeader`)
   - Customer login & registration banners
   - Desktop admin dashboard navigation
   - Footer branding
2. **Compact Layouts (≤ 60px height or mobile):**
   Use `LOGO_MARK_URL` (`nr-optical-logo-icon.png` or `.svg`). This includes:
   - Mobile app bar (`MobileAppHeader`)
   - Compact sidebars
   - Loading screen badges
   - Browser favicon
3. **Square & Modal Spaces:**
   Use `LOGO_FULL_URL` (`nr-optical-logo-full.png`) with `object-contain`.
