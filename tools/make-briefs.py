#!/usr/bin/env python3
"""Short versions of the blog posts, picked from each post's own sentences (nothing is reworded).

Writes content/briefs.json: { slug: { dek, points: [{h, t}], close } }.
  dek    the post's opening, one or two sentences
  points up to five headed points: each heading with the first sentence under it (or a list's lead-ins)
  close  the first sentence of the conclusion, when the post has one
Edit content/briefs.json by hand afterwards where a pick reads badly; re-running overwrites it, so keep a copy.
"""
import glob, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = re.compile(r"^(introduction|conclusion|final thoughts?|summary|contact|get in touch|faqs?|frequently|why choose|work with|ready to|about energy savers|request|partner with|call|take the next|choosing the right|why energy savers|why partner)", re.I)
CONCL = re.compile(r"^(conclusion|final thoughts?|summary|the future|looking ahead|a smarter|future)", re.I)
MAX_POINTS = 5

def sentences(t):
    t = re.sub(r"[\u2600-\u27bf\U0001F000-\U0001FAFF\ufe0f]", "", t)
    t = re.sub(r"\s+", " ", t).strip()
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+(?=[A-Z0-9“\"‘'(])", t) if s.strip()]

def first(t, limit=190):
    ss = sentences(t)
    if not ss: return ""
    out = ss[0]
    if len(out) < 90 and len(ss) > 1 and len(out + " " + ss[1]) <= limit: out += " " + ss[1]
    return out

def clean_h(h):
    h = re.sub(r"^[^A-Za-z0-9]+", "", h.strip())          # emoji and bullets in front
    h = re.sub(r"^(\d+|[ivx]+)[.)]\s*", "", h, flags=re.I)
    return h.rstrip(":").strip()

def items_text(it): return it if isinstance(it, str) else it["text"]
def lead(it):
    if isinstance(it, dict) and it.get("lead"): return it["lead"].rstrip(":").strip()
    t = items_text(it)
    m = re.match(r"^([^:.]{3,48}):", t)
    return m.group(1).strip() if m else None

STOP = {"with", "for", "the", "and", "uae", "dubai", "your", "from", "that", "this", "into", "how", "best", "why", "what", "are", "you"}
CTA = re.compile(r"\b(contact|call us|get in touch|reach out|visit|book|request|schedule|partner with|talk to|connect with)\b", re.I)

def pick_dek(paras, title):
    """The opening sentence that says most about the title (first of the opening two paragraphs when none does)."""
    words = [w[:5] for w in re.findall(r"[a-z]{4,}", title.lower()) if w not in STOP]
    cands = [x for p in paras[:2] for x in sentences(p["text"])[:3] if len(x) > 40]
    if not cands: return ""
    def score(x): return sum(1 for w in words if w in x.lower())
    best = max(range(len(cands)), key=lambda i: (score(cands[i]), -i))
    out = cands[best] if score(cands[best]) > score(cands[0]) else cands[0]
    return out

def brief(d):
    blocks = [b for s in d["sections"] for b in s["blocks"] if b["t"] in ("p", "ul", "h2", "h3", "h4", "h5", "h6")]
    paras = [b for b in blocks if b["t"] == "p" and len(b["text"]) > 40]
    dek = pick_dek(paras, d["title"]) if paras else ""
    secs, cur = [], None
    for b in blocks:
        if b["t"].startswith("h"):
            cur = {"h": clean_h(b["text"]), "body": []}; secs.append(cur)
        elif cur is not None:
            cur["body"].append(b)
    points, close = [], ""
    for s in secs:
        if CONCL.match(s["h"]):
            ps = [b for b in s["body"] if b["t"] == "p"]
            if ps and not close: close = first(ps[0]["text"], 200)
            continue
        if SKIP.match(s["h"]) or not s["body"]: continue
        ps = [b for b in s["body"] if b["t"] == "p" and not b["text"].rstrip().endswith(":")]
        uls = [b for b in s["body"] if b["t"] == "ul"]
        txt = ""
        if ps: txt = first(ps[0]["text"])
        elif uls:
            leads = [lead(i) for i in uls[0]["items"]]
            names = [l for l in leads if l] if all(leads) else [items_text(i) for i in uls[0]["items"]]
            txt = ""
            for n in names:                       # as many as fit on a few lines
                if len(txt) + len(n) > 150 and txt: break
                txt += (" · " if txt else "") + n
        if txt and len(s["h"]) > 3: points.append({"h": s["h"], "t": txt})
    if not close and len(paras) > 3:
        last = first(paras[-1]["text"], 220)
        if len(last) > 60 and not CTA.search(last): close = last
    if len(points) > MAX_POINTS:
        idx = sorted({round(i * (len(points) - 1) / (MAX_POINTS - 1)) for i in range(MAX_POINTS)})
        points = [points[i] for i in idx]
    return {"dek": dek, "points": points, "close": close}

# picks by hand, still the post's own sentences
OVERRIDES = {
    "power-quality-with-active-harmonic-filters-in-the-uae": {
        "close": "In an era where efficient and reliable power systems are crucial for business success, investing in an Active Harmonic Filter in UAE is a strategic decision."},
}

out = {}
for f in sorted(glob.glob(os.path.join(ROOT, "content", "posts", "*.json"))):
    d = json.load(open(f))
    b = brief(d)
    if re.match(r"^\d+[.)]|.*\?$", b["close"]): b["close"] = ""      # a numbered FAQ question is no closing line
    b.update(OVERRIDES.get(d["slug"], {}))
    out[d["slug"]] = b
json.dump(out, open(os.path.join(ROOT, "content", "briefs.json"), "w"), indent=1, ensure_ascii=False)
print(len(out), "briefs")
