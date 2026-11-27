#!/usr/bin/env python3
"""Measure (and encode) the old site's images used by the inner pages and blog posts.

Usage:  python3 tools/build-images.py                 # refresh content/images.json
        python3 tools/build-images.py --encode        # also write any missing WebP files
        python3 tools/build-images.py --encode PATH…  # write the WebP files for these images only
Reads:  every image referenced in content/pages/*.json and content/posts/*.json.
        Originals are downloaded once into tools/.cache/uploads/ (needs Pillow).
Writes: content/images.json (size, WebP files, transparency, white corners, tone) and, with --encode,
        public/assets/img/up/*.webp. Then run tools/build-avif.py for the smaller AVIF copies.

The Next.js build reads content/images.json to lay out the pages (app/[slug]/page.jsx, lib/images.jsx).
Not every referenced image is shown (some sit in sections the pages leave out), so WebP files are only
written on request; the build stops with the command to run if a page needs an image that is missing.
This was the image half of the old tools/build-pages.py; the measurements are unchanged.
"""
import json, os, re, subprocess, sys
from PIL import Image, ImageFilter, ImageSequence

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, "content")
CACHE = os.path.join(ROOT, "tools", ".cache", "uploads")
PUBLIC = os.path.join(ROOT, "public")
IMG_DIR = "assets/img/up"   # under public/, served as /assets/img/up/
UPLOADS = "https://www.energysavers.me/wp-content/uploads/"
# Animations shown as their first frame only: this one is 10 fps motion, which looks choppy on the
# page (the owner found it laggy, 2026-10-17). The others are slow slideshows and stay animated.
STILL_ONLY = {"2023/04/sec-200-support-right.gif"}


# Old-site images replaced by a better picture of the same product (kept in tools/sources/). Everything else
# (page data, file names, the pages' use of the path) still goes by the old path.
SWAP = {
    "2023/01/Untitled-design-92-min.png": "sinexcel-svg.jpg",   # Static Var Generator
    "2023/01/Untitled-design-93-min.png": "sinexcel-ups.jpg",   # Uninterrupted Power Supply
}


# Diagrams that only exist at ~450 px: written at twice the width (Lanczos + a light unsharp mask) so they stay
# soft rather than blocky on a retina screen. Their text is part of the picture; a vector redraw would need the source.
UPSCALE = {
    "2023/03/97-high-efficiency-on-line-mode-1.png": 2,
    "2023/03/97-high-efficiency-on-line-mode-2.png": 2,
}


def original(path):
    if path in SWAP:
        return os.path.join(ROOT, "tools", "sources", SWAP[path])
    src = os.path.join(CACHE, path)
    if not os.path.exists(src) or not os.path.getsize(src):
        os.makedirs(os.path.dirname(src), exist_ok=True)
        if subprocess.run(["curl", "-sfL", "-A", "Mozilla/5.0", "-o", src, UPLOADS + path]).returncode:
            raise SystemExit("download failed: " + path)
    return src


def measure(path, encode):
    """Size, WebP files and tone of one old-site image; writes the WebP files when encode is true."""
    im = Image.open(original(path))
    W, H = im.size
    stem = re.sub(r"[^a-z0-9]+", "-", path.lower().rsplit(".", 1)[0]).strip("-")
    info = {"w": W, "h": H, "files": [], "still": None}
    rgba = im.convert("RGBA")
    info["alpha"] = rgba.getextrema()[3][0] < 250
    if getattr(im, "is_animated", False) and path in STILL_ONLY:
        w = min(W, 800)
        still = f"{IMG_DIR}/{stem}-{w}-still.webp"
        if encode and not os.path.exists(os.path.join(PUBLIC, still)):
            first = next(ImageSequence.Iterator(im)).convert("RGBA" if info["alpha"] else "RGB")
            first.resize((w, round(H * w / W)), Image.LANCZOS).save(os.path.join(PUBLIC, still), "WEBP", quality=82, method=6)
        info["files"] = [[w, still]]
    elif getattr(im, "is_animated", False):
        w = min(W, 800)
        out, still = f"{IMG_DIR}/{stem}-{w}.webp", f"{IMG_DIR}/{stem}-{w}-still.webp"
        if encode and not os.path.exists(os.path.join(PUBLIC, out)):
            frames, durations = [], []
            for fr in ImageSequence.Iterator(im):
                durations.append(fr.info.get("duration", 80))
                f = fr.convert("RGBA")
                frames.append(f if w == W else f.resize((w, round(H * w / W)), Image.LANCZOS))
            frames[0].save(os.path.join(PUBLIC, out), "WEBP", save_all=True, append_images=frames[1:],
                           duration=durations, loop=0, quality=72, method=4)
            frames[0].save(os.path.join(PUBLIC, still), "WEBP", quality=82, method=6)
        info["files"], info["still"] = [[w, out]], still
    else:
        ladder = [W] if W <= 960 else [960, W] if W <= 1600 else [960, 1600]
        if path in UPSCALE: ladder = [W, W * UPSCALE[path]]
        base = rgba if info["alpha"] else rgba.convert("RGB")
        for w in ladder:
            out = f"{IMG_DIR}/{stem}-{w}.webp"
            if encode and not os.path.exists(os.path.join(PUBLIC, out)):
                r = base if w == W else base.resize((w, round(H * w / W)), Image.LANCZOS)
                if w > W: r = r.filter(ImageFilter.UnsharpMask(1.2, 60, 2))
                photo = path.lower().endswith((".jpg", ".jpeg"))
                r.save(os.path.join(PUBLIC, out), "WEBP", quality=80 if photo else 88, method=6)
            info["files"].append([w, out])
    # a product shot on white has white corners; a photo does not
    rgb = rgba.convert("RGB")
    corners = [rgb.getpixel((x, y)) for x in (0, W - 1) for y in (0, H - 1)]
    # ...and white edges: a photo with rounded corners (the Sensors picture) also has white corner pixels
    edges = [rgb.getpixel(xy) for xy in ((W // 2, 4), (W // 2, H - 5), (4, H // 2), (W - 5, H // 2))]
    info["white_corners"] = all(min(c) >= 238 for c in corners) and (W <= 300 or sum(min(c) >= 238 for c in edges) >= 3)
    # how light the visible pixels are: decides whether an icon set sits on ink or paper
    small = rgba.resize((32, 32))
    px = [p for p in small.getdata() if p[3] > 128]
    info["tone"] = (sum(.2126 * r + .7152 * g + .0722 * b for r, g, b, _ in px) / len(px) / 255) if px else 1
    return info


def referenced():
    paths = set()

    def walk(o):
        if isinstance(o, dict):
            if o.get("t") == "img" and o.get("src"):
                paths.add(o["src"])
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    for kind in ("pages", "posts"):
        for f in sorted(os.listdir(os.path.join(CONTENT, kind))):
            if f.endswith(".json"):
                walk(json.load(open(os.path.join(CONTENT, kind, f), encoding="utf-8")).get("sections"))
    return sorted(paths)


def main():
    args = sys.argv[1:]
    encode_all = args == ["--encode"]
    only = set(args[1:]) if args[:1] == ["--encode"] else set()
    os.makedirs(os.path.join(PUBLIC, IMG_DIR), exist_ok=True)
    out, missing = {}, 0
    for path in referenced():
        info = measure(path, encode_all or path in only)
        out[path] = info
        missing += any(not os.path.exists(os.path.join(PUBLIC, f)) for _, f in info["files"])
    json.dump(out, open(os.path.join(CONTENT, "images.json"), "w"), indent=1, sort_keys=True)
    print(f"{len(out)} images measured into content/images.json; {missing} have no WebP files yet (written on request with --encode)")


if __name__ == "__main__":
    main()
