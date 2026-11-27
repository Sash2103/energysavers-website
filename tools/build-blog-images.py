#!/usr/bin/env python3
"""Web-ready pictures for the blog posts: content/blog-images.json and public/assets/img/blog/*.webp.

Each post's featured image comes from energysavers.me's own media library (1000-2560 px for most). The ones
that are cartoons, text banners, cut-outs on green or only a few hundred pixels wide are replaced by free
Pexels photos (Pexels licence: commercial use, no credit needed; ids below, listed in NOTES.md item 9).
Sources are cached in tools/.cache/ (git-ignored): blog/<path with _> and pexels/<id>.jpg.
Sizes below 1280 px are enlarged (Lanczos + a light unsharp mask) so a retina screen has enough pixels.
"""
import glob, json, os, re, subprocess
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, "tools", ".cache")
OUT = os.path.join(ROOT, "public", "assets", "img", "blog")
BASE = "https://www.energysavers.me/wp-content/uploads/"

# old featured image -> Pexels photo id
REPLACE = {
    "2023/02/4.-Automation-Solutions-min.png": 32529354,            # control panel
    "2023/02/5.-Indoor-Air-Quality-Improvement-min.png": 32737485,  # air purifier
    "2023/02/6.-Smart-Metering-lighting-min.png": 11924298,         # meters
    "2023/02/PLUG-SUITE-min-min.png": 5554948,                      # power electronics
    "2023/03/4.-Power-Supply.png": 17489157,                        # UPS cabinets
    "2023/03/Air-Purifiers-min.png": 30962631,                      # HVAC units at night
    "2023/04/high-reliability.jpg": 17489151,                       # server cabinets
    "2023/04/ser-40kw-specifications-right.png": 4678065,           # EV chargers
    "2024/10/heat-pumps.jpeg": 3964617,                             # outdoor units
    "2025/09/Capacitor-Bank-in-UAE-scaled.jpg": 40068133,           # capacitors (the old one is a cartoon)
    "2026/01/Sustainability-Solutions-Provider-in-Dubai.png": 9875418,
    "2026/02/Uninterrupted-Power-Supply-in-UAE.jpg": 5480781,
    "2026/02/capacitor_bank_uae_featured_image.jpg": 28675583,
    "2026/04/Install-a-reliable-EV-Charger-in-Dubai-with-Energy-Savers.-Fast-smart-and-eco-friendly-EV-charging-solutions-for-homes-businesses-and-commercial-spaces.png": 9799743,
    "2026/07/Air-Purification-System-in-Dubai.png": 32737485,
    "2026/08/Air-Purification-System-in-Dubai.png": 13109834,     # (the old ones carry a text strip)
}
# the 2024 "best energy management" post's image is a clip-art banner: use the Energy Management post's photo
ALIAS = {"2024/05/ENERGY-SAVERS.png": "2025/02/Energy-Management-System-in-UAE.jpg"}


def source(im):
    im = ALIAS.get(im, im)
    if im in REPLACE:
        pid = REPLACE[im]
        path = os.path.join(CACHE, "pexels", f"{pid}.jpg")
        url = f"https://images.pexels.com/photos/{pid}/pexels-photo-{pid}.jpeg"
        stem = f"px-{pid}"
    else:
        path = os.path.join(CACHE, "blog", im.replace("/", "_"))
        url = BASE + im
        stem = re.sub(r"[^a-z0-9]+", "-", os.path.splitext(im.split("/")[-1])[0].lower()).strip("-") + "-" + im.split("/")[0][2:] + im.split("/")[1]
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        subprocess.run(["curl", "-sL", "-m", "120", "-o", path, url], check=True)
    return stem, path


def main():
    os.makedirs(OUT, exist_ok=True)
    posts = [json.load(open(f)) for f in sorted(glob.glob(os.path.join(ROOT, "content", "posts", "*.json")))]
    info, done = {}, {}
    for p in posts:
        stem, path = source(p["image"])
        if stem not in done:
            im = Image.open(path)
            im = im.convert("RGBA") if im.mode in ("P", "LA", "RGBA") else im.convert("RGB")
            if im.mode == "RGBA":
                bg = Image.new("RGB", im.size, (255, 255, 255)); bg.paste(im, mask=im.split()[3]); im = bg
            w0, h0 = im.size
            widths = [640, 1280] + ([1920] if w0 >= 1700 else [])
            files = []
            for w in widths:
                h = round(h0 * w / w0)
                r = im.resize((w, h), Image.LANCZOS)
                if w > w0: r = r.filter(ImageFilter.UnsharpMask(1.0, 45, 3))
                name = f"{stem}-{w}.webp"
                r.save(os.path.join(OUT, name), quality=82, method=6)
                files.append([w, f"assets/img/blog/{name}"])
            tiny = im.resize((1, 1), Image.BOX).getpixel((0, 0))
            done[stem] = {"files": files, "w": widths[-1], "h": round(h0 * widths[-1] / w0), "src": [w0, h0], "color": "#%02x%02x%02x" % tiny}
        info[p["slug"]] = {"stem": stem, **done[stem]}
    json.dump(info, open(os.path.join(ROOT, "content", "blog-images.json"), "w"), indent=1)
    print(len(done), "pictures for", len(info), "posts")
    for s, d in done.items():
        if d["src"][0] < 1000: print("  small source:", s, d["src"])


main()
