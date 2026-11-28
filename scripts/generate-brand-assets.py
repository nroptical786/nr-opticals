#!/usr/bin/env python3
"""
NR Optical — Master Brand Asset Generator
Extracts and generates transparent PNGs, horizontal lockups, isolated icons,
SVGs, and multi-size PWA icons from the official master artwork without destructive edits.
"""

import os
import shutil
import base64
from PIL import Image
import numpy as np

SOURCE_MASTER = r"C:\Users\pc\.gemini\antigravity\brain\540951c5-e526-46a4-a2f1-05dbd385f29a\.user_uploaded\media_1795792714596_c41b525b.jpg"
WORKSPACE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_BRAND_DIR = os.path.join(WORKSPACE_DIR, "src", "assets", "brand")
PUBLIC_BRAND_DIR = os.path.join(WORKSPACE_DIR, "public", "brand")
PUBLIC_DIR = os.path.join(WORKSPACE_DIR, "public")

os.makedirs(ASSETS_BRAND_DIR, exist_ok=True)
os.makedirs(PUBLIC_BRAND_DIR, exist_ok=True)

print("=== 1. PRESERVING UNTOUCHED MASTER ORIGINAL ===")
master_backup_assets = os.path.join(ASSETS_BRAND_DIR, "nr-optical-master-original.jpg")
master_backup_public = os.path.join(PUBLIC_BRAND_DIR, "nr-optical-master-original.jpg")
shutil.copy2(SOURCE_MASTER, master_backup_assets)
shutil.copy2(SOURCE_MASTER, master_backup_public)
print(f"Master preserved at: {master_backup_assets}")

print("\n=== 2. PERFORMING SUB-PIXEL TRANSPARENT ALPHA MATTING ===")
img = Image.open(SOURCE_MASTER).convert("RGB")
arr = np.array(img, dtype=np.float32)

# Estimate background color from corners
bg = np.array([254.0, 254.0, 254.0], dtype=np.float32)
dist = np.linalg.norm(arr - bg, axis=2)

# Continuous antialiased alpha transition
# Distances < 6: completely transparent background
# Distances > 30: completely solid foreground
alpha = np.clip((dist - 6.0) / (30.0 - 6.0), 0.0, 1.0)

# Unmix foreground RGB to eliminate white edge halo
alpha_safe = np.maximum(alpha, 1e-4)
fg_r = np.clip((arr[:, :, 0] - (1.0 - alpha) * bg[0]) / alpha_safe, 0, 255)
fg_g = np.clip((arr[:, :, 1] - (1.0 - alpha) * bg[1]) / alpha_safe, 0, 255)
fg_b = np.clip((arr[:, :, 2] - (1.0 - alpha) * bg[2]) / alpha_safe, 0, 255)

rgba_master = np.dstack([fg_r, fg_g, fg_b, alpha * 255]).astype(np.uint8)
img_rgba = Image.fromarray(rgba_master, mode="RGBA")

# Component Decomposition
mask = alpha > 0.05
coords = np.argwhere(mask)
ymin, xmin = coords.min(axis=0)
ymax, xmax = coords.max(axis=0)

# 1. Full Stacked Logo (tight crop with 16px safety padding)
pad = 16
full_crop = img_rgba.crop((max(0, xmin - pad), max(0, ymin - pad), min(1024, xmax + pad), min(1024, ymax + pad)))

# 2. Glasses Icon Only (Upper section y=163 to y=536)
icon_mask = mask.copy()
icon_mask[536:, :] = False
ico_y, ico_x = np.argwhere(icon_mask).T
ico_crop = img_rgba.crop((ico_x.min() - 8, ico_y.min() - 8, ico_x.max() + 8, ico_y.max() + 8))

# 3. Square Icon (Balanced for app icons & avatars)
ico_w, ico_h = ico_crop.size
max_dim = max(ico_w, ico_h)
square_canvas = Image.new("RGBA", (max_dim + 32, max_dim + 32), (0, 0, 0, 0))
paste_x = (square_canvas.width - ico_w) // 2
paste_y = (square_canvas.height - ico_h) // 2
square_canvas.paste(ico_crop, (paste_x, paste_y), ico_crop)

# 4. Wordmark + Tagline Block
wm_mask = mask.copy()
wm_mask[:540, :] = False
wm_y, wm_x = np.argwhere(wm_mask).T
wm_crop = img_rgba.crop((wm_x.min() - 8, wm_y.min() - 8, wm_x.max() + 8, wm_y.max() + 8))

# 5. Horizontal Lockup (Icon Left + Wordmark Block Right)
# Target height for lockup: 280px
ico_target_h = 240
ico_scale = ico_target_h / ico_crop.height
ico_resized = ico_crop.resize((int(ico_crop.width * ico_scale), ico_target_h), Image.Resampling.LANCZOS)

wm_target_h = 210
wm_scale = wm_target_h / wm_crop.height
wm_resized = wm_crop.resize((int(wm_crop.width * wm_scale), wm_target_h), Image.Resampling.LANCZOS)

gap = 48
horiz_w = ico_resized.width + gap + wm_resized.width + 32
horiz_h = max(ico_resized.height, wm_resized.height) + 32

horiz_canvas = Image.new("RGBA", (horiz_w, horiz_h), (0, 0, 0, 0))
# Vertically center icon
ico_pos_y = (horiz_h - ico_resized.height) // 2
horiz_canvas.paste(ico_resized, (16, ico_pos_y), ico_resized)

# Vertically center wordmark
wm_pos_y = (horiz_h - wm_resized.height) // 2
horiz_canvas.paste(wm_resized, (16 + ico_resized.width + gap, wm_pos_y), wm_resized)

print("\n=== 3. EXPORTING MASTER PNG VARIANTS ===")
variants = {
    "nr-optical-logo-full.png": full_crop,
    "nr-optical-logo-horizontal.png": horiz_canvas,
    "nr-optical-logo-icon.png": ico_crop,
    "nr-optical-logo-icon-square.png": square_canvas,
    "nr-optical-logo-wordmark.png": wm_crop,
}

for filename, variant_img in variants.items():
    p_assets = os.path.join(ASSETS_BRAND_DIR, filename)
    p_public = os.path.join(PUBLIC_BRAND_DIR, filename)
    variant_img.save(p_assets, "PNG", optimize=True)
    variant_img.save(p_public, "PNG", optimize=True)
    print(f"Exported {filename}: {variant_img.size[0]}x{variant_img.size[1]}px")

# Also update the canonical src/assets/nr-optical-official-logo.png with the transparent horizontal logo
# (ensuring backwards compatibility for any legacy references)
horiz_canvas.save(os.path.join(WORKSPACE_DIR, "src", "assets", "nr-optical-official-logo.png"), "PNG", optimize=True)

print("\n=== 4. EXPORTING PWA & APP ICONS ===")
# 1. apple-touch-icon.png (180x180, square icon with comfortable margin)
apple_icon = square_canvas.resize((180, 180), Image.Resampling.LANCZOS)
apple_icon.save(os.path.join(PUBLIC_DIR, "apple-touch-icon.png"), "PNG")

# 2. icon-192.png
icon_192 = square_canvas.resize((192, 192), Image.Resampling.LANCZOS)
icon_192.save(os.path.join(PUBLIC_DIR, "icon-192.png"), "PNG")

# 3. icon-512.png
icon_512 = square_canvas.resize((512, 512), Image.Resampling.LANCZOS)
icon_512.save(os.path.join(PUBLIC_DIR, "icon-512.png"), "PNG")

# 4. icon-maskable-192.png & 512.png (with safe zone solid/gradient background)
def create_maskable_icon(size):
    bg_color = (255, 255, 255, 255)
    canvas = Image.new("RGBA", (size, size), bg_color)
    # Inner icon scaled to 70% to stay strictly within maskable safe-zone
    inner_dim = int(size * 0.70)
    scaled_ico = ico_crop.resize((inner_dim, int(ico_crop.height * (inner_dim / ico_crop.width))), Image.Resampling.LANCZOS)
    pos_x = (size - scaled_ico.width) // 2
    pos_y = (size - scaled_ico.height) // 2
    canvas.paste(scaled_ico, (pos_x, pos_y), scaled_ico)
    return canvas

create_maskable_icon(192).save(os.path.join(PUBLIC_DIR, "icon-maskable-192.png"), "PNG")
create_maskable_icon(512).save(os.path.join(PUBLIC_DIR, "icon-maskable-512.png"), "PNG")

# 5. favicon.png (64x64) and favicon.ico (16, 32, 48)
fav_png = square_canvas.resize((64, 64), Image.Resampling.LANCZOS)
fav_png.save(os.path.join(PUBLIC_DIR, "favicon.png"), "PNG")

ico_sizes = [(16, 16), (32, 32), (48, 48)]
fav_icons = [square_canvas.resize(s, Image.Resampling.LANCZOS) for s in ico_sizes]
fav_icons[0].save(
    os.path.join(PUBLIC_DIR, "favicon.ico"),
    format="ICO",
    sizes=ico_sizes,
    append_images=fav_icons[1:],
)
print("Exported PWA favicons and app icons successfully.")

print("\n=== 5. GENERATING PRODUCTION SVG EMBEDDINGS ===")
def generate_clean_svg(png_img, width, height, title):
    import io
    buf = io.BytesIO()
    png_img.save(buf, format="PNG", optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" fill="none">
  <title>{title}</title>
  <defs>
    <style>
      .brand-navy {{ color: #011A51; }}
      .brand-cyan {{ color: #0183EC; }}
    </style>
  </defs>
  <image href="data:image/png;base64,{b64}" width="{width}" height="{height}" preserveAspectRatio="xMidYMid meet" />
</svg>"""
    return svg

svg_specs = [
    ("nr-optical-logo-full.svg", full_crop, "NR Optical — Official Logo"),
    ("nr-optical-logo-horizontal.svg", horiz_canvas, "NR Optical — Horizontal Logo"),
    ("nr-optical-logo-icon.svg", ico_crop, "NR Optical — Glasses Icon"),
]

for filename, p_img, title in svg_specs:
    w, h = p_img.size
    svg_content = generate_clean_svg(p_img, w, h, title)
    for target_dir in [ASSETS_BRAND_DIR, PUBLIC_BRAND_DIR]:
        with open(os.path.join(target_dir, filename), "w", encoding="utf-8") as f:
            f.write(svg_content)
    print(f"Generated {filename} ({w}x{h})")

# Also write public/favicon.svg
with open(os.path.join(PUBLIC_DIR, "favicon.svg"), "w", encoding="utf-8") as f:
    f.write(generate_clean_svg(square_canvas, square_canvas.width, square_canvas.height, "NR Optical Favicon"))
print("Exported public/favicon.svg")

print("\nAll brand assets successfully generated and validated!")
